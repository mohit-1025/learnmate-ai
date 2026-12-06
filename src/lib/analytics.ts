import { db } from "./db";
import { ADAPTIVE_CONFIG, ensureRoadmap, KNOWLEDGE_LABELS } from "./adaptive";
import { isAiConfigured } from "./ai/client";
import { isWebResearchConfigured } from "./web/olostep";
import type {
  AnalyticsData,
  DashboardData,
  RecommendationDto,
  RoadmapData,
  SubjectMeta,
  SubjectProgressDto,
  WeakTopicDto,
} from "./dto";
import type { AuthUser, KnowledgeLevel, RoadmapStatus, Trend } from "./types";

type SubjectRow = {
  id: string;
  slug: string;
  name: string;
  description: string;
  icon: string;
  accent: string;
  position: number;
};

type PerfRow = {
  subject_name: string;
  topic: string;
  attempts: number;
  avg_score: number;
  latest_score: number;
  best_score: number;
  knowledge_level: KnowledgeLevel;
  difficulty_level: string;
  trend: Trend;
  last_studied_at: string | null;
};

/** My Subjects is the single source of truth for what a learner can study. */
export async function subjectsForUser(userId: string): Promise<SubjectRow[]> {
  return db
    .prepare(
      `SELECT s.* FROM user_subjects us JOIN subjects s ON s.id = us.subject_id
       WHERE us.user_id = ? ORDER BY us.added_at ASC, s.name ASC`
    )
    .all<SubjectRow>(userId);
}

export function toSubjectMeta(row: SubjectRow): SubjectMeta {
  return {
    slug: row.slug,
    name: row.name,
    description: row.description,
    icon: row.icon,
    accent: row.accent,
  };
}

async function accentFor(subjectName: string): Promise<string> {
  const row = await db
    .prepare("SELECT accent FROM subjects WHERE name = ?")
    .get<{ accent: string }>(subjectName);
  return row?.accent ?? "#7c3aed";
}

async function activeRecommendations(
  userId: string,
  limit = 4
): Promise<RecommendationDto[]> {
  const rows = await db
    .prepare(
      `SELECT r.*, s.slug AS subject_slug, s.accent
       FROM recommendations r LEFT JOIN subjects s ON s.id = r.subject_id
       WHERE r.user_id = ? AND r.status = 'active'
         AND (r.subject_id IS NULL
              OR r.subject_id IN (SELECT subject_id FROM user_subjects WHERE user_id = ?))
       ORDER BY r.priority ASC, r.created_at DESC LIMIT ?`
    )
    .all<{
      id: string;
      kind: string;
      title: string;
      description: string;
      link: string | null;
      topic: string | null;
      subject_id: string | null;
      priority: number;
      subject_slug: string | null;
      accent: string | null;
    }>(userId, userId, limit);
  return rows.map((r) => ({
    id: r.id,
    kind: r.kind,
    title: r.title,
    description: r.description,
    link: r.link,
    topic: r.topic,
    subjectId: r.subject_id,
    subjectSlug: r.subject_slug,
    accent: r.accent,
    priority: r.priority,
  }));
}

async function streakDays(userId: string): Promise<number> {
  const rows = await db
    .prepare(
      "SELECT DISTINCT date(created_at) AS d FROM activities WHERE user_id = ? ORDER BY d DESC"
    )
    .all<{ d: string }>(userId);
  if (!rows.length) return 0;

  const now = new Date();
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const day = 86400000;
  const first = Date.parse(`${rows[0].d}T00:00:00Z`);

  let expected: number;
  if (first === todayUtc) expected = todayUtc;
  else if (first === todayUtc - day) expected = todayUtc - day;
  else return 0;

  let streak = 0;
  for (const row of rows) {
    const t = Date.parse(`${row.d}T00:00:00Z`);
    if (t === expected) {
      streak += 1;
      expected -= day;
    } else if (t < expected) {
      break;
    }
  }
  return streak;
}

