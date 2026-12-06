import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, ClipboardCheck, ListChecks } from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getRoadmapData } from "@/lib/analytics";
import { listUserSubjectSummaries } from "@/lib/user-subjects";
import { getSubject } from "@/lib/db";
import { RoadmapView } from "@/components/roadmap-view";
import { SubjectBars } from "@/components/subject-bars";
import { NoSubjectsNotice } from "@/components/no-subjects";
import { PageHeader } from "@/components/ui";

export default async function RoadmapPage({
  searchParams,
}: {
  searchParams: Promise<{ subject?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const sp = await searchParams;

  const summaries = await listUserSubjectSummaries(user.id);
  if (!summaries.length) {
    return (
      <div className="animate-fade-up">
        <PageHeader
          eyebrow="Roadmap"
          title="Roadmaps follow My Subjects"
          subtitle="Add subjects you want to learn and each one gets an AI-prepared, adaptive roadmap."
        />
        <NoSubjectsNotice feature="roadmap" />
      </div>
    );
  }

  const selected = sp.subject
    ? summaries.find((s) => s.subject.slug === sp.subject)
    : undefined;

  const data = selected ? await getRoadmapData(user.id, selected.subject.slug) : null;
  const full = data ? await getSubject(data.subject.slug) : null;
  const descriptions: Record<string, string> = {};
  for (const topic of full?.topics ?? []) descriptions[topic.name] = topic.description;

  return (
    <div className="animate-fade-up">
      {data ? (
        <>
          <Link
            href="/roadmap"
            className="mb-4 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-violet-700"
          >
            <ArrowLeft size={13} /> Back to subjects
          </Link>
          <RoadmapView data={data} descriptions={descriptions} />
          <div className="mt-5 flex flex-wrap items-center gap-2 text-xs text-slate-400">
            <span>Want to move faster?</span>
            <Link
              href={`/quizzes?subject=${data.subject.slug}`}
              className="font-semibold text-violet-600 hover:text-violet-700"
            >
              <ListChecks size={12} className="mr-1 inline" /> Generate a quiz
            </Link>
            <span>·</span>
            <Link
              href={`/assessments?subject=${data.subject.slug}`}
              className="font-semibold text-violet-600 hover:text-violet-700"
            >
              <ClipboardCheck size={12} className="mr-1 inline" /> Take an assessment
            </Link>
          </div>
        </>
      ) : (
        <section className="mb-5">
          <p className="mb-2 text-[11px] font-bold uppercase tracking-widest text-slate-400">
            Your subjects — click one for its full roadmap
          </p>
          <SubjectBars
            items={summaries.map((s) => ({
              slug: s.subject.slug,
              name: s.subject.name,
              icon: s.subject.icon,
              accent: s.subject.accent,
              percent: s.percent,
              completed: s.completed,
              total: s.totalTopics,
              avgScore: s.avgScore,
              attempts: s.attempts,
            }))}
            hrefBase="/roadmap"
          />
        </section>
      )}
    </div>
  );
}
