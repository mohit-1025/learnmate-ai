"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  CheckCircle2,
  CirclePlay,
  ListChecks,
  MessageSquareText,
  PlayCircle,
  RotateCcw,
  TriangleAlert,
} from "lucide-react";
import { LevelBadge, ProgressBar, ScoreRing, Spinner, StatusBadge, TrendBadge } from "@/components/ui";
import { formatRelative, scoreTone } from "@/lib/format";
import type { RoadmapData, RoadmapItemDto } from "@/lib/dto";
import type { RoadmapStatus } from "@/lib/types";

type Action = "start" | "complete" | "reopen";

const STATUS_NODE: Record<RoadmapStatus, { className: string; ring: string }> = {
  completed: { className: "bg-emerald-500 text-white", ring: "ring-emerald-100" },
  in_progress: { className: "bg-violet-600 text-white", ring: "ring-violet-100" },
  needs_practice: { className: "bg-amber-500 text-white", ring: "ring-amber-100" },
  upcoming: { className: "border border-slate-300 bg-white text-slate-400", ring: "ring-white" },
};

export function RoadmapView({
  data,
  descriptions,
}: {
  data: RoadmapData;
  descriptions: Record<string, string>;
}) {
  const [items, setItems] = useState<RoadmapItemDto[]>(data.items);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const completed = items.filter((i) => i.status === "completed").length;
  const percent = items.length ? Math.round((completed / items.length) * 100) : 0;
  const nextTopic = items.find((i) => i.status !== "completed") ?? null;
  const inProgress = items.filter((i) => i.status === "in_progress").length;
  const needsPractice = items.filter((i) => i.status === "needs_practice").length;

  async function act(topic: string, action: Action) {
    const key = `${topic}:${action}`;
    setPending(key);
    setError(null);
    try {
      const res = await fetch("/api/roadmap", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subject: data.subject.slug, topic, action }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not update the roadmap.");
      const newStatus: RoadmapStatus = json.status as RoadmapStatus;
      setItems((prev) =>
        prev.map((item) => (item.topic === topic ? { ...item, status: newStatus } : item))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update the roadmap.");
    } finally {
      setPending(null);
    }
  }

  const tutorHref = (topic: string) =>
    `/tutor?subject=${encodeURIComponent(data.subject.name)}&topic=${encodeURIComponent(topic)}`;
  const quizHref = (topic: string) =>
    `/quizzes?subject=${encodeURIComponent(data.subject.slug)}&topic=${encodeURIComponent(topic)}&count=5`;
  const assessmentHref = (topic: string) =>
    `/assessments?subject=${encodeURIComponent(data.subject.slug)}&topic=${encodeURIComponent(topic)}&count=5`;

  return (
    <>
      <div className="mb-6">
        <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-violet-600">
          Learning roadmap
        </p>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="page-title">{data.subject.name}</h1>
            <p className="page-subtitle">
              {data.subject.description} Topics update automatically as you study and score.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 sm:justify-end">
            <Link href={`/assessments?subject=${data.subject.slug}`} className="btn-secondary btn-sm">
              Take assessment
            </Link>
            <Link href={`/quizzes?subject=${data.subject.slug}`} className="btn-primary btn-sm">
              <ListChecks size={14} /> Practice quiz
            </Link>
          </div>
        </div>
      </div>

      <section className="card mb-5 grid gap-5 p-5 sm:p-6 lg:grid-cols-[auto_1fr_auto] lg:items-center">
        <div className="flex items-center gap-4">
          <ScoreRing value={percent} size={92} stroke={8} color={data.subject.accent} label="complete" />
          <div>
            <p className="text-xs text-slate-400">Roadmap progress</p>
            <p className="font-display text-lg font-extrabold text-navy-900">
              {completed}/{items.length} topics
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              {inProgress} in progress · {needsPractice} need practice
            </p>
          </div>
        </div>
        <div className="min-w-0 lg:px-4">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-slate-500">Adaptive path</span>
            <span className="font-semibold text-navy-900">
              {nextTopic ? `Next: ${nextTopic.topic}` : "All topics completed"}
            </span>
          </div>
          <ProgressBar value={percent} color={data.subject.accent} height={9} />
          {nextTopic && (
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={tutorHref(nextTopic.topic)} className="btn-primary btn-sm">
                <PlayCircle size={14} /> Study this topic
              </Link>
              <Link href={quizHref(nextTopic.topic)} className="btn-secondary btn-sm">
                <ListChecks size={14} /> Check my level
              </Link>
            </div>
          )}
        </div>
        <div className="rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500 lg:max-w-[300px]">
          <p className="mb-1 font-bold uppercase tracking-wider text-slate-400">How it adapts</p>
          <p>
            85%+ advances you, 65–84% holds difficulty, 40–64% adds simpler practice, and below
            40% re-teaches from the basics.
          </p>
        </div>
      </section>

      {error && (
        <div className="mb-4 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <TriangleAlert size={13} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      <div className="relative pl-10">
        <div className="absolute bottom-6 left-[15px] top-2 w-px bg-slate-200" aria-hidden />
        <div className="space-y-3">
          {items.map((item) => {
            const node = STATUS_NODE[item.status];
            const isNext = nextTopic?.topic === item.topic;
            const perf = item.performance;
            return (
              <div key={item.id} className="relative">
                <span
                  className={`absolute -left-10 top-3 grid h-8 w-8 place-items-center rounded-full text-xs font-bold shadow-sm ring-4 ${node.className} ${node.ring}`}
                >
                  {item.status === "completed" ? (
                    <Check size={15} strokeWidth={3} />
                  ) : item.status === "in_progress" ? (
                    <CirclePlay size={15} />
                  ) : item.status === "needs_practice" ? (
                    <TriangleAlert size={14} />
                  ) : (
                    item.position + 1
                  )}
                </span>

                <div
                  className={`card p-4 transition sm:p-5 ${
                    isNext ? "border-violet-200 shadow-card" : ""
                  }`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-[15px] font-bold text-navy-900">
                          {item.topic}
                        </h3>
                        <StatusBadge status={item.status} />
                        {isNext && (
                          <span className="badge bg-violet-50 text-violet-700">You are here</span>
                        )}
                      </div>
                      <p className="mt-1 max-w-2xl text-xs leading-relaxed text-slate-500">
                        {descriptions[item.topic] ?? "Topic in your adaptive learning path."}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      {item.status === "upcoming" && (
                        <button
                          type="button"
                          onClick={() => void act(item.topic, "start")}
                          disabled={pending !== null}
                          className="btn-primary btn-sm"
                        >
                          {pending === `${item.topic}:start` ? <Spinner size={13} /> : <PlayCircle size={13} />}
                          Start lesson
                        </button>
                      )}
                      {item.status === "in_progress" && (
                        <button
                          type="button"
                          onClick={() => void act(item.topic, "complete")}
                          disabled={pending !== null}
                          className="btn-primary btn-sm"
                        >
                          {pending === `${item.topic}:complete` ? (
                            <Spinner size={13} />
                          ) : (
                            <CheckCircle2 size={13} />
                          )}
                          Mark complete
                        </button>
                      )}
                      {item.status === "needs_practice" && (
                        <button
                          type="button"
                          onClick={() => void act(item.topic, "complete")}
                          disabled={pending !== null}
                          className="btn-primary btn-sm"
                        >
                          {pending === `${item.topic}:complete` ? (
                            <Spinner size={13} />
                          ) : (
                            <CheckCircle2 size={13} />
                          )}
                          Mark complete
                        </button>
                      )}
                      {item.status === "completed" && (
                        <button
                          type="button"
                          onClick={() => void act(item.topic, "reopen")}
                          disabled={pending !== null}
                          className="btn-ghost btn-sm text-slate-500"
                        >
                          {pending === `${item.topic}:reopen` ? (
                            <Spinner size={13} />
                          ) : (
                            <RotateCcw size={13} />
                          )}
                          Reopen
                        </button>
                      )}
                    </div>
                  </div>

                  {perf && (
                    <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
                      <span className={`font-bold ${scoreTone(perf.avgScore)}`}>
                        {Math.round(perf.avgScore)}% avg
                      </span>
                      <span className="text-slate-300">|</span>
                      <span>latest {Math.round(perf.latestScore)}%</span>
                      <span className="text-slate-300">|</span>
                      <span>{perf.attempts} attempts</span>
                      <LevelBadge level={perf.knowledgeLevel} />
                      <TrendBadge trend={perf.trend} />
                      <span className="badge bg-slate-100 text-slate-500">{perf.difficulty}</span>
                      {perf.lastStudiedAt && (
                        <span className="ml-auto flex items-center gap-1 text-slate-400">
                          studied {formatRelative(perf.lastStudiedAt)}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px]">
                    <Link
                      href={tutorHref(item.topic)}
                      className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:text-violet-700"
                    >
                      <MessageSquareText size={12} /> Open tutor
                    </Link>
                    <Link
                      href={quizHref(item.topic)}
                      className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-violet-700"
                    >
                      Practice <ArrowRight size={11} />
                    </Link>
                    <Link
                      href={assessmentHref(item.topic)}
                      className="inline-flex items-center gap-1 font-semibold text-slate-500 hover:text-violet-700"
                    >
                      Assess <ArrowRight size={11} />
                    </Link>
                  </div>
                </div>
              </div>
            );
          })}
          {!items.length && (
            <div className="card p-6 text-sm text-slate-500">
              No topics are available for this subject yet. Choose another subject or update your
              profile.
            </div>
          )}
        </div>
      </div>
    </>
  );
}