async function roadmapAggregate(userId: string) {
  return (await db
    .prepare(
      `SELECT COUNT(*) AS total,
        SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) AS completed,
        SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress,
        SUM(CASE WHEN status = 'needs_practice' THEN 1 ELSE 0 END) AS needs_practice
       FROM roadmap_items WHERE user_id = ? AND ${ENROLLED_FILTER}`
    )
    .get<{
      total: number;
      completed: number | null;
      in_progress: number | null;
      needs_practice: number | null;
    }>(userId, userId))!;
}

const ENROLLED_FILTER =
  "subject_id IN (SELECT subject_id FROM user_subjects WHERE user_id = ?)";

async function performanceBySubject(userId: string) {
  return db
    .prepare(
      `SELECT subject_name, AVG(avg_score) AS avg_score, SUM(attempts) AS attempts
       FROM topic_performance WHERE user_id = ? AND ${ENROLLED_FILTER}
       GROUP BY subject_name`
    )
    .all<{ subject_name: string; avg_score: number; attempts: number }>(userId, userId);
}

async function resultStats(userId: string) {
  const all = (await db
    .prepare(
      `SELECT COUNT(*) AS n, AVG(score) AS avg_score FROM assessments
       WHERE user_id = ? AND status = 'completed' AND ${ENROLLED_FILTER}`
    )
    .get<{ n: number; avg_score: number | null }>(userId, userId))!;
  const quizzes = (await db
    .prepare(
      `SELECT COUNT(*) AS n, AVG(score) AS avg_score FROM assessments
       WHERE user_id = ? AND status = 'completed' AND kind = 'quiz' AND ${ENROLLED_FILTER}`
    )
    .get<{ n: number; avg_score: number | null }>(userId, userId))!;
  return { all, quizzes };
}

function round1(value: number | null | undefined): number | null {
  if (value === null || value === undefined || Number.isNaN(value)) return null;
  return Math.round(value * 10) / 10;
}

