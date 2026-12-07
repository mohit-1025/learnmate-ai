import Link from "next/link";
import { Fragment } from "react";
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BrainCircuit,
  Check,
  CircleCheck,
  Clock3,
  Compass,
  GraduationCap,
  LineChart,
  Lock,
  Map,
  MessageSquareText,
  RefreshCw,
  Route,
  ScanSearch,
  Sparkles,
  Target,
  TrendingUp,
  Users,
  Wand2,
  Zap,
} from "lucide-react";
import { Logo } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-toggle";

const FEATURES = [
  {
    icon: MessageSquareText,
    accent: "#7c3aed",
    title: "AI Personal Tutor",
    description:
      "Ask anything and get explanations shaped to your level, preferred style and past assessment results — with instant controls for simpler, maths, code or examples.",
  },
  {
    icon: ScanSearch,
    accent: "#2563eb",
    title: "Smart Assessment Engine",
    description:
      "Generate dynamic multiple-choice, true/false and short-answer questions, then get deterministic scoring plus AI feedback on your reasoning.",
  },
  {
    icon: Wand2,
    accent: "#d97706",
    title: "Adaptive Learning Engine",
    description:
      "Scores drive real decisions: strong topics unlock advanced work, weak topics trigger re-teaching, simpler explanations and beginner exercises.",
  },
  {
    icon: Map,
    accent: "#059669",
    title: "Personalised Roadmap",
    description:
      "A visual path for every subject that updates itself as you learn — upcoming, in progress, completed or needs practice.",
  },
  {
    icon: LineChart,
    accent: "#0891b2",
    title: "Learning Analytics",
    description:
      "Track scores, streaks, subject performance, strongest concepts and improvement trends — calculated from your real learning records.",
  },
  {
    icon: Lock,
    accent: "#e11d48",
    title: "Private & Persistent",
    description:
      "Your progress, conversations and results are stored securely on the server, so your tutor remembers exactly where you left off.",
  },
];

const LOOP = ["Assess", "Analyse", "Personalise", "Teach", "Practise", "Evaluate", "Adapt"];

const PROBLEMS = [
  {
    icon: Users,
    title: "One pace for everyone",
    text: "Traditional platforms serve the same lesson to a beginner and an advanced learner — so someone is always bored or lost.",
  },
  {
    icon: Clock3,
    title: "No memory of you",
    text: "Most tools forget yesterday's results. Without a record of what you know, every session starts from zero.",
  },
  {
    icon: Target,
    title: "No feedback loop",
    text: "A quiz score alone doesn't tell you what to study next. Without adaptation, practice stops improving outcomes.",
  },
];

