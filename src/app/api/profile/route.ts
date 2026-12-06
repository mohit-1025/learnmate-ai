import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseBody, requireApiUser, route } from "@/lib/api";
import { db } from "@/lib/db";
import { getProfile } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  educationLevel: z.string().trim().min(1).max(80).optional(),
  branch: z.string().trim().max(80).optional(),
  learningGoals: z.string().trim().max(500).optional(),
  knowledgeLevel: z.enum(["beginner", "intermediate", "advanced"]).optional(),
  explanationStyle: z.enum(["simple", "examples", "mathematical", "visual", "coding"]).optional(),
});

export const GET = route(async () => {
  const user = await requireApiUser();
  return NextResponse.json({ profile: await getProfile(user.id), name: user.name });
});

export const PATCH = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, schema);
  const current = await getProfile(user.id);
  if (!current) throw new ApiError(400, "Complete onboarding before editing your profile.");

  if (input.name && input.name !== user.name) {
    await db.prepare("UPDATE users SET name = ? WHERE id = ?").run(input.name, user.id);
  }

  await db.prepare(
    `UPDATE profiles SET education_level = ?, branch = ?, knowledge_level = ?,
       explanation_style = ?, learning_goals = ?, updated_at = datetime('now')
     WHERE user_id = ?`
  ).run(
    input.educationLevel ?? current.educationLevel,
    input.branch ?? current.branch,
    input.knowledgeLevel ?? current.knowledgeLevel,
    input.explanationStyle ?? current.explanationStyle,
    input.learningGoals ?? current.learningGoals,
    user.id
  );

  return NextResponse.json({ profile: await getProfile(user.id) });
});
