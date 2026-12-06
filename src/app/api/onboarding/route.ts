import { NextResponse } from "next/server";
import { z } from "zod";
import { parseBody, requireApiUser, route } from "@/lib/api";
import { db } from "@/lib/db";
import { getProfile } from "@/lib/auth";
import { newId } from "@/lib/types";

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  educationLevel: z.string().trim().min(1, "Choose your education level.").max(80),
  branch: z.string().trim().max(80).default(""),
  learningGoals: z.string().trim().max(500).default(""),
  knowledgeLevel: z.enum(["beginner", "intermediate", "advanced"]),
  explanationStyle: z.enum(["simple", "examples", "mathematical", "visual", "coding"]),
});

export const POST = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, schema);

  const existing = await getProfile(user.id);
  const wasComplete = existing?.onboardingComplete ?? false;

  if (input.name && input.name !== user.name) {
    await db.prepare("UPDATE users SET name = ? WHERE id = ?").run(input.name, user.id);
  }

  // Subjects now live in My Subjects (user_subjects); the legacy profile column
  // is intentionally left untouched for existing learners.
  await db.prepare(
    `INSERT INTO profiles (user_id, education_level, branch, knowledge_level, explanation_style,
       learning_goals, onboarding_complete, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, datetime('now'))
     ON CONFLICT(user_id) DO UPDATE SET
       education_level = excluded.education_level,
       branch = excluded.branch,
       knowledge_level = excluded.knowledge_level,
       explanation_style = excluded.explanation_style,
       learning_goals = excluded.learning_goals,
       onboarding_complete = 1,
       updated_at = datetime('now')`
  ).run(
    user.id,
    input.educationLevel,
    input.branch,
    input.knowledgeLevel,
    input.explanationStyle,
    input.learningGoals
  );

  if (!wasComplete) {
    await db.prepare(
      `INSERT INTO activities (id, user_id, kind, title, detail, duration_min)
       VALUES (?, ?, 'onboarding', ?, ?, 0)`
    ).run(
      newId(),
      user.id,
      "Completed onboarding",
      "Set learning preferences — subjects are chosen in My Subjects"
    );
  }

  return NextResponse.json({ profile: await getProfile(user.id) });
});
