import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BookOpenCheck,
  ClipboardCheck,
  Clock3,
  LineChart,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import { getCurrentUser } from "@/lib/auth";
import { getAnalyticsData } from "@/lib/analytics";
import {
  EmptyState,
  LevelBadge,
  PageHeader,
  ProgressBar,
  ScoreRing,
  StatCard,
  SubjectIcon,
  TrendBadge,
} from "@/components/ui";
import { TopicTable } from "@/components/topic-table";
import { formatMinutes, formatShortDate, scoreTone } from "@/lib/format";
import type { AnalyticsData } from "@/lib/dto";

function ScoreTrend({ history }: { history: AnalyticsData["history"] }) {
  const points = [...history].reverse();
  if (!points.length) return null;

  const W = 680;
  const H = 240;
  const padL = 34;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const x = (i: number) =>
    padL + (points.length === 1 ? innerW / 2 : (i / (points.length - 1)) * innerW);
  const y = (score: number) => padT + (1 - score / 100) * innerH;
  const line = points
    .map((p, i) => `${i === 0 ? "M" : "L"}${x(i).toFixed(1)},${y(p.score).toFixed(1)}`)
    .join(" ");
  const area = `${line} L${x(points.length - 1).toFixed(1)},${(padT + innerH).toFixed(1)} L${x(0).toFixed(1)},${(padT + innerH).toFixed(1)} Z`;
  const labelIndexes =
    points.length <= 6
      ? points.map((_, i) => i)
      : [0, Math.floor((points.length - 1) / 2), points.length - 1];

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Assessment scores over time">
      <defs>
        <linearGradient id="scoreArea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#7c3aed" stopOpacity="0" />
        </linearGradient>
      </defs>
      {[0, 25, 50, 75, 100].map((tick) => (
        <g key={tick}>
          <line
            x1={padL}
            x2={W - padR}
            y1={y(tick)}
            y2={y(tick)}
            stroke="var(--chart-grid)"
            strokeDasharray={tick === 0 ? undefined : "3 4"}
          />
          <text x={padL - 8} y={y(tick) + 3} textAnchor="end" fontSize="9" fill="var(--chart-label)">
            {tick}
          </text>
        </g>
      ))}
      <path d={area} fill="url(#scoreArea)" />
      <path d={line} fill="none" stroke="#7c3aed" strokeWidth="2.4" strokeLinejoin="round" strokeLinecap="round" />
      {points.map((p, i) => (
        <g key={p.id}>
          <circle
            cx={x(i)}
            cy={y(p.score)}
            r={i === points.length - 1 ? 4.5 : 3.5}
            fill={i === points.length - 1 ? "#7c3aed" : "var(--chart-point)"}
            stroke="#7c3aed"
            strokeWidth="2"
          >
            <title>{`${p.topic} — ${p.score}% (${p.kind})`}</title>
          </circle>
          {labelIndexes.includes(i) && (
            <text
              x={x(i)}
              y={H - 10}
              textAnchor={i === 0 ? "start" : i === points.length - 1 ? "end" : "middle"}
              fontSize="9"
              fill="var(--chart-label)"
            >
              {formatShortDate(p.date)}
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}

function WeeklyBars({ weekly }: { weekly: AnalyticsData["weekly"] }) {
  const max = Math.max(1, ...weekly.map((d) => d.minutes));
  return (
    <div className="flex h-40 items-stretch gap-2">
      {weekly.map((day) => {
        const height = Math.max(4, Math.round((day.minutes / max) * 100));
        const today = day.date === new Date().toISOString().slice(0, 10);
        return (
          <div key={day.date} className="group flex flex-1 flex-col items-center gap-1.5">
            <span className="text-[10px] font-semibold text-slate-400 opacity-0 transition group-hover:opacity-100">
              {day.minutes}m
            </span>
            <div className="flex w-full flex-1 items-end">
              <div
                className={`w-full rounded-t-md transition-all ${
                  today ? "bg-violet-600" : "bg-violet-200 group-hover:bg-violet-400"
                }`}
                style={{ height: `${height}%` }}
                title={`${day.label}: ${day.minutes} minutes`}
              />
            </div>
            <span className={`text-[10px] ${today ? "font-bold text-violet-700" : "text-slate-400"}`}>
              {day.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function ConceptList({ items, empty }: { items: AnalyticsData["strongest"]; empty: string }) {
  if (!items.length) {
    return <p className="text-xs text-slate-400">{empty}</p>;
  }
  return (
    <div className="space-y-2">
      {items.map((item) => (
        <Link
          key={`${item.subject}-${item.topic}`}
          href={`/tutor?subject=${encodeURIComponent(item.subject)}&topic=${encodeURIComponent(item.topic)}`}
          className="flex items-center justify-between gap-2 rounded-xl border border-slate-100 p-2.5 transition hover:border-violet-200 hover:bg-slate-50/60"
        >
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-navy-900">{item.topic}</p>
            <p className="text-[10px] text-slate-400">{item.subject}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              <LevelBadge level={item.level} />
              <TrendBadge trend={item.trend} />
            </div>
          </div>
          <span className={`shrink-0 text-sm font-bold ${scoreTone(item.avgScore)}`}>
            {Math.round(item.avgScore)}%
          </span>
        </Link>
      ))}
    </div>
  );
}

export default async function AnalyticsPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  const data = await getAnalyticsData(user);
  const { overview } = data;
  const hasAssessments = overview.totalAssessments > 0;

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Learning analytics"
        title="How you're progressing"
        subtitle="Every chart below is computed from your stored assessments and study activity."
        actions={
          <>
            <Link href="/assessments" className="btn-primary btn-sm">
              <ClipboardCheck size={14} /> New assessment
            </Link>
            <Link href="/quizzes" className="btn-secondary btn-sm">
              Practice quiz
            </Link>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          icon={<Target size={18} />}
          label="Overall score"
          value={
            overview.overallScore === null ? "—" : (
              <span className={scoreTone(overview.overallScore)}>{overview.overallScore}%</span>
            )
          }
          hint={`${overview.totalAssessments} completed ${overview.totalAssessments === 1 ? "attempt" : "attempts"}`}
          accent="#7c3aed"
        />
        <StatCard
          icon={<ClipboardCheck size={18} />}
          label="Average quiz score"
          value={
            overview.avgQuizScore === null ? "—" : (
              <span className={scoreTone(overview.avgQuizScore)}>{overview.avgQuizScore}%</span>
            )
          }
          hint="Quizzes only, graded on the server"
          accent="#2563eb"
        />
        <StatCard
          icon={<TrendingUp size={18} />}
          label="Improvement"
          value={
            overview.improvement === null ? (
              "—"
            ) : (
              <span className={overview.improvement >= 0 ? "text-emerald-600" : "text-rose-600"}>
                {overview.improvement > 0 ? "+" : ""}
                {overview.improvement} pts
              </span>
            )
          }
          hint={
            overview.improvement === null
              ? "Needs 4+ attempts to compare"
              : "Recent 3 attempts vs previous 3"
          }
          accent="#059669"
        />
        <StatCard
          icon={<Clock3 size={18} />}
          label="Learning time"
          value={formatMinutes(overview.learningMinutes)}
          hint={`${overview.completedTopics}/${overview.totalTopics} topics completed`}
          accent="#f59e0b"
        />
      </div>

      {!hasAssessments ? (
        <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <EmptyState
            icon={<LineChart size={22} />}
            title="No performance data yet"
            description="Analytics fill in the moment you complete your first assessment or quiz. Until then, nothing here is simulated."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Link href="/assessments" className="btn-primary btn-sm">
                  Take an assessment
                </Link>
                <Link href="/quizzes" className="btn-secondary btn-sm">
                  Start a quiz
                </Link>
              </div>
            }
          />
          <section className="card p-5">
            <h2 className="section-title mb-3">This week's study time</h2>
            <WeeklyBars weekly={data.weekly} />
            <p className="mt-3 text-[11px] text-slate-400">
              Time is recorded when you study lessons and submit assessments.
            </p>
          </section>
        </div>
      ) : (
        <>
          <div className="mt-5 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
            <section className="card p-5">
              <div className="mb-3 flex items-center justify-between">
                <div>
                  <h2 className="section-title">Performance history</h2>
                  <p className="mt-0.5 text-[11px] text-slate-400">
                    Last {data.history.length} scored attempts, oldest to newest
                  </p>
                </div>
                <span className="badge bg-violet-50 text-violet-700">
                  {overview.improvement === null
                    ? "trend forming"
                    : overview.improvement >= 0
                      ? "trending up"
                      : "needs attention"}
                </span>
              </div>
              <ScoreTrend history={data.history} />
            </section>

            <section className="card p-5">
              <h2 className="section-title mb-1">This week's study time</h2>
              <p className="mb-3 text-[11px] text-slate-400">
                Total {formatMinutes(data.weekly.reduce((sum, d) => sum + d.minutes, 0))} across
                the last 7 days
              </p>
              <WeeklyBars weekly={data.weekly} />
            </section>
          </div>

          <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1.2fr_0.8fr]">
            <section className="card p-5">
              <h2 className="section-title mb-4">Subject performance</h2>
              <div className="space-y-4">
                {data.subjects.map((subject) => (
                  <div key={subject.subject}>
                    <div className="mb-1 flex flex-wrap items-center justify-between gap-1 text-xs">
                      <span className="flex items-center gap-1.5 font-semibold text-navy-900">
                        <SubjectIcon name={subject.subject} size={13} />
                        {subject.subject}
                        {subject.avgScore !== null && (
                          <span className={`ml-1 font-bold ${scoreTone(subject.avgScore)}`}>
                            {subject.avgScore}%
                          </span>
                        )}
                      </span>
                      <span className="text-slate-400">
                        {subject.completed}/{subject.total} topics · {subject.attempts} attempts
                      </span>
                    </div>
                    <ProgressBar value={subject.avgScore ?? 0} color={subject.accent} height={7} />
                  </div>
                ))}
                {!data.subjects.length && (
                  <p className="text-sm text-slate-400">No subjects selected yet.</p>
                )}
              </div>
            </section>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-1">
              <section className="card p-5">
                <h2 className="section-title mb-3 flex items-center gap-1.5">
                  <TrendingUp size={15} className="text-emerald-500" /> Strongest concepts
                </h2>
                <ConceptList items={data.strongest} empty="Complete an assessment to reveal strengths." />
              </section>
              <section className="card p-5">
                <h2 className="section-title mb-3 flex items-center gap-1.5">
                  <TrendingDown size={15} className="text-rose-500" /> Weakest concepts
                </h2>
                <ConceptList items={data.weakest} empty="No weaknesses recorded yet." />
              </section>
            </div>
          </div>

          <div className="mt-5">
            <TopicTable topics={data.topicTable} />
          </div>
        </>
      )}

      <div className="mt-5 grid items-start gap-5 lg:grid-cols-[1fr_1fr]">
        <section className="card p-5">
          <h2 className="section-title mb-3">Coverage by subject</h2>
          <div className="space-y-3">
            {data.subjects.map((subject) => (
              <div key={subject.subject} className="flex items-center gap-3">
                <span
                  className="grid h-8 w-8 shrink-0 place-items-center rounded-lg"
                  style={{ backgroundColor: `${subject.accent}14`, color: subject.accent }}
                >
                  <SubjectIcon name={subject.subject} size={15} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-semibold text-navy-900">{subject.subject}</span>
                    <span className="text-slate-400">
                      {subject.completed}/{subject.total} completed
                    </span>
                  </div>
                  <ProgressBar
                    value={subject.total ? (subject.completed / subject.total) * 100 : 0}
                    color={subject.accent}
                    height={5}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="section-title flex items-center gap-1.5">
              <Sparkles size={15} className="text-violet-500" /> Personal recommendations
            </h2>
            <Link href="/roadmap" className="text-xs font-semibold text-violet-600 hover:text-violet-700">
              Roadmap
            </Link>
          </div>
          <div className="space-y-2">
            {data.recommendations.map((rec) => (
              <Link
                key={rec.id}
                href={rec.link ?? "/dashboard"}
                className="flex items-start gap-2.5 rounded-xl border border-slate-100 p-3 transition hover:border-violet-200 hover:bg-violet-50/30"
              >
                <BookOpenCheck size={15} className="mt-0.5 shrink-0 text-violet-500" />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-semibold text-navy-900">{rec.title}</span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-500">
                    {rec.description}
                  </span>
                </span>
                <ArrowRight size={13} className="mt-1 shrink-0 text-slate-300" />
              </Link>
            ))}
            {!data.recommendations.length && (
              <p className="text-xs text-slate-400">
                Recommendations appear after your first assessment.
              </p>
            )}
          </div>
        </section>
      </div>

      {hasAssessments && overview.overallScore !== null && (
        <div className="mt-5 flex justify-center">
          <div className="card flex items-center gap-4 px-5 py-4">
            <ScoreRing value={overview.overallScore} size={56} stroke={5} label="avg" />
            <p className="max-w-md text-xs leading-relaxed text-slate-500">
              Your overall score aggregates {overview.totalAssessments} stored attempts. Keep
              practising topics below {data.thresholds.proficient}% to lift it fastest — those are
              the highest-impact gaps.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
