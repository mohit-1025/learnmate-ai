import {
  CURRICULUM,
  findSubject,
  findTopicByName,
  type SeedTopic,
} from "../curriculum";
import type { Difficulty, Profile, QuestionFormat, QuestionType, TutorStyle } from "../types";

export type GeneratedQuestion = {
  type: QuestionType;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
  topic: string;
  difficulty: Difficulty;
};

type TopicRef = { subjectName: string; topic: SeedTopic };

const STOPWORDS = new Set(
  "a an the of to in on for and or is are was were be been being it its this that these those with as by from at into about like can could should would do does did not no yes if then than so such very more most much many how what why which when where who".split(
    " "
  )
);

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOPWORDS.has(w));
}

function shuffle<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function unique(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of items) {
    const key = item.trim().toLowerCase();
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(item.trim());
  }
  return out;
}

function allTopics(): TopicRef[] {
  return CURRICULUM.flatMap((s) =>
    s.topics.map((t) => ({ subjectName: s.name, topic: t }))
  );
}

function genericTopic(topicName: string, subjectName: string): TopicRef {
  const name = topicName.trim() || `Core ideas of ${subjectName}`;
  return {
    subjectName,
    topic: {
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name,
      description: `Key concepts and applications of ${name}.`,
      concept: {
        definition: `${name} covers the central ideas, terminology and techniques a student needs in ${subjectName}.`,
        keyPoints: [
          `Identify and define the core terms of ${name}.`,
          `Explain how the main ideas of ${name} connect to each other.`,
          `Apply ${name} to a worked problem or real-world scenario.`,
        ],
        analogy: `Learning ${name} is like mapping a new city: learn the main landmarks first, then how the roads connect.`,
        misconception: `${name} is not just memorising definitions; you must be able to apply the ideas.`,
      },
    },
  };
}

function resolvePrimaryTopics(subjectName: string, topicName: string): TopicRef[] {
  const subject = findSubject(subjectName);
  const cleanTopic = (topicName || "").trim();

  if (!subject) {
    const found = cleanTopic ? findTopicByName(cleanTopic) : null;
    if (found) return [{ subjectName: found.subject.name, topic: found.topic }];
    return [genericTopic(cleanTopic || subjectName || "This topic", subjectName || "your subject")];
  }

  const norm = cleanTopic.toLowerCase();
  const isMixed =
    !norm ||
    norm === "mixed" ||
    norm === "mixed topics" ||
    norm === "all topics" ||
    norm === subject.name.toLowerCase() ||
    norm === subject.slug;

  if (isMixed) {
    return subject.topics.map((topic) => ({ subjectName: subject.name, topic }));
  }

  const match =
    subject.topics.find((t) => t.name.toLowerCase() === norm || t.slug === norm) ??
    subject.topics.find((t) => t.name.toLowerCase().includes(norm)) ??
    subject.topics.find((t) => norm.includes(t.name.toLowerCase()));

  return [{ subjectName: subject.name, topic: match ?? genericTopic(cleanTopic, subject.name).topic }];
}

function otherTopics(primary: TopicRef[]): TopicRef[] {
  const primaryNames = new Set(primary.map((p) => p.topic.name.toLowerCase()));
  const pool = allTopics().filter((t) => !primaryNames.has(t.topic.name.toLowerCase()));
  return shuffle(pool.length ? pool : allTopics());
}

function distractorsFrom<T>(pool: TopicRef[], map: (t: SeedTopic) => string, correct: string, n: number): string[] {
  const candidates = unique(pool.map((p) => map(p.topic))).filter(
    (c) => c.toLowerCase() !== correct.toLowerCase()
  );
  return candidates.slice(0, n);
}

function mcqOptions(correct: string, distractors: string[]): string[] {
  const compact = distractors.map((d) => d.trim());
  return unique([correct, ...compact]).slice(0, 4);
}

type Template = {
  type: QuestionType;
  prompt: string;
  options: string[];
  correctAnswer: string;
  explanation: string;
};

