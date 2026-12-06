import { db, type Tx } from "./db";
import { newId } from "./types";
import type { Difficulty, KnowledgeLevel, Trend } from "./types";

function envNum(name: string, fallback: number): number {
  const raw = Number(process.env[name]);
  return Number.isFinite(raw) && process.env[name] !== "" ? raw : fallback;
}

/**
 * Adaptation thresholds are configurable through environment variables so that
 * institutions can tune how quickly learners advance or are sent back to basics.
 */
export const ADAPTIVE_CONFIG = {
  strongMin: envNum("ADAPTIVE_STRONG_MIN", 85),
  proficientMin: envNum("ADAPTIVE_PROFICIENT_MIN", 65),
  developingMin: envNum("ADAPTIVE_DEVELOPING_MIN", 40),
  improvingDelta: envNum("ADAPTIVE_IMPROVING_DELTA", 5),
  decliningDelta: envNum("ADAPTIVE_DECLINING_DELTA", -5),
};

export const KNOWLEDGE_LABELS: Record<KnowledgeLevel, string> = {
  strong: "Strong understanding",
  proficient: "Reasonable understanding",
  developing: "Needs more practice",
  foundational: "Foundational support needed",
};

export function knowledgeLevel(score: number): KnowledgeLevel {
  if (score >= ADAPTIVE_CONFIG.strongMin) return "strong";
  if (score >= ADAPTIVE_CONFIG.proficientMin) return "proficient";
  if (score >= ADAPTIVE_CONFIG.developingMin) return "developing";
  return "foundational";
}

export function recommendedDifficulty(level: KnowledgeLevel, current?: string): Difficulty {
  switch (level) {
    case "strong":
      return "advanced";
    case "proficient":
      return current === "advanced" ? "advanced" : "intermediate";
    case "developing":
      return "beginner";
    case "foundational":
      return "beginner";
  }
}

export type Guidance = {
  level: KnowledgeLevel;
  levelLabel: string;
  action: string;
  nextDifficulty: Difficulty;
  kind: "advance" | "practice" | "reteach" | "next";
};

export function guidanceForScore(score: number, currentDifficulty?: string): Guidance {
  const level = knowledgeLevel(score);
  const nextDifficulty = recommendedDifficulty(level, currentDifficulty);
  switch (level) {
    case "strong":
      return {
        level,
        levelLabel: KNOWLEDGE_LABELS[level],
        action:
          "Strong understanding. Advanced questions are recommended and you are ready to move to the next topic.",
        nextDifficulty,
        kind: "advance",
      };
    case "proficient":
      return {
        level,
        levelLabel: KNOWLEDGE_LABELS[level],
        action: "Reasonable understanding. Keep practising at the current difficulty.",
        nextDifficulty,
        kind: "next",
      };
    case "developing":
      return {
        level,
        levelLabel: KNOWLEDGE_LABELS[level],
        action:
          "More practice required. LearnMate will use simpler explanations and extra examples for this topic.",
        nextDifficulty,
        kind: "practice",
      };
    default:
      return {
        level,
        levelLabel: KNOWLEDGE_LABELS[level],
        action:
          "Foundations need work. We recommend re-learning this topic from the basics with beginner exercises.",
        nextDifficulty,
        kind: "reteach",
      };
  }
}

export type TopicScore = { topic: string; score: number; correct: number; total: number };

export type PerformanceRow = {
  id: string;
  user_id: string;
  subject_id: string | null;
  subject_name: string;
  topic: string;
  attempts: number;
  avg_score: number;
  latest_score: number;
  best_score: number;
  knowledge_level: KnowledgeLevel;
  difficulty_level: Difficulty;
  trend: Trend;
  last_studied_at: string | null;
};

export type PerformanceUpdate = {
  topic: string;
  previousAverage: number | null;
  average: number;
  latest: number;
  attempts: number;
  level: KnowledgeLevel;
  trend: Trend;
  guidance: Guidance;
};