export async function getDashboardData(user: AuthUser): Promise<DashboardData> {
  const userId = user.id;

  const totalActivity = (await db
    .prepare(
      "SELECT COUNT(*) AS n FROM activities WHERE user_id = ? AND kind != 'onboarding'"
    )
    .get<{ n: number }>(userId))!;
  const { all, quizzes } = await resultStats(userId);
  const hasActivity = totalActivity.n > 0 || all.n > 0;

  const roadmap = await roadmapAggregate(userId);
  const minutesRow = (await db
    .prepare(
      "SELECT COALESCE(SUM(duration_min), 0) AS minutes FROM activities WHERE user_id = ? AND kind != 'onboarding'"
    )
    .get<{ minutes: number }>(userId))!;

  const perfBySubject = await performanceBySubject(userId);

  const subjectCards = await db
    .prepare(
      `SELECT s.slug, s.name, s.accent,
         COUNT(r.id) AS total,
         SUM(CASE WHEN r.status = 'completed' THEN 1 ELSE 0 END) AS completed,
         SUM(CASE WHEN r.status = 'needs_practice' THEN 1 ELSE 0 END) AS needs,
         SUM(CASE WHEN r.status = 'in_progress' THEN 1 ELSE 0 END) AS inprog
       FROM roadmap_items r JOIN subjects s ON s.id = r.subject_id
       WHERE r.user_id = ? GROUP BY r.subject_id ORDER BY s.position`
    )
    .all<{
      slug: string;
      name: string;
      accent: string;
      total: number;
      completed: number | null;
      needs: number | null;
      inprog: number | null;
    }>(userId);

  const subjectProgress: SubjectProgressDto[] = subjectCards.map((s) => {
    const perf = perfBySubject.find((p) => p.subject_name === s.name);
    return {
      slug: s.slug,
      name: s.name,
      accent: s.accent,
      totalTopics: s.total,
      completed: s.completed ?? 0,
      needsPractice: s.needs ?? 0,
      inProgress: s.inprog ?? 0,
      avgScore: round1(perf?.avg_score),
      attempts: perf?.attempts ?? 0,
    };
  });

  const subjectPerformance = (
    await Promise.all(
      perfBySubject
        .filter((p) => p.attempts > 0)
        .map(async (p) => ({
          subject: p.subject_name,
          accent: await accentFor(p.subject_name),
          avgScore: round1(p.avg_score) ?? 0,
          attempts: p.attempts,
        }))
    )
  ).sort((a, b) => b.avgScore - a.avgScore);

  const recentActivities = await db
    .prepare(
      `SELECT id, kind, title, detail, subject, topic, duration_min, created_at
       FROM activities WHERE user_id = ? ORDER BY created_at DESC, rowid DESC LIMIT 6`
    )
    .all<{
      id: string;
      kind: string;
      title: string;
      detail: string | null;
      subject: string | null;
      topic: string | null;
      duration_min: number;
      created_at: string;
    }>(userId);

  const weakRows = await db
    .prepare(
      `SELECT topic, subject_name, avg_score, trend, knowledge_level
       FROM topic_performance WHERE user_id = ? AND ${ENROLLED_FILTER}
         AND attempts > 0 AND avg_score < ?
       ORDER BY avg_score ASC LIMIT 3`
    )
    .all<{
      topic: string;
      subject_name: string;
      avg_score: number;
      trend: Trend;
      knowledge_level: KnowledgeLevel;
    }>(userId, userId, ADAPTIVE_CONFIG.proficientMin);

  const weakTopics: WeakTopicDto[] = weakRows.map((w) => ({
    topic: w.topic,
    subject: w.subject_name,
    avgScore: round1(w.avg_score) ?? 0,
    trend: w.trend,
    level: w.knowledge_level,
  }));

  let continueLearning: DashboardData["continueLearning"] = null;
  if (hasActivity) {
    const cont = await db
      .prepare(
        `SELECT r.topic, r.status, s.name, s.slug
         FROM roadmap_items r JOIN subjects s ON s.id = r.subject_id
         WHERE r.user_id = ? AND r.status IN ('in_progress', 'needs_practice')
         ORDER BY r.updated_at DESC LIMIT 1`
      )
      .get<{ topic: string; status: RoadmapStatus; name: string; slug: string }>(userId);
    if (cont) {
      continueLearning = {
        subject: cont.name,
        subjectSlug: cont.slug,
        topic: cont.topic,
        status: cont.status,
        link: `/tutor?subject=${encodeURIComponent(cont.name)}&topic=${encodeURIComponent(cont.topic)}`,
      };
    }
  }

  const nextLessons = await db
    .prepare(
      `SELECT r.topic, r.status, s.name, s.slug
       FROM roadmap_items r JOIN subjects s ON s.id = r.subject_id
       WHERE r.user_id = ? AND r.status IN ('upcoming', 'in_progress')
       ORDER BY s.position, r.position LIMIT 3`
    )
    .all<{ topic: string; status: RoadmapStatus; name: string; slug: string }>(userId);

  return {
    user: { name: user.name, email: user.email },
    hasActivity,
    stats: {
      learningMinutes: Math.round(minutesRow.minutes),
      completedTopics: roadmap.completed ?? 0,
      totalTopics: roadmap.total,
      avgScore: round1(all.avg_score),
      avgQuizScore: round1(quizzes.avg_score),
      totalAssessments: all.n,
      totalQuizzes: quizzes.n,
      streakDays: await streakDays(userId),
      overallProgress: roadmap.total
        ? Math.round(((roadmap.completed ?? 0) / roadmap.total) * 100)
        : 0,
      needsPractice: roadmap.needs_practice ?? 0,
      inProgress: roadmap.in_progress ?? 0,
    },
    subjects: subjectProgress,
    subjectPerformance,
    recentActivities: recentActivities.map((a) => ({
      id: a.id,
      kind: a.kind,
      title: a.title,
      detail: a.detail,
      subject: a.subject,
      topic: a.topic,
      durationMin: a.duration_min,
      createdAt: a.created_at,
    })),
    recommendations: await activeRecommendations(userId, 4),
    weakTopics,
    continueLearning,
    nextLessons: nextLessons.map((l) => ({
      subject: l.name,
      subjectSlug: l.slug,
      topic: l.topic,
      status: l.status,
    })),
    thresholds: {
      strong: ADAPTIVE_CONFIG.strongMin,
      proficient: ADAPTIVE_CONFIG.proficientMin,
      developing: ADAPTIVE_CONFIG.developingMin,
    },
    aiConfigured: isAiConfigured(),
    webConfigured: isWebResearchConfigured(),
  };
}