function buildTemplates(topic: SeedTopic, topicRef: TopicRef, others: TopicRef[]): Template[] {
  const c = topic.concept;
  const name = topic.name;
  const defDistractors = distractorsFrom(others, (t) => t.concept.definition, c.definition, 3);
  const pointDistractors = distractorsFrom(
    others,
    (t) => t.concept.keyPoints[0],
    c.keyPoints[0],
    4
  );
  const analogyDistractors = distractorsFrom(others, (t) => t.concept.analogy, c.analogy, 3);
  const wrongKeyPoint = pointDistractors[pointDistractors.length - 1] ?? defDistractors[0];

  const templates: Template[] = [
    {
      type: "mcq",
      prompt: `Which statement best describes ${name}?`,
      options: mcqOptions(c.definition, defDistractors),
      correctAnswer: c.definition,
      explanation: `${c.definition} This definition captures what ${name} is fundamentally about.`,
    },
    {
      type: "mcq",
      prompt: `Which of the following is a key idea in ${name}?`,
      options: mcqOptions(c.keyPoints[0], pointDistractors.slice(0, 3)),
      correctAnswer: c.keyPoints[0],
      explanation: `${c.keyPoints[0]} This is one of the core principles of ${name}.`,
    },
    {
      type: "mcq",
      prompt: `Which analogy best captures ${name}?`,
      options: mcqOptions(c.analogy, analogyDistractors),
      correctAnswer: c.analogy,
      explanation: `The analogy "${c.analogy}" maps the structure of ${name} onto a familiar situation.`,
    },
    {
      type: "mcq",
      prompt: `Which of these is NOT a key idea of ${name}?`,
      options: unique([c.keyPoints[0], c.keyPoints[1], wrongKeyPoint, c.keyPoints[2] ?? c.keyPoints[0]]),
      correctAnswer: wrongKeyPoint,
      explanation: `"${wrongKeyPoint}" belongs to a different concept. The key ideas of ${name} include: ${c.keyPoints
        .slice(0, 2)
        .join("; ")}.`,
    },
    {
      type: "truefalse",
      prompt: `True or False: ${c.keyPoints[0]}`,
      options: ["True", "False"],
      correctAnswer: "True",
      explanation: `True. ${c.keyPoints[0]}`,
    },
    {
      type: "truefalse",
      prompt: `True or False: ${c.keyPoints[1]}`,
      options: ["True", "False"],
      correctAnswer: "True",
      explanation: `True. ${c.keyPoints[1]}`,
    },
    {
      type: "truefalse",
      prompt: `True or False: ${c.misconception}`,
      options: ["True", "False"],
      correctAnswer: "False",
      explanation: `False. This is a common misconception. ${c.definition}`,
    },
    {
      type: "truefalse",
      prompt: `True or False: ${c.definition}`,
      options: ["True", "False"],
      correctAnswer: "True",
      explanation: `True. This is the standard definition of ${name}.`,
    },
    {
      type: "short",
      prompt: `In your own words, explain ${name} and give one example.`,
      options: [],
      correctAnswer: `${c.definition} For example, ${c.analogy.charAt(0).toLowerCase()}${c.analogy.slice(1)}`,
      explanation: `A strong answer states the definition and connects it to a concrete example or analogy.`,
    },
    {
      type: "short",
      prompt: `A classmate says: "${c.misconception}" Is this accurate? Explain why or why not.`,
      options: [],
      correctAnswer: `This is not accurate. ${c.definition}`,
      explanation: `Correct reasoning identifies the misconception and replaces it with the accurate understanding.`,
    },
    {
      type: "short",
      prompt: `Describe a real-world situation where ${name} would matter, and explain the connection.`,
      options: [],
      correctAnswer: `${c.analogy} In practice, ${name} guides how we reason about and solve problems in ${topicRef.subjectName}.`,
      explanation: `A good answer links ${name} to a concrete scenario rather than only restating the definition.`,
    },
    {
      type: "short",
      prompt: `Why does this idea matter for ${name}: "${c.keyPoints[2] ?? c.keyPoints[0]}"?`,
      options: [],
      correctAnswer: `${c.keyPoints[2] ?? c.keyPoints[0]} This matters because it shapes how ${name} is applied and evaluated correctly.`,
      explanation: `The answer should explain the significance of the stated key idea, not just repeat it.`,
    },
  ];

  return templates.filter((t) => t.type === "short" || t.options.length >= 2);
}

const ORDER: Record<Difficulty, number[]> = {
  beginner: [0, 4, 6, 1, 7, 2, 8, 5, 9, 3, 10, 11],
  intermediate: [1, 4, 6, 0, 2, 8, 5, 9, 7, 3, 10, 11],
  advanced: [8, 9, 3, 10, 11, 1, 6, 2, 5, 0, 4, 7],
};

