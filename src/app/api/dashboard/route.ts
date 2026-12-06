import { NextResponse } from "next/server";
import { requireApiUser, route } from "@/lib/api";
import { getDashboardData } from "@/lib/analytics";

export const GET = route(async () => {
  const user = await requireApiUser();
  return NextResponse.json(await getDashboardData(user));
});
