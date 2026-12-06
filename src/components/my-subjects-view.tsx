"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BookOpenCheck,
  CheckCircle2,
  ClipboardCheck,
  Globe2,
  ListChecks,
  MessageSquareText,
  Plus,
  Route,
  Search,
  Sparkles,
  Target,
  TriangleAlert,
} from "lucide-react";
import {
  LevelBadge,
  PageHeader,
  ProgressBar,
  Spinner,
  StatCard,
  StatusBadge,
  SubjectIcon,
  TrendBadge,
} from "@/components/ui";
import { SubjectBars } from "@/components/subject-bars";
import { formatDate, formatRelative, scoreTone } from "@/lib/format";
import type { MySubjectDto } from "@/lib/dto";

export function MySubjectsView({
  subjects: initialSubjects,
  selectedSlug,
  aiConfigured,
  webConfigured,
}: {
  subjects: MySubjectDto[];
  selectedSlug: string | null;
  aiConfigured: boolean;
  webConfigured: boolean;
}) {
  const router = useRouter();
  const [subjects, setSubjects] = useState<MySubjectDto[]>(initialSubjects);
  const [addOpen, setAddOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<string[]>([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [adding, setAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);
  const [removingSlug, setRemovingSlug] = useState<string | null>(null);
  const [removeError, setRemoveError] = useState<string | null>(null);

  const selected = subjects.find((s) => s.slug === selectedSlug) ?? null;

  const queryClean = query.replace(/\s+/g, " ").trim();

  useEffect(() => {
    if (!addOpen) return;
    if (queryClean.length < 2) {
      setSuggestions([]);
      setLoadingSuggestions(false);
      return;
    }
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingSuggestions(true);
      try {
        const res = await fetch(
          `/api/subject-suggestions?q=${encodeURIComponent(queryClean)}`,
          { signal: controller.signal }
        );
        const json = await res.json();
        if (res.ok && Array.isArray(json.suggestions)) {
          setSuggestions(json.suggestions as string[]);
          setSuggestionsOpen(true);
        }
      } catch {
        // Aborted or offline — the typed text can still be added directly.
      } finally {
        setLoadingSuggestions(false);
      }
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [queryClean, addOpen]);

  async function addSubject(name: string) {
    const clean = name.replace(/\s+/g, " ").trim();
    if (clean.length < 2 || adding) {
      if (clean.length < 2) setAddError("Type at least 2 characters.");
      return;
    }
    setAdding(true);
    setAddError(null);
    setSuggestionsOpen(false);
    try {
      const res = await fetch("/api/user-subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: clean }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not add this subject.");
      const slug = json.subject?.slug as string | undefined;
      window.location.assign(
        slug ? `/subjects?subject=${encodeURIComponent(slug)}` : "/subjects"
      );
    } catch (err) {
      setAddError(err instanceof Error ? err.message : "Could not add this subject.");
      setAdding(false);
    }
  }

  async function removeSubject(slug: string) {
    const subject = subjects.find((s) => s.slug === slug);
    if (!subject || removingSlug) return;
    const ok = window.confirm(
      `Remove ${subject.name} from My Subjects?\n\nIts roadmap will be removed. Past assessment history stays in Analytics.`
    );
    if (!ok) return;
    setRemovingSlug(slug);
    setRemoveError(null);
    try {
      const res = await fetch(`/api/user-subjects/${encodeURIComponent(slug)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not remove this subject.");
      setSubjects((prev) => prev.filter((s) => s.slug !== slug));
      if (selectedSlug === slug) router.replace("/subjects");
      else router.refresh();
    } catch (err) {
      setRemoveError(err instanceof Error ? err.message : "Could not remove this subject.");
    } finally {
      setRemovingSlug(null);
    }
  }

  const barItems = subjects.map((s) => ({
    slug: s.slug,
    name: s.name,
    icon: s.icon,
    accent: s.accent,
    percent: s.percent,
    completed: s.completed,
    total: s.totalTopics,
    avgScore: s.avgScore,
    attempts: s.attempts,
  }));

  const covered = selected ? selected.topics.filter((t) => t.covered).length : 0;
  const uncovered = selected ? selected.topics.length - covered : 0;
  const performing = selected
    ? [...selected.topics.filter((t) => t.attempts > 0)].sort(
        (a, b) => (b.avgScore ?? 0) - (a.avgScore ?? 0)
      )
    : [];

  const addPanel = addOpen ? (
    <section className="card relative z-20 mb-5 border-violet-200 p-5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="flex items-center gap-1.5 font-display text-sm font-extrabold text-navy-900">
            <Sparkles size={15} className="text-violet-500" /> Add a subject to learn
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Type anything — AI prepares the topic list and content. Nearly any subject works.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setAddOpen(false);
            setAddError(null);
            setSuggestionsOpen(false);
          }}
          className="btn-ghost btn-sm text-slate-500"
        >
          Cancel
        </button>
      </div>

      <div className="mt-3 flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            size={15}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            className="input pl-10"
            placeholder="e.g. Astronomy, Organic Chemistry, Guitar, World History…"
            value={query}
            maxLength={80}
            autoFocus
            aria-label="Subject to add"
            onChange={(event) => {
              setQuery(event.target.value);
              setAddError(null);
            }}
            onFocus={() => {
              if (queryClean.length >= 2) setSuggestionsOpen(true);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") setSuggestionsOpen(false);
              if (event.key === "Enter") {
                event.preventDefault();
                void addSubject(queryClean);
              }
            }}
          />
          {suggestionsOpen && queryClean.length >= 2 && (
            <div className="absolute left-0 right-0 top-[calc(100%+4px)] max-h-64 overflow-y-auto scroll-thin rounded-xl border border-slate-200 bg-white p-1.5 shadow-float">
              <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Suggestions{aiConfigured ? " · AI-assisted" : ""}
              </p>
              {suggestions.map((name) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => void addSubject(name)}
                  className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-[13px] font-medium text-navy-900 transition hover:bg-violet-50"
                >
                  <Plus size={13} className="shrink-0 text-violet-500" />
                  <span className="truncate">{name}</span>
                </button>
              ))}
              {!suggestions.length && !loadingSuggestions && (
                <p className="px-2.5 py-2 text-[11px] text-slate-400">
                  No catalog match — press Add to create “{queryClean}”.
                </p>
              )}
              {loadingSuggestions && (
                <p className="flex items-center gap-1.5 px-2.5 py-2 text-[11px] text-slate-400">
                  <Spinner size={11} /> Searching subjects…
                </p>
              )}
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={() => void addSubject(queryClean)}
          disabled={adding || queryClean.length < 2}
          className="btn-primary btn-md shrink-0"
        >
          {adding ? <Spinner size={15} /> : <Plus size={15} />}
          {adding ? "Preparing topics…" : "Add subject"}
        </button>
      </div>

      {adding && (
        <p className="mt-3 flex items-center gap-2 rounded-lg bg-violet-50 px-3 py-2 text-[12px] text-violet-700">
          <Spinner size={12} />
          AI is preparing the topic list{webConfigured ? " and grounding content in live web research" : ""}. This
          can take up to a minute for a brand-new subject.
        </p>
      )}
      {addError && (
        <p className="mt-3 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <TriangleAlert size={13} className="mt-0.5 shrink-0" />
          {addError}
        </p>
      )}
      <p className="mt-3 flex items-center gap-1.5 text-[11px] text-slate-400">
        <Globe2 size={11} />
        {webConfigured
          ? "New topics and lessons are grounded in live web research, then graded deterministically."
          : "Add an Olostep or AI key to ground new subject content in live sources."}
      </p>
    </section>
  ) : null;

  return (
    <div className="animate-fade-up">
      {!selected && (
        <PageHeader
          eyebrow="My Subjects"
          title="Subjects you're learning"
          subtitle="Everything in LearnMate follows this list — tutor, assessments, quizzes and roadmap. Add or remove subjects anytime."
          actions={
            <button
              type="button"
              onClick={() => setAddOpen((open) => !open)}
              className="btn-primary btn-sm"
            >
              <Plus size={14} /> Add subject
            </button>
          }
        />
      )}

      {!selected && addPanel}

      {removeError && (
        <p className="mb-4 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <TriangleAlert size={13} className="mt-0.5 shrink-0" />
          {removeError}
        </p>
      )}

      {!subjects.length ? (
        <section className="card p-8 text-center">
          <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-violet-50 text-violet-600">
            <BookOpenCheck size={26} />
          </span>
          <h2 className="mt-4 font-display text-lg font-extrabold text-navy-900">
            No subjects yet
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
            Add your first subject to unlock the tutor, assessments, quizzes and an
            AI-prepared roadmap. You can learn almost anything — from Calculus to Guitar.
          </p>
          <button
            type="button"
            onClick={() => setAddOpen(true)}
            className="btn-primary btn-md mx-auto mt-5"
          >
            <Plus size={15} /> Add your first subject
          </button>
        </section>
      ) : (
        <>
          {!selected && (
            <section className="mb-6">
              <div className="mb-2 flex items-center justify-between">
                <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">
                  Your subjects · {subjects.length}
                </p>
                <p className="text-[11px] text-slate-400">Click a subject for details</p>
              </div>
              <SubjectBars
                items={barItems}
                hrefBase="/subjects"
                onRemove={(slug) => void removeSubject(slug)}
                removingSlug={removingSlug}
              />
            </section>
          )}

          {selected && (
            <article className="space-y-5">
              <Link
                href="/subjects"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 transition hover:text-violet-700"
              >
                <ArrowLeft size={13} /> Back to subjects
              </Link>
              <section className="card p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3">
                    <span
                      className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl"
                      style={{ backgroundColor: `${selected.accent}14`, color: selected.accent }}
                    >
                      <SubjectIcon name={selected.name} size={22} />
                    </span>
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-widest text-violet-600">
                        Subject detail
                      </p>
                      <h2 className="font-display text-xl font-extrabold text-navy-900">
                        {selected.name}
                      </h2>
                      <p className="mt-1 max-w-xl text-sm leading-relaxed text-slate-500">
                        {selected.description}
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Added {formatDate(selected.addedAt)}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 sm:flex-nowrap sm:shrink-0">
                    <Link
                      href={`/tutor?subject=${encodeURIComponent(selected.name)}`}
                      className="btn-primary btn-sm"
                    >
                      <MessageSquareText size={13} /> Tutor
                    </Link>
                    <Link
                      href={`/assessments?subject=${selected.slug}`}
                      className="btn-secondary btn-sm"
                    >
                      <ClipboardCheck size={13} /> Assessment
                    </Link>
                    <Link href={`/quizzes?subject=${selected.slug}`} className="btn-secondary btn-sm">
                      <ListChecks size={13} /> Quiz
                    </Link>
                    <Link href={`/roadmap?subject=${selected.slug}`} className="btn-secondary btn-sm">
                      <Route size={13} /> Roadmap
                    </Link>
                  </div>
                </div>
              </section>

              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard
                  icon={<BookOpenCheck size={18} />}
                  label="Roadmap progress"
                  value={`${selected.percent}%`}
                  hint={`${selected.completed}/${selected.totalTopics} topics completed`}
                  accent={selected.accent}
                />
                <StatCard
                  icon={<Target size={18} />}
                  label="Average score"
                  value={
                    selected.avgScore === null ? (
                      "—"
                    ) : (
                      <span className={scoreTone(selected.avgScore)}>
                        {Math.round(selected.avgScore)}%
                      </span>
                    )
                  }
                  hint={`${selected.attempts} question attempts`}
                  accent="#059669"
                />
                <StatCard
                  icon={<CheckCircle2 size={18} />}
                  label="Topics covered"
                  value={`${covered}/${selected.topics.length}`}
                  hint={`${uncovered} still uncovered`}
                  accent="#2563eb"
                />
                <StatCard
                  icon={<TriangleAlert size={18} />}
                  label="Needs practice"
                  value={selected.needsPractice}
                  hint={`${selected.inProgress} in progress`}
                  accent="#f59e0b"
                />
              </div>

              <div className="grid items-start gap-5 lg:grid-cols-[1.1fr_0.9fr]">
                <section className="card p-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h3 className="section-title">Topics</h3>
                    <span className="text-[11px] text-slate-400">
                      {covered} covered · {uncovered} uncovered
                    </span>
                  </div>
                  <ol className="space-y-2">
                    {selected.topics.map((topic) => (
                      <li key={topic.name} className="rounded-xl border border-slate-100 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="text-[13px] font-semibold text-navy-900">
                                {topic.name}
                              </span>
                              <span
                                className={`badge ${
                                  topic.covered
                                    ? "bg-emerald-50 text-emerald-700"
                                    : "bg-slate-100 text-slate-500"
                                }`}
                              >
                                {topic.covered ? "Covered" : "Uncovered"}
                              </span>
                              <StatusBadge status={topic.status} />
                            </div>
                            <p className="mt-1 line-clamp-2 text-[11.5px] leading-relaxed text-slate-500">
                              {topic.description || "Topic in your AI-prepared roadmap."}
                            </p>
                          </div>
                          {topic.avgScore !== null && (
                            <span className={`shrink-0 text-sm font-bold ${scoreTone(topic.avgScore)}`}>
                              {Math.round(topic.avgScore)}%
                            </span>
                          )}
                        </div>
                        {topic.attempts > 0 && (
                          <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10.5px] text-slate-400">
                            <span>
                              {topic.attempts} {topic.attempts === 1 ? "attempt" : "attempts"}
                            </span>
                            <span>· latest {Math.round(topic.latestScore ?? 0)}%</span>
                            {topic.level && <LevelBadge level={topic.level} />}
                            {topic.trend && <TrendBadge trend={topic.trend} />}
                            {topic.lastStudiedAt && (
                              <span>· studied {formatRelative(topic.lastStudiedAt)}</span>
                            )}
                          </div>
                        )}
                        <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px]">
                          <Link
                            href={`/tutor?subject=${encodeURIComponent(selected.name)}&topic=${encodeURIComponent(topic.name)}`}
                            className="inline-flex items-center gap-1 font-semibold text-violet-600 hover:text-violet-700"
                          >
                            Study <ArrowRight size={11} />
                          </Link>
                          <Link
                            href={`/quizzes?subject=${selected.slug}&topic=${encodeURIComponent(topic.name)}&count=5`}
                            className="font-semibold text-slate-500 hover:text-violet-700"
                          >
                            Quiz
                          </Link>
                          <Link
                            href={`/assessments?subject=${selected.slug}&topic=${encodeURIComponent(topic.name)}&count=5`}
                            className="font-semibold text-slate-500 hover:text-violet-700"
                          >
                            Assess
                          </Link>
                        </div>
                      </li>
                    ))}
                    {!selected.topics.length && (
                      <li className="rounded-lg bg-slate-50 p-4 text-xs text-slate-500">
                        Topics are still being prepared for this subject. Refresh in a moment.
                      </li>
                    )}
                  </ol>
                </section>

                <div className="space-y-5">
                  <section className="card p-5">
                    <h3 className="section-title mb-1">Performance</h3>
                    <p className="mb-3 text-[11px] text-slate-400">
                      Average score per topic, from your real attempts.
                    </p>
                    {performing.length ? (
                      <div className="space-y-3">
                        {performing.map((topic) => (
                          <div key={topic.name}>
                            <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                              <span className="truncate font-semibold text-navy-900">{topic.name}</span>
                              <span className="shrink-0 text-slate-500">
                                <span className={`font-bold ${scoreTone(topic.avgScore ?? 0)}`}>
                                  {Math.round(topic.avgScore ?? 0)}%
                                </span>{" "}
                                · {topic.attempts}×
                              </span>
                            </div>
                            <ProgressBar value={topic.avgScore ?? 0} color={selected.accent} height={6} />
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="rounded-lg bg-slate-50 p-4 text-xs leading-relaxed text-slate-500">
                        No attempts yet. Take an assessment or quiz for {selected.name} to see
                        per-topic performance here.
                      </p>
                    )}
                  </section>

                  <section className="card p-5">
                    <h3 className="section-title mb-3">Coverage</h3>
                    <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
                      <span>Covered topics</span>
                      <span className="font-semibold text-navy-900">
                        {covered}/{selected.topics.length}
                      </span>
                    </div>
                    <ProgressBar
                      value={selected.topics.length ? (covered / selected.topics.length) * 100 : 0}
                      color="#059669"
                      height={7}
                    />
                    <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
                      A topic counts as covered once you complete it in the roadmap or attempt a
                      question on it. {uncovered > 0
                        ? `${uncovered} topic${uncovered === 1 ? "" : "s"} still uncovered — open the roadmap to continue.`
                        : "Every topic is covered — keep practising to raise scores."}
                    </p>
                    <Link
                      href={`/roadmap?subject=${selected.slug}`}
                      className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700"
                    >
                      Open roadmap <ArrowRight size={12} />
                    </Link>
                  </section>
                </div>
              </div>
            </article>
          )}
        </>
      )}
    </div>
  );
}
