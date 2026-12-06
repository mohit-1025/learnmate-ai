"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowUpDown, Search, SlidersHorizontal, X } from "lucide-react";
import { LevelBadge, TrendBadge } from "@/components/ui";
import { formatRelative, scoreTone } from "@/lib/format";
import type { AnalyticsData } from "@/lib/dto";

type Topic = AnalyticsData["topicTable"][number];
type SortKey = "avgDesc" | "avgAsc" | "attempts" | "recent";

const LEVELS = [
  { value: "all", label: "All levels" },
  { value: "strong", label: "Strong" },
  { value: "proficient", label: "On track" },
  { value: "developing", label: "Developing" },
  { value: "foundational", label: "Foundational" },
];

export function TopicTable({ topics }: { topics: Topic[] }) {
  const [query, setQuery] = useState("");
  const [level, setLevel] = useState("all");
  const [sort, setSort] = useState<SortKey>("avgAsc");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = topics.filter((t) => {
      if (level !== "all" && t.level !== level) return false;
      if (!q) return true;
      return (
        t.topic.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.difficulty.toLowerCase().includes(q)
      );
    });
    const sorted = [...rows];
    if (sort === "avgDesc") sorted.sort((a, b) => b.avgScore - a.avgScore);
    else if (sort === "avgAsc") sorted.sort((a, b) => a.avgScore - b.avgScore);
    else if (sort === "attempts") sorted.sort((a, b) => b.attempts - a.attempts);
    else
      sorted.sort((a, b) =>
        String(b.lastStudiedAt ?? "").localeCompare(String(a.lastStudiedAt ?? ""))
      );
    return sorted;
  }, [topics, query, level, sort]);

  const hasFilters = query.trim() !== "" || level !== "all" || sort !== "avgAsc";

  return (
    <section className="card p-5">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="section-title">Topic performance</h2>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {filtered.length} of {topics.length} topics · every number is calculated from stored
            attempts
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search topics…"
              className="input h-9 w-full min-w-[170px] pl-8 text-xs"
            />
          </div>
          <select
            value={level}
            onChange={(event) => setLevel(event.target.value)}
            className="select h-9 w-auto min-w-[130px] text-xs"
            aria-label="Filter by knowledge level"
          >
            {LEVELS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            className="select h-9 w-auto min-w-[140px] text-xs"
            aria-label="Sort topics"
          >
            <option value="avgAsc">Lowest score first</option>
            <option value="avgDesc">Highest score first</option>
            <option value="attempts">Most attempts</option>
            <option value="recent">Recently studied</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setLevel("all");
                setSort("avgAsc");
              }}
              className="btn-ghost btn-sm text-slate-500"
            >
              <X size={13} /> Reset
            </button>
          )}
        </div>
      </div>

      <div className="overflow-x-auto scroll-thin">
        <table className="w-full min-w-[760px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-slate-100 text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <th className="px-2 py-2.5">Topic</th>
              <th className="px-2 py-2.5">Subject</th>
              <th className="px-2 py-2.5 text-right">
                <span className="inline-flex items-center gap-1">
                  Avg <ArrowUpDown size={10} />
                </span>
              </th>
              <th className="px-2 py-2.5 text-right">Latest</th>
              <th className="px-2 py-2.5 text-right">Best</th>
              <th className="px-2 py-2.5 text-right">Attempts</th>
              <th className="px-2 py-2.5">Trend</th>
              <th className="px-2 py-2.5">Level</th>
              <th className="px-2 py-2.5">Difficulty</th>
              <th className="px-2 py-2.5">Last studied</th>
              <th className="px-2 py-2.5" />
            </tr>
          </thead>
          <tbody>
            {filtered.map((topic) => (
              <tr
                key={`${topic.subject}-${topic.topic}`}
                className="border-b border-slate-50 transition hover:bg-slate-50/60"
              >
                <td className="px-2 py-2.5 font-semibold text-navy-900">{topic.topic}</td>
                <td className="px-2 py-2.5 text-slate-500">{topic.subject}</td>
                <td className={`px-2 py-2.5 text-right font-bold ${scoreTone(topic.avgScore)}`}>
                  {Math.round(topic.avgScore)}%
                </td>
                <td className={`px-2 py-2.5 text-right ${scoreTone(topic.latestScore)}`}>
                  {Math.round(topic.latestScore)}%
                </td>
                <td className="px-2 py-2.5 text-right text-slate-500">
                  {Math.round(topic.bestScore)}%
                </td>
                <td className="px-2 py-2.5 text-right text-slate-500">{topic.attempts}</td>
                <td className="px-2 py-2.5">
                  <TrendBadge trend={topic.trend} />
                </td>
                <td className="px-2 py-2.5">
                  <LevelBadge level={topic.level} />
                </td>
                <td className="px-2 py-2.5">
                  <span className="badge bg-slate-100 capitalize text-slate-500">
                    {topic.difficulty}
                  </span>
                </td>
                <td className="px-2 py-2.5 text-slate-400">
                  {topic.lastStudiedAt ? formatRelative(topic.lastStudiedAt) : "—"}
                </td>
                <td className="px-2 py-2.5 text-right">
                  <Link
                    href={`/tutor?subject=${encodeURIComponent(topic.subject)}&topic=${encodeURIComponent(topic.topic)}`}
                    className="text-[11px] font-semibold text-violet-600 hover:text-violet-700"
                  >
                    Review
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {!filtered.length && (
        <div className="flex flex-col items-center gap-2 py-8 text-center">
          <SlidersHorizontal size={18} className="text-slate-300" />
          <p className="text-sm font-medium text-slate-500">No topics match these filters.</p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setLevel("all");
              setSort("avgAsc");
            }}
            className="btn-secondary btn-sm mt-1"
          >
            Reset filters
          </button>
        </div>
      )}

      {hasFilters && filtered.length > 0 && (
        <p className="mt-3 flex items-center gap-1 text-[10px] text-slate-400">
          <SlidersHorizontal size={10} /> Sorted by{" "}
          {sort === "avgAsc"
            ? "lowest score"
            : sort === "avgDesc"
              ? "highest score"
              : sort === "attempts"
                ? "attempts"
                : "recent activity"}
          . Filters apply to all columns.
        </p>
      )}
    </section>
  );
}
