import { db } from "./db";
import { ApiError, truncate } from "./api";
import { getProfile } from "./auth";
import { generateQuestions, gradeObjective, evaluateShortAnswers } from "./ai/assessment";
import { generateFeedback, type FeedbackResult } from "./ai/analyst";
import {
  applyAssessmentPerformance,
  ensureRoadmap,
  seedSubjectRecommendation,
  type PerformanceUpdate,
} from "./adaptive";
import { resolveSubjectContext } from "./subject-registry";
import { getEnrolledSubject } from "./user-subjects";
import { newId } from "./types";
import type { AssessmentKind, AuthUser, Difficulty, QuestionFormat, QuestionType } from "./types";
import type { AssessmentSummaryDto } from "./dto";

export type AssessmentRow = {
  id: string;
  user_id: string;
  kind: AssessmentKind;
  subject_id: string | null;
  subject_name: string;
  topic: string;
  difficulty: string;
  question_count: number;
  status: string;
  score: number | null;
  correct_count: number | null;
  total_count: number | null;
  feedback: string | null;
  source: string;
  created_at: string;
  completed_at: string | null;
};

type QuestionRow = {
  id: string;
  assessment_id: string;
  position: number;
  type: QuestionType;
  prompt: string;
  options: string;
  correct_answer: string;
  explanation: string;
  topic: string;
  difficulty: string;
};

type AnswerRow = {
  id: string;
  assessment_id: string;
  question_id: string;
  user_answer: string;
  is_correct: number;
  ai_feedback: string | null;
};

export type CreateAssessmentInput = {
  subject: string;
  topic: string;
  difficulty: Difficulty;
  count: number;
  format: QuestionFormat;
};

export type PublicQuestion = {
  id: string;
  position: number;
  type: QuestionType;
  prompt: string;
  options: string[];
  topic: string;
  difficulty: string;
};

export type TopicResult = { topic: string; score: number; correct: number; total: number };

