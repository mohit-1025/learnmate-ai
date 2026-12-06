"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Check,
  CheckCircle2,
  Clock3,
  Flame,
  KeyRound,
  LogOut,
  Mail,
  Save,
  ShieldCheck,
  Sparkles,
  Target,
  TriangleAlert,
  UserRound,
} from "lucide-react";
import { PageHeader, ProgressBar, Spinner } from "@/components/ui";
import { formatDate, formatMinutes, initials } from "@/lib/format";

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
  { value: "beginner", title: "Just starting", hint: "Foundations first" },
  { value: "intermediate", title: "Some experience", hint: "Deepen understanding" },
  { value: "advanced", title: "Confident", hint: "Depth and edge cases" },
];

const STYLES = [
  { value: "simple", label: "Simple explanations" },
  { value: "examples", label: "Real-world examples" },
  { value: "mathematical", label: "Mathematical explanations" },
  { value: "visual", label: "Visual explanations" },
  { value: "coding", label: "Practical coding examples" },
];

export function ProfileForm({
  initial,
  stats,
  thresholds,
}: {
  initial: {
    name: string;
    email: string;
    createdAt: string;
    educationLevel: string;
    branch: string;
    knowledgeLevel: string;
    explanationStyle: string;
    learningGoals: string;
  };
  stats: {
    learningMinutes: number;
    completedTopics: number;
    totalTopics: number;
    streakDays: number;
  };
  thresholds: { strong: number; proficient: number; developing: number };
}) {
  const router = useRouter();

  const [name, setName] = useState(initial.name);
  const [educationLevel, setEducationLevel] = useState(initial.educationLevel);
  const [branch, setBranch] = useState(initial.branch);
  const [knowledgeLevel, setKnowledgeLevel] = useState(initial.knowledgeLevel);
  const [explanationStyle, setExplanationStyle] = useState(initial.explanationStyle);
  const [learningGoals, setLearningGoals] = useState(initial.learningGoals);

  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [pwSaving, setPwSaving] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);
  const [pwSaved, setPwSaved] = useState(false);

  const [loggingOut, setLoggingOut] = useState(false);

  async function saveProfile(event: React.FormEvent) {
    event.preventDefault();
    setSaveError(null);
    setSaved(false);

    if (name.trim().length < 2) {
      setSaveError("Your name needs at least 2 characters.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          educationLevel,
          branch: branch.trim(),
          knowledgeLevel,
          explanationStyle,
          learningGoals: learningGoals.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not save your profile.");
      setSaved(true);
      router.refresh();
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : "Could not save your profile.");
    } finally {
      setSaving(false);
    }
  }

  async function changePassword(event: React.FormEvent) {
    event.preventDefault();
    setPwError(null);
    setPwSaved(false);
    if (newPassword.length < 8) {
      setPwError("New password must be at least 8 characters.");
      return;
    }
    if (newPassword !== confirmPassword) {
      setPwError("The new passwords don't match.");
      return;
    }
    setPwSaving(true);
    try {
      const res = await fetch("/api/profile/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ currentPassword, newPassword }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Could not change your password.");
      setPwSaved(true);
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err) {
      setPwError(err instanceof Error ? err.message : "Could not change your password.");
    } finally {
      setPwSaving(false);
    }
  }

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="animate-fade-up">
      <PageHeader
        eyebrow="Profile & settings"
        title="Your learning profile"
        subtitle="These details drive tutor explanations, question difficulty and recommendations."
      />

      <div className="grid gap-5 lg:grid-cols-[1fr_330px]">
        <form onSubmit={saveProfile} className="space-y-5">
          <section className="card p-5 sm:p-6">
            <h2 className="section-title mb-4 flex items-center gap-1.5">
              <UserRound size={15} className="text-violet-500" /> Personal information
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">Full name</span>
                <input
                  value={name}
                  onChange={(event) => {
                    setName(event.target.value);
                    setSaved(false);
                  }}
                  className="input"
                  maxLength={80}
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">Email</span>
                <input value={initial.email} readOnly disabled className="input bg-slate-50 text-slate-500" />
                <span className="mt-1 block text-[10px] text-slate-400">
                  Email is tied to your account.
                </span>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Education level
                </span>
                <select
                  value={educationLevel}
                  onChange={(event) => {
                    setEducationLevel(event.target.value);
                    setSaved(false);
                  }}
                  className="select"
                >
                  {EDUCATION_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {level}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                  Academic branch / stream
                </span>
                <input
                  value={branch}
                  onChange={(event) => {
                    setBranch(event.target.value);
                    setSaved(false);
                  }}
                  placeholder="e.g. Computer Science, PCM, Commerce"
                  className="input"
                  maxLength={80}
                />
              </label>
            </div>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="section-title mb-4 flex items-center gap-1.5">
              <Sparkles size={15} className="text-violet-500" /> Learning preferences
            </h2>

            <div>
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                Current knowledge level
              </span>
              <div className="grid gap-2 sm:grid-cols-3">
                {LEVELS.map((level) => (
                  <button
                    key={level.value}
                    type="button"
                    onClick={() => {
                      setKnowledgeLevel(level.value);
                      setSaved(false);
                    }}
                    className={`rounded-xl border p-3 text-left transition ${
                      knowledgeLevel === level.value
                        ? "border-violet-300 bg-violet-50/70 ring-2 ring-violet-100"
                        : "border-slate-200 hover:border-violet-200"
                    }`}
                  >
                    <span className="flex items-center justify-between text-[13px] font-bold text-navy-900">
                      {level.title}
                      {knowledgeLevel === level.value && <Check size={13} className="text-violet-600" />}
                    </span>
                    <span className="mt-0.5 block text-[11px] text-slate-400">{level.hint}</span>
                  </button>
                ))}
              </div>
            </div>

            <label className="mt-4 block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                Preferred explanation style
              </span>
              <select
                value={explanationStyle}
                onChange={(event) => {
                  setExplanationStyle(event.target.value);
                  setSaved(false);
                }}
                className="select"
              >
                {STYLES.map((style) => (
                  <option key={style.value} value={style.value}>
                    {style.label}
                  </option>
                ))}
              </select>
            </label>

            <label className="mt-4 block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600">Learning goals</span>
              <textarea
                value={learningGoals}
                onChange={(event) => {
                  setLearningGoals(event.target.value);
                  setSaved(false);
                }}
                rows={3}
                maxLength={500}
                placeholder="e.g. Master ML fundamentals before placements, score 85%+ in maths"
                className="input resize-none"
              />
              <span className="mt-1 block text-right text-[10px] text-slate-400">
                {learningGoals.length}/500
              </span>
            </label>

            {saveError && (
              <div className="mt-3 flex items-start gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                <TriangleAlert size={13} className="mt-0.5 shrink-0" />
                {saveError}
              </div>
            )}
            {saved && (
              <div className="mt-3 flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                <CheckCircle2 size={13} className="mt-0.5 shrink-0" />
                Profile saved. Your tutor and recommendations now use these preferences.
              </div>
            )}

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-4">
              <p className="hidden text-[10px] text-slate-400 sm:block">
                Preferences here shape explanations and difficulty — not what you can study.
              </p>
              <button type="submit" disabled={saving} className="btn-primary btn-sm">
                {saving ? <Spinner size={14} /> : <Save size={14} />}
                {saving ? "Saving…" : "Save changes"}
              </button>
            </div>
          </section>
        </form>

        <div className="space-y-5">
          <section className="card p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-electric-500 text-sm font-bold text-white">
                {initials(initial.name)}
              </span>
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-extrabold text-navy-900">
                  {initial.name}
                </p>
                <p className="flex items-center gap-1 truncate text-[11px] text-slate-400">
                  <Mail size={10} /> {initial.email}
                </p>
              </div>
            </div>
            <p className="mt-3 rounded-lg bg-slate-50 p-2.5 text-[11px] text-slate-500">
              Member since {formatDate(initial.createdAt)}
            </p>
            <div className="mt-4 space-y-3">
              <div>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="flex items-center gap-1 text-slate-500">
                    <BookOpen size={11} /> Topics completed
                  </span>
                  <span className="font-bold text-navy-900">
                    {stats.completedTopics}/{stats.totalTopics}
                  </span>
                </div>
                <ProgressBar
                  value={stats.totalTopics ? (stats.completedTopics / stats.totalTopics) * 100 : 0}
                  height={5}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <p className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Clock3 size={10} /> Learning time
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-navy-900">
                    {formatMinutes(stats.learningMinutes)}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 p-2.5">
                  <p className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Flame size={10} /> Streak
                  </p>
                  <p className="mt-0.5 text-sm font-bold text-navy-900">
                    {stats.streakDays} {stats.streakDays === 1 ? "day" : "days"}
                  </p>
                </div>
              </div>
              <div className="rounded-lg border border-violet-100 bg-violet-50/50 p-2.5 text-[10px] leading-relaxed text-violet-700">
                <Target size={11} className="mr-1 inline" />
                Adaptation bands: {thresholds.strong}%+ advances, {thresholds.proficient}–{thresholds.strong - 1}%
                holds, {thresholds.developing}–{thresholds.proficient - 1}% adds practice, below{" "}
                {thresholds.developing}% re-teaches basics.
              </div>
            </div>
          </section>

          <section className="card p-5">
            <h2 className="section-title mb-3 flex items-center gap-1.5">
              <KeyRound size={15} className="text-violet-500" /> Change password
            </h2>
            <form onSubmit={changePassword} className="space-y-3">
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Current password
                </span>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(event) => {
                    setCurrentPassword(event.target.value);
                    setPwSaved(false);
                  }}
                  autoComplete="current-password"
                  required
                  className="input h-9 text-xs"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold text-slate-600">
                  New password
                </span>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(event) => {
                    setNewPassword(event.target.value);
                    setPwSaved(false);
                  }}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  className="input h-9 text-xs"
                />
              </label>
              <label className="block">
                <span className="mb-1 block text-[11px] font-semibold text-slate-600">
                  Confirm new password
                </span>
                <input
                  type="password"
                  value={confirmPassword}
                  onChange={(event) => {
                    setConfirmPassword(event.target.value);
                    setPwSaved(false);
                  }}
                  autoComplete="new-password"
                  minLength={8}
                  required
                  className="input h-9 text-xs"
                />
              </label>
              {pwError && (
                <p className="flex items-start gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-700">
                  <TriangleAlert size={11} className="mt-0.5 shrink-0" />
                  {pwError}
                </p>
              )}
              {pwSaved && (
                <p className="flex items-start gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] text-emerald-700">
                  <ShieldCheck size={11} className="mt-0.5 shrink-0" />
                  Password updated. Other devices were signed out.
                </p>
              )}
              <button type="submit" disabled={pwSaving} className="btn-secondary btn-sm w-full">
                {pwSaving ? <Spinner size={13} /> : <KeyRound size={13} />}
                {pwSaving ? "Updating…" : "Update password"}
              </button>
            </form>
          </section>

          <section className="card flex items-center justify-between gap-3 p-4">
            <div>
              <p className="text-[13px] font-bold text-navy-900">Account</p>
              <p className="text-[11px] text-slate-400">End your session on this device</p>
            </div>
            <button type="button" onClick={logout} disabled={loggingOut} className="btn-secondary btn-sm">
              {loggingOut ? <Spinner size={13} /> : <LogOut size={13} />} Log out
            </button>
          </section>
        </div>
      </div>
    </div>
  );
}
