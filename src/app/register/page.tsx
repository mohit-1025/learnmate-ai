import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthShell } from "@/components/auth-shell";
import { RegisterForm } from "@/components/auth-forms";

export const metadata: Metadata = { title: "Create account" };

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) redirect(user.profile?.onboardingComplete ? "/dashboard" : "/onboarding");
  return (
    <AuthShell>
      <RegisterForm />
    </AuthShell>
  );
}
