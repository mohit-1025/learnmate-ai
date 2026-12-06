import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { enrolledSubjectsWithTopics } from "@/lib/user-subjects";
import { listAssessments } from "@/lib/assessment-service";
import { ADAPTIVE_CONFIG } from "@/lib/adaptive";
import { AssessmentWorkspace } from "@/components/assessment-workspace";
import { NoSubjectsNotice } from "@/components/no-subjects";
import { PageHeader } from "@/components/ui";
import type { Difficulty } from "@/lib/types";

export default async function QuizzesPage({
  searchParams,
}: {
  searchParams: Promise<{
    subject?: string;
    topic?: string;
    difficulty?: string;
    count?: string;
    format?: string;
  }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const sp = await searchParams;

  const subjects = await enrolledSubjectsWithTopics(user.id);
  if (!subjects.length) {
    return (
      <div className="animate-fade-up">
        <PageHeader
          eyebrow="Quizzes"
          title="Quizzes follow My Subjects"
          subtitle="Add subjects you want to learn, then practice with generated quizzes."
        />
        <NoSubjectsNotice feature="quiz generator" />
      </div>
    );
  }

  const enrolledNames = new Set(subjects.map((s) => s.name));
  const history = (await listAssessments(user.id, "quiz")).filter((a) =>
    enrolledNames.has(a.subject)
  );

  const avgQuiz = (await db
    .prepare(
      `SELECT AVG(score) AS avg FROM assessments
       WHERE user_id = ? AND status = 'completed' AND kind = 'quiz'
         AND subject_id IN (SELECT subject_id FROM user_subjects WHERE user_id = ?)`
    )
    .get<{ avg: number | null }>(user.id, user.id))!;

  let recommendedDifficulty: Difficulty = "intermediate";
  if (avgQuiz.avg !== null && avgQuiz.avg !== undefined) {
    recommendedDifficulty =
      avgQuiz.avg >= ADAPTIVE_CONFIG.strongMin
        ? "advanced"
        : avgQuiz.avg >= ADAPTIVE_CONFIG.proficientMin
          ? "intermediate"
          : "beginner";
  } else if (user.profile?.knowledgeLevel === "advanced") {
    recommendedDifficulty = "advanced";
  } else if (user.profile?.knowledgeLevel === "beginner") {
    recommendedDifficulty = "beginner";
  }

  const weakest = await db
    .prepare(
      `SELECT topic, subject_name FROM topic_performance
       WHERE user_id = ? AND attempts > 0 AND avg_score < ?
         AND subject_id IN (SELECT subject_id FROM user_subjects WHERE user_id = ?)
       ORDER BY avg_score ASC LIMIT 1`
    )
    .get<{ topic: string; subject_name: string }>(
      user.id,
      ADAPTIVE_CONFIG.proficientMin,
      user.id
    );

  const inputSubject = (sp.subject ?? weakest?.subject_name ?? "").trim();
  const matched =
    subjects.find((s) => s.slug === inputSubject || s.name === inputSubject) ?? null;
  const count = Number(sp.count);
  const difficulty = ["beginner", "intermediate", "advanced"].includes(sp.difficulty ?? "")
    ? sp.difficulty
    : undefined;
  const format = ["mixed", "mcq", "truefalse", "short"].includes(sp.format ?? "")
    ? sp.format
    : undefined;

  return (
    <AssessmentWorkspace
      mode="quiz"
      subjects={subjects}
      initialHistory={history}
      recommendedDifficulty={recommendedDifficulty}
      suggestedTopic={weakest?.topic ?? "Mixed topics"}
      initial={{
        subjectSlug: (matched ?? subjects[0])?.slug,
        topic: (sp.topic ?? "").trim() || (weakest?.topic ?? "Mixed topics"),
        difficulty,
        count: Number.isInteger(count) && count >= 3 && count <= 15 ? count : undefined,
        format,
      }}
      thresholds={{
        strong: ADAPTIVE_CONFIG.strongMin,
        proficient: ADAPTIVE_CONFIG.proficientMin,
        developing: ADAPTIVE_CONFIG.developingMin,
      }}
    />
  );
}
