import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseBody, requireApiUser, route } from "@/lib/api";
import { db } from "@/lib/db";
import { getRoadmapData } from "@/lib/analytics";
import { isEnrolledSubject } from "@/lib/user-subjects";
import { newId } from "@/lib/types";

export const GET = route(async (req: NextRequest) => {
  const user = await requireApiUser();
  const subject = req.nextUrl.searchParams.get("subject") ?? undefined;
  try {
    return NextResponse.json(getRoadmapData(user.id, subject ?? undefined));
  } catch {
    throw new ApiError(400, "Add a subject in My Subjects to build a roadmap.");
  }
});

const patchSchema = z.object({
  subject: z.string().trim().min(1),
  topic: z.string().trim().min(1),
  action: z.enum(["start", "complete", "reopen"]),
});

export const PATCH = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, patchSchema);

  const subject = db
    .prepare("SELECT id, name FROM subjects WHERE slug = ? OR id = ? OR name = ?")
    .get(input.subject, input.subject, input.subject) as
    | { id: string; name: string }
    | undefined;
  if (!subject) throw new ApiError(404, "Subject not found.");
  if (!isEnrolledSubject(user.id, subject.id)) {
    throw new ApiError(403, "This subject is not in your My Subjects list.");
  }

  const item = db
    .prepare(
      "SELECT id, status FROM roadmap_items WHERE user_id = ? AND subject_id = ? AND topic = ?"
    )
    .get(user.id, subject.id, input.topic) as { id: string; status: string } | undefined;
  if (!item) throw new ApiError(404, "Roadmap topic not found.");

  let status = item.status;
  if (input.action === "complete") status = "completed";
  else if (input.action === "reopen") status = "in_progress";
  else if (input.action === "start" && item.status !== "completed") status = "in_progress";

  db.prepare(
    "UPDATE roadmap_items SET status = ?, updated_at = datetime('now') WHERE id = ?"
  ).run(status, item.id);

  if (input.action === "start" || input.action === "complete") {
    db.prepare(
      `INSERT INTO activities (id, user_id, kind, title, detail, topic, subject, duration_min)
       VALUES (?, ?, 'lesson', ?, ?, ?, ?, ?)`
    ).run(
      newId(),
      user.id,
      `${input.action === "start" ? "Studied" : "Completed"} topic: ${input.topic}`,
      `${subject.name} roadmap`,
      input.topic,
      subject.name,
      input.action === "start" ? 2 : 3
    );
  }

  return NextResponse.json({ ok: true, status });
});
