import { NextResponse } from "next/server";
import { z } from "zod";
import { parseBody, requireApiUser, route } from "@/lib/api";
import { submitAssessment } from "@/lib/assessment-service";

const schema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        answer: z.string().max(5000).default(""),
      })
    )
    .max(50),
});

export const POST = route(
  async (req, ctx: { params: Promise<{ id: string }> }) => {
    const user = await requireApiUser();
    const { id } = await ctx.params;
    const input = await parseBody(req, schema);
    const result = await submitAssessment(user.id, id, input.answers);
    return NextResponse.json(result);
  }
);
