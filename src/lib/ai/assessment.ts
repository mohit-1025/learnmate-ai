import { z } from "zod";
import { chatJSON, isAiConfigured } from "./client";
import {
  buildAssessmentMessages,
  buildEvaluationMessages,
  type AssessmentPromptContext,
  type ShortAnswerItem,
} from "./prompts";
import {
  offlineEvaluateShortAnswer,
  offlineGenerateQuestions,
  type GeneratedQuestion,
} from "./fallback";
import { getWebQuestions } from "../web/research";
import type { Profile, QuestionFormat, QuestionType, Difficulty } from "../types";

const QuestionSchema = z.object({
  type: z.enum(["mcq", "truefalse", "short"]),
  prompt: z.string().min(4),
  options: z.array(z.string()).default([]),
  correctAnswer: z.string().min(1),
  explanation: z.string().default(""),
  topic: z.string().default(""),
  difficulty: z.string().default("intermediate"),
});

const GenerationSchema = z.object({
  questions: z.array(QuestionSchema).min(1),
});

export type GenerateQuestionsInput = AssessmentPromptContext;

function canonMcqAnswer(correct: string, options: string[]): string | null {
  const trimmed = correct.trim();
  const letter = /^(?:option\s*)?([A-Da-d])[).:\-]?$/.exec(trimmed);
  if (letter) {
    const option = options["ABCD".indexOf(letter[1].toUpperCase())];
    if (option) return option;
  }
  const exact = options.find((o) => o.toLowerCase() === trimmed.toLowerCase());
  if (exact) return exact;
  const partial = options.find(
    (o) =>
      o.toLowerCase().includes(trimmed.toLowerCase()) ||
      trimmed.toLowerCase().includes(o.toLowerCase())
  );
  return partial ?? null;
}

function normalizeQuestions(
  raw: z.infer<typeof GenerationSchema>["questions"],
  input: GenerateQuestionsInput
): GeneratedQuestion[] {
  const allowed = input.allowedTopics.length ? input.allowedTopics : [input.topic];
  const fallbackTopic = allowed[0] ?? input.topic;
  const result: GeneratedQuestion[] = [];
  const seen = new Set<string>();

  for (const q of raw) {
    const prompt = q.prompt.trim();
    if (!prompt || seen.has(prompt.toLowerCase())) continue;

    let type: QuestionType = q.type;
    let options = q.options.map((o) => o.trim()).filter(Boolean);
    let correctAnswer = q.correctAnswer.trim();

    if (type === "mcq") {
      options = [...new Map(options.map((o) => [o.toLowerCase(), o])).values()];
      const canonical = canonMcqAnswer(correctAnswer, options);
      if (!canonical) continue;
      correctAnswer = canonical;
      options = [canonical, ...options.filter((o) => o !== canonical)].slice(0, 4);
      if (options.length < 2) continue;
    } else if (type === "truefalse") {
      const norm = correctAnswer.toLowerCase();
      correctAnswer = norm.startsWith("t") || norm === "1" ? "True" : "False";
      options = ["True", "False"];
    } else {
      if (correctAnswer.length < 2) continue;
      options = [];
    }

    const topic =
      allowed.find((t) => t.toLowerCase() === q.topic.trim().toLowerCase()) ??
      allowed.find(
        (t) =>
          q.topic.toLowerCase().includes(t.toLowerCase()) ||
          t.toLowerCase().includes(q.topic.trim().toLowerCase())
      ) ??
      fallbackTopic;

    const difficulty: Difficulty = (["beginner", "intermediate", "advanced"] as string[]).includes(
      q.difficulty
    )
      ? (q.difficulty as Difficulty)
      : input.difficulty;

    result.push({
      type,
      prompt,
      options,
      correctAnswer,
      explanation: q.explanation?.trim() ?? "",
      topic,
      difficulty,
    });
    seen.add(prompt.toLowerCase());
  }

  return result;
}

export type QuestionSource = "ai" | "web" | "offline";

