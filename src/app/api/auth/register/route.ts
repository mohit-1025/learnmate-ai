import { NextResponse } from "next/server";
import { z } from "zod";
import { ApiError, parseBody, route } from "@/lib/api";
import { createSession, createUser, findUserByEmail, setSessionCookie } from "@/lib/auth";

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your full name.").max(80),
  email: z.string().trim().email("Enter a valid email address.").max(160),
  password: z.string().min(8, "Password must be at least 8 characters.").max(100),
});

export const POST = route(async (req) => {
  const { name, email, password } = await parseBody(req, schema);
  if (await findUserByEmail(email)) {
    throw new ApiError(409, "An account with this email already exists. Try signing in.");
  }
  const user = await createUser(name, email, password);
  const { token, expires } = await createSession(user.id);
  await setSessionCookie(token, expires);
  return NextResponse.json(
    {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        onboardingComplete: false,
      },
    },
    { status: 201 }
  );
});