function parseOptions(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

function publicQuestion(q: QuestionRow): PublicQuestion {
  return {
    id: q.id,
    position: q.position,
    type: q.type,
    prompt: q.prompt,
    options: parseOptions(q.options),
    topic: q.topic,
    difficulty: q.difficulty,
  };
}

export function assessmentSummary(row: AssessmentRow): AssessmentSummaryDto {
  return {
    id: row.id,
    kind: row.kind,
    subjectId: row.subject_id,
    subject: row.subject_name,
    topic: row.topic,
    difficulty: row.difficulty,
    questionCount: row.question_count,
    status: row.status === "completed" ? "completed" : "active",
    score: row.score,
    correctCount: row.correct_count,
    totalCount: row.total_count,
    source: row.source,
    createdAt: row.created_at,
    completedAt: row.completed_at,
  };
}

export async function listAssessments(userId: string, kind?: AssessmentKind) {
  const rows = kind
    ? await db
        .prepare(
          `SELECT * FROM assessments WHERE user_id = ? AND kind = ?
           ORDER BY created_at DESC LIMIT 40`
        )
        .all<AssessmentRow>(userId, kind)
    : await db
        .prepare(
          `SELECT * FROM assessments WHERE user_id = ?
           ORDER BY created_at DESC LIMIT 40`
        )
        .all<AssessmentRow>(userId);
  return rows.map(assessmentSummary);
}

export async function createAssessment(
  user: AuthUser,
  input: CreateAssessmentInput,
  kind: AssessmentKind
) {
  const enrolled = await getEnrolledSubject(user.id, input.subject);
  if (!enrolled) {
    throw new ApiError(
      403,
      "Add this subject to My Subjects before starting an assessment."
    );
  }
  const ctx = await resolveSubjectContext(enrolled.name, input.topic);

  if (ctx.createdSubject || ctx.createdTopic) {
    await ensureRoadmap(user.id, [ctx.subject.slug]);
    await seedSubjectRecommendation(user.id, ctx.subject.slug);
  }

  const { questions, source } = await generateQuestions({
    profile: user.profile,
    subject: ctx.subject.name,
    topic: ctx.topic,
    allowedTopics: ctx.allowedTopics,
    difficulty: input.difficulty,
    count: input.count,
    format: input.format,
  });

  if (!questions.length) {
    throw new ApiError(502, "We couldn't generate questions right now. Please try again.");
  }

  const assessmentId = newId();

  await db.transaction(async (tx) => {
    await tx.run(
      `INSERT INTO assessments (id, user_id, kind, subject_id, subject_name, topic, difficulty,
       question_count, status, source, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'active', ?, datetime('now'))`,
      assessmentId,
      user.id,
      kind,
      ctx.subject.id,
      ctx.subject.name,
      ctx.topic,
      input.difficulty,
      questions.length,
      source
    );
    for (let index = 0; index < questions.length; index++) {
      const q = questions[index];
      await tx.run(
        `INSERT INTO questions (id, assessment_id, position, type, prompt, options, correct_answer,
       explanation, topic, difficulty)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        newId(),
        assessmentId,
        index,
        q.type,
        q.prompt,
        JSON.stringify(q.options),
        q.correctAnswer,
        q.explanation,
        q.topic,
        q.difficulty
      );
    }
  });

  const row = (await db
    .prepare("SELECT * FROM assessments WHERE id = ?")
    .get<AssessmentRow>(assessmentId))!;
  const questionRows = await db
    .prepare("SELECT * FROM questions WHERE assessment_id = ? ORDER BY position")
    .all<QuestionRow>(assessmentId);

  return {
    assessment: assessmentSummary(row),
    questions: questionRows.map(publicQuestion),
    source,
  };
}

export async function getAssessmentDetail(userId: string, assessmentId: string) {
  const row = await db
    .prepare("SELECT * FROM assessments WHERE id = ? AND user_id = ?")
    .get<AssessmentRow>(assessmentId, userId);
  if (!row) throw new ApiError(404, "Assessment not found.");

  const questionRows = await db
    .prepare("SELECT * FROM questions WHERE assessment_id = ? ORDER BY position")
    .all<QuestionRow>(assessmentId);

  if (row.status !== "completed") {
    return {
      assessment: assessmentSummary(row),
      questions: questionRows.map(publicQuestion),
      results: null,
    };
  }

  const answerRows = await db
    .prepare("SELECT * FROM answers WHERE assessment_id = ?")
    .all<AnswerRow>(assessmentId);
  const answerMap = new Map(answerRows.map((a) => [a.question_id, a]));

  const graded = questionRows.map((q) => {
    const answer = answerMap.get(q.id);
    return {
      ...publicQuestion(q),
      correctAnswer: q.correct_answer,
      explanation: q.explanation,
      userAnswer: answer?.user_answer ?? "",
      isCorrect: Boolean(answer?.is_correct),
      aiFeedback: answer?.ai_feedback ?? null,
    };
  });

  const topicResults = computeTopicResults(questionRows, answerMap);
  let feedback: (FeedbackResult & { source: string }) | null = null;
  if (row.feedback) {
    try {
      feedback = JSON.parse(row.feedback);
    } catch {
      feedback = null;
    }
  }

  return {
    assessment: assessmentSummary(row),
    questions: graded,
    topicResults,
    feedback,
    results: {
      score: row.score ?? 0,
      correctCount: row.correct_count ?? 0,
      totalCount: row.total_count ?? 0,
    },
  };
}

function computeTopicResults(
  questions: QuestionRow[],
  answerMap: Map<string, AnswerRow>
): TopicResult[] {
  const grouped = new Map<string, { correct: number; total: number }>();
  for (const q of questions) {
    const bucket = grouped.get(q.topic) ?? { correct: 0, total: 0 };
    bucket.total += 1;
    if (answerMap.get(q.id)?.is_correct) bucket.correct += 1;
    grouped.set(q.topic, bucket);
  }
  return [...grouped.entries()].map(([topic, { correct, total }]) => ({
    topic,
    correct,
    total,
    score: total ? Math.round((correct / total) * 1000) / 10 : 0,
  }));
}

export type SubmittedAnswers = { questionId: string; answer: string }[];

export async function submitAssessment(
  userId: string,
  assessmentId: string,
  submitted: SubmittedAnswers
) {
  const row = await db
    .prepare("SELECT * FROM assessments WHERE id = ? AND user_id = ?")
    .get<AssessmentRow>(assessmentId, userId);
  if (!row) throw new ApiError(404, "Assessment not found.");
  if (row.status === "completed") {
    throw new ApiError(409, "This assessment has already been submitted.");
  }

  const questionRows = await db
    .prepare("SELECT * FROM questions WHERE assessment_id = ? ORDER BY position")
    .all<QuestionRow>(assessmentId);
  if (!questionRows.length) throw new ApiError(409, "This assessment has no questions.");

  const answerMap = new Map<string, string>();
  for (const item of submitted) {
    answerMap.set(item.questionId, item.answer ?? "");
  }

  // Deterministic backend grading for objective questions.
  const graded = new Map<string, { userAnswer: string; isCorrect: boolean; feedback: string | null }>();
  const shortAnswerItems = [];
  for (const q of questionRows) {
    const userAnswer = (answerMap.get(q.id) ?? "").trim();
    if (q.type === "short") {
      graded.set(q.id, { userAnswer, isCorrect: false, feedback: null });
      if (userAnswer) {
        shortAnswerItems.push({
          questionId: q.id,
          prompt: q.prompt,
          modelAnswer: q.correct_answer,
          userAnswer,
          topic: q.topic,
        });
      } else {
        graded.set(q.id, {
          userAnswer,
          isCorrect: false,
          feedback: "No answer was provided. A good response would state the core definition and one supporting idea.",
        });
      }
    } else {
      graded.set(q.id, {
        userAnswer,
        isCorrect: gradeObjective(q.correct_answer, userAnswer),
        feedback: null,
      });
    }
  }

  // Qualitative AI grading for short answers (deterministic heuristic as fallback).
  const evaluations = await evaluateShortAnswers(
    shortAnswerItems,
    await getProfile(userId)
  );
  for (const [questionId, evaluation] of evaluations) {
    const current = graded.get(questionId);
    if (!current) continue;
    graded.set(questionId, {
      userAnswer: current.userAnswer,
      isCorrect: evaluation.correct,
      feedback: evaluation.feedback,
    });
  }

  const total = questionRows.length;
  const correctCount = [...graded.values()].filter((a) => a.isCorrect).length;
  const score = Math.round((correctCount / total) * 1000) / 10;

  const topicMap = new Map<string, { correct: number; total: number }>();
  for (const q of questionRows) {
    const bucket = topicMap.get(q.topic) ?? { correct: 0, total: 0 };
    bucket.total += 1;
    if (graded.get(q.id)?.isCorrect) bucket.correct += 1;
    topicMap.set(q.topic, bucket);
  }
  const topicResults: TopicResult[] = [...topicMap.entries()].map(([topic, { correct, total }]) => ({
    topic,
    correct,
    total,
    score: total ? Math.round((correct / total) * 1000) / 10 : 0,
  }));

  const feedback = await generateFeedback({
    profile: await getProfile(userId),
    subject: row.subject_name,
    topic: row.topic,
    score,
    kind: row.kind,
    topicResults,
    difficulty: row.difficulty,
  });

  const elapsedRow = (await db
    .prepare(
      "SELECT (julianday('now') - julianday(created_at)) * 24 * 60 AS minutes FROM assessments WHERE id = ?"
    )
    .get<{ minutes: number }>(assessmentId))!;
  const durationMin = Math.min(90, Math.max(1, Math.round(elapsedRow.minutes || total)));

  let performance: PerformanceUpdate[] = [];

  await db.transaction(async (tx) => {
    for (const q of questionRows) {
      const g = graded.get(q.id)!;
      await tx.run(
        `INSERT INTO answers (id, assessment_id, question_id, user_answer, is_correct, ai_feedback)
     VALUES (?, ?, ?, ?, ?, ?)`,
        newId(),
        assessmentId,
        q.id,
        g.userAnswer,
        g.isCorrect ? 1 : 0,
        g.feedback
      );
    }
    await tx.run(
      `UPDATE assessments SET status = 'completed', score = ?, correct_count = ?, total_count = ?,
         feedback = ?, completed_at = datetime('now') WHERE id = ?`,
      score,
      correctCount,
      total,
      JSON.stringify(feedback),
      assessmentId
    );

    performance = await applyAssessmentPerformance(tx, {
      userId,
      subjectId: row.subject_id,
      subjectName: row.subject_name,
      scores: topicResults.map((t) => ({
        topic: t.topic,
        score: t.score,
        correct: t.correct,
        total: t.total,
      })),
    });

    await tx.run(
      `INSERT INTO activities (id, user_id, kind, title, detail, topic, subject, duration_min)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      newId(),
      userId,
      row.kind,
      `Completed ${row.kind}: ${row.topic}`,
      `Scored ${Math.round(score)}% on ${row.subject_name} (${correctCount}/${total} correct)`,
      row.topic,
      row.subject_name,
      durationMin
    );
  });

  const gradedQuestions = questionRows.map((q) => {
    const g = graded.get(q.id)!;
    return {
      ...publicQuestion(q),
      correctAnswer: q.correct_answer,
      explanation: q.explanation,
      userAnswer: g.userAnswer,
      isCorrect: g.isCorrect,
      aiFeedback: g.feedback,
    };
  });

  return {
    assessment: assessmentSummary({
      ...row,
      status: "completed",
      score,
      correct_count: correctCount,
      total_count: total,
      completed_at: new Date().toISOString(),
    }),
    questions: gradedQuestions,
    results: { score, correctCount, totalCount: total },
    topicResults,
    performance,
    feedback,
    durationMin,
    detail: `Scored ${Math.round(score)}% on ${truncate(row.topic, 80)}`,
  };
}
