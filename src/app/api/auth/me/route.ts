import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

export const GET = route(async () => {
  const user = await getCurrentUser();
  return NextResponse.json({
    user: user
      ? {
          id: user.id,
          name: user.name,
          email: user.email,
          createdAt: user.createdAt,
          profile: user.profile,
          onboardingComplete: user.profile?.onboardingComplete ?? false,
        }
      : null,
  });
});
