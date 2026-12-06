import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseBody, requireApiUser, route } from "@/lib/api";
import { getOrCreateSubject } from "@/lib/subject-registry";
import { prepareSubjectTopics } from "@/lib/subject-topics";
import {
  enrollSubject,
  isEnrolledSubject,
  listUserSubjectSummaries,
} from "@/lib/user-subjects";
import { db } from "@/lib/db";
import { ensureRoadmap, seedSubjectRecommendation } from "@/lib/adaptive";

const schema = z.object({
  name: z.string().trim().min(2, "Subject names need at least 2 characters.").max(80),
});

const MAX_SUBJECTS = 20;

export const GET = route(async () => {
  const user = await requireApiUser();
  const subjects = (await listUserSubjectSummaries(user.id)).map((summary) => ({
    slug: summary.subject.slug,
    name: summary.subject.name,
    icon: summary.subject.icon,
    accent: summary.subject.accent,
    totalTopics: summary.totalTopics,
    completed: summary.completed,
    percent: summary.percent,
    avgScore: summary.avgScore,
    attempts: summary.attempts,
    addedAt: summary.addedAt,
  }));
  return NextResponse.json({ subjects });
});

export const POST = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, schema);
  const name = input.name.replace(/\s+/g, " ");

  const { subject, created } = await getOrCreateSubject(name);

  if (await isEnrolledSubject(user.id, subject.id)) {
    throw new ApiError(409, `${subject.name} is already in My Subjects.`);
  }

  const count = (
    await db.prepare("SELECT COUNT(*) AS n FROM user_subjects WHERE user_id = ?").get<{
      n: number;
    }>(user.id)
  )!.n;
  if (count >= MAX_SUBJECTS) {
    throw new ApiError(400, `You can track up to ${MAX_SUBJECTS} subjects at a time.`);
  }

  await enrollSubject(user.id, subject.id);

  let preparation;
  try {
    preparation = await prepareSubjectTopics(subject.id, subject.name);
  } catch (err) {
    console.warn(
      "[subjects] Topic preparation failed:",
      err instanceof Error ? err.message : err
    );
    preparation = { source: "fallback" as const, count: 0 };
  }

  await ensureRoadmap(user.id, [subject.slug]);
  await seedSubjectRecommendation(user.id, subject.slug);

  return NextResponse.json(
    {
      subject: {
        slug: subject.slug,
        name: subject.name,
        description: subject.description,
        icon: subject.icon,
        accent: subject.accent,
      },
      createdSubject: created,
      topics: preparation,
    },
    { status: 201 }
  );
});
