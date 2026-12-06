import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseBody, route } from "@/lib/api";
import {
  createSession,
  findUserByEmail,
  getProfile,
  setSessionCookie,
  verifyPassword,
} from "@/lib/auth";

const schema = z.object({
  email: z.string().trim().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const POST = route(async (req) => {
  const { email, password } = await parseBody(req, schema);
  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(password, user.password_hash)) {
    throw new ApiError(401, "Email or password is incorrect.");
  }
  const { token, expires } = await createSession(user.id);
  await setSessionCookie(token, expires);
  const profile = await getProfile(user.id);
  return NextResponse.json({
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      onboardingComplete: profile?.onboardingComplete ?? false,
    },
  });
});
