import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { enrolledSubjectsWithTopics } from "@/lib/user-subjects";
import { listAssessments } from "@/lib/assessment-service";
import { ADAPTIVE_CONFIG } from "@/lib/adaptive";
import { AssessmentWorkspace } from "@/components/assessment-workspace";
import { NoSubjectsNotice } from "@/components/no-subjects";
import { PageHeader } from "@/components/ui";

export default async function AssessmentsPage({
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
          eyebrow="Assessments"
          title="Assessments follow My Subjects"
          subtitle="Add subjects you want to learn, then generate graded assessments for them."
        />
        <NoSubjectsNotice feature="assessment generator" />
      </div>
    );
  }

  const enrolledNames = new Set(subjects.map((s) => s.name));
  const history = (await listAssessments(user.id, "assessment")).filter((a) =>
    enrolledNames.has(a.subject)
  );

  const inputSubject = (sp.subject ?? "").trim();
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
      mode="assessment"
      subjects={subjects}
      initialHistory={history}
      recommendedDifficulty="intermediate"
      suggestedTopic="Mixed topics"
      initial={{
        subjectSlug: matched?.slug,
        topic: (sp.topic ?? "").trim() || undefined,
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
