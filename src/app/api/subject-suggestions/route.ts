import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser, route } from "@/lib/api";
import { db } from "@/lib/db";
import { searchCatalog } from "@/lib/subject-catalog";
import { chatJSON, isAiConfigured } from "@/lib/ai/client";
import { enrolledSubjectRows } from "@/lib/user-subjects";

const aiSchema = z.object({
  subjects: z.array(z.string().trim().min(2).max(80)).max(10),
});

type CacheEntry = { at: number; names: string[] };
const aiCache = new Map<string, CacheEntry>();
const AI_CACHE_MS = 10 * 60 * 1000;

async function aiSuggestions(query: string): Promise<string[]> {
  const cached = aiCache.get(query);
  if (cached && Date.now() - cached.at < AI_CACHE_MS) return cached.names;
  try {
    const result = await chatJSON({
      schema: aiSchema,
      temperature: 0.4,
      maxTokens: 400,
      messages: [
        {
          role: "system",
          content:
            "You suggest real, studyable subject names for a learning app. Reply with JSON only, never explanations.",
        },
        {
          role: "user",
          content: `A learner typed "${query}". Suggest up to 8 real subjects or fields of study that match what they may be looking for — any domain (school, university, vocational, arts, languages, technology). Prefer the learner's exact prefix when it is already a subject. Use canonical subject names. Return {"subjects":["..."]}.`,
        },
      ],
    });
    const names = result.subjects.map((s) => s.replace(/\s+/g, " ").trim()).filter(Boolean);
    aiCache.set(query, { at: Date.now(), names });
    return names;
  } catch (err) {
    console.warn(
      "[subjects] AI suggestions failed:",
      err instanceof Error ? err.message : err
    );
    return [];
  }
}

export const GET = route(async (req: NextRequest) => {
  const user = await requireApiUser();
  const query = (req.nextUrl.searchParams.get("q") ?? "").trim().slice(0, 80);
  if (query.length < 2) return NextResponse.json({ suggestions: [] });

  const enrolled = new Set(
    (await enrolledSubjectRows(user.id)).map((s) => s.name.toLowerCase())
  );
  const lower = query.toLowerCase();

  const databaseMatches = await db
    .prepare("SELECT name FROM subjects WHERE lower(name) LIKE ? ORDER BY name LIMIT 12")
    .all<{ name: string }>(`%${lower}%`);

  const names: string[] = [];
  const seen = new Set<string>();
  const push = (name: string) => {
    const clean = name.replace(/\s+/g, " ").trim();
    const key = clean.toLowerCase();
    if (!clean || clean.length < 2 || clean.length > 80) return;
    if (key === lower || enrolled.has(key) || seen.has(key)) return;
    seen.add(key);
    names.push(clean);
  };

  searchCatalog(query, 12).forEach(push);
  databaseMatches.forEach((row) => push(row.name));

  if (isAiConfigured() && names.length < 6) {
    (await aiSuggestions(query)).forEach(push);
  }

  return NextResponse.json({ suggestions: names.slice(0, 8) });
});
