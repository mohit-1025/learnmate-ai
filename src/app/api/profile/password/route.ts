import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { z } from "zod";
import { ApiError, parseBody, requireApiUser, route } from "@/lib/api";
import { db } from "@/lib/db";
import { hashPassword, SESSION_COOKIE, verifyPassword } from "@/lib/auth";

const schema = z.object({
  currentPassword: z.string().min(1, "Enter your current password."),
  newPassword: z.string().min(8, "New password must be at least 8 characters.").max(100),
});

export const POST = route(async (req) => {
  const user = await requireApiUser();
  const { currentPassword, newPassword } = await parseBody(req, schema);

  const row = await db
    .prepare("SELECT password_hash FROM users WHERE id = ?")
    .get<{ password_hash: string }>(user.id);
  if (!row || !verifyPassword(currentPassword, row.password_hash)) {
    throw new ApiError(400, "Your current password is incorrect.");
  }

  await db.prepare("UPDATE users SET password_hash = ? WHERE id = ?").run(
    hashPassword(newPassword),
    user.id
  );

  const currentToken = (await cookies()).get(SESSION_COOKIE)?.value ?? "";
  await db.prepare("DELETE FROM sessions WHERE user_id = ? AND token != ?").run(
    user.id,
    currentToken
  );

  return NextResponse.json({ ok: true });
});
