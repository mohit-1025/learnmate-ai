import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { LoginForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.profile?.onboardingComplete ? "/dashboard" : "/onboarding");
  return (
    <AuthShell>
      <LoginForm />
    </AuthShell>
  );
}