export function offlineGenerateQuestions(input: {
  subject: string;
  topic: string;
  difficulty: Difficulty;
  count: number;
  format: QuestionFormat;
}): GeneratedQuestion[] {
  const primary = resolvePrimaryTopics(input.subject, input.topic);
  const others = otherTopics(primary);
  const allowedTypes: QuestionType[] =
    input.format === "mcq"
      ? ["mcq"]
      : input.format === "truefalse"
        ? ["truefalse"]
        : input.format === "short"
          ? ["short"]
          : ["mcq", "truefalse", "short"];

  const perTopic = new Map<string, GeneratedQuestion[]>();
  for (const ref of primary) {
    const templates = buildTemplates(ref.topic, ref, others).filter((t) =>
      allowedTypes.includes(t.type)
    );
    const ordered = ORDER[input.difficulty]
      .map((idx) => templates[idx])
      .filter(Boolean)
      .map<GeneratedQuestion>((t) => ({
        type: t.type,
        prompt: t.prompt,
        options: t.options,
        correctAnswer: t.correctAnswer,
        explanation: t.explanation,
        topic: ref.topic.name,
        difficulty: input.difficulty,
      }));
    perTopic.set(ref.topic.name, ordered);
  }

  const result: GeneratedQuestion[] = [];
  const used = new Set<string>();
  const maxRounds = 6;
  for (let round = 0; round < maxRounds && result.length < input.count; round++) {
    for (const ref of primary) {
      if (result.length >= input.count) break;
      const pool = perTopic.get(ref.topic.name) ?? [];
      const candidate = pool[round % Math.max(pool.length, 1)];
      if (!candidate) continue;
      const key = candidate.prompt.toLowerCase();
      if (used.has(key)) continue;
      used.add(key);
      result.push({ ...candidate });
    }
  }

  return result;
}

/**
 * True when the curated curriculum can answer this subject/topic offline.
 * Unknown topics need web grounding for a real explanation.
 */
export function hasCuratedTopic(subjectName: string, topicName: string): boolean {
  const clean = (topicName || "").trim();
  const subject = findSubject(subjectName);
  if (!subject) {
    if (!clean) return false;
    return Boolean(findTopicByName(clean));
  }
  const norm = clean.toLowerCase();
  const isMixed =
    !norm ||
    norm === "mixed" ||
    norm === "mixed topics" ||
    norm === "all topics" ||
    norm === subject.name.toLowerCase() ||
    norm === subject.slug;
  if (isMixed) return true;
  return subject.topics.some(
    (t) =>
      t.name.toLowerCase() === norm ||
      t.slug === norm ||
      t.name.toLowerCase().includes(norm) ||
      norm.includes(t.name.toLowerCase())
  );
}

export function keywordsForTopic(topicName: string): string[] {
  const found = findTopicByName(topicName);
  const card = found?.topic.concept;
  if (!card) return tokenize(topicName);
  return unique(tokenize([card.definition, ...card.keyPoints].join(" ")));
}

export function offlineEvaluateShortAnswer(input: {
  prompt: string;
  modelAnswer: string;
  userAnswer: string;
  topic: string;
}): { correct: boolean; feedback: string } {
  const answer = (input.userAnswer || "").trim();
  if (answer.length < 3) {
    return {
      correct: false,
      feedback: `No meaningful answer was given. A good response would state: ${input.modelAnswer}`,
    };
  }

  const expected = unique([
    ...tokenize(input.modelAnswer),
    ...keywordsForTopic(input.topic).slice(0, 12),
  ]);
  const given = new Set(tokenize(answer));
  const matched = expected.filter((token) => given.has(token));
  const coverage = expected.length ? matched.length / expected.length : 0;
  const correct = coverage >= 0.22 || answer.length > 220;
  const missing = expected.filter((token) => !given.has(token)).slice(0, 3);

  if (correct) {
    return {
      correct: true,
      feedback: matched.length
        ? `Good — your answer captures key ideas such as ${matched
            .slice(0, 3)
            .join(", ")}. ${input.modelAnswer}`
        : `Your reasoning is on track. ${input.modelAnswer}`,
    };
  }
  return {
    correct: false,
    feedback: `You touched some relevant ground, but the core ideas need work. Key missing concepts: ${
      missing.join(", ") || "the central definition"
    }. Model answer: ${input.modelAnswer}`,
  };
}

function subjectLine(subjectName: string) {
  return subjectName ? ` in ${subjectName}` : "";
}

