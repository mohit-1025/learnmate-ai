import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { randomBytes, randomUUID } from "crypto";
import { db } from "./db";
import type { AuthUser, Profile } from "./types";

export const SESSION_COOKIE = "lm_session";
const SESSION_DAYS = 30;

type UserRow = {
  id: string;
  email: string;
  password_hash: string;
  name: string;
  created_at: string;
};

type ProfileRow = {
  user_id: string;
  education_level: string;
  branch: string;
  knowledge_level: string;
  explanation_style: string;
  learning_goals: string;
  subjects: string;
  onboarding_complete: number;
};

export function hashPassword(password: string): string {
  return bcrypt.hashSync(password, 10);
}

export function verifyPassword(password: string, hash: string): boolean {
  return bcrypt.compareSync(password, hash);
}

export async function findUserByEmail(email: string): Promise<UserRow | undefined> {
  return db
    .prepare("SELECT * FROM users WHERE email = ? COLLATE NOCASE")
    .get<UserRow>(email.trim());
}

export async function createUser(
  name: string,
  email: string,
  password: string
): Promise<UserRow> {
  const id = randomUUID();
  await db
    .prepare(
      "INSERT INTO users (id, email, password_hash, name) VALUES (?, ?, ?, ?)"
    )
    .run(id, email.trim().toLowerCase(), hashPassword(password), name.trim());
  await db.prepare("INSERT INTO profiles (user_id) VALUES (?)").run(id);
  return (await db.prepare("SELECT * FROM users WHERE id = ?").get<UserRow>(id))!;
}

function toProfile(row: ProfileRow): Profile {
  let subjects: string[] = [];
  try {
    subjects = JSON.parse(row.subjects);
  } catch {
    subjects = [];
  }
  return {
    userId: row.user_id,
    educationLevel: row.education_level,
    branch: row.branch,
    knowledgeLevel: row.knowledge_level,
    explanationStyle: row.explanation_style,
    learningGoals: row.learning_goals,
    subjects,
    onboardingComplete: Boolean(row.onboarding_complete),
  };
}

export async function getProfile(userId: string): Promise<Profile | null> {
  const row = await db
    .prepare("SELECT * FROM profiles WHERE user_id = ?")
    .get<ProfileRow>(userId);
  return row ? toProfile(row) : null;
}

export async function createSession(
  userId: string
): Promise<{ token: string; expires: Date }> {
  await db
    .prepare("DELETE FROM sessions WHERE expires_at < ?")
    .run(new Date().toISOString());
  const token = randomBytes(32).toString("base64url");
  const expires = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  await db
    .prepare("INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)")
    .run(token, userId, expires.toISOString());
  return { token, expires };
}

export async function setSessionCookie(token: string, expires: Date) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires,
  });
}

export async function clearSession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
  jar.delete(SESSION_COOKIE);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;

  const row = await db
    .prepare(
      `SELECT u.*, s.expires_at AS session_expires
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`
    )
    .get<UserRow & { session_expires: string }>(token);

  if (!row) return null;
  if (new Date(row.session_expires).getTime() < Date.now()) {
    await db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
    return null;
  }

  return {
    id: row.id,
    email: row.email,
    name: row.name,
    createdAt: row.created_at,
    profile: await getProfile(row.id),
  };
}
