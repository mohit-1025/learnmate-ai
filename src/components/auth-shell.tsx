import Link from "next/link";
import { ArrowLeft, BrainCircuit, LineChart, Lock, Route, Sparkles } from "lucide-react";
import { Logo, ProgressBar } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-toggle";

export function AuthShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-screen bg-white lg:grid-cols-[1.02fr_0.98fr]">
      <div className="flex flex-col px-6 py-7 sm:px-10">
        <div className="flex items-center justify-between">
          <Link href="/" aria-label="LearnMate AI home">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <ThemeToggle />
            <Link href="/" className="btn-ghost btn-sm">
              <ArrowLeft size={14} /> Home
            </Link>
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center py-10">
          <div className="w-full max-w-[420px]">{children}</div>
        </div>
        <p className="text-center text-xs text-slate-400">
          Scores are computed on the backend · Your data stays private ·{" "}
          <Link href="/" className="font-medium text-slate-500 hover:text-navy-900">
            Learn more
          </Link>
        </p>
      </div>

      <div className="relative hidden overflow-hidden bg-navy-950 lg:block">
        <div className="soft-orb absolute -right-20 -top-20 h-96 w-96 rounded-full bg-violet-600/60" />
        <div className="soft-orb absolute -bottom-24 left-0 h-96 w-96 rounded-full bg-electric-600/40" />
        <div className="hero-grid absolute inset-0 opacity-40" />
        <div className="relative flex h-full flex-col justify-center px-14 py-16">
          <span className="badge w-fit bg-white/10 text-violet-200">
            <Sparkles size={12} /> Adaptive by design
          </span>
          <h2 className="mt-5 max-w-md font-display text-[34px] font-extrabold leading-tight tracking-tight text-white">
            A tutor that remembers <span className="text-violet-300">how you learn.</span>
          </h2>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-300">
            LearnMate AI profiles your knowledge, adapts difficulty after every assessment and
            builds a roadmap that changes with you.
          </p>

          <div className="mt-9 max-w-sm space-y-3.5">
            {[
              { icon: BrainCircuit, text: "AI tutor tuned to your level and weak topics" },
              { icon: Route, text: "Roadmap that updates from real assessment scores" },
              { icon: LineChart, text: "Analytics from your actual learning records" },
              { icon: Lock, text: "Private, persistent progress across sessions" },
            ].map((item) => (
              <div
                key={item.text}
                className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/5 px-4 py-3"
              >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white/10 text-violet-200">
                  <item.icon size={16} />
                </span>
                <span className="text-[13px] font-medium text-slate-200">{item.text}</span>
              </div>
            ))}
          </div>

          <div className="mt-9 max-w-sm rounded-2xl border border-white/10 bg-white/5 p-4">
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-300">
              <span>Machine Learning roadmap</span>
              <span className="text-violet-300">62%</span>
            </div>
            <div className="mt-2">
              <ProgressBar value={62} color="#a78bfa" height={6} />
            </div>
            <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400">
              <span>Classification 90%</span>
              <span className="text-amber-300">Regression 45%</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