export async function getAnalyticsData(user: AuthUser): Promise<AnalyticsData> {
  const userId = user.id;
  const { all, quizzes } = await resultStats(userId);
  const roadmap = await roadmapAggregate(userId);
  const minutesRow = (await db
    .prepare(
      "SELECT COALESCE(SUM(duration_min), 0) AS minutes FROM activities WHERE user_id = ? AND kind != 'onboarding'"
    )
    .get<{ minutes: number }>(userId))!;

  const perfRows = await db
    .prepare(
      `SELECT * FROM topic_performance WHERE user_id = ? AND ${ENROLLED_FILTER}
       ORDER BY subject_name, avg_score DESC`
    )
    .all<PerfRow>(userId, userId);

  const historyRows = await db
    .prepare(
      `SELECT id, kind, subject_name, topic, difficulty, score, completed_at
       FROM assessments WHERE user_id = ? AND status = 'completed' AND ${ENROLLED_FILTER}
       ORDER BY completed_at DESC LIMIT 12`
    )
    .all<{
      id: string;
      kind: "assessment" | "quiz";
      subject_name: string;
      topic: string;
      difficulty: string;
      score: number;
      completed_at: string;
    }>(userId, userId);

  const subjectCards = await db
    .prepare(
      `SELECT s.slug, s.name, s.accent,
         COUNT(r.id) AS total,
         SUM(CASE WHEN r.status = 'completed' THEN 1 ELSE 0 END) AS completed
       FROM roadmap_items r JOIN subjects s ON s.id = r.subject_id
       WHERE r.user_id = ? GROUP BY r.subject_id ORDER BY s.position`
    )
    .all<{
      slug: string;
      name: string;
      accent: string;
      total: number;
      completed: number | null;
    }>(userId);

  const perfBySubject = await performanceBySubject(userId);
  const subjects = subjectCards.map((s) => {
    const perf = perfBySubject.find((p) => p.subject_name === s.name);
    return {
      subject: s.name,
      accent: s.accent,
      avgScore: round1(perf?.avg_score),
      attempts: perf?.attempts ?? 0,
      completed: s.completed ?? 0,
      total: s.total,
    };
  });

  const toWeakDto = (r: PerfRow): WeakTopicDto => ({
    topic: r.topic,
    subject: r.subject_name,
    avgScore: round1(r.avg_score) ?? 0,
    trend: r.trend,
    level: r.knowledge_level,
  });

  const withAttempts = perfRows.filter((p) => p.attempts > 0);
  const strongest = [...withAttempts].sort((a, b) => b.avg_score - a.avg_score).slice(0, 3).map(toWeakDto);
  const weakest = [...withAttempts].sort((a, b) => a.avg_score - b.avg_score).slice(0, 3).map(toWeakDto);

  const lastSix = historyRows.slice(0, 6).map((h) => h.score);
  const recent = lastSix.slice(0, 3);
  const prior = lastSix.slice(3, 6);
  const improvement =
    recent.length && prior.length
      ? Math.round(
          ((recent.reduce((a, b) => a + b, 0) / recent.length -
            prior.reduce((a, b) => a + b, 0) / prior.length) *
            10) /
            10
        )
      : null;

  const dailyRows = await db
    .prepare(
      `SELECT date(created_at) AS d, SUM(duration_min) AS minutes
       FROM activities WHERE user_id = ? AND created_at >= datetime('now', '-6 days')
       GROUP BY d`
    )
    .all<{ d: string; minutes: number }>(userId);

  const weekly: AnalyticsData["weekly"] = [];
  const now = new Date();
  for (let i = 6; i >= 0; i--) {
    const day = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - i)
    );
    const key = day.toISOString().slice(0, 10);
    const match = dailyRows.find((r) => r.d === key);
    weekly.push({
      date: key,
      label: day.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" }),
      minutes: Math.round(match?.minutes ?? 0),
    });
  }

  return {
    overview: {
      overallScore: round1(all.avg_score),
      totalAssessments: all.n,
      avgQuizScore: round1(quizzes.avg_score),
      completedTopics: roadmap.completed ?? 0,
      totalTopics: roadmap.total,
      learningMinutes: Math.round(minutesRow.minutes),
      improvement,
    },
    subjects,
    history: historyRows.map((h) => ({
      id: h.id,
      date: h.completed_at,
      score: h.score,
      subject: h.subject_name,
      topic: h.topic,
      kind: h.kind,
      difficulty: h.difficulty,
    })),
    strongest,
    weakest,
    weekly,
    topicTable: perfRows.map((p) => ({
      topic: p.topic,
      subject: p.subject_name,
      attempts: p.attempts,
      avgScore: round1(p.avg_score) ?? 0,
      latestScore: round1(p.latest_score) ?? 0,
      bestScore: round1(p.best_score) ?? 0,
      trend: p.trend,
      level: p.knowledge_level,
      difficulty: p.difficulty_level,
      lastStudiedAt: p.last_studied_at,
    })),
    recommendations: await activeRecommendations(userId, 5),
    thresholds: {
      strong: ADAPTIVE_CONFIG.strongMin,
      proficient: ADAPTIVE_CONFIG.proficientMin,
      developing: ADAPTIVE_CONFIG.developingMin,
    },
    aiConfigured: isAiConfigured(),
  };
}

