import { db, findSubjectByName, getSubject, type SubjectRow } from "./db";
import type { SubjectWithTopics, MySubjectDto } from "./dto";
import type { KnowledgeLevel, RoadmapStatus, Trend } from "./types";

export type SubjectProgressSummary = {
  subject: SubjectRow;
  addedAt: string;
  totalTopics: number;
  completed: number;
  inProgress: number;
  needsPractice: number;
  percent: number;
  avgScore: number | null;
  attempts: number;
};

function round1(value: number | null | undefined): number | null {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  return Math.round(value * 10) / 10;
}

export function enrolledSubjectRows(userId: string): SubjectRow[] {
  return db
    .prepare(
      `SELECT s.* FROM user_subjects us JOIN subjects s ON s.id = us.subject_id
       WHERE us.user_id = ? ORDER BY us.added_at ASC, s.name ASC`
    )
    .all(userId) as SubjectRow[];
}

export function enrolledSubjectsWithTopics(userId: string): SubjectWithTopics[] {
  return enrolledSubjectRows(userId).map((subject) => {
    const topics = db
      .prepare(
        "SELECT slug, name, description FROM topics WHERE subject_id = ? ORDER BY position ASC"
      )
      .all(subject.id) as { slug: string; name: string; description: string }[];
    return {
      slug: subject.slug,
      name: subject.name,
      description: subject.description,
      icon: subject.icon,
      accent: subject.accent,
      topics,
    };
  });
}

export function isEnrolledSubject(userId: string, subjectId: string): boolean {
  return Boolean(
    db
      .prepare("SELECT 1 FROM user_subjects WHERE user_id = ? AND subject_id = ?")
      .get(userId, subjectId)
  );
}

/** Resolve a subject input (slug, id or name) only if the learner enrolled in it. */
export function getEnrolledSubject(userId: string, input: string): SubjectRow | null {
  const subject = getSubject(input) ?? findSubjectByName(input);
  if (!subject) return null;
  return isEnrolledSubject(userId, subject.id) ? subject : null;
}

export function enrollSubject(userId: string, subjectId: string) {
  db.prepare("INSERT OR IGNORE INTO user_subjects (user_id, subject_id) VALUES (?, ?)").run(
    userId,
    subjectId
  );
}

/** Remove a subject from My Subjects along with its roadmap; history is kept. */
export function removeUserSubject(userId: string, subjectId: string) {
  const tx = db.transaction(() => {
    db.prepare("DELETE FROM user_subjects WHERE user_id = ? AND subject_id = ?").run(
      userId,
      subjectId
    );
    db.prepare("DELETE FROM roadmap_items WHERE user_id = ? AND subject_id = ?").run(
      userId,
      subjectId
    );
    db.prepare(
      "UPDATE recommendations SET status = 'done' WHERE user_id = ? AND subject_id = ? AND status = 'active'"
    ).run(userId, subjectId);
  });
  tx();
}

export function listUserSubjectSummaries(userId: string): SubjectProgressSummary[] {
  const rows = db
    .prepare(
      `SELECT s.id, s.slug, s.name, s.description, s.icon, s.accent, s.position, us.added_at,
         COUNT(r.id) AS total,
         SUM(CASE WHEN r.status = 'completed' THEN 1 ELSE 0 END) AS completed,
         SUM(CASE WHEN r.status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress,
         SUM(CASE WHEN r.status = 'needs_practice' THEN 1 ELSE 0 END) AS needs_practice
       FROM user_subjects us
       JOIN subjects s ON s.id = us.subject_id
       LEFT JOIN roadmap_items r ON r.subject_id = s.id AND r.user_id = us.user_id
       WHERE us.user_id = ?
       GROUP BY s.id
       ORDER BY us.added_at ASC, s.name ASC`
    )
    .all(userId) as {
    id: string;
    slug: string;
    name: string;
    description: string;
    icon: string;
    accent: string;
    position: number;
    added_at: string;
    total: number;
    completed: number | null;
    in_progress: number | null;
    needs_practice: number | null;
  }[];

  const perfRows = db
    .prepare(
      `SELECT subject_name, AVG(avg_score) AS avg_score, SUM(attempts) AS attempts
       FROM topic_performance WHERE user_id = ? GROUP BY subject_name`
    )
    .all(userId) as { subject_name: string; avg_score: number | null; attempts: number | null }[];

  return rows.map((row) => {
    const perf = perfRows.find((p) => p.subject_name === row.name);
    const completed = row.completed ?? 0;
    return {
      subject: {
        id: row.id,
        slug: row.slug,
        name: row.name,
        description: row.description,
        icon: row.icon,
        accent: row.accent,
        position: row.position,
      },
      addedAt: row.added_at,
      totalTopics: row.total,
      completed,
      inProgress: row.in_progress ?? 0,
      needsPractice: row.needs_practice ?? 0,
      percent: row.total ? Math.round((completed / row.total) * 100) : 0,
      avgScore: round1(perf?.avg_score),
      attempts: perf?.attempts ?? 0,
    };
  });
}

export function getMySubjectsData(userId: string): MySubjectDto[] {
  const summaries = listUserSubjectSummaries(userId);
  const topicQuery = db.prepare(
    `SELECT r.topic, r.status, COALESCE(t.description, '') AS description,
       p.avg_score, p.latest_score, p.attempts, p.knowledge_level, p.trend,
       p.difficulty_level, p.last_studied_at
     FROM roadmap_items r
     LEFT JOIN topics t ON t.id = r.topic_id
     LEFT JOIN topic_performance p
       ON p.user_id = r.user_id AND p.subject_id = r.subject_id AND p.topic = r.topic
     WHERE r.user_id = ? AND r.subject_id = ?
     ORDER BY r.position ASC`
  );

  return summaries.map((summary) => {
    const rows = topicQuery.all(userId, summary.subject.id) as {
      topic: string;
      status: RoadmapStatus;
      description: string;
      avg_score: number | null;
      latest_score: number | null;
      attempts: number | null;
      knowledge_level: KnowledgeLevel | null;
      trend: Trend | null;
      difficulty_level: string | null;
      last_studied_at: string | null;
    }[];
    return {
      slug: summary.subject.slug,
      name: summary.subject.name,
      description: summary.subject.description,
      icon: summary.subject.icon,
      accent: summary.subject.accent,
      addedAt: summary.addedAt,
      totalTopics: summary.totalTopics,
      completed: summary.completed,
      inProgress: summary.inProgress,
      needsPractice: summary.needsPractice,
      percent: summary.percent,
      avgScore: summary.avgScore,
      attempts: summary.attempts,
      topics: rows.map((row) => ({
        name: row.topic,
        description: row.description,
        status: row.status,
        covered: row.status === "completed" || (row.attempts ?? 0) > 0,
        avgScore: round1(row.avg_score),
        latestScore: round1(row.latest_score),
        attempts: row.attempts ?? 0,
        level: row.knowledge_level,
        trend: row.trend,
        difficulty: row.difficulty_level,
        lastStudiedAt: row.last_studied_at,
      })),
    };
  });
}
