import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { route } from "@/lib/api";
import type { SubjectWithTopics } from "@/lib/dto";

export const GET = route(async () => {
  const subjects = db
    .prepare("SELECT * FROM subjects ORDER BY position ASC")
    .all() as {
    id: string;
    slug: string;
    name: string;
    description: string;
    icon: string;
    accent: string;
  }[];
  const topics = db
    .prepare("SELECT subject_id, slug, name, description, position FROM topics ORDER BY position ASC")
    .all() as {
    subject_id: string;
    slug: string;
    name: string;
    description: string;
    position: number;
  }[];

  const payload: SubjectWithTopics[] = subjects.map((s) => ({
    slug: s.slug,
    name: s.name,
    description: s.description,
    icon: s.icon,
    accent: s.accent,
    topics: topics
      .filter((t) => t.subject_id === s.id)
      .map((t) => ({ slug: t.slug, name: t.name, description: t.description })),
  }));

  return NextResponse.json({ subjects: payload });
});
