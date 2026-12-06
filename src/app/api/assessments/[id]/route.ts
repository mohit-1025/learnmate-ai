import { NextResponse } from "next/server";
import { requireApiUser, route } from "@/lib/api";
import { getAssessmentDetail } from "@/lib/assessment-service";

export const GET = route(
  async (_req, ctx: { params: Promise<{ id: string }> }) => {
    const user = await requireApiUser();
    const { id } = await ctx.params;
    return NextResponse.json(await getAssessmentDetail(user.id, id));
  }
);
