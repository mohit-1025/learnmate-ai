import type { ReactNode } from "react";
import {
  Atom,
  Binary,
  BookOpen,
  BrainCircuit,
  Code2,
  GraduationCap,
  Loader2,
  Sigma,
} from "lucide-react";

export function Logo({ compact = false, light = false }: { compact?: boolean; light?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br from-violet-600 to-electric-600 text-white shadow-glow">
        <GraduationCap size={20} strokeWidth={2.2} />
        <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-emerald-400 ring-2 ring-white" />
      </span>
      {!compact && (
        <span className="flex flex-col leading-tight">
          <span
            className={`font-display text-[19px] font-extrabold tracking-tight ${
              light ? "text-white" : "text-navy-900"
            }`}
          >
            LearnMate<span className="text-violet-500"> AI</span>
          </span>
          <span
            className={`text-[10px] font-medium tracking-wide ${
              light ? "text-white/60" : "text-slate-400"
            }`}
          >
            Learning that understands you
          </span>
        </span>
      )}
    </span>
  );
}

const SUBJECT_ICONS: Record<string, typeof BookOpen> = {
  BrainCircuit,
  Binary,
  Sigma,
  Atom,
  Code2,
};

export function SubjectIcon({
  name,
  size = 20,
  className,
}: {
  name: string;
  size?: number;
  className?: string;
}) {
  const Icon = SUBJECT_ICONS[name] ?? BookOpen;
  return <Icon size={size} className={className} />;
}

export function Spinner({ size = 16, className = "" }: { size?: number; className?: string }) {
  return <Loader2 size={size} className={`animate-spin ${className}`} />;
}

export function StatCard({
  icon,
  label,
  value,
  hint,
  accent = "#7c3aed",
}: {
  icon: ReactNode;
  label: string;
  value: ReactNode;
  hint?: string;
  accent?: string;
}) {
  return (
    <div className="stat-card">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="stat-label">{label}</p>
          <p className="mt-1.5 stat-value">{value}</p>
        </div>
        <span
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
          style={{ backgroundColor: `${accent}14`, color: accent }}
        >
          {icon}
        </span>
      </div>
      {hint && <p className="mt-2 text-xs text-slate-400">{hint}</p>}
    </div>
  );
}

export function ProgressBar({
  value,
  color = "#7c3aed",
  height = 8,
  className = "",
}: {
  value: number;
  color?: string;
  height?: number;
  className?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  return (
    <div
      className={`w-full overflow-hidden rounded-full bg-slate-100 ${className}`}
      style={{ height }}
      role="progressbar"
      aria-valuenow={Math.round(clamped)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className="h-full rounded-full transition-all duration-700"
        style={{ width: `${clamped}%`, backgroundColor: color }}
      />
    </div>
  );
}

export function ScoreRing({
  value,
  size = 68,
  stroke = 6,
  color,
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  label?: string;
}) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const accent = color ?? (clamped >= 85 ? "#059669" : clamped >= 65 ? "#2563eb" : clamped >= 40 ? "#d97706" : "#e11d48");
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none" stroke="var(--chart-track)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={accent}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference - (clamped / 100) * circumference}
          className="transition-all duration-700"
        />
      </svg>
      <span className="absolute flex flex-col items-center">
        <span className="font-display text-sm font-bold text-navy-900">{Math.round(clamped)}%</span>
        {label && <span className="text-[9px] font-medium uppercase tracking-wide text-slate-400">{label}</span>}
      </span>
    </div>
  );
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-white/60 px-6 py-10 text-center">
      <span className="mb-3 grid h-12 w-12 place-items-center rounded-2xl bg-violet-50 text-violet-600">
        {icon}
      </span>
      <h3 className="font-display text-base font-bold text-navy-900">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function LevelBadge({ level }: { level: string }) {
  const map: Record<string, { label: string; className: string }> = {
    strong: { label: "Strong", className: "bg-emerald-50 text-emerald-700" },
    proficient: { label: "On track", className: "bg-blue-50 text-blue-700" },
    developing: { label: "Developing", className: "bg-amber-50 text-amber-700" },
    foundational: { label: "Foundational", className: "bg-rose-50 text-rose-700" },
  };
  const item = map[level] ?? { label: level, className: "bg-slate-100 text-slate-600" };
  return <span className={`badge ${item.className}`}>{item.label}</span>;
}

export function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; className: string }> = {
    completed: { label: "Completed", className: "bg-emerald-50 text-emerald-700" },
    in_progress: { label: "In progress", className: "bg-blue-50 text-blue-700" },
    needs_practice: { label: "Needs practice", className: "bg-amber-50 text-amber-700" },
    upcoming: { label: "Upcoming", className: "bg-slate-100 text-slate-500" },
  };
  const item = map[status] ?? { label: status, className: "bg-slate-100 text-slate-600" };
  return <span className={`badge ${item.className}`}>{item.label}</span>;
}

export function TrendBadge({ trend }: { trend: string }) {
  if (trend === "improving") {
    return <span className="badge bg-emerald-50 text-emerald-700">↑ Improving</span>;
  }
  if (trend === "declining") {
    return <span className="badge bg-rose-50 text-rose-600">↓ Declining</span>;
  }
  return <span className="badge bg-slate-100 text-slate-500">→ Steady</span>;
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  actions,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  actions?: ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
      <div>
        {eyebrow && (
          <p className="mb-1 text-[11px] font-bold uppercase tracking-widest text-violet-600">{eyebrow}</p>
        )}
        <h1 className="page-title">{title}</h1>
        {subtitle && <p className="page-subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
