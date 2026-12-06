import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { enrolledSubjectsWithTopics } from "@/lib/user-subjects";
import { isWebResearchConfigured } from "@/lib/web/olostep";
import { conversationQuery } from "@/lib/tutor-queries";
import type { ConversationSummaryDto } from "@/lib/dto";
import { TutorWorkspace } from "@/components/tutor-workspace";
import { NoSubjectsNotice } from "@/components/no-subjects";
import { PageHeader } from "@/components/ui";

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

export default async function TutorPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string; topic?: string; style?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const sp = await searchParams;
  const subjects = await enrolledSubjectsWithTopics(user.id);
  if (!subjects.length) {
    return (
      <div className="animate-fade-up">
        <PageHeader
          eyebrow="AI Tutor"
          title="Your tutor follows My Subjects"
          subtitle="Add subjects you want to learn, then start a conversation with a tutor that knows your level."
        />
        <NoSubjectsNotice
          feature="AI tutor"
          description="The tutor only works within your My Subjects list. Add a subject — almost anything can be learned."
        />
      </div>
    );
  }
  const enrolledNames = new Set(subjects.map((s) => s.name));

  const rows = await db
    .prepare(
      `${conversationQuery()} WHERE c.user_id = ? ORDER BY c.updated_at DESC, c.rowid DESC LIMIT 40`
    )
    .all<ConversationRow>(user.id);

  const conversations: ConversationSummaryDto[] = rows
    .filter((row) => !row.subject || enrolledNames.has(row.subject))
    .map((row) => ({
    id: row.id,
    subject: row.subject,
    topic: row.topic,
    title: row.title,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    lastMessage: row.last_message,
    messageCount: row.message_count,
  }));

  const inputSubject = (sp.subject ?? "").trim();
  const matched =
    subjects.find((s) => s.slug === inputSubject || s.name === inputSubject) ?? null;
  const inputTopic = (sp.topic ?? "").trim();
  const matchedTopic =
    matched?.topics.find((t) => t.name === inputTopic)?.name ?? inputTopic;
  const style = ["simple", "example", "math", "code", "test"].includes(sp.style ?? "")
    ? (sp.style as string)
    : null;

  return (
    <TutorWorkspace
      subjects={subjects}
      initialConversations={conversations}
      initialSubject={matched?.name ?? subjects[0]?.name ?? ""}
      initialTopic={matched ? matchedTopic : ""}
      initialStyle={style}
      learnerName={user.name.split(" ")[0]}
      webConfigured={isWebResearchConfigured()}
    />
  );
}
