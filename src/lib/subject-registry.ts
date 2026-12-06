import { ApiError } from "./api";
import { db, findSubjectByName, getSubject, type SubjectRow, type TopicRow } from "./db";
import { newId } from "./types";

const CUSTOM_ACCENTS = ["#7c3aed", "#2563eb", "#0d9488", "#d97706", "#db2777", "#4f46e5", "#0284c7"];

const ACCENT_FALLBACK = CUSTOM_ACCENTS[0];

export type ResolvedSubjectContext = {
  subject: SubjectRow & { topics: TopicRow[] };
  topic: string;
  allowedTopics: string[];
  createdSubject: boolean;
  createdTopic: boolean;
};

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize("NFKD")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "custom"
  );
}

function hashAccent(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = (hash * 31 + name.charCodeAt(i)) | 0;
  return CUSTOM_ACCENTS[Math.abs(hash) % CUSTOM_ACCENTS.length] ?? ACCENT_FALLBACK;
}

export async function createSubject(name: string): Promise<SubjectRow> {
  const base = slugify(name);
  let slug = base;
  let suffix = 2;
  while (await db.prepare("SELECT 1 FROM subjects WHERE slug = ?").get(slug)) {
    slug = `${base}-${suffix++}`;
  }
  const position = (
    await db.prepare("SELECT COALESCE(MAX(position), 0) + 1 AS p FROM subjects").get<{ p: number }>()
  )!.p;
  const id = newId();
  const description = "Custom subject — topics, lessons and questions are prepared with AI and live web research.";
  const accent = hashAccent(name);
  await db
    .prepare(
      `INSERT INTO subjects (id, slug, name, description, icon, accent, position)
     VALUES (?, ?, ?, ?, 'Globe2', ?, ?)`
    )
    .run(id, slug, name, description, accent, position);
  return { id, slug, name, description, icon: "Globe2", accent, position };
}

/** Find an existing catalog subject by name/slug, or create one without topics. */
export async function getOrCreateSubject(
  name: string
): Promise<{ subject: SubjectRow & { topics: TopicRow[] }; created: boolean }> {
  const clean = name.trim();
  if (clean.length < 2) throw new ApiError(400, "Subject names need at least 2 characters.");
  if (clean.length > 80) throw new ApiError(400, "Subject names are limited to 80 characters.");
  const existing = (await getSubject(clean)) ?? (await findSubjectByName(clean));
  if (existing) return { subject: existing, created: false };
  return { subject: { ...(await createSubject(clean)), topics: [] }, created: true };
}

async function createTopic(
  subjectId: string,
  name: string,
  description?: string
): Promise<TopicRow> {
  let slug = slugify(name);
  let suffix = 2;
  while (
    await db
      .prepare("SELECT 1 FROM topics WHERE subject_id = ? AND slug = ?")
      .get(subjectId, slug)
  ) {
    slug = `${slugify(name)}-${suffix++}`;
  }
  const position = (
    await db
      .prepare("SELECT COALESCE(MAX(position), 0) + 1 AS p FROM topics WHERE subject_id = ?")
      .get<{ p: number }>(subjectId)
  )!.p;
  const row: TopicRow = {
    id: newId(),
    subject_id: subjectId,
    slug,
    name,
    description: description?.trim() || `${name} — added from your learning request.`,
    position,
  };
  await db
    .prepare(
      `INSERT INTO topics (id, subject_id, slug, name, description, position)
     VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(row.id, row.subject_id, row.slug, row.name, row.description, row.position);
  return row;
}

/** Add an AI/web-prepared topic to a subject (used when enrolling new subjects). */
export async function addTopicToSubject(
  subjectId: string,
  name: string,
  description: string
): Promise<TopicRow> {
  return createTopic(subjectId, name, description);
}

/**
 * Any subject/topic a learner names is valid. Seeded curriculum rows are reused
 * when they exist; otherwise a catalog row is created so assessments,
 * performance history, roadmap items and analytics keep working.
 */
export async function resolveSubjectContext(
  subjectInput: string,
  topicInput: string
): Promise<ResolvedSubjectContext> {
  const subjectName = subjectInput.trim();
  if (!subjectName) throw new ApiError(400, "Choose a subject to continue.");
  if (subjectName.length > 80) throw new ApiError(400, "Subject names are limited to 80 characters.");

  let createdSubject = false;
  let subject = (await getSubject(subjectName)) ?? (await findSubjectByName(subjectName));
  if (!subject) {
    subject = { ...(await createSubject(subjectName)), topics: [] };
    createdSubject = true;
  }

  const topicName = topicInput.trim();
  if (topicName.length > 160) {
    throw new ApiError(400, "Topic names are limited to 160 characters.");
  }
  const norm = topicName.toLowerCase();
  const isMixed =
    !norm ||
    norm === "mixed" ||
    norm === "mixed topics" ||
    norm === "all topics" ||
    norm === subject.name.toLowerCase() ||
    norm === subject.slug;

  if (isMixed) {
    if (!subject.topics.length) {
      const topicRow = await createTopic(subject.id, "Overview");
      return {
        subject: { ...subject, topics: [topicRow] },
        topic: topicRow.name,
        allowedTopics: [topicRow.name],
        createdSubject,
        createdTopic: true,
      };
    }
    return {
      subject,
      topic: "Mixed topics",
      allowedTopics: subject.topics.map((t) => t.name),
      createdSubject,
      createdTopic: false,
    };
  }

  const matched = subject.topics.find(
    (t) => t.name.toLowerCase() === norm || t.slug === norm
  );
  if (matched) {
    return {
      subject,
      topic: matched.name,
      allowedTopics: [matched.name],
      createdSubject,
      createdTopic: false,
    };
  }

  // Dynamic subjects keep their topic list in the catalog so roadmap and
  // per-topic analytics can track free-form topics too.
  if (!subject.topics.length) {
    const topicRow = await createTopic(subject.id, topicName);
    return {
      subject: { ...subject, topics: [topicRow] },
      topic: topicRow.name,
      allowedTopics: [topicRow.name],
      createdSubject,
      createdTopic: true,
    };
  }

  // Curated subjects accept free-text topics without polluting their topic list.
  return {
    subject,
    topic: topicName,
    allowedTopics: [topicName],
    createdSubject,
    createdTopic: false,
  };
}
