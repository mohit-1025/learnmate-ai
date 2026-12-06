import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Compass,
  Flame,
  Lightbulb,
  LineChart,
  ListChecks,
  MessageSquareText,
  PlayCircle,
  Route,
  Sparkles,
  Target,
  TrendingUp,
  TriangleAlert,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getDashboardData } from "@/lib/analytics";
import {
  EmptyState,
  LevelBadge,
  PageHeader,
  ProgressBar,
  ScoreRing,
  StatCard,
  StatusBadge,
  SubjectIcon,
  TrendBadge,
} from "@/components/ui";
import { greeting, formatMinutes, formatRelative, scoreTone } from "@/lib/format";

const ACTIVITY_ICONS: Record<string, React.ReactNode> = {
  tutor: <MessageSquareText size={15} />,
  assessment: <ClipboardCheck size={15} />,
  quiz: <ListChecks size={15} />,
  lesson: <BookOpenCheck size={15} />,
  onboarding: <Sparkles size={15} />,
};

export default async function DashboardPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const data = await getDashboardData(user);
  const firstName = data.user.name.split(" ")[0];
  const { stats } = data;

  if (!data.subjects.length) {
    return (
      <div className="animate-fade-up">
        <PageHeader
          eyebrow="Dashboard"
          title={`${greeting()}, ${firstName}`}
          subtitle="Add a subject to My Subjects to unlock the tutor, assessments, quizzes, roadmap and analytics."
        />
        <EmptyState
          icon={<BookOpenCheck size={22} />}
          title="Your learning starts with a subject"
          description="Type any subject in My Subjects — AI prepares its topic list and content. Almost anything can be learned."
          action={
            <Link href="/subjects" className="btn-primary btn-sm">
              <Compass size={14} /> Add your first subject
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Dashboard"
        title={`${greeting()}, ${firstName}`}
        subtitle={
          data.hasActivity
            ? "Here is your learning snapshot and what to focus on next."
            : "Your personal learning journey starts here."
        }
        actions={
          <>
            <Link href="/tutor" className="btn-primary btn-sm">
              <MessageSquareText size={14} /> Ask the tutor
            </Link>
            <Link href="/assessments" className="btn-secondary btn-sm">
              <ClipboardCheck size={14} /> New assessment
            </Link>
          </>
        }
      />

      {!data.hasActivity ? (
        <div className="space-y-5">
          <section className="card relative overflow-hidden p-6 sm:p-8">
            <div className="soft-orb -right-16 -top-20 h-56 w-56 bg-violet-300/40" />
            <div className="relative max-w-2xl">
              <span className="chip mb-3">
                <Compass size={13} /> Welcome to LearnMate
              </span>
              <h2 className="font-display text-xl font-extrabold text-navy-900 sm:text-2xl">
                Calibrate your tutor in three quick steps
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-500">
                LearnMate adapts to you. Start with any of these — each one teaches the engine
                about your strengths and gaps, and your dashboard fills in automatically.
              </p>
            </div>
            <div className="relative mt-6 grid gap-3 md:grid-cols-3">
              {[
                {
                  icon: <MessageSquareText size={18} />,
                  title: "Ask your first question",
                  body: "Open the AI tutor and explore any topic in your subjects.",
                  href: `/tutor?subject=${encodeURIComponent(data.subjects[0]?.name ?? "")}`,
                  cta: "Open tutor",
                },
                {
                  icon: <ListChecks size={18} />,
                  title: "Take a calibration quiz",
                  body: "A short mixed quiz sets your starting difficulty per topic.",
                  href: "/quizzes",
                  cta: "Start quiz",
                },
                {
                  icon: <Route size={18} />,
                  title: "Review your roadmap",
                  body: "See every topic in order and mark your first lesson complete.",
                  href: `/roadmap?subject=${encodeURIComponent(data.subjects[0]?.slug ?? "")}`,
                  cta: "View roadmap",
                },
              ].map((step, index) => (
                <div
                  key={step.title}
                  className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-violet-200 hover:shadow-card"
                >
                  <div className="flex items-center gap-2 text-violet-600">
                    <span className="grid h-8 w-8 place-items-center rounded-lg bg-violet-50">
                      {step.icon}
                    </span>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                      Step {index + 1}
                    </span>
                  </div>
                  <p className="mt-3 text-sm font-bold text-navy-900">{step.title}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">{step.body}</p>
                  <Link
                    href={step.href}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700"
                  >
                    {step.cta} <ArrowRight size={13} />
                  </Link>
                </div>
              ))}
            </div>
          </section>

          <div className="grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
            <section className="card p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="section-title">Your subjects</h2>
                <Link href="/roadmap" className="text-xs font-semibold text-violet-600 hover:text-violet-700">
                  Open roadmap
                </Link>
              </div>
              <div className="space-y-3">
                {data.subjects.map((subject) => (
                  <Link
                    key={subject.slug}
                    href={`/roadmap?subject=${subject.slug}`}
                    className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/60 p-3 transition hover:border-violet-200 hover:bg-white"
                  >
                    <span
                      className="grid h-9 w-9 shrink-0 place-items-center rounded-lg"
                      style={{ backgroundColor: `${subject.accent}14`, color: subject.accent }}
                    >
                      <SubjectIcon name={subject.name} size={17} />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-navy-900">{subject.name}</span>
                      <span className="block text-[11px] text-slate-400">
                        {subject.totalTopics} topics in your path
                      </span>
                    </span>
                    <ArrowRight size={15} className="text-slate-300" />
                  </Link>
                ))}
              </div>
            </section>

            <section className="card p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="section-title">Recommended first lessons</h2>
              </div>
              <div className="space-y-2.5">
                {data.nextLessons.map((lesson) => (
                  <Link
                    key={`${lesson.subjectSlug}-${lesson.topic}`}
                    href={`/tutor?subject=${encodeURIComponent(lesson.subject)}&topic=${encodeURIComponent(lesson.topic)}`}
                    className="flex items-start gap-3 rounded-xl p-2 transition hover:bg-slate-50"
                  >
                    <PlayCircle size={17} className="mt-0.5 shrink-0 text-violet-500" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-navy-900">{lesson.topic}</span>
                      <span className="block text-[11px] text-slate-400">{lesson.subject}</span>
                    </span>
                  </Link>
                ))}
                {!data.nextLessons.length && (
                  <p className="text-sm text-slate-400">Pick a subject to get started.</p>
                )}
              </div>
            </section>
          </div>

          {data.recommendations.length > 0 && (
            <section className="card p-5">
              <h2 className="section-title mb-4">Personalized for you</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {data.recommendations.map((rec) => (
                  <Link
                    key={rec.id}
                    href={rec.link ?? "/dashboard"}
                    className="group rounded-xl border border-slate-200 p-4 transition hover:border-violet-200 hover:shadow-card"
                  >
                    <span className="badge bg-violet-50 text-violet-700">{rec.kind.replace("_", " ")}</span>
                    <p className="mt-2.5 text-sm font-bold text-navy-900">{rec.title}</p>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">{rec.description}</p>
                    <span className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-violet-600">
                      Start now <ArrowRight size={12} className="transition group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      ) : (
        <div className="space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              icon={<Clock size={18} />}
              label="Learning time"
              value={formatMinutes(stats.learningMinutes)}
              hint={`${stats.totalAssessments} assessments submitted`}
              accent="#7c3aed"
            />
            <StatCard
              icon={<BookOpenCheck size={18} />}
              label="Topics completed"
              value={`${stats.completedTopics}/${stats.totalTopics}`}
              hint={`${stats.inProgress} in progress · ${stats.needsPractice} need practice`}
              accent="#2563eb"
            />
            <StatCard
              icon={<Target size={18} />}
              label="Average score"
              value={
                stats.avgScore === null ? (
                  "—"
                ) : (
                  <span className={scoreTone(stats.avgScore)}>{stats.avgScore}%</span>
                )
              }
              hint={
                stats.totalQuizzes
                  ? `${stats.totalQuizzes} ${stats.totalQuizzes === 1 ? "quiz" : "quizzes"} taken`
                  : "No quizzes yet"
              }
              accent="#059669"
            />
            <StatCard
              icon={<Flame size={18} />}
              label="Learning streak"
              value={`${stats.streakDays} ${stats.streakDays === 1 ? "day" : "days"}`}
              hint={stats.streakDays > 0 ? "Keep the momentum going" : "Study today to start a streak"}
              accent="#f59e0b"
            />
          </div>

          <section className="card grid gap-5 p-5 sm:p-6 lg:grid-cols-[1.2fr_0.8fr]">
            <div className="flex flex-col justify-center">
              <span className="chip mb-2 w-fit">
                <TrendingUp size={13} /> Overall progress
              </span>
              <h2 className="font-display text-lg font-extrabold text-navy-900">
                {data.continueLearning ? "Continue with your learning journey" : "You're all caught up"}
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                {data.continueLearning
                  ? "Across all your subjects — pick up wherever you left off."
                  : "Everything is up to date — review your roadmap for what's next."}
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                {data.continueLearning ? (
                  <Link href={data.continueLearning.link} className="btn-primary btn-sm">
                    <PlayCircle size={14} /> Continue learning
                  </Link>
                ) : (
                  <Link
                    href={
                      data.nextLessons[0]
                        ? `/tutor?subject=${encodeURIComponent(data.nextLessons[0].subject)}&topic=${encodeURIComponent(data.nextLessons[0].topic)}`
                        : "/roadmap"
                    }
                    className="btn-primary btn-sm"
                  >
                    <PlayCircle size={14} /> Start next lesson
                  </Link>
                )}
                <Link href="/roadmap" className="btn-secondary btn-sm">
                  <Route size={14} /> View roadmap
                </Link>
              </div>
              <div className="mt-5">
                <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
                  <span>
                    {stats.completedTopics} of {stats.totalTopics} topics completed
                  </span>
                  <span className="font-semibold text-navy-900">{stats.overallProgress}%</span>
                </div>
                <ProgressBar value={stats.overallProgress} height={9} />
              </div>
            </div>
            <div className="flex items-center justify-center rounded-xl bg-gradient-to-br from-slate-50 to-violet-50/60 p-4">
              <div className="flex items-center gap-5">
                <ScoreRing
                  value={stats.avgScore ?? 0}
                  size={104}
                  stroke={9}
                  label={stats.avgScore === null ? "no scores" : "avg score"}
                />
                <div className="space-y-2 text-xs text-slate-500">
                  <p className="flex items-center gap-1.5">
                    <CheckCircle2 size={13} className="text-emerald-500" />
                    {stats.completedTopics} topics mastered
                  </p>
                  <p className="flex items-center gap-1.5">
                    <ClipboardCheck size={13} className="text-blue-500" />
                    {stats.totalAssessments} assessments
                  </p>
                  <p className="flex items-center gap-1.5">
                    <Lightbulb size={13} className="text-amber-500" />
                    {stats.needsPractice} topics to revisit
                  </p>
                </div>
              </div>
            </div>
          </section>

          <div className="grid items-start gap-5 lg:grid-cols-[1.1fr_0.9fr]">
            <section className="card p-5">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="section-title">Subject performance</h2>
                <Link href="/analytics" className="text-xs font-semibold text-violet-600 hover:text-violet-700">
                  Full analytics
                </Link>
              </div>
              {data.subjectPerformance.length ? (
                <div className="space-y-4">
                  {data.subjectPerformance.map((row) => (
                    <div key={row.subject}>
                      <div className="mb-1 flex items-center justify-between text-xs">
                        <span className="flex items-center gap-1.5 font-semibold text-navy-900">
                          <SubjectIcon name={row.subject} size={13} />
                          {row.subject}
                        </span>
                        <span className="text-slate-500">
                          <span className="font-bold text-navy-900">{row.avgScore}%</span> ·{" "}
                          {row.attempts} attempts
                        </span>
                      </div>
                      <ProgressBar value={row.avgScore} color={row.accent} height={7} />
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                  Complete an assessment to see how you perform across subjects.
                </p>
              )}
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">
                  Recent activity
                </h3>
                <ul className="space-y-2.5">
                  {data.recentActivities.map((activity) => (
                    <li key={activity.id} className="flex items-start gap-2.5">
                      <span className="mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-500">
                        {ACTIVITY_ICONS[activity.kind] ?? <BookOpenCheck size={14} />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[13px] font-medium text-navy-900">{activity.title}</p>
                        <p className="text-[11px] text-slate-400">
                          {activity.subject ? `${activity.subject} · ` : ""}
                          {formatRelative(activity.createdAt)}
                        </p>
                      </div>
                    </li>
                  ))}
                  {!data.recentActivities.length && (
                    <li className="text-sm text-slate-400">No activity yet.</li>
                  )}
                </ul>
              </div>
            </section>

            <div className="space-y-5">
              <section className="card p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="section-title">Weak topics</h2>
                  <Link href="/analytics" className="text-xs font-semibold text-violet-600 hover:text-violet-700">
                    All
                  </Link>
                </div>
                {data.weakTopics.length ? (
                  <ul className="space-y-2.5">
                    {data.weakTopics.map((topic) => (
                      <li
                        key={`${topic.subject}-${topic.topic}`}
                        className="rounded-xl border border-slate-100 p-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="truncate text-[13px] font-semibold text-navy-900">{topic.topic}</p>
                            <p className="text-[11px] text-slate-400">{topic.subject}</p>
                          </div>
                          <span className={`text-sm font-bold ${scoreTone(topic.avgScore)}`}>
                            {topic.avgScore}%
                          </span>
                        </div>
                        <div className="mt-2 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <LevelBadge level={topic.level} />
                            <TrendBadge trend={topic.trend} />
                          </span>
                          <Link
                            href={`/tutor?subject=${encodeURIComponent(topic.subject)}&topic=${encodeURIComponent(topic.topic)}&style=simple`}
                            className="text-[11px] font-semibold text-violet-600 hover:text-violet-700"
                          >
                            Review
                          </Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex items-start gap-2 rounded-lg bg-emerald-50/60 p-3 text-xs text-emerald-700">
                    <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
                    No weak topics right now — scores are at or above {data.thresholds.proficient}%.
                  </div>
                )}
              </section>

              <section className="card p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="section-title">Recommended next</h2>
                  <Sparkles size={15} className="text-violet-400" />
                </div>
                <div className="space-y-2.5">
                  {data.recommendations.map((rec) => (
                    <Link
                      key={rec.id}
                      href={rec.link ?? "/dashboard"}
                      className="block rounded-xl border border-slate-100 p-3 transition hover:border-violet-200 hover:bg-violet-50/30"
                    >
                      <p className="text-[13px] font-semibold text-navy-900">{rec.title}</p>
                      <p className="mt-0.5 line-clamp-2 text-[11px] leading-relaxed text-slate-500">
                        {rec.description}
                      </p>
                    </Link>
                  ))}
                  {!data.recommendations.length && (
                    <p className="text-sm text-slate-400">Keep learning to unlock recommendations.</p>
                  )}
                </div>
              </section>
            </div>
          </div>

          <section className="grid gap-3 sm:grid-cols-3">
            <Link href="/assessments" className="card card-hover flex items-center gap-3 p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-600">
                <ClipboardCheck size={18} />
              </span>
              <span>
                <span className="block text-sm font-bold text-navy-900">Start an assessment</span>
                <span className="block text-[11px] text-slate-400">Mixed topics, adaptive feedback</span>
              </span>
            </Link>
            <Link href="/quizzes" className="card card-hover flex items-center gap-3 p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-blue-50 text-blue-600">
                <ListChecks size={18} />
              </span>
              <span>
                <span className="block text-sm font-bold text-navy-900">Practice with a quiz</span>
                <span className="block text-[11px] text-slate-400">Difficulty tuned to your history</span>
              </span>
            </Link>
            <Link href="/analytics" className="card card-hover flex items-center gap-3 p-4">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-50 text-emerald-600">
                <LineChart size={18} />
              </span>
              <span>
                <span className="block text-sm font-bold text-navy-900">Review analytics</span>
                <span className="block text-[11px] text-slate-400">Trends, strengths and gaps</span>
              </span>
            </Link>
          </section>
        </div>
      )}

      {data.hasActivity && data.nextLessons.length > 0 && (
        <section className="card mt-5 p-5">
          <h2 className="section-title mb-3">Up next in your roadmap</h2>
          <div className="grid gap-2 sm:grid-cols-3">
            {data.nextLessons.map((lesson) => (
              <Link
                key={`${lesson.subjectSlug}-${lesson.topic}`}
                href={`/tutor?subject=${encodeURIComponent(lesson.subject)}&topic=${encodeURIComponent(lesson.topic)}`}
                className="flex items-center gap-2.5 rounded-xl border border-slate-100 p-3 transition hover:border-violet-200 hover:bg-slate-50/60"
              >
                <Route size={15} className="shrink-0 text-violet-500" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-navy-900">
                    {lesson.topic}
                  </span>
                  <span className="block text-[11px] text-slate-400">{lesson.subject}</span>
                </span>
                <StatusBadge status={lesson.status} />
              </Link>
            ))}
          </div>
        </section>
      )}

      {!data.hasActivity && (
        <p className="mt-5 flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
          <TriangleAlert size={12} />
          Statistics appear only after your first real study activity — nothing is simulated.
        </p>
      )}
    </div>
  );
}