export async function getRoadmapData(
  userId: string,
  subjectSlug?: string
): Promise<RoadmapData> {
  const subjects = await subjectsForUser(userId);
  if (!subjects.length) throw new Error("No subjects available");

  const metas = subjects.map(toSubjectMeta);
  const subject = subjects.find((s) => s.slug === subjectSlug) ?? subjects[0];

  await ensureRoadmap(userId, [subject.slug]);

  const rows = await db
    .prepare(
      `SELECT r.id, r.topic, r.position, r.status,
         p.avg_score, p.latest_score, p.attempts, p.knowledge_level, p.trend,
         p.difficulty_level, p.last_studied_at
       FROM roadmap_items r
       LEFT JOIN topic_performance p
         ON p.user_id = r.user_id AND p.subject_id = r.subject_id AND p.topic = r.topic
       WHERE r.user_id = ? AND r.subject_id = ?
       ORDER BY r.position ASC`
    )
    .all<{
      id: string;
      topic: string;
      position: number;
      status: RoadmapStatus;
      avg_score: number | null;
      latest_score: number | null;
      attempts: number | null;
      knowledge_level: KnowledgeLevel | null;
      trend: Trend | null;
      difficulty_level: string | null;
      last_studied_at: string | null;
    }>(userId, subject.id);

  const completed = rows.filter((r) => r.status === "completed").length;
  const nextTopic = rows.find((r) => r.status !== "completed")?.topic ?? null;

  return {
    subjects: metas,
    subject: toSubjectMeta(subject),
    items: rows.map((r) => ({
      id: r.id,
      topic: r.topic,
      position: r.position,
      status: r.status,
      performance:
        r.attempts && r.attempts > 0
          ? {
              avgScore: round1(r.avg_score) ?? 0,
              latestScore: round1(r.latest_score) ?? 0,
              attempts: r.attempts,
              knowledgeLevel: r.knowledge_level ?? "foundational",
              trend: r.trend ?? "steady",
              difficulty: r.difficulty_level ?? "beginner",
              lastStudiedAt: r.last_studied_at,
            }
          : null,
    })),
    progress: {
      completed,
      total: rows.length,
      percent: rows.length ? Math.round((completed / rows.length) * 100) : 0,
    },
    nextTopic,
  };
}

export function knowledgeLabel(level: KnowledgeLevel): string {
  return KNOWLEDGE_LABELS[level];
}
