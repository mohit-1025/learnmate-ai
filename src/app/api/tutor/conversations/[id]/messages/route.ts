import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseBody, requireApiUser, route, truncate } from "@/lib/api";
import { db } from "@/lib/db";
import { getProfile } from "@/lib/auth";
import { generateTutorReply } from "@/lib/ai/tutor";
import { newId } from "@/lib/types";
import type { TutorMessageDto } from "@/lib/dto";

const schema = z.object({
  content: z.string().trim().max(4000).optional().default(""),
  style: z.enum(["default", "simple", "example", "math", "code", "test"]).default("default"),
});

type ConversationRow = {
  id: string;
  subject: string;
  topic: string;
  title: string;
};

export const POST = route(
  async (req, ctx: { params: Promise<{ id: string }> }) => {
    const user = await requireApiUser();
    const { id } = await ctx.params;
    const conversation = await db
      .prepare(
        "SELECT id, subject, topic, title FROM tutor_conversations WHERE id = ? AND user_id = ?"
      )
      .get<ConversationRow>(id, user.id);
    if (!conversation) throw new ApiError(404, "Conversation not found.");

    const input = await parseBody(req, schema);

    const priorRows = await db
      .prepare(
        "SELECT role, content FROM tutor_messages WHERE conversation_id = ? ORDER BY rowid ASC"
      )
      .all<{ role: string; content: string }>(id);

    let content = input.content.trim();
    if (!content) {
      if (input.style === "test") {
        content = `Test my understanding of ${conversation.topic || conversation.subject || "this topic"}.`;
      } else {
        const lastUser = [...priorRows].reverse().find((m) => m.role === "user");
        content = lastUser
          ? lastUser.content
          : `Teach me about ${conversation.topic || conversation.subject || "this subject"}.`;
      }
    }

    const userMessageId = newId();
    await db.prepare(
      "INSERT INTO tutor_messages (id, conversation_id, role, content, style) VALUES (?, ?, 'user', ?, ?)"
    ).run(userMessageId, id, content, input.style);

    const perf = await db
      .prepare(
        "SELECT topic, avg_score FROM topic_performance WHERE user_id = ? AND attempts > 0 ORDER BY avg_score ASC"
      )
      .all<{ topic: string; avg_score: number }>(user.id);

    const reply = await generateTutorReply({
      question: content,
      subject: conversation.subject,
      topic: conversation.topic,
      style: input.style,
      profile: await getProfile(user.id),
      weakTopics: perf.filter((p) => p.avg_score < 65).slice(0, 5).map((p) => ({
        topic: p.topic,
        avg: p.avg_score,
      })),
      strongTopics: perf.filter((p) => p.avg_score >= 85).slice(0, 5).map((p) => ({
        topic: p.topic,
        avg: p.avg_score,
      })),
      history: priorRows.map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.content,
      })),
    });

    const assistantMessageId = newId();
    await db.prepare(
      "INSERT INTO tutor_messages (id, conversation_id, role, content, style, source) VALUES (?, ?, 'assistant', ?, ?, ?)"
    ).run(assistantMessageId, id, reply.content, input.style, reply.source);

    let title = conversation.title;
    if (priorRows.length === 0 && /^new conversation$/i.test(conversation.title)) {
      title = truncate(content, 64);
    }
    await db.prepare(
      "UPDATE tutor_conversations SET title = ?, updated_at = datetime('now') WHERE id = ?"
    ).run(title, id);

    await db.prepare(
      `INSERT INTO activities (id, user_id, kind, title, detail, topic, subject, duration_min)
       VALUES (?, ?, 'tutor', ?, ?, ?, ?, ?)`
    ).run(
      newId(),
      user.id,
      `Tutor session: ${conversation.topic || conversation.subject || "General"}`,
      truncate(content, 140),
      conversation.topic || null,
      conversation.subject || null,
      2
    );

    const userRow = (
      await db
        .prepare("SELECT * FROM tutor_messages WHERE id = ?")
        .get<{
          id: string;
          role: string;
          content: string;
          style: string | null;
          source: string | null;
          created_at: string;
        }>(userMessageId)
    )!;
    const assistantRow = (
      await db
        .prepare("SELECT * FROM tutor_messages WHERE id = ?")
        .get<{
          id: string;
          role: string;
          content: string;
          style: string | null;
          source: string | null;
          created_at: string;
        }>(assistantMessageId)
    )!;

    const toDto = (row: typeof userRow): TutorMessageDto => ({
      id: row.id,
      role: row.role === "assistant" ? "assistant" : "user",
      content: row.content,
      style: row.style,
      source: row.source,
      createdAt: row.created_at,
    });

    return NextResponse.json({
      userMessage: toDto(userRow),
      message: toDto(assistantRow),
      source: reply.source,
      title,
    });
  }
);
