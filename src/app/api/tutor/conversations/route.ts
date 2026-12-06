import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseBody, requireApiUser, route } from "@/lib/api";
import { db } from "@/lib/db";
import { newId } from "@/lib/types";
import { conversationQuery } from "@/lib/tutor-queries";
import { resolveSubjectContext } from "@/lib/subject-registry";
import { getEnrolledSubject } from "@/lib/user-subjects";
import { ensureRoadmap, seedSubjectRecommendation } from "@/lib/adaptive";
import type { ConversationSummaryDto } from "@/lib/dto";

type ConversationRow = {
  id: string;
  subject: string;
  topic: string;
  title: string;
  created_at: string;
  updated_at: string;
  last_message: string | null;
  message_count: number;
};

function toSummary(row: ConversationRow): ConversationSummaryDto {
  return {
    id: row.id,
    subject: row.subject,
    topic: row.topic,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastMessage: row.last_message,
    messageCount: row.message_count,
  };
}

export const GET = route(async () => {
  const user = await requireApiUser();
  const rows = await db
    .prepare(
      `${conversationQuery()} WHERE c.user_id = ? ORDER BY c.updated_at DESC, c.rowid DESC LIMIT 40`
    )
    .all<ConversationRow>(user.id);
  return NextResponse.json({ conversations: rows.map(toSummary) });
});

const createSchema = z.object({
  subject: z.string().trim().max(80).default(""),
  topic: z.string().trim().max(120).default(""),
  title: z.string().trim().max(120).optional(),
});

export const POST = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, createSchema);

  if (input.subject.trim()) {
    const enrolled = await getEnrolledSubject(user.id, input.subject);
    if (!enrolled) {
      throw new ApiError(403, "Add this subject to My Subjects before using the tutor.");
    }
    try {
      const ctx = await resolveSubjectContext(enrolled.name, input.topic);
      if (ctx.createdSubject || ctx.createdTopic) {
        await ensureRoadmap(user.id, [ctx.subject.slug]);
        await seedSubjectRecommendation(user.id, ctx.subject.slug);
      }
    } catch (err) {
      console.warn(
        "[tutor] subject catalog sync skipped:",
        err instanceof Error ? err.message : err
      );
    }
  }

  const id = newId();
  const title =
    input.title ||
    (input.topic ? input.topic : input.subject ? `${input.subject} tutor` : "New conversation");

  await db.prepare(
    `INSERT INTO tutor_conversations (id, user_id, subject, topic, title)
     VALUES (?, ?, ?, ?, ?)`
  ).run(id, user.id, input.subject, input.topic, title);

  const row = await db
    .prepare(`${conversationQuery()} WHERE c.id = ? AND c.user_id = ?`)
    .get<ConversationRow>(id, user.id);
  if (!row) throw new ApiError(500, "Conversation could not be created.");

  return NextResponse.json({ conversation: toSummary(row) }, { status: 201 });
});