export async function generateQuestions(
  input: GenerateQuestionsInput
): Promise<{ questions: GeneratedQuestion[]; source: QuestionSource }> {
  let aiQuestions: GeneratedQuestion[] | null = null;

  if (isAiConfigured()) {
    try {
      const data = await chatJSON({
        messages: buildAssessmentMessages(input),
        schema: GenerationSchema,
        temperature: 0.65,
        maxTokens: 2600,
      });
      aiQuestions = normalizeQuestions(data.questions, input);
    } catch (err) {
      console.warn(
        "[assessment] AI generation failed; trying web research:",
        err instanceof Error ? err.message : err
      );
    }
  }

  const offline = offlineGenerateQuestions(input).slice(0, input.count);
  const minimum = Math.min(input.count, 3);

  if (aiQuestions && aiQuestions.length >= minimum) {
    if (aiQuestions.length >= input.count) {
      return { questions: aiQuestions.slice(0, input.count), source: "ai" };
    }
    const seen = new Set(aiQuestions.map((q) => q.prompt.toLowerCase()));
    const extra = offline.filter((q) => !seen.has(q.prompt.toLowerCase()));
    return {
      questions: [...aiQuestions, ...extra].slice(0, input.count),
      source: "ai",
    };
  }

  // No LLM key (or AI failed): ground questions in live web research so any
  // subject or topic beyond the seeded curriculum still gets real questions.
  let webQuestions: GeneratedQuestion[] | null = null;
  try {
    const raw = await getWebQuestions({
      subject: input.subject,
      topic: input.topic,
      allowedTopics: input.allowedTopics,
      difficulty: input.difficulty,
      count: input.count,
      format: input.format,
    });
    if (raw?.length) {
      const shaped = raw
        .map((q) => QuestionSchema.safeParse(q))
        .filter((result) => result.success)
        .map((result) => result.data);
      if (shaped.length) webQuestions = normalizeQuestions(shaped, input);
    }
  } catch (err) {
    console.warn(
      "[assessment] Web research failed; using offline engine:",
      err instanceof Error ? err.message : err
    );
  }

  if (webQuestions && webQuestions.length >= minimum) {
    if (webQuestions.length >= input.count) {
      return { questions: webQuestions.slice(0, input.count), source: "web" };
    }
    const seen = new Set(webQuestions.map((q) => q.prompt.toLowerCase()));
    const extra = offline.filter((q) => !seen.has(q.prompt.toLowerCase()));
    return {
      questions: [...webQuestions, ...extra].slice(0, input.count),
      source: "web",
    };
  }

  return { questions: offline, source: aiQuestions?.length ? "ai" : "offline" };
}

export type EvaluationInput = {
  questionId: string;
  prompt: string;
  modelAnswer: string;
  userAnswer: string;
  topic: string;
};

export type EvaluationResult = {
  correct: boolean;
  feedback: string;
  source: "ai" | "offline";
};

const EvaluationSchema = z.object({
  evaluations: z.array(
    z.object({
      questionId: z.string(),
      correct: z.boolean(),
      feedback: z.string().default(""),
    })
  ),
});

export function gradeObjective(correctAnswer: string, userAnswer: string): boolean {
  const norm = (s: string) =>
    s
      .trim()
      .toLowerCase()
      .replace(/[.!?]+$/g, "")
      .replace(/\s+/g, " ");
  return norm(correctAnswer) === norm(userAnswer);
}

export function gradeAssessment(
  questions: {
    id: string;
    type: string;
    prompt: string;
    correct_answer: string;
    topic: string;
    explanation: string;
  }[],
  answers: Map<string, string>
): Map<string, { userAnswer: string; isCorrect: boolean }> {
  const graded = new Map<string, { userAnswer: string; isCorrect: boolean }>();

  // Objective questions are graded deterministically; short answers start as
  // ungraded (null) until the qualitative evaluator returns.
  for (const q of questions) {
    const userAnswer = (answers.get(q.id) ?? "").trim();
    if (q.type === "short") {
      graded.set(q.id, { userAnswer, isCorrect: false });
    } else {
      graded.set(q.id, {
        userAnswer,
        isCorrect: gradeObjective(q.correct_answer, userAnswer),
      });
    }
  }
  return graded;
}

export async function evaluateShortAnswers(
  items: EvaluationInput[],
  profile: Profile | null
): Promise<Map<string, EvaluationResult>> {
  const results = new Map<string, EvaluationResult>();

  for (const item of items) {
    const offline = offlineEvaluateShortAnswer({
      prompt: item.prompt,
      modelAnswer: item.modelAnswer,
      userAnswer: item.userAnswer,
      topic: item.topic,
    });
    results.set(item.questionId, { ...offline, source: "offline" });
  }

  if (!items.length || !isAiConfigured()) return results;

  try {
    const mapped: ShortAnswerItem[] = items.map((i) => ({
      questionId: i.questionId,
      prompt: i.prompt,
      modelAnswer: i.modelAnswer,
      userAnswer: i.userAnswer,
    }));
    const data = await chatJSON({
      messages: buildEvaluationMessages(mapped, profile),
      schema: EvaluationSchema,
      temperature: 0.2,
      maxTokens: 1800,
    });
    for (const evaluation of data.evaluations) {
      if (results.has(evaluation.questionId)) {
        results.set(evaluation.questionId, {
          correct: evaluation.correct,
          feedback: evaluation.feedback.trim() || results.get(evaluation.questionId)!.feedback,
          source: "ai",
        });
      }
    }
  } catch (err) {
    console.warn(
      "[assessment] AI evaluation failed; keeping deterministic grading:",
      err instanceof Error ? err.message : err
    );
  }

  return results;
}
