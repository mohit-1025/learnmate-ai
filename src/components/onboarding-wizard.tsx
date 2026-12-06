"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Calculator,
  Check,
  Code2,
  Eye,
  GraduationCap,
  Lightbulb,
  MessageSquare,
  Sparkles,
  Target,
  Wand2,
} from "lucide-react";
import { Logo, Spinner } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-toggle";

const EDUCATION_LEVELS = [
  "School (Class 6-8)",
  "School (Class 9-10)",
  "School (Class 11-12)",
  "Undergraduate",
  "Postgraduate",
  "Competitive exam aspirant",
  "Independent learner",
];

const LEVELS = [
  {
    value: "beginner",
    title: "Just starting",
    description: "New to these subjects — start from the foundations.",
    icon: BookOpen,
  },
  {
    value: "intermediate",
    title: "Some experience",
    description: "Know the basics and want to deepen understanding.",
    icon: Target,
  },
  {
    value: "advanced",
    title: "Confident",
    description: "Comfortable with core ideas — ready for depth and edge cases.",
    icon: Sparkles,
  },
];

const STYLES = [
  {
    value: "simple",
    label: "Simple explanations",
    description: "Plain language, short sentences, definitions upfront.",
    icon: MessageSquare,
  },
  {
    value: "examples",
    label: "Real-world examples",
    description: "Lead with analogies and situations I can picture.",
    icon: Lightbulb,
  },
  {
    value: "mathematical",
    label: "Mathematical explanations",
    description: "Formulas, derivations and precise definitions.",
    icon: Calculator,
  },
  {
    value: "visual",
    label: "Visual explanations",
    description: "Describe structures, flows and mental images.",
    icon: Eye,
  },
  {
    value: "coding",
    label: "Practical coding examples",
    description: "Show working code and what it produces.",
    icon: Code2,
  },
];

const STEP_TITLES = ["About you", "How you learn"];