const EXAMPLES = [
  { topic: "Classification", score: 90, action: "Advanced exercises · move ahead", tone: "emerald" },
  { topic: "Regression", score: 45, action: "Extra practice · more examples", tone: "amber" },
  { topic: "Overfitting", score: 30, action: "Re-teach from basics", tone: "rose" },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white">
      <header className="sticky top-0 z-40 border-b border-slate-200/60 bg-white/85 backdrop-blur-lg">
        <div className="container-page flex h-16 items-center justify-between">
          <Link href="/" aria-label="LearnMate AI home">
            <Logo />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            <a href="#features" className="nav-link">
              Features
            </a>
            <a href="#how-it-works" className="nav-link">
              How it works
            </a>
            <a href="#about" className="nav-link">
              Why LearnMate
            </a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link href="/login" className="btn-ghost btn-md hidden sm:inline-flex">
              Log in
            </Link>
            <Link href="/register" className="btn-primary btn-md">
              Get started
              <ArrowRight size={15} />
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="relative overflow-hidden">
        <div className="hero-grid absolute inset-0" />
        <div className="soft-orb absolute -left-24 top-10 h-72 w-72 rounded-full bg-violet-300" />
        <div className="soft-orb absolute -right-20 top-40 h-80 w-80 rounded-full bg-electric-200" />
        <div className="container-page relative grid items-center gap-14 py-16 lg:grid-cols-[1.05fr_0.95fr] lg:py-24">
          <div className="animate-fade-up">
            <span className="section-eyebrow">
              <Sparkles size={13} />
              Adaptive AI learning platform
            </span>
            <h1 className="font-display text-[42px] font-extrabold leading-[1.06] tracking-tight text-navy-900 sm:text-[56px]">
              Learning That <span className="gradient-text">Understands You.</span>
            </h1>
            <p className="mt-5 max-w-xl text-[17px] leading-relaxed text-slate-500">
              Your personal AI tutor that discovers what you know, identifies what you don&apos;t
              and creates a learning journey designed entirely around you.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/register" className="btn-primary btn-lg">
                Start learning free
                <ArrowRight size={17} />
              </Link>
              <a href="#how-it-works" className="btn-secondary btn-lg">
                See how it works
              </a>
            </div>
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CircleCheck size={15} className="text-emerald-500" /> Personalised in minutes
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CircleCheck size={15} className="text-emerald-500" /> Any subject, any level
              </span>
              <span className="inline-flex items-center gap-1.5">
                <CircleCheck size={15} className="text-emerald-500" /> No credit card
              </span>
            </div>
          </div>

          {/* Product preview */}
          <div className="relative animate-fade-in">
            <div className="card relative overflow-hidden p-5 shadow-float">
              <div className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-violet-100/70 blur-2xl" />
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-rose-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-amber-300" />
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-300" />
                </div>
                <span className="chip text-[10px]">
                  <Zap size={11} className="text-amber-500" /> 6-day streak
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Dashboard</p>
                  <p className="font-display text-lg font-bold text-navy-900">Welcome back, Aarav</p>
                </div>
                <span className="grid h-9 w-9 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-electric-500 text-xs font-bold text-white">
                  AR
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2.5">
                {[
                  { label: "Avg score", value: "82%", accent: "#7c3aed" },
                  { label: "Topics done", value: "12", accent: "#2563eb" },
                  { label: "Hours", value: "18.5", accent: "#059669" },
                ].map((s) => (
                  <div key={s.label} className="rounded-xl border border-slate-100 bg-slate-50/70 p-2.5">
                    <p className="text-[10px] font-medium text-slate-400">{s.label}</p>
                    <p className="font-display text-base font-bold" style={{ color: s.accent }}>
                      {s.value}
                    </p>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-xl border border-slate-100 bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-[11px] font-bold text-navy-900">Machine Learning roadmap</p>
                  <span className="text-[10px] font-semibold text-violet-600">62% complete</span>
                </div>
                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-[62%] rounded-full bg-gradient-to-r from-violet-500 to-electric-500" />
                </div>
                <div className="mt-3 space-y-2">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-600">Classification</span>
                    <span className="badge bg-emerald-50 text-emerald-700">90%</span>
                  </div>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-medium text-slate-600">Regression</span>
                    <span className="badge bg-amber-50 text-amber-700">45%</span>
                  </div>
                </div>
              </div>

              <div className="mt-3.5 rounded-xl border border-violet-100 bg-violet-50/60 p-3">
                <div className="flex items-start gap-2.5">
                  <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-violet-600 text-white">
                    <Sparkles size={12} />
                  </span>
                  <div>
                    <p className="text-[11px] font-bold text-navy-900">Adaptive recommendation</p>
                    <p className="mt-0.5 text-[11px] leading-relaxed text-slate-600">
                      Regression dropped to 45% — here&apos;s a simpler explanation and two beginner exercises.
                    </p>
                  </div>
                </div>
              </div>
            </div>
            <div className="absolute -bottom-4 -left-4 hidden rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 shadow-card sm:flex sm:items-center sm:gap-2">
              <TrendingUp size={15} className="text-emerald-500" />
              <span className="text-[11px] font-semibold text-slate-600">Difficulty auto-adjusted</span>
            </div>
          </div>
        </div>
      </section>

      {/* Problems */}
      <section className="border-y border-slate-100 bg-slate-50/60 py-16">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <span className="section-eyebrow">The problem</span>
            <h2 className="section-title">One-size-fits-all learning fails.</h2>
            <p className="section-subtitle">
              Every student arrives with different knowledge, pace and goals. Most tools ignore
              that — LearnMate AI is built around it.
            </p>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {PROBLEMS.map((p) => (
              <div key={p.title} className="card p-6">
                <span className="grid h-11 w-11 place-items-center rounded-xl bg-navy-900 text-white">
                  <p.icon size={20} />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-navy-900">{p.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{p.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Core loop */}
      <section className="py-14">
        <div className="container-page">
          <div className="card overflow-hidden bg-navy-950 p-8 sm:p-10">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-md">
                <span className="badge bg-white/10 text-violet-200">The core learning cycle</span>
                <h2 className="mt-3 font-display text-2xl font-bold text-white sm:text-3xl">
                  A feedback loop that never stops improving.
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  Every assessment updates your knowledge profile, which reshapes what you learn
                  next. The more you learn, the more personal it becomes.
                </p>
              </div>
              <div
                className="mx-auto w-full max-w-[560px]"
                role="img"
                aria-label="Learning cycle: Assess, Analyse, Personalise, Teach, then Practise, Evaluate, Adapt and back to Assess"
              >
                {/* Below sm, the loop folds into a two-column list with step numbers. */}
                <div className="grid grid-cols-2 gap-2 sm:hidden">
                  {LOOP.map((step, i) => (
                    <span
                      key={step}
                      className="flex min-w-0 items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-3 py-2"
                    >
                      <span className="text-[10px] font-bold tabular-nums text-violet-300">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      <span className="truncate text-xs font-semibold text-white">{step}</span>
                    </span>
                  ))}
                  <span className="flex items-center gap-2 rounded-full border border-dashed border-violet-300/40 bg-violet-400/10 px-3 py-2 text-violet-200">
                    <RefreshCw size={12} />
                    <span className="text-xs font-semibold">Repeat</span>
                  </span>
                </div>

                {/* Snake loop: top row runs left to right, bottom row right to left. */}
                <div className="relative ml-auto hidden w-fit flex-col sm:flex">
                  <div className="flex items-center justify-between gap-2">
                    {LOOP.slice(0, 4).map((step, i) => (
                      <Fragment key={step}>
                        {i > 0 && (
                          <ArrowRight size={14} className="shrink-0 text-white/30" aria-hidden="true" />
                        )}
                        <span className="whitespace-nowrap rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-bold text-white">
                          {step}
                        </span>
                      </Fragment>
                    ))}
                  </div>
                  <div className="h-6" />
                  <div className="flex items-center justify-between gap-2">
                    {[...LOOP.slice(4)].reverse().map((step, i) => (
                      <Fragment key={step}>
                        {i > 0 && (
                          <ArrowLeft size={14} className="shrink-0 text-white/30" aria-hidden="true" />
                        )}
                        <span className="whitespace-nowrap rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-2 text-xs font-bold text-white">
                          {step}
                        </span>
                      </Fragment>
                    ))}
                  </div>
                  <ArrowUp
                    size={14}
                    className="absolute left-[26px] top-[39px] text-white/30"
                    aria-hidden="true"
                  />
                  <ArrowDown
                    size={14}
                    className="absolute right-[26px] top-[39px] text-white/30"
                    aria-hidden="true"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="py-16">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <span className="section-eyebrow">Features</span>
            <h2 className="section-title">Everything a personal tutor should be.</h2>
            <p className="section-subtitle">
              Six connected modules work together so your teaching experience adapts to you — not
              to an average student.
            </p>
          </div>
          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <div key={f.title} className="card group p-6 transition hover:-translate-y-0.5 hover:shadow-float">
                <span
                  className="grid h-11 w-11 place-items-center rounded-xl"
                  style={{ backgroundColor: `${f.accent}12`, color: f.accent }}
                >
                  <f.icon size={21} />
                </span>
                <h3 className="mt-4 font-display text-lg font-bold text-navy-900">{f.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{f.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="border-y border-slate-100 bg-slate-50/60 py-16">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <span className="section-eyebrow">How it works</span>
            <h2 className="section-title">Three steps to your own path.</h2>
          </div>
          <div className="mt-10 grid gap-4 md:grid-cols-3">
            {[
              {
                n: "01",
                icon: Compass,
                title: "Tell us about you",
                text: "Share your education level, goals and how you like explanations. This becomes your learning profile.",
              },
              {
                n: "02",
                icon: BrainCircuit,
                title: "Learn with your tutor",
                text: "Ask questions in your own words. Your AI tutor remembers your level, history and weak topics.",
              },
              {
                n: "03",
                icon: Route,
                title: "Improve as it adapts",
                text: "Take assessments. Scored results automatically reshape your roadmap, difficulty and recommendations.",
              },
            ].map((s) => (
              <div key={s.n} className="card relative p-6">
                <span className="font-display text-4xl font-extrabold text-slate-100">{s.n}</span>
                <span className="absolute right-6 top-6 grid h-10 w-10 place-items-center rounded-xl bg-violet-50 text-violet-600">
                  <s.icon size={19} />
                </span>
                <h3 className="mt-2 font-display text-lg font-bold text-navy-900">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-500">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Personalisation + example */}
      <section id="about" className="py-16">
        <div className="container-page grid items-center gap-12 lg:grid-cols-2">
          <div>
            <span className="section-eyebrow">Personalised learning, explained</span>
            <h2 className="section-title">Same subject. Different journey.</h2>
            <p className="section-subtitle">
              After every assessment, LearnMate recalculates your topic-level mastery and applies
              transparent adaptation rules. Nothing is guessed — the backend computes your scores,
              then the tutor changes how it teaches.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                "85–100%: strong understanding — advanced questions and move ahead.",
                "65–84%: on track — continue at the current difficulty.",
                "40–64%: more practice — simpler explanations and extra examples.",
                "Below 40%: foundations first — re-teach from basics with beginner exercises.",
              ].map((rule) => (
                <li key={rule} className="flex items-start gap-2.5 text-sm text-slate-600">
                  <Check size={17} className="mt-0.5 shrink-0 text-violet-600" />
                  {rule}
                </li>
              ))}
            </ul>
            <p className="mt-5 text-xs text-slate-400">
              Thresholds are configurable on the backend for different programs.
            </p>
          </div>

          <div className="card p-6 shadow-float">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Example · Machine Learning assessment
                </p>
                <h3 className="font-display text-lg font-bold text-navy-900">Topic-wise results</h3>
              </div>
              <span className="badge bg-violet-50 text-violet-700">Auto-adapted</span>
            </div>
            <div className="mt-5 space-y-3.5">
              {EXAMPLES.map((e) => {
                const color =
                  e.tone === "emerald" ? "#059669" : e.tone === "amber" ? "#d97706" : "#e11d48";
                return (
                  <div key={e.topic} className="rounded-xl border border-slate-100 p-3.5">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold text-navy-900">{e.topic}</span>
                      <span className="font-display font-bold" style={{ color }}>
                        {e.score}%
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${e.score}%`, backgroundColor: color }}
                      />
                    </div>
                    <p className="mt-2 inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                      <ArrowUpRight size={12} style={{ color }} />
                      {e.action}
                    </p>
                  </div>
                );
              })}
            </div>
            <p className="mt-4 rounded-xl bg-slate-50 p-3 text-[11px] leading-relaxed text-slate-500">
              The adaptive engine stores each topic&apos;s average, latest score, attempts, trend
              and difficulty — then updates the roadmap and recommendations automatically.
            </p>
          </div>
        </div>
      </section>

      {/* Audience strip */}
      <section className="border-y border-slate-100 bg-slate-50/60 py-10">
        <div className="container-page flex flex-col items-center gap-4 text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-slate-400">
            Built for every kind of learner
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            {[
              { icon: GraduationCap, label: "School students" },
              { icon: BrainCircuit, label: "College & university" },
              { icon: Target, label: "Competitive exams" },
              { icon: Compass, label: "Independent learners" },
            ].map((a) => (
              <span key={a.label} className="chip bg-white px-3.5 py-1.5 text-xs">
                <a.icon size={14} className="text-violet-600" />
                {a.label}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="py-16">
        <div className="container-page">
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-violet-700 via-violet-600 to-electric-600 px-6 py-14 text-center shadow-float sm:px-12">
            <div className="soft-orb absolute -left-16 top-0 h-56 w-56 rounded-full bg-white/30" />
            <div className="soft-orb absolute -right-10 bottom-0 h-56 w-56 rounded-full bg-electric-400/40" />
            <div className="relative">
              <span className="badge bg-white/15 text-white">Your learning, your way</span>
              <h2 className="mx-auto mt-4 max-w-2xl font-display text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Ready for a tutor that adapts to you?
              </h2>
              <p className="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-violet-100">
                Create your profile in two minutes. Take your first adaptive assessment and watch
                your learning path take shape.
              </p>
              <div className="mt-7 flex flex-wrap justify-center gap-3">
                <Link
                  href="/register"
                  className="btn btn-lg bg-white text-violet-700 hover:bg-violet-50"
                >
                  Get started free
                  <ArrowRight size={17} />
                </Link>
                <Link
                  href="/login"
                  className="btn btn-lg border border-white/30 text-white hover:bg-white/10"
                >
                  I already have an account
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="border-t border-slate-200 bg-white py-10">
        <div className="container-page flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
          <div className="max-w-sm">
            <Logo />
            <p className="mt-3 text-sm leading-relaxed text-slate-500">
              Learn Smarter. Grow Faster. Your Learning, Your Way.
            </p>
            <p className="mt-2 text-xs text-slate-400">
              Hackathon Track C — LLM Applications
              <br />
              Problem C3: A Tutor for Every Learner
            </p>
          </div>
          <div className="grid grid-cols-2 gap-8 text-sm sm:gap-14">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Product</p>
              <ul className="space-y-1.5 text-slate-500">
                <li><a href="#features" className="hover:text-navy-900">Features</a></li>
                <li><a href="#how-it-works" className="hover:text-navy-900">How it works</a></li>
                <li><a href="#about" className="hover:text-navy-900">Adaptive learning</a></li>
              </ul>
            </div>
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-400">Account</p>
              <ul className="space-y-1.5 text-slate-500">
                <li><Link href="/login" className="hover:text-navy-900">Log in</Link></li>
                <li><Link href="/register" className="hover:text-navy-900">Create account</Link></li>
                <li><a href="/login" className="hover:text-navy-900">Dashboard</a></li>
              </ul>
            </div>
          </div>
        </div>
        <div className="container-page mt-8 flex flex-col gap-2 border-t border-slate-100 pt-5 text-xs text-slate-400 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} LearnMate AI. Built for the hackathon.</p>
          <p className="inline-flex items-center gap-1.5">
            <Lock size={12} /> Scores computed on the backend · Private by design
          </p>
        </div>
      </footer>
    </div>
  );
}