function genericTutorFramework(topicName: string, subjectName: string, style: TutorStyle): string {
  const header = `### Studying ${topicName}`;
  if (style === "test") {
    return `${header}

I don't have a curated offline card for **${topicName}**, so here is a diagnostic route instead:

1. In one sentence, what is **${topicName}** and why does it matter?
2. What are its two most important building blocks, and how are they related?
3. Where would you apply it in ${subjectName || "practice"} — describe a concrete situation.

Reply with your answers and I will evaluate your reasoning.${
      ""
    }`;
  }
  return `${header}

Here is a structured way to build a solid understanding${subjectLine(subjectName)}:

**1. Define it**
Write the precise definition of **${topicName}** in your own words, then compare it with the textbook definition.

**2. Break it down**
List the three ideas you must understand before anything else, and map how each one connects to the others.

**3. Work an example**
Solve or walk through one concrete example step by step, noting exactly where ${topicName} is used.

**4. Check misconceptions**
Write down one common mistake and the correct reasoning that fixes it.

When an AI key is configured, I can give you a fully personalised explanation, equations, code and worked examples for this topic.`;
}

function composeTutorAnswer(
  ref: TopicRef,
  style: TutorStyle,
  profile: Profile | null
): string {
  const { topic, subjectName } = ref;
  const c = topic.concept;
  const name = topic.name;
  const level = profile?.knowledgeLevel || "beginner";

  switch (style) {
    case "simple":
      return `### ${name} in plain words

${c.definition}

**Think of it like this:** ${c.analogy}

**Three things to remember**
${c.keyPoints.slice(0, 3).map((p) => `- ${p}`).join("\n")}

**Common trap:** ${c.misconception}

Would you like an example, or should I test what you understood?`;
    case "example":
      return `### ${name} — a real-world picture

**Start with this:** ${c.analogy}

**What's happening:** ${c.definition}

**Where you'd meet it:** Whenever you work with ${name}, you're effectively applying that same pattern — observe the situation, map it to the concept, then reason forward to an outcome.

**Key ideas involved**
${c.keyPoints.slice(0, 2).map((p) => `- ${p}`).join("\n")}

Can you think of one more situation where this pattern appears?`;
    case "math":
      return c.formula
        ? `### The maths of ${name}

**Definition.** ${c.definition}

**Key relationship(s).**
\`\`\`
${c.formula}
\`\`\`

**Reading it step by step**
1. Identify what each symbol represents before substituting anything.
2. Substitute your known values carefully, keeping units consistent.
3. Interpret the result: does it match the intuition from "${c.analogy}"?

**What to watch:** ${c.misconception}

Want me to walk through a numerical example?`
        : `### The logic behind ${name}

${name} is primarily conceptual rather than formula-driven. Its core logical structure is:

${c.keyPoints.map((p, i) => `${i + 1}. ${p}`).join("\n")}

**Why it holds together:** ${c.analogy}

**Watch out:** ${c.misconception}

Ask me for the practical code or a worked example next.`;
    case "code":
      return c.code
        ? `### ${name} in practice

${c.definition}

\`\`\`python
${c.code}
\`\`\`

**What the code does**
1. It sets up the core object or operation behind ${name}.
2. It applies the key idea: ${c.keyPoints[0]}
3. Run it and inspect the result — the output should match the intuition: ${c.analogy}

**Watch out:** ${c.misconception}`
        : `### Applying ${name}

There is no single canonical code snippet for this topic, but here is the practical pattern:

\`\`\`python
# 1. Set up the inputs for the problem
inputs = setup_problem()

# 2. Apply the core idea of ${name}
result = apply_concept(inputs)   # ${c.keyPoints[0]}

# 3. Validate the outcome against theory
assert validate(result)          # ${c.keyPoints[1]}
\`\`\`

**Why this structure works:** ${c.analogy}

**Common mistake:** ${c.misconception}`;
    case "test":
      const optionPool = distractorsFrom(
        otherTopics([{ subjectName, topic }]),
        (t) => t.concept.definition,
        c.definition,
        3
      );
      const opts = mcqOptions(c.definition, optionPool);
      return `### Quick check — ${name}

Answer these three questions and reply with your reasoning:

**1. (Multiple choice)** Which statement best describes ${name}?
${opts.map((o, i) => `${"ABCD"[i]}) ${o}`).join("\n")}

**2. (True or false)** ${c.misconception}

**3. (Short answer)** Why does this matter: "${c.keyPoints[0]}"?

Reply with your answers (e.g. "1-B, 2-False, 3-…") and I'll grade each one and pinpoint what to review.`;
    default:
      return `### ${name}: a clear picture

${c.definition}

**Key ideas**
${c.keyPoints.map((p) => `- ${p}`).join("\n")}

**Think of it like this**
${c.analogy}

**Common misconception**
${c.misconception}

${level === "foundational" || level === "beginner" ? "I've kept this introduction gentle — tell me if anything feels too fast and I'll slow down." : level === "advanced" ? "Since you work at an advanced level, try connecting this to a related model or edge case you already know." : ""}

Would you like a worked example, the mathematical view, practical code, or a quick knowledge check?`;
  }
}

