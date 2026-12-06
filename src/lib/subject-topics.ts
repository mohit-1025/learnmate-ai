import { z } from "zod";
import { db } from "./db";
import { addTopicToSubject } from "./subject-registry";
import { chatJSON, isAiConfigured } from "./ai/client";
import { getWebSubjectTopics } from "./web/research";

export type TopicPreparation = {
  source: "existing" | "ai" | "web" | "fallback";
  count: number;
};

const aiSchema = z.object({
  topics: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(80),
        description: z.string().trim().max(400).default(""),
      })
    )
    .min(3)
    .max(15),
});

type TopicSeed = { name: string; description: string };

const FALLBACK_TOPICS: TopicSeed[] = [
  {
    name: "Foundations and key terminology",
    description: "The essential vocabulary, scope and purpose of the subject.",
  },
  {
    name: "Core concepts and principles",
    description: "The central ideas everything else builds on, with clear definitions.",
  },
  {
    name: "Methods, tools and techniques",
    description: "How practitioners actually work in this field, step by step.",
  },
  {
    name: "Applications and real-world examples",
    description: "Concrete cases that show the subject in action.",
  },
  {
    name: "Problem solving and practice",
    description: "Exercises, common mistakes and how to correct them.",
  },
  {
    name: "Advanced topics and next steps",
    description: "Where to go once the fundamentals are solid.",
  },
];

function sanitize(raw: TopicSeed[], subjectName: string): TopicSeed[] {
  const seen = new Set<string>();
  const topics: TopicSeed[] = [];
  for (const item of raw) {
    const name = item.name
      .replace(/[\u0000-\u001f\u007f]/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    if (name.length < 2 || name.length > 80) continue;
    if (name.toLowerCase() === "not_found") continue;
    const key = name.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    topics.push({
      name,
      description: item.description
        .replace(/[\u0000-\u001f\u007f]/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 400),
    });
    if (topics.length >= 12) break;
  }
  return topics.length >= 4 ? topics : fallbackTopics(subjectName);
}

function fallbackTopics(subjectName: string): TopicSeed[] {
  return FALLBACK_TOPICS.map((topic) => ({
    name: topic.name,
    description: `${topic.description} (${subjectName})`,
  }));
}

async function aiTopics(subjectName: string): Promise<TopicSeed[]> {
  const result = await chatJSON({
    schema: aiSchema,
    temperature: 0.3,
    maxTokens: 1400,
    messages: [
      {
        role: "system",
        content:
          "You are a curriculum designer. Produce accurate, ordered topic lists for any field of study. Reply with JSON only.",
      },
      {
        role: "user",
        content: `List 8-12 core learning topics to learn "${subjectName}" from beginner to advanced.
Rules: real topics a course would teach, ordered from foundational to advanced, concise names (2-8 words), one-sentence descriptions, no duplicates.
Return: {"topics":[{"name":"...","description":"..."}]}`,
      },
    ],
  });
  return result.topics;
}

/**
 * Prepare a subject's topic list. Curated subjects already have topics; new
 * subjects get an AI curriculum, falling back to Olostep web research and then
 * a generic scaffold. Content is stored in SQLite so it persists.
 */
export async function prepareSubjectTopics(
  subjectId: string,
  subjectName: string
): Promise<TopicPreparation> {
  const existing = db
    .prepare("SELECT COUNT(*) AS n FROM topics WHERE subject_id = ?")
    .get(subjectId) as { n: number };
  if (existing.n > 0) return { source: "existing", count: existing.n };

  let seeds: TopicSeed[] = [];
  let source: TopicPreparation["source"] = "fallback";

  if (isAiConfigured()) {
    try {
      seeds = sanitize(await aiTopics(subjectName), subjectName);
      source = "ai";
    } catch (err) {
      console.warn(
        "[subjects] AI topic preparation failed:",
        err instanceof Error ? err.message : err
      );
    }
  }

  if (!seeds.length) {
    const web = await getWebSubjectTopics(subjectName);
    if (web?.length) {
      seeds = sanitize(web, subjectName);
      source = "web";
    }
  }

  if (!seeds.length) seeds = fallbackTopics(subjectName);

  const insert = db.transaction(() => {
    for (const topic of seeds) {
      addTopicToSubject(subjectId, topic.name, topic.description);
    }
  });
  insert();

  return { source, count: seeds.length };
}
