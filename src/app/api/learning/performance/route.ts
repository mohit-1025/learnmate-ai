import { NextRequest, NextResponse } from "next/server";
import { requireApiUser, route } from "@/lib/api";
import { db } from "@/lib/db";

type PerfRow = {
  topic: string;
  subject_name: string;
  attempts: number;
  avg_score: number;
  latest_score: number;
  best_score: number;
  knowledge_level: string;
  difficulty_level: string;
  trend: string;
  last_studied_at: string | null;
};

export const GET = route(async (req: NextRequest) => {
  const user = await requireApiUser();
  const subject = req.nextUrl.searchParams.get("subject");
  const topic = req.nextUrl.searchParams.get("topic");

  let rows: PerfRow[];
  if (subject && topic) {
    rows = await db
      .prepare(
        `SELECT * FROM topic_performance
         WHERE user_id = ? AND subject_name = ? AND topic = ?
         ORDER BY avg_score ASC`
      )
      .all<PerfRow>(user.id, subject, topic);
  } else if (subject) {
    rows = await db
      .prepare(
        "SELECT * FROM topic_performance WHERE user_id = ? AND subject_name = ? ORDER BY avg_score ASC"
      )
      .all<PerfRow>(user.id, subject);
  } else {
    rows = await db
      .prepare(
        "SELECT * FROM topic_performance WHERE user_id = ? ORDER BY avg_score ASC"
      )
      .all<PerfRow>(user.id);
  }

  const target = topic ? rows.find((r) => r.topic === topic) ?? null : null;
  const suggestedDifficulty = target?.difficulty_level ?? "beginner";

  return NextResponse.json({
    topics: rows.map((r) => ({
      topic: r.topic,
      subject: r.subject_name,
      attempts: r.attempts,
      avgScore: Math.round(r.avg_score * 10) / 10,
      latestScore: Math.round(r.latest_score * 10) / 10,
      bestScore: Math.round(r.best_score * 10) / 10,
      knowledgeLevel: r.knowledge_level,
      difficulty: r.difficulty_level,
      trend: r.trend,
      lastStudiedAt: r.last_studied_at,
    })),
    suggestedDifficulty,
    target: target
      ? {
          topic: target.topic,
          attempts: target.attempts,
          avgScore: Math.round(target.avg_score * 10) / 10,
          latestScore: Math.round(target.latest_score * 10) / 10,
          knowledgeLevel: target.knowledge_level,
          difficulty: target.difficulty_level,
          trend: target.trend,
        }
      : null,
  });
});
