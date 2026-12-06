import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { parseBody, requireApiUser, route } from "@/lib/api";
import { createAssessment, listAssessments } from "@/lib/assessment-service";
import type { AssessmentKind } from "@/lib/types";

const createSchema = z.object({
  subject: z.string().trim().min(1, "Choose a subject."),
  topic: z.string().trim().max(160).default("Mixed topics"),
  difficulty: z.enum(["beginner", "intermediate", "advanced"]).default("intermediate"),
  count: z.number().int().min(3, "At least 3 questions.").max(15, "At most 15 questions.").default(6),
  format: z.enum(["mixed", "mcq", "truefalse", "short"]).default("mixed"),
});

export const POST = route(async (req) => {
  const user = await requireApiUser();
  const input = await parseBody(req, createSchema);
  const result = await createAssessment(user, input, "assessment");
  return NextResponse.json(result, { status: 201 });
});

export const GET = route(async (req: NextRequest) => {
  const user = await requireApiUser();
  const kindParam = req.nextUrl.searchParams.get("kind");
  const kind: AssessmentKind | undefined =
    kindParam === "quiz" ? "quiz" : kindParam === "assessment" ? "assessment" : undefined;
  return NextResponse.json({ assessments: await listAssessments(user.id, kind) });
});
