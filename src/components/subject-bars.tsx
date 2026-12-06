"use client";

import Link from "next/link";
import { ArrowRight, X } from "lucide-react";
import { ProgressBar, Spinner, SubjectIcon } from "@/components/ui";

export type SubjectBarItem = {
  slug: string;
  name: string;
  icon: string;
  accent: string;
  percent: number;
  completed: number;
  total: number;
  avgScore: number | null;
  attempts: number;
};

export function SubjectBars({
  items,
  hrefBase,
  onRemove,
  removingSlug,
}: {
  items: SubjectBarItem[];
  hrefBase: string;
  onRemove?: (slug: string) => void;
  removingSlug?: string | null;
}) {
  if (!items.length) return null;
  return (
    <div className="space-y-2.5">
      {items.map((item) => (
        <div
          key={item.slug}
          className="group flex items-center gap-2 rounded-2xl border border-slate-200 bg-white p-3 pr-2.5 transition hover:border-violet-200 hover:shadow-card"
        >
          <Link
            href={`${hrefBase}?subject=${encodeURIComponent(item.slug)}`}
            className="flex min-w-0 flex-1 items-center gap-3"
          >
            <span
              className="grid h-10 w-10 shrink-0 place-items-center rounded-xl"
              style={{ backgroundColor: `${item.accent}14`, color: item.accent }}
            >
              <SubjectIcon name={item.name} size={18} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center justify-between gap-2">
                <span className="truncate text-[13px] font-bold text-navy-900">{item.name}</span>
                <span className="shrink-0 text-xs font-bold text-navy-900">{item.percent}%</span>
              </span>
              <span className="mt-1.5 block">
                <ProgressBar value={item.percent} color={item.accent} height={6} />
              </span>
              <span className="mt-1 flex flex-wrap items-center gap-x-1.5 text-[11px] text-slate-400">
                <span>
                  {item.completed}/{item.total} topics
                </span>
                {item.attempts > 0 && (
                  <>
                    <span className="text-slate-300">·</span>
                    <span>{item.avgScore === null ? "—" : `${Math.round(item.avgScore)}% avg`}</span>
                  </>
                )}
              </span>
            </span>
          </Link>
          {onRemove ? (
            <button
              type="button"
              onClick={() => onRemove(item.slug)}
              disabled={removingSlug === item.slug}
              title={`Remove ${item.name}`}
              aria-label={`Remove ${item.name} from My Subjects`}
              className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-rose-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-60"
            >
              {removingSlug === item.slug ? <Spinner size={13} /> : <X size={16} strokeWidth={2.6} />}
            </button>
          ) : (
            <ArrowRight size={15} className="shrink-0 text-slate-300" />
          )}
        </div>
      ))}
    </div>
  );
}
