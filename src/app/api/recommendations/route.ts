import { NextResponse } from "next/server";
import { z } from "zod";
import { parseBody, requireApiUser, route } from "@/lib/api";
import { db } from "@/lib/db";

export const GET = route(async () => {
  const user = await requireApiUser();
  const rows = await db
    .prepare(
      `SELECT r.*, s.slug AS subject_slug, s.accent
       FROM recommendations r LEFT JOIN subjects s ON s.id = r.subject_id
       WHERE r.user_id = ? AND r.status = 'active'
       ORDER BY r.priority ASC, r.created_at DESC`
    )
    .all<{
      id: string;
      kind: string;
      title: string;
      description: string;
      link: string | null;
      topic: string | null;
      subject_id: string | null;
      subject_slug: string | null;
      accent: string | null;
      priority: number;
    }>(user.id);

  return NextResponse.json({
    recommendations: rows.map((r) => ({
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
    })),
  });
});

const patchSchema = z.object({
  id: z.string().min(1),
  action: z.enum(["done", "dismiss"]),
});

export const PATCH = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, patchSchema);
  const status = input.action === "done" ? "done" : "dismissed";
  const result = await db
    .prepare("UPDATE recommendations SET status = ? WHERE id = ? AND user_id = ?")
    .run(status, input.id, user.id);
  return NextResponse.json({ ok: true, updated: result.changes });
});