async function syncRoadmapStatus(
  tx: Tx,
  userId: string,
  subjectId: string,
  topic: string,
  average: number,
  attempts: number
) {
  const item = await tx.get<{ id: string; status: string }>(
    "SELECT id, status FROM roadmap_items WHERE user_id = ? AND subject_id = ? AND topic = ?",
    userId,
    subjectId,
    topic
  );
  if (!item) return;

  let status: string;
  if (average >= ADAPTIVE_CONFIG.strongMin) status = "completed";
  else if (attempts > 0 && average < ADAPTIVE_CONFIG.proficientMin) status = "needs_practice";
  else if (attempts > 0) status = "in_progress";
  else status = item.status;

  if (status !== item.status) {
    await tx.run(
      "UPDATE roadmap_items SET status = ?, updated_at = ? WHERE id = ?",
      status,
      new Date().toISOString(),
      item.id
    );
  }
}

async function upsertTopicRecommendation(
  tx: Tx,
  input: {
    userId: string;
    subjectId: string;
    subjectName: string;
    topic: string;
    guidance: Guidance;
    average: number;
  }
) {
  const { userId, subjectId, subjectName, topic, guidance } = input;
  const subjectSlug = subjectId
    ? ((await tx.get<{ slug: string }>("SELECT slug FROM subjects WHERE id = ?", subjectId))
        ?.slug ?? subjectName)
    : subjectName;
  const map = {
    advance: {
      kind: "advance",
      title: `Advance in ${topic}`,
      description: `You averaged ${Math.round(input.average)}% in ${topic}. Try advanced ${subjectName} questions or move ahead in the roadmap.`,
      link: `/quizzes?subject=${encodeURIComponent(subjectSlug)}&topic=${encodeURIComponent(topic)}&difficulty=advanced`,
      priority: 3,
    },
    practice: {
      kind: "practice",
      title: `Practise ${topic} with support`,
      description: `Your average is ${Math.round(input.average)}% in ${topic}. A simpler explanation and extra examples will help this click.`,
      link: `/tutor?subject=${encodeURIComponent(subjectName)}&topic=${encodeURIComponent(topic)}&style=example`,
      priority: 1,
    },
    reteach: {
      kind: "reteach",
      title: `Rebuild the basics of ${topic}`,
      description: `You scored below the foundation threshold in ${topic}. Re-learn it from first principles with beginner exercises.`,
      link: `/tutor?subject=${encodeURIComponent(subjectName)}&topic=${encodeURIComponent(topic)}&style=simple`,
      priority: 1,
    },
    next: {
      kind: "next",
      title: `Keep momentum in ${topic}`,
      description: `You averaged ${Math.round(input.average)}% in ${topic}. Another practice round at the same difficulty will strengthen it.`,
      link: `/quizzes?subject=${encodeURIComponent(subjectSlug)}&topic=${encodeURIComponent(topic)}&difficulty=intermediate`,
      priority: 2,
    },
  }[guidance.kind];

  await tx.run(
    "UPDATE recommendations SET status = 'done' WHERE user_id = ? AND topic = ? AND status = 'active'",
    userId,
    topic
  );
  await tx.run(
    `INSERT INTO recommendations (id, user_id, subject_id, topic, kind, title, description, link, priority)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    newId(),
    userId,
    subjectId,
    topic,
    map.kind,
    map.title,
    map.description,
    map.link,
    map.priority
  );
}

export type PerformanceInput = {
  userId: string;
  subjectId: string | null;
  subjectName: string;
  scores: TopicScore[];
};

export async function applyAssessmentPerformance(
  tx: Tx,
  input: PerformanceInput
): Promise<PerformanceUpdate[]> {
  const { userId, subjectId, subjectName, scores } = input;
  const now = new Date().toISOString();
  const updates: PerformanceUpdate[] = [];

  {
    for (const { topic, score, correct, total } of scores) {
      const existing = await tx.get<PerformanceRow>(
        "SELECT * FROM topic_performance WHERE user_id = ? AND subject_name = ? AND topic = ?",
        userId,
        subjectName,
        topic
      );

      const attempts = (existing?.attempts ?? 0) + 1;
      const average = existing
        ? (existing.avg_score * existing.attempts + score) / attempts
        : score;
      const best = Math.max(existing?.best_score ?? 0, score);

      let trend: Trend = "steady";
      if (existing && existing.attempts > 0) {
        const delta = score - existing.latest_score;
        if (delta >= ADAPTIVE_CONFIG.improvingDelta) trend = "improving";
        else if (delta <= ADAPTIVE_CONFIG.decliningDelta) trend = "declining";
      }

      const level = knowledgeLevel(average);
      const difficulty = recommendedDifficulty(level, existing?.difficulty_level);
      const guidance = guidanceForScore(average, existing?.difficulty_level);

      if (existing) {
        await tx.run(
          `UPDATE topic_performance SET attempts = ?, avg_score = ?, latest_score = ?, best_score = ?,
             knowledge_level = ?, difficulty_level = ?, trend = ?, last_studied_at = ?, subject_id = ?
           WHERE id = ?`,
          attempts,
          average,
          score,
          best,
          level,
          difficulty,
          trend,
          now,
          subjectId,
          existing.id
        );
      } else {
        await tx.run(
          `INSERT INTO topic_performance (id, user_id, subject_id, subject_name, topic, attempts,
             avg_score, latest_score, best_score, knowledge_level, difficulty_level, trend, last_studied_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          newId(),
          userId,
          subjectId,
          subjectName,
          topic,
          attempts,
          average,
          score,
          best,
          level,
          difficulty,
          trend,
          now
        );
      }

      if (subjectId) await syncRoadmapStatus(tx, userId, subjectId, topic, average, attempts);
      await upsertTopicRecommendation(tx, {
        userId,
        subjectId: subjectId ?? subjectName,
        subjectName,
        topic,
        guidance,
        average,
      });

      updates.push({
        topic,
        previousAverage: existing ? Math.round(existing.avg_score) : null,
        average: Math.round(average),
        latest: Math.round(score),
        attempts,
        level,
        trend,
        guidance: { ...guidance, action: guidance.action },
      });

      void correct;
      void total;
    }
  }
  return updates;
}

