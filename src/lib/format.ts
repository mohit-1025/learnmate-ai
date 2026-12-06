export function parseServerDate(value: string): Date {
  if (!value) return new Date(0);
  const normalized = value.includes("T") ? value : `${value.replace(" ", "T")}Z`;
  return new Date(normalized);
}

export function formatRelative(value: string): string {
  const date = parseServerDate(value);
  const diff = Date.now() - date.getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function formatDate(value: string): string {
  return parseServerDate(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatShortDate(value: string): string {
  return parseServerDate(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
  });
}

export function formatMinutes(minutes: number): string {
  if (!minutes) return "0 min";
  if (minutes < 60) return `${Math.round(minutes)} min`;
  const hours = minutes / 60;
  return `${hours >= 10 ? Math.round(hours) : Math.round(hours * 10) / 10} hr`;
}

export function scoreColor(score: number | null | undefined): string {
  if (score === null || score === undefined) return "#94a3b8";
  if (score >= 85) return "#059669";
  if (score >= 65) return "#2563eb";
  if (score >= 40) return "#d97706";
  return "#e11d48";
}

export function scoreTone(score: number | null | undefined): string {
  if (score === null || score === undefined) return "text-slate-400";
  if (score >= 85) return "text-emerald-600";
  if (score >= 65) return "text-blue-600";
  if (score >= 40) return "text-amber-600";
  return "text-rose-600";
}

export function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function greeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
