import { NextResponse } from "next/server";
import { ApiError, requireApiUser, route } from "@/lib/api";
import { db } from "@/lib/db";
import { conversationQuery } from "@/lib/tutor-queries";
import type { ConversationSummaryDto, TutorMessageDto } from "@/lib/dto";

type ConversationRow = {
  id: string;
  subject: string;
  topic: string;
  title: string;
  created_at: string;
  updated_at: string;
  last_message: string | null;
  message_count: number;
  user_id: string;
};

type MessageRow = {
  id: string;
  role: string;
  content: string;
  style: string | null;
  source: string | null;
  created_at: string;
};

export const GET = route(
  async (_req, ctx: { params: Promise<{ id: string }> }) => {
    const user = await requireApiUser();
    const { id } = await ctx.params;

    const row = await db
      .prepare(`${conversationQuery()} WHERE c.id = ? AND c.user_id = ?`)
      .get<ConversationRow>(id, user.id);
    if (!row) throw new ApiError(404, "Conversation not found.");

    const messages = await db
      .prepare(
        "SELECT id, role, content, style, source, created_at FROM tutor_messages WHERE conversation_id = ? ORDER BY rowid ASC"
      )
      .all<MessageRow>(id);

    const conversation: ConversationSummaryDto = {
      id: row.id,
      subject: row.subject,
      topic: row.topic,
      title: row.title,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
      lastMessage: row.last_message,
      messageCount: row.message_count,
    };

    const mapped: TutorMessageDto[] = messages.map((m) => ({
      id: m.id,
      role: m.role === "assistant" ? "assistant" : "user",
      content: m.content,
      style: m.style,
      source: m.source,
      createdAt: m.created_at,
    }));

    return NextResponse.json({ conversation, messages: mapped });
  }
);

export const DELETE = route(
  async (_req, ctx: { params: Promise<{ id: string }> }) => {
    const user = await requireApiUser();
    const { id } = await ctx.params;
    const result = await db
      .prepare("DELETE FROM tutor_conversations WHERE id = ? AND user_id = ?")
      .run(id, user.id);
    if (!result.changes) throw new ApiError(404, "Conversation not found.");
    return NextResponse.json({ ok: true });
  }
);