export async function recordAssessmentPerformance(
  input: PerformanceInput
): Promise<PerformanceUpdate[]> {
  return db.transaction((tx) => applyAssessmentPerformance(tx, input));
}

export async function ensureRoadmap(userId: string, subjectSlugs: string[]) {
  await db.transaction(async (tx) => {
    for (const slug of subjectSlugs) {
      const subject = await tx.get<{ id: string }>(
        "SELECT id FROM subjects WHERE slug = ? OR id = ?",
        slug,
        slug
      );
      if (!subject) continue;
      const topics = await tx.all<{ id: string; name: string; position: number }>(
        "SELECT id, name, position FROM topics WHERE subject_id = ? ORDER BY position",
        subject.id
      );
      for (const topic of topics) {
        await tx.run(
          `INSERT OR IGNORE INTO roadmap_items (id, user_id, subject_id, topic_id, topic, position, status)
           VALUES (?, ?, ?, ?, ?, ?, 'upcoming')`,
          newId(),
          userId,
          subject.id,
          topic.id,
          topic.name,
          topic.position
        );
      }
    }
  });
}

export async function seedSubjectRecommendation(userId: string, subjectSlug: string) {
  const subject = await db
    .prepare("SELECT id, name FROM subjects WHERE slug = ? OR id = ?")
    .get<{ id: string; name: string }>(subjectSlug, subjectSlug);
  if (!subject) return;
  const first = await db
    .prepare(
      "SELECT topic, topic_id FROM roadmap_items WHERE user_id = ? AND subject_id = ? ORDER BY position LIMIT 1"
    )
    .get<{ topic: string; topic_id: string }>(userId, subject.id);
  if (!first) return;
  const exists = await db
    .prepare(
      "SELECT 1 FROM recommendations WHERE user_id = ? AND topic = ? AND status = 'active'"
    )
    .get(userId, first.topic);
  if (exists) return;
  await db
    .prepare(
      `INSERT INTO recommendations (id, user_id, subject_id, topic, kind, title, description, link, priority)
     VALUES (?, ?, ?, ?, 'next', ?, ?, ?, 2)`
    )
    .run(
      newId(),
      userId,
      subject.id,
      first.topic,
      `Start ${first.topic}`,
      `Begin the ${subject.name} roadmap with ${first.topic}, then take a short assessment to calibrate your level.`,
      `/tutor?subject=${encodeURIComponent(subject.name)}&topic=${encodeURIComponent(first.topic)}`
    );
}

export async function getTopicPerformance(userId: string): Promise<PerformanceRow[]> {
  return db
    .prepare(
      "SELECT * FROM topic_performance WHERE user_id = ? ORDER BY avg_score ASC"
    )
    .all<PerformanceRow>(userId);
}
