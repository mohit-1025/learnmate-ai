"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Clock3,
  History,
  Layers,
  Lightbulb,
  ListChecks,
  PlayCircle,
  RefreshCw,
  Sparkles,
  Target,
  TriangleAlert,
  Wand2,
  XCircle,
} from "lucide-react";
import {
  LevelBadge,
  PageHeader,
  ProgressBar,
  ScoreRing,
  Spinner,
  StatusBadge,
  TrendBadge,
} from "@/components/ui";
import { formatMinutes, formatRelative, scoreTone } from "@/lib/format";
import type { Difficulty } from "@/lib/types";
import type {
  AssessmentDetailDto,
  AssessmentSummaryDto,
  FeedbackDto,
  GradedQuestionDto,
  PerformanceUpdateDto,
  PublicQuestionDto,
  SubjectWithTopics,
  SubmitResultDto,
  TopicResultDto,
} from "@/lib/dto";

type Mode = "assessment" | "quiz";

type ResultState = {
  assessment: AssessmentSummaryDto;
  questions: GradedQuestionDto[];
  results: { score: number; correctCount: number; totalCount: number };
  topicResults: TopicResultDto[];
  performance: PerformanceUpdateDto[];
  feedback: FeedbackDto | null;
  durationMin: number | null;
};

const DIFFICULTIES: { value: Difficulty; label: string; hint: string }[] = [
  { value: "beginner", label: "Beginner", hint: "Fundamentals and definitions" },
  { value: "intermediate", label: "Intermediate", hint: "Applied understanding" },
  { value: "advanced", label: "Advanced", hint: "Deep, edge-case reasoning" },
];

const COUNTS = [3, 5, 8, 10, 15];

const FORMATS = [
  { value: "mixed", label: "Mixed" },
  { value: "mcq", label: "Multiple choice" },
  { value: "truefalse", label: "True / False" },
  { value: "short", label: "Short answer" },
];

const TYPE_LABEL: Record<string, string> = {
  mcq: "Multiple choice",
  truefalse: "True / False",
  short: "Short answer",
};

const TYPE_BADGE: Record<string, string> = {
  mcq: "bg-blue-50 text-blue-700",
  truefalse: "bg-amber-50 text-amber-700",
  short: "bg-violet-50 text-violet-700",
};

function scoreBand(score: number, thresholds: { strong: number; proficient: number; developing: number }) {
  if (score >= thresholds.strong) return { label: "Strong understanding", tone: "text-emerald-600" };
  if (score >= thresholds.proficient) return { label: "Reasonable understanding", tone: "text-blue-600" };
  if (score >= thresholds.developing) return { label: "Keep practicing", tone: "text-amber-600" };
  return { label: "Build the foundations", tone: "text-rose-600" };
}

