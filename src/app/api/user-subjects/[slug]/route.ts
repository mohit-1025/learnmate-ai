import { NextResponse } from "next/server";
import { ApiError, requireApiUser, route } from "@/lib/api";
import { getSubject } from "@/lib/db";
import { isEnrolledSubject, removeUserSubject } from "@/lib/user-subjects";

export const DELETE = route(
  async (_req, ctx: { params: Promise<{ slug: string }> }) => {
    const user = await requireApiUser();
    const { slug } = await ctx.params;

    const subject = await getSubject(decodeURIComponent(slug));
    if (!subject) throw new ApiError(404, "Subject not found.");
    if (!(await isEnrolledSubject(user.id, subject.id))) {
      throw new ApiError(404, "This subject is not in My Subjects.");
    }

    await removeUserSubject(user.id, subject.id);
    return NextResponse.json({ ok: true, slug: subject.slug });
  }
);