export function OnboardingWizard({ initialName }: { initialName: string }) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(initialName);
  const [educationLevel, setEducationLevel] = useState("");
  const [branch, setBranch] = useState("");
  const [knowledgeLevel, setKnowledgeLevel] = useState("beginner");
  const [learningGoals, setLearningGoals] = useState("");
  const [explanationStyle, setExplanationStyle] = useState("simple");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function next() {
    setError("");
    if (step === 0) {
      if (name.trim().length < 2) return setError("Please enter your full name.");
      if (!educationLevel) return setError("Choose your education level to continue.");
    }
    setStep((s) => Math.min(STEP_TITLES.length - 1, s + 1));
  }

  async function finish() {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/onboarding", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          educationLevel,
          branch,
          knowledgeLevel,
          learningGoals,
          explanationStyle,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data?.error || "Unable to save your profile.");
      router.push("/subjects");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save your profile.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      <div className="hero-grid absolute inset-x-0 top-0 h-72 opacity-70" />
      <header className="relative border-b border-slate-200/70 bg-white/80 backdrop-blur">
        <div className="container-page flex h-16 items-center justify-between">
          <Logo />
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <div className="hidden items-center gap-1.5 sm:flex">
              {STEP_TITLES.map((t, i) => (
                <div key={t} className="flex items-center gap-1.5">
                  <span
                    className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold ${
                      i < step
                        ? "bg-emerald-500 text-white"
                        : i === step
                          ? "bg-violet-600 text-white"
                          : "bg-slate-100 text-slate-400"
                    }`}
                  >
                    {i < step ? <Check size={12} /> : i + 1}
                  </span>
                  {i < STEP_TITLES.length - 1 && (
                    <span className={`h-px w-6 ${i < step ? "bg-emerald-300" : "bg-slate-200"}`} />
                  )}
                </div>
              ))}
            </div>
            <span className="text-xs font-semibold text-slate-400">
              Step {step + 1} of {STEP_TITLES.length}
            </span>
          </div>
        </div>
      </header>

      <main className="relative container-page grid gap-8 py-10 lg:grid-cols-[1fr_310px] lg:py-12">
        <div className="card animate-fade-up p-6 sm:p-8">
          <p className="text-[11px] font-bold uppercase tracking-widest text-violet-600">
            Let&apos;s personalise your learning
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-extrabold tracking-tight text-navy-900">
            {STEP_TITLES[step]}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {step === 0 && "This tells your tutor who you are and how deep to start."}
            {step === 1 && "Your tutor and recommendations will follow these preferences."}
          </p>

          <div className="mt-6">
            {step === 0 && (
              <div className="space-y-5">
                <div>
                  <label className="label" htmlFor="full-name">Full name</label>
                  <input
                    id="full-name"
                    className="input"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Your full name"
                  />
                </div>
                <div className="grid gap-5 sm:grid-cols-2">
                  <div>
                    <label className="label" htmlFor="education">Education level</label>
                    <select
                      id="education"
                      className="select"
                      value={educationLevel}
                      onChange={(e) => setEducationLevel(e.target.value)}
                    >
                      <option value="" disabled>
                        Select your level
                      </option>
                      {EDUCATION_LEVELS.map((level) => (
                        <option key={level} value={level}>
                          {level}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="label" htmlFor="branch">Branch / stream (optional)</label>
                    <input
                      id="branch"
                      className="input"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      placeholder="e.g. Computer Science, PCM, ECE"
                    />
                  </div>
                </div>
                <div>
                  <span className="label">Current knowledge level</span>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {LEVELS.map((level) => {
                      const active = knowledgeLevel === level.value;
                      return (
                        <button
                          type="button"
                          key={level.value}
                          onClick={() => setKnowledgeLevel(level.value)}
                          className={`rounded-xl border p-3.5 text-left transition ${
                            active
                              ? "border-violet-400 bg-violet-50 ring-4 ring-violet-100"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <level.icon
                            size={17}
                            className={active ? "text-violet-600" : "text-slate-400"}
                          />
                          <p className="mt-2 text-sm font-bold text-navy-900">{level.title}</p>
                          <p className="mt-0.5 text-[11px] leading-relaxed text-slate-500">
                            {level.description}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {step === 1 && (
              <div className="space-y-6">
                <div>
                  <label className="label" htmlFor="goals">Learning goals</label>
                  <textarea
                    id="goals"
                    className="textarea"
                    value={learningGoals}
                    onChange={(e) => setLearningGoals(e.target.value)}
                    placeholder="e.g. Build strong ML foundations for placements, improve calculus for exams, prepare for competitive exams…"
                  />
                  <p className="mt-1 text-[11px] text-slate-400">
                    Optional, but your tutor uses this to prioritise topics and examples.
                  </p>
                </div>
                <div>
                  <span className="label">Preferred explanation style</span>
                  <div className="grid gap-2.5 sm:grid-cols-2">
                    {STYLES.map((style) => {
                      const active = explanationStyle === style.value;
                      return (
                        <button
                          type="button"
                          key={style.value}
                          onClick={() => setExplanationStyle(style.value)}
                          className={`flex items-start gap-3 rounded-xl border p-3.5 text-left transition ${
                            active
                              ? "border-violet-400 bg-violet-50 ring-4 ring-violet-100"
                              : "border-slate-200 bg-white hover:border-slate-300"
                          }`}
                        >
                          <style.icon
                            size={17}
                            className={`mt-0.5 shrink-0 ${active ? "text-violet-600" : "text-slate-400"}`}
                          />
                          <span>
                            <span className="block text-sm font-bold text-navy-900">
                              {style.label}
                            </span>
                            <span className="mt-0.5 block text-[11px] leading-relaxed text-slate-500">
                              {style.description}
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
                <p className="rounded-lg bg-violet-50/70 px-3 py-2 text-[11.5px] leading-relaxed text-violet-700">
                  Next you&apos;ll pick subjects in <span className="font-semibold">My Subjects</span>.
                  Your education details personalise explanations — they never limit what you can
                  learn.
                </p>
              </div>
            )}
          </div>

          {error && (
            <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-3 text-[13px] font-medium text-rose-700">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              {error}
            </div>
          )}

          <div className="mt-7 flex items-center justify-between border-t border-slate-100 pt-5">
            <button
              type="button"
              onClick={() => {
                setError("");
                setStep((s) => Math.max(0, s - 1));
              }}
              disabled={step === 0 || loading}
              className="btn-ghost btn-md disabled:invisible"
            >
              <ArrowLeft size={15} /> Back
            </button>
            {step < STEP_TITLES.length - 1 ? (
              <button type="button" onClick={next} className="btn-primary btn-md">
                Continue <ArrowRight size={15} />
              </button>
            ) : (
              <button type="button" onClick={finish} disabled={loading} className="btn-primary btn-md">
                {loading ? <Spinner /> : <Wand2 size={15} />}
                {loading ? "Saving…" : "Finish setup"}
              </button>
            )}
          </div>
        </div>

        <aside className="space-y-4">
          <div className="card p-5">
            <div className="flex items-center gap-2">
              <GraduationCap size={16} className="text-violet-600" />
              <p className="text-sm font-bold text-navy-900">Your profile preview</p>
            </div>
            <dl className="mt-4 space-y-3 text-[13px]">
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Name</dt>
                <dd className="mt-0.5 font-medium text-slate-700">{name || "—"}</dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Level</dt>
                <dd className="mt-0.5 font-medium text-slate-700">
                  {educationLevel || "—"}
                  {branch ? ` · ${branch}` : ""}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Knowledge level</dt>
                <dd className="mt-0.5 font-medium text-slate-700">
                  {LEVELS.find((l) => l.value === knowledgeLevel)?.title}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Explanation style</dt>
                <dd className="mt-0.5 font-medium text-slate-700">
                  {STYLES.find((s) => s.value === explanationStyle)?.label ?? "—"}
                </dd>
              </div>
            </dl>
          </div>
          <div className="rounded-2xl border border-violet-100 bg-violet-50/70 p-5">
            <p className="flex items-center gap-2 text-sm font-bold text-violet-800">
              <Sparkles size={15} /> What happens next
            </p>
            <ul className="mt-3 space-y-2 text-[12px] leading-relaxed text-violet-900/70">
              <li>• Add any subject you want in My Subjects.</li>
              <li>• AI prepares its topic list — nearly anything can be learned.</li>
              <li>• Tutor, assessments, quizzes and roadmap follow that list.</li>
            </ul>
          </div>
        </aside>
      </main>
    </div>
  );
}