export function offlineTutorReply(input: {
  question: string;
  subject: string;
  topic: string;
  style: TutorStyle;
  profile: Profile | null;
}): string {
  const question = input.question.toLowerCase();
  let ref: TopicRef | null = null;

  if (input.topic) {
    const resolved = resolvePrimaryTopics(input.subject, input.topic);
    ref = resolved.find((r) => r.topic.name.toLowerCase() === input.topic.toLowerCase()) ?? resolved[0] ?? null;
  }

  if (!ref) {
    for (const s of CURRICULUM) {
      for (const t of s.topics) {
        if (question.includes(t.name.toLowerCase())) {
          ref = { subjectName: s.name, topic: t };
          break;
        }
      }
      if (ref) break;
    }
  }

  if (!ref) {
    const fallbackName = input.topic || input.subject || "this topic";
    return genericTutorFramework(fallbackName, input.subject, input.style);
  }

  return composeTutorAnswer(ref, input.style, input.profile);
}

export type OfflineFeedback = {
  headline: string;
  summary: string;
  strengths: string[];
  gaps: string[];
  nextSteps: string[];
};

export function offlineFeedback(input: {
  subject: string;
  topic: string;
  kind: "assessment" | "quiz";
  score: number;
  topicResults: { topic: string; score: number; correct: number; total: number }[];
}): OfflineFeedback {
  const rounded = Math.round(input.score);
  const headline =
    rounded >= 85
      ? "Excellent work — you're ready to level up"
      : rounded >= 65
        ? "Solid progress — keep the momentum"
        : rounded >= 40
          ? "Good effort — targeted practice will help"
          : "Let's rebuild the foundations together";

  const sorted = [...input.topicResults].sort((a, b) => b.score - a.score);
  const strong = sorted.filter((t) => t.score >= 85);
  const solid = sorted.filter((t) => t.score >= 65 && t.score < 85);
  const practice = sorted.filter((t) => t.score >= 40 && t.score < 65);
  const foundational = sorted.filter((t) => t.score < 40);

  const strengths = strong.length
    ? strong.map((t) => `${t.topic}: ${Math.round(t.score)}% (${t.correct}/${t.total})`)
    : solid.length
      ? solid.map((t) => `${t.topic}: ${Math.round(t.score)}% — reasonable understanding (${t.correct}/${t.total}).`)
      : sorted.length
        ? [`Relative strength: ${sorted[0].topic} at ${Math.round(sorted[0].score)}% — the best starting point to build from.`]
        : [];

  const gaps = [...foundational, ...practice].map((t) =>
    t.score < 40
      ? `${t.topic}: ${Math.round(t.score)}% — foundations need work; re-teach from the basics with beginner exercises.`
      : `${t.topic}: ${Math.round(t.score)}% — add extra practice with simpler explanations and more examples.`
  );

  const nextSteps: string[] = [];
  if (foundational.length) {
    nextSteps.push(
      `Re-learn ${foundational[0].topic} with the AI tutor using "Explain Simply", then try beginner questions.`
    );
  }
  if (practice.length) {
    nextSteps.push(
      `Run a beginner practice set on ${practice[0].topic} with simpler explanations and worked examples.`
    );
  }
  if (!foundational.length && !practice.length) {
    if (rounded >= 85) {
      nextSteps.push(
        `Advance to advanced ${input.kind} questions or move to the next roadmap topic.`
      );
    } else {
      nextSteps.push(
        `Keep the current difficulty and take one more ${input.kind} to confirm this is stable.`
      );
    }
  }
  nextSteps.push(
    rounded >= 85
      ? "Open the roadmap and start the next topic while this one is fresh."
      : "Review the explanations for your incorrect answers, then retake a short quiz on the same topic."
  );

  const summary = `You scored ${rounded}% on your ${input.kind} covering ${input.topic}. ${
    strong.length || solid.length
      ? `You showed understanding in ${[...strong, ...solid].map((t) => t.topic).join(", ")}.`
      : "Every strong foundation starts with an honest baseline, and you now have one."
  } ${
    foundational.length
      ? `Rebuild the foundations of ${foundational.map((t) => t.topic).join(", ")} next.`
      : practice.length
        ? `Focus next on extra practice for ${practice.map((t) => t.topic).join(", ")}.`
        : "No major gaps showed up in this attempt."
  }`;

  return { headline, summary, strengths, gaps, nextSteps };
}
