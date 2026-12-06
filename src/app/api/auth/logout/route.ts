import { NextResponse } from "next/server";
import { route } from "@/lib/api";
import { clearSession } from "@/lib/auth";

export const POST = route(async () => {
  await clearSession();
  return NextResponse.json({ ok: true });
});