export function AssessmentWorkspace({
  mode,
  subjects,
  initialHistory,
  recommendedDifficulty,
  suggestedTopic,
  initial,
  thresholds,
}: {
  mode: Mode;
  subjects: SubjectWithTopics[];
  initialHistory: AssessmentSummaryDto[];
  recommendedDifficulty: Difficulty;
  suggestedTopic: string;
  initial: { subjectSlug?: string; topic?: string; difficulty?: string; count?: number; format?: string };
  thresholds: { strong: number; proficient: number; developing: number };
}) {
  const isQuiz = mode === "quiz";
  const base = isQuiz ? "/api/quizzes" : "/api/assessments";

  const defaultSubject =
    subjects.find((s) => s.slug === initial.subjectSlug) ?? subjects[0] ?? null;
  const [subjectSlug, setSubjectSlug] = useState(defaultSubject?.slug ?? "");
  const [topic, setTopic] = useState(
    initial.topic === "Mixed topics"
      ? "Mixed topics"
      : initial.topic && defaultSubject?.topics.some((t) => t.name === initial.topic)
        ? initial.topic
        : isQuiz
          ? suggestedTopic
          : "Mixed topics"
  );
  const prefillCustomTopic = Boolean(
    initial.topic &&
      initial.topic !== "Mixed topics" &&
      initial.topic !== suggestedTopic &&
      !(defaultSubject?.topics ?? []).some((t) => t.name === initial.topic)
  );
  const [customTopic, setCustomTopic] = useState(prefillCustomTopic ? initial.topic ?? "" : "");
  const [customTopicMode, setCustomTopicMode] = useState(prefillCustomTopic);
  const [difficulty, setDifficulty] = useState<Difficulty>(
    (initial.difficulty as Difficulty) ?? (isQuiz ? recommendedDifficulty : "intermediate")
  );
  const [count, setCount] = useState(initial.count ?? (isQuiz ? 5 : 6));
  const [format, setFormat] = useState(
    initial.format && FORMATS.some((f) => f.value === initial.format) ? initial.format : "mixed"
  );

  const [view, setView] = useState<"configure" | "taking" | "results">("configure");
  const [history, setHistory] = useState<AssessmentSummaryDto[]>(initialHistory);
  const [generating, setGenerating] = useState(false);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [loadingHistoryId, setLoadingHistoryId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [current, setCurrent] = useState<{ assessment: AssessmentSummaryDto; questions: PublicQuestionDto[] } | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [questionIndex, setQuestionIndex] = useState(0);
  const [result, setResult] = useState<ResultState | null>(null);

  const subject = subjects.find((s) => s.slug === subjectSlug) ?? subjects[0];
  const topics = subject?.topics ?? [];
  const topicNames = ["Mixed topics", ...topics.map((t) => t.name)];
  const quizSuggested = isQuiz && topics.some((t) => t.name === suggestedTopic);

  const canGenerate =
    Boolean(subject) && (!customTopicMode || customTopic.trim().length > 0);

  async function generate() {
    if (!canGenerate) return;
    const subjectValue = subject!.slug;
    const topicValue = customTopicMode ? customTopic.trim() : topic;
    setGenerating(true);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(base, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          subject: subjectValue,
          topic: topicValue,
          difficulty,
          count,
          format,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not generate questions. Please try again.");
      const assessment = json.assessment as AssessmentSummaryDto;
      setCurrent({ assessment, questions: json.questions as PublicQuestionDto[] });
      setAnswers({});
      setQuestionIndex(0);
      setResult(null);
      setView("taking");
      setHistory((prev) => [assessment, ...prev.filter((h) => h.id !== assessment.id)]);
      setNotice(
        json.source === "web"
          ? "Questions grounded in live web research (Olostep) — every answer is still graded by the backend."
          : json.source === "offline"
            ? "Questions generated by the offline engine (add an AI or Olostep key for live generation)."
            : null
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not generate questions.");
    } finally {
      setGenerating(false);
    }
  }

  async function submit() {
    if (!current || submitting) return;
    const unanswered = current.questions.filter((q) => !(answers[q.id] ?? "").trim()).length;
    if (unanswered > 0) {
      const ok = window.confirm(
        `${unanswered} question${unanswered === 1 ? " is" : "s are"} unanswered. Submit anyway?`
      );
      if (!ok) return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`${base}/${current.assessment.id}/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          answers: current.questions.map((q) => ({
            questionId: q.id,
            answer: answers[q.id] ?? "",
          })),
        }),
      });
      const json = (await res.json()) as SubmitResultDto & { error?: string };
      if (!res.ok) {
        if (res.status === 409) {
          await openHistory(current.assessment.id);
          return;
        }
        throw new Error(json.error ?? "Submission failed. Please try again.");
      }
      const normalized: ResultState = {
        assessment: json.assessment,
        questions: json.questions,
        results: json.results,
        topicResults: json.topicResults,
        performance: json.performance ?? [],
        feedback: json.feedback ?? null,
        durationMin: json.durationMin ?? null,
      };
      setResult(normalized);
      setRecent(normalized.assessment);
      setView("results");
      await refreshHistory();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setSubmitting(false);
    }
  }

  function setRecent(assessment: AssessmentSummaryDto) {
    setHistory((prev) => {
      const next = prev.filter((h) => h.id !== assessment.id);
      return [assessment, ...next].sort((a, b) =>
        String(b.completedAt ?? b.createdAt).localeCompare(String(a.completedAt ?? a.createdAt))
      );
    });
  }

  async function refreshHistory() {
    try {
      const res = await fetch(base, { cache: "no-store" });
      const json = await res.json();
      if (res.ok) setHistory(json.assessments as AssessmentSummaryDto[]);
    } catch {
      // History refresh is best-effort; the completed result is already shown.
    }
  }

  async function openHistory(id: string) {
    if (loadingHistoryId) return;
    setLoadingHistoryId(id);
    setError(null);
    setNotice(null);
    try {
      const res = await fetch(`${base}/${id}`, { cache: "no-store" });
      const json = (await res.json()) as AssessmentDetailDto & { error?: string };
      if (!res.ok) throw new Error(json.error ?? "Could not open this assessment.");
      if (json.assessment.status === "completed" && json.results) {
        setResult({
          assessment: json.assessment,
          questions: json.questions as GradedQuestionDto[],
          results: json.results,
          topicResults: json.topicResults ?? [],
          performance: [],
          feedback: json.feedback ?? null,
          durationMin: null,
        });
        setView("results");
      } else {
        setCurrent({
          assessment: json.assessment,
          questions: json.questions as PublicQuestionDto[],
        });
        setAnswers({});
        setQuestionIndex(0);
        setResult(null);
        setView("taking");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not open this assessment.");
    } finally {
      setLoadingHistoryId(null);
    }
  }

  function exitTaking() {
    const answered = Object.values(answers).filter((v) => v.trim()).length;
    if (answered > 0) {
      const ok = window.confirm(
        "Leave this attempt? Your answers are not saved until you submit. You can resume the questions later from history, but answers will be cleared."
      );
      if (!ok) return;
    }
    setView("configure");
    setCurrent(null);
    setAnswers({});
    setError(null);
    setNotice(null);
  }

  const answeredCount = current
    ? current.questions.filter((q) => (answers[q.id] ?? "").trim()).length
    : 0;

  /* ------------------------------- History ------------------------------- */

  const historyPanel = (
    <section className="card flex h-fit flex-col p-4 lg:sticky lg:top-6">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="section-title flex items-center gap-1.5">
          <History size={15} className="text-violet-500" /> History
        </h2>
        <span className="text-[11px] text-slate-400">{history.length}</span>
      </div>
      <div className="max-h-[520px] space-y-2 overflow-y-auto scroll-thin pr-1">
        {history.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => void openHistory(item.id)}
            className="w-full rounded-xl border border-slate-100 p-3 text-left transition hover:border-violet-200 hover:bg-violet-50/30"
          >
            <div className="flex items-start justify-between gap-2">
              <p className="min-w-0 truncate text-[13px] font-semibold text-navy-900">
                {item.topic}
              </p>
              {item.status === "completed" ? (
                <span className={`shrink-0 text-sm font-bold ${scoreTone(item.score)}`}>
                  {Math.round(item.score ?? 0)}%
                </span>
              ) : (
                <StatusBadge status="in_progress" />
              )}
            </div>
            <p className="mt-0.5 truncate text-[11px] text-slate-400">
              {item.subject} · {item.questionCount} Q ·{" "}
              {formatRelative(item.completedAt ?? item.createdAt)}
            </p>
            {item.status !== "completed" && (
              <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-semibold text-violet-600">
                {loadingHistoryId === item.id ? <Spinner size={11} /> : <PlayCircle size={11} />}
                Resume attempt
              </span>
            )}
          </button>
        ))}
        {!history.length && (
          <p className="rounded-lg bg-slate-50 p-4 text-xs leading-relaxed text-slate-500">
            Nothing here yet. Your first {isQuiz ? "quiz" : "assessment"} will appear here with
            its score and feedback.
          </p>
        )}
      </div>
    </section>
  );

  /* ------------------------------ Configure ------------------------------ */

  const configureView = (
    <div className="grid gap-5 lg:grid-cols-[1fr_320px]">
      <div className="space-y-5">
        <section className="card p-5 sm:p-6">
          <div className="mb-5 flex items-start gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-violet-50 text-violet-600">
              {isQuiz ? <ListChecks size={19} /> : <ClipboardCheck size={19} />}
            </span>
            <div>
              <h2 className="font-display text-base font-extrabold text-navy-900">
                {isQuiz ? "Build a practice quiz" : "Configure your assessment"}
              </h2>
              <p className="mt-0.5 text-xs leading-relaxed text-slate-500">
                {isQuiz
                  ? "Questions are generated on demand and scored by the backend. Difficulty is pre-tuned to your history."
                  : "Pick a subject from My Subjects and a topic — Mixed topics calibrate the adaptive engine fastest."}
              </p>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">Subject</span>
              <select
                className="select"
                value={subjectSlug}
                onChange={(event) => {
                  setSubjectSlug(event.target.value);
                  setTopic("Mixed topics");
                  setCustomTopicMode(false);
                }}
              >
                {subjects.map((s) => (
                  <option key={s.slug} value={s.slug}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="block">
              <span className="mb-1.5 flex items-center justify-between text-xs font-semibold text-slate-600">
                Topic
                {quizSuggested && (
                  <span className="text-[10px] font-semibold text-violet-600">Suggested from your gaps</span>
                )}
              </span>
              <select
                className="select"
                value={customTopicMode ? "__custom__" : topicNames.includes(topic) ? topic : "Mixed topics"}
                onChange={(event) => {
                  if (event.target.value === "__custom__") {
                    setCustomTopicMode(true);
                  } else {
                    setCustomTopicMode(false);
                    setTopic(event.target.value);
                  }
                }}
              >
                {topicNames.map((name) => (
                  <option key={name} value={name}>
                    {name}
                    {quizSuggested && name === suggestedTopic ? " — suggested" : ""}
                  </option>
                ))}
                <option value="__custom__">＋ Type any other topic…</option>
              </select>
              {customTopicMode && (
                <input
                  className="input mt-2"
                  placeholder="e.g. Fourier transforms"
                  value={customTopic}
                  maxLength={160}
                  onChange={(event) => setCustomTopic(event.target.value)}
                  aria-label="Custom topic"
                />
              )}
            </div>
          </div>

          <div className="mt-5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-600">Difficulty</span>
              {isQuiz && (
                <span className="text-[10px] font-semibold text-emerald-600">
                  Recommended: {recommendedDifficulty}
                </span>
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-3">
              {DIFFICULTIES.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => setDifficulty(option.value)}
                  className={`rounded-xl border p-3 text-left transition ${
                    difficulty === option.value
                      ? "border-violet-300 bg-violet-50/70 ring-2 ring-violet-100"
                      : "border-slate-200 hover:border-violet-200"
                  }`}
                >
                  <span className="flex items-center justify-between text-[13px] font-bold text-navy-900">
                    {option.label}
                    {difficulty === option.value && <CheckCircle2 size={14} className="text-violet-600" />}
                  </span>
                  <span className="mt-0.5 block text-[11px] text-slate-400">{option.hint}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                Number of questions
              </span>
              <div className="flex flex-wrap gap-1.5">
                {COUNTS.map((value) => (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setCount(value)}
                    className={`chip min-w-[44px] justify-center transition ${
                      count === value
                        ? "border-violet-200 bg-violet-600 text-white"
                        : "border-slate-200 bg-white text-slate-600 hover:border-violet-200"
                    }`}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">Question format</span>
              <select className="select" value={format} onChange={(event) => setFormat(event.target.value)}>
                {FORMATS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {error && (
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              <TriangleAlert size={13} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}
          {notice && (
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-violet-50 px-3 py-2 text-xs text-violet-700">
              <Sparkles size={13} className="mt-0.5 shrink-0" />
              {notice}
            </div>
          )}

          <button
            type="button"
            onClick={() => void generate()}
            disabled={generating || !canGenerate}
            className="btn-primary btn-md mt-5 w-full sm:w-auto"
          >
            {generating ? <Spinner size={15} /> : <Wand2 size={16} />}
            {generating
              ? `Writing ${count} ${count === 1 ? "question" : "questions"}…`
              : isQuiz
                ? "Generate quiz"
                : "Generate assessment"}
          </button>
        </section>

        <section className="card p-5">
          <h3 className="mb-3 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-400">
            <Layers size={13} /> How scoring & adaptation work
          </h3>
          <div className="grid gap-2.5 text-xs text-slate-600 sm:grid-cols-2">
            <p className="rounded-lg bg-slate-50 p-3 leading-relaxed">
              Objective answers are graded deterministically on the server — no AI guesswork in
              your score.
            </p>
            <p className="rounded-lg bg-slate-50 p-3 leading-relaxed">
              Short answers are evaluated against the model answer, with AI feedback when a key is
              configured.
            </p>
            <p className="rounded-lg bg-slate-50 p-3 leading-relaxed">
              <strong className="text-navy-900">{thresholds.strong}%+</strong> → advanced questions
              & move ahead.
            </p>
            <p className="rounded-lg bg-slate-50 p-3 leading-relaxed">
              <strong className="text-navy-900">Below {thresholds.developing}%</strong> → re-teach
              from fundamentals with beginner exercises.
            </p>
          </div>
        </section>
      </div>
      {historyPanel}
    </div>
  );

  /* ------------------------------- Taking -------------------------------- */

  const question = current?.questions[questionIndex] ?? null;
  const total = current?.questions.length ?? 0;
  const takingView = current && question ? (
    <div className="grid gap-5 lg:grid-cols-[1fr_260px]">
      <div className="space-y-4">
        <section className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <button type="button" onClick={exitTaking} className="btn-ghost btn-sm -ml-2 text-slate-500">
              <ArrowLeft size={14} /> Exit
            </button>
            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <span className="badge bg-slate-100 text-slate-600">
                {TYPE_LABEL[question.type] ?? question.type}
              </span>
              <span className="badge bg-violet-50 text-violet-700">{question.topic}</span>
              <span className="badge bg-white text-slate-500 ring-1 ring-slate-200">
                {question.difficulty}
              </span>
            </div>
          </div>

          <div className="mt-4">
            <div className="mb-1.5 flex items-center justify-between text-xs text-slate-500">
              <span>
                Question {questionIndex + 1} of {total}
              </span>
              <span>{answeredCount} answered</span>
            </div>
            <ProgressBar value={total ? ((questionIndex + 1) / total) * 100 : 0} height={6} />
          </div>

          <h2 className="mt-5 font-display text-lg font-bold leading-snug text-navy-900">
            {question.prompt}
          </h2>

          <div className="mt-4 space-y-2">
            {question.type === "short" ? (
              <textarea
                value={answers[question.id] ?? ""}
                onChange={(event) =>
                  setAnswers((prev) => ({ ...prev, [question.id]: event.target.value }))
                }
                rows={5}
                placeholder="Type your answer in your own words…"
                className="input resize-none"
              />
            ) : (
              question.options.map((option) => {
                const selected = answers[question.id] === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setAnswers((prev) => ({ ...prev, [question.id]: option }))}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${
                      selected
                        ? "border-violet-300 bg-violet-50/80 text-navy-900 ring-2 ring-violet-100"
                        : "border-slate-200 text-slate-700 hover:border-violet-200 hover:bg-slate-50"
                    }`}
                  >
                    <span
                      className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[11px] font-bold ${
                        selected
                          ? "border-violet-500 bg-violet-600 text-white"
                          : "border-slate-300 text-slate-400"
                      }`}
                    >
                      {String.fromCharCode(65 + question.options.indexOf(option))}
                    </span>
                    {option}
                  </button>
                );
              })
            )}
          </div>

          <div className="mt-5 flex items-center justify-between gap-2 border-t border-slate-100 pt-4">
            <button
              type="button"
              onClick={() => setQuestionIndex((i) => Math.max(0, i - 1))}
              disabled={questionIndex === 0}
              className="btn-secondary btn-sm"
            >
              <ArrowLeft size={14} /> Previous
            </button>
            {questionIndex < total - 1 ? (
              <button
                type="button"
                onClick={() => setQuestionIndex((i) => Math.min(total - 1, i + 1))}
                className="btn-primary btn-sm"
              >
                Next <ArrowRight size={14} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void submit()}
                disabled={submitting}
                className="btn-primary btn-sm"
              >
                {submitting ? <Spinner size={14} /> : <ClipboardCheck size={14} />}
                {submitting ? "Grading…" : "Submit answers"}
              </button>
            )}
          </div>
        </section>

        {error && (
          <div className="flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
            <TriangleAlert size={13} className="mt-0.5 shrink-0" />
            {error}
          </div>
        )}
      </div>

      <aside className="card flex h-fit flex-col p-4 lg:sticky lg:top-6">
        <p className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-400">
          Questions
        </p>
        <div className="grid grid-cols-5 gap-1.5">
          {current.questions.map((q, index) => {
            const answered = Boolean((answers[q.id] ?? "").trim());
            const active = index === questionIndex;
            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setQuestionIndex(index)}
                className={`grid h-9 place-items-center rounded-lg border text-xs font-bold transition ${
                  active
                    ? "border-violet-600 bg-violet-600 text-white"
                    : answered
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-slate-200 text-slate-500 hover:border-violet-200"
                }`}
                aria-label={`Go to question ${index + 1}`}
              >
                {index + 1}
              </button>
            );
          })}
        </div>
        <div className="mt-4 space-y-1.5 text-[11px] text-slate-500">
          <p className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-violet-600" /> Current
          </p>
          <p className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-emerald-100 ring-1 ring-emerald-200" /> Answered
          </p>
          <p className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-slate-100 ring-1 ring-slate-200" /> Not answered
          </p>
        </div>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={submitting}
          className="btn-secondary btn-sm mt-4 w-full"
        >
          {submitting ? <Spinner size={13} /> : <CheckCircle2 size={13} />} Submit now
        </button>
      </aside>
    </div>
  ) : null;

  /* ------------------------------- Results ------------------------------- */

  const resultsView = result ? (
    <div className="space-y-5">
      <section className="card p-5 sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <ScoreRing value={result.results.score} size={116} stroke={10} label="score" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="chip">{result.assessment.subject}</span>
              <span className="chip">{result.assessment.topic}</span>
              <span className="badge bg-slate-100 text-slate-600">{result.assessment.difficulty}</span>
            </div>
            <h2 className={`mt-2 font-display text-xl font-extrabold ${scoreBand(result.results.score, thresholds).tone}`}>
              {scoreBand(result.results.score, thresholds).label}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              You answered {result.results.correctCount} of {result.results.totalCount} questions
              correctly
              {result.durationMin ? ` in about ${formatMinutes(result.durationMin)}` : ""}. Topic
              performance and recommendations were updated automatically.
            </p>
          </div>
          <div className="flex shrink-0 flex-col gap-2">
            <Link
              href={result.topicResults[0] ? `/quizzes?topic=${encodeURIComponent(result.topicResults[0].topic)}` : "/quizzes"}
              className="btn-primary btn-sm"
            >
              <RefreshCw size={14} /> Practice again
            </Link>
            <button
              type="button"
              onClick={() => {
                setView("configure");
                setResult(null);
                setCurrent(null);
                setAnswers({});
              }}
              className="btn-secondary btn-sm"
            >
              <Wand2 size={14} /> New {isQuiz ? "quiz" : "assessment"}
            </button>
          </div>
        </div>
      </section>

      <div className="grid gap-5 lg:grid-cols-[1fr_340px]">
        <div className="space-y-5">
          {result.feedback && (
            <section className="card p-5">
              <div className="mb-2 flex items-center justify-between">
                <h2 className="section-title flex items-center gap-1.5">
                  <Sparkles size={15} className="text-violet-500" /> Tutor feedback
                </h2>
                {result.feedback.source === "offline" && (
                  <span className="badge bg-slate-100 text-slate-500">offline</span>
                )}
              </div>
              <p className="font-display text-sm font-bold text-navy-900">{result.feedback.headline}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{result.feedback.summary}</p>
              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <div>
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-emerald-600">
                    Strengths
                  </p>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {result.feedback.strengths.map((item, i) => (
                      <li key={i} className="flex gap-1.5">
                        <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-emerald-400" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-rose-500">
                    Gaps
                  </p>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {result.feedback.gaps.map((item, i) => (
                      <li key={i} className="flex gap-1.5">
                        <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-rose-400" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <p className="mb-1.5 text-[10px] font-bold uppercase tracking-widest text-violet-600">
                    Next steps
                  </p>
                  <ul className="space-y-1 text-xs text-slate-600">
                    {result.feedback.nextSteps.map((item, i) => (
                      <li key={i} className="flex gap-1.5">
                        <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-violet-400" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </section>
          )}

          <section className="card p-5">
            <h2 className="section-title mb-4">Answer review</h2>
            <div className="space-y-2">
              {result.questions.map((q, index) => (
                <details key={q.id} className="group rounded-xl border border-slate-100 bg-white">
                  <summary className="flex cursor-pointer list-none items-start gap-2.5 p-3.5">
                    <span
                      className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                        q.isCorrect ? "bg-emerald-50 text-emerald-600" : "bg-rose-50 text-rose-600"
                      }`}
                    >
                      {q.isCorrect ? <CheckCircle2 size={13} /> : <XCircle size={13} />}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-[13px] font-medium text-navy-900">
                        {index + 1}. {q.prompt}
                      </span>
                      <span className="mt-1 flex flex-wrap items-center gap-1.5">
                        <span className={`badge ${TYPE_BADGE[q.type] ?? "bg-slate-100 text-slate-500"}`}>
                          {TYPE_LABEL[q.type] ?? q.type}
                        </span>
                        <span className="badge bg-slate-100 text-slate-500">{q.topic}</span>
                      </span>
                    </span>
                    <ChevronDown
                      size={15}
                      className="mt-1 shrink-0 text-slate-400 transition group-open:rotate-180"
                    />
                  </summary>
                  <div className="space-y-2.5 border-t border-slate-100 px-3.5 py-3 text-xs">
                    <p>
                      <span className="font-semibold text-slate-500">Your answer: </span>
                      <span className={q.isCorrect ? "text-emerald-700" : "text-rose-600"}>
                        {q.userAnswer || "— no answer —"}
                      </span>
                    </p>
                    <p>
                      <span className="font-semibold text-slate-500">Correct answer: </span>
                      <span className="text-navy-900">{q.correctAnswer}</span>
                    </p>
                    <p className="rounded-lg bg-slate-50 p-2.5 leading-relaxed text-slate-600">
                      <span className="mb-0.5 block font-semibold text-navy-900">Explanation</span>
                      {q.explanation}
                    </p>
                    {q.aiFeedback && (
                      <p className="rounded-lg bg-violet-50/70 p-2.5 leading-relaxed text-violet-800">
                        <span className="mb-0.5 block font-semibold">Evaluator feedback</span>
                        {q.aiFeedback}
                      </p>
                    )}
                  </div>
                </details>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-5">
          <section className="card p-5">
            <h2 className="section-title mb-3 flex items-center gap-1.5">
              <Target size={15} className="text-violet-500" /> Topic performance
            </h2>
            <div className="space-y-3">
              {result.topicResults.map((topicResult) => {
                const update = result.performance.find((p) => p.topic === topicResult.topic);
                return (
                  <div key={topicResult.topic} className="rounded-xl border border-slate-100 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="min-w-0 truncate text-[13px] font-semibold text-navy-900">
                        {topicResult.topic}
                      </p>
                      <span className={`text-sm font-bold ${scoreTone(topicResult.score)}`}>
                        {Math.round(topicResult.score)}%
                      </span>
                    </div>
                    <ProgressBar value={topicResult.score} height={6} className="mt-2" />
                    <p className="mt-1.5 text-[11px] text-slate-400">
                      {topicResult.correct}/{topicResult.total} correct
                      {update ? ` · attempt ${update.attempts} · avg ${Math.round(update.average)}%` : ""}
                    </p>
                    {update && (
                      <div className="mt-2 rounded-lg bg-slate-50 p-2 text-[11px] leading-relaxed text-slate-600">
                        <div className="mb-1 flex flex-wrap items-center gap-1.5">
                          <LevelBadge level={update.level} />
                          <TrendBadge trend={update.trend} />
                        </div>
                        <span className="font-semibold text-navy-900">{update.guidance.levelLabel}: </span>
                        {update.guidance.action} Next difficulty:{" "}
                        <span className="font-semibold">{update.guidance.nextDifficulty}</span>.
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          <section className="card p-5">
            <h2 className="section-title mb-3 flex items-center gap-1.5">
              <Lightbulb size={15} className="text-amber-500" /> Suggested revision
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {result.topicResults
                .filter((t) => t.score < thresholds.strong)
                .sort((a, b) => a.score - b.score)
                .slice(0, 4)
                .map((t) => (
                  <Link
                    key={t.topic}
                    href={`/quizzes?subject=${encodeURIComponent(result.assessment.subject)}&topic=${encodeURIComponent(t.topic)}&count=5`}
                    className="chip border-slate-200 bg-white hover:border-violet-300 hover:text-violet-700"
                  >
                    {t.topic}
                  </Link>
                ))}
              {!result.topicResults.some((t) => t.score < thresholds.strong) && (
                <p className="text-xs text-emerald-700">
                  Every topic is at or above {thresholds.strong}% — move to the next roadmap topic.
                </p>
              )}
            </div>
            <Link
              href="/roadmap"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-violet-600 hover:text-violet-700"
            >
              Open roadmap <ArrowRight size={12} />
            </Link>
          </section>

          <section className="card p-5">
            <h2 className="section-title mb-3 flex items-center gap-1.5">
              <Clock3 size={15} className="text-slate-400" /> Recent attempts
            </h2>
            <div className="space-y-2">
              {history.slice(0, 4).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => void openHistory(item.id)}
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-left text-xs transition hover:bg-slate-50"
                >
                  <span className="min-w-0">
                    <span className="block truncate font-medium text-navy-900">{item.topic}</span>
                    <span className="text-[10px] text-slate-400">
                      {formatRelative(item.completedAt ?? item.createdAt)}
                    </span>
                  </span>
                  {item.status === "completed" ? (
                    <span className={`font-bold ${scoreTone(item.score)}`}>{Math.round(item.score ?? 0)}%</span>
                  ) : (
                    <StatusBadge status="in_progress" />
                  )}
                </button>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  ) : null;

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow={isQuiz ? "Quiz Generator" : "Smart Assessment"}
        title={isQuiz ? "Practice quizzes" : "Assessments"}
        subtitle={
          isQuiz
            ? "Generate focused practice on demand, scored instantly, with revision suggestions."
            : "AI-generated questions across your subjects. Every result updates your adaptive roadmap."
        }
        actions={
          view !== "configure" ? (
            <button
              type="button"
              onClick={() => {
                setView("configure");
                setResult(null);
                setCurrent(null);
                setAnswers({});
                setError(null);
                setNotice(null);
              }}
              className="btn-secondary btn-sm"
            >
              <ArrowLeft size={14} /> Back to setup
            </button>
          ) : (
            <Link href="/analytics" className="btn-secondary btn-sm">
              <BookOpen size={14} /> View analytics
            </Link>
          )
        }
      />

      {error && view === "configure" && (
        <div className="mb-4 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <TriangleAlert size={13} className="mt-0.5 shrink-0" />
          {error}
        </div>
      )}

      {view === "configure" && configureView}
      {view === "taking" && takingView}
      {view === "results" && resultsView}
    </div>
  );
}
