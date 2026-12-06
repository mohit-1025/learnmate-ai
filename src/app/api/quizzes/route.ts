import { NextResponse } from "next/server";
import { z } from "zod";
import { parseBody, requireApiUser, route } from "@/lib/api";
import { createAssessment, listAssessments } from "@/lib/assessment-service";

const schema = z.object({
  subject: z.string().trim().min(1, "Choose a subject."),
  topic: z.string().trim().max(160).default("Mixed topics"),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("intermediate"),
  count: z.number().int().min(3, "At least 3 questions.").max(15, "At most 15 questions.").default(5),
  format: z.enum(["mixed", "mcq", "truefalse", "short"]).default("mixed"),
});

export const POST = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, schema);
  const result = await createAssessment(user, input, "quiz");
  return NextResponse.json(result, { status: 201 });
});

export const GET = route(async () => {
  const user = await requireApiUser();
  return NextResponse.json({ assessments: await listAssessments(user.id, "quiz") });
});
