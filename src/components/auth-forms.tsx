"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, User } from "lucide-react";
import { Spinner } from "@/components/ui";

async function postJson(url: string, body: unknown) {
  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data?.error || "Something went wrong. Please try again.");
  }
  return data;
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-100 bg-rose-50 px-3.5 py-3 text-[13px] font-medium text-rose-700">
      <AlertCircle size={16} className="mt-0.5 shrink-0" />
      {message}
    </div>
  );
}

function PasswordInput({
  value,
  onChange,
  placeholder,
  autoComplete,
}: {
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  autoComplete: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
      <input
        type={visible ? "text" : "password"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required
        className="input pl-10 pr-10"
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
        aria-label={visible ? "Hide password" : "Show password"}
      >
        {visible ? <EyeOff size={16} /> : <Eye size={16} />}
      </button>
    </div>
  );
}

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const data = await postJson("/api/auth/login", { email, password });
      router.push(data.user?.onboardingComplete ? "/dashboard" : "/onboarding");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to sign in.");
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 className="font-display text-[28px] font-extrabold tracking-tight text-navy-900">
        Welcome back
      </h1>
      <p className="mt-1.5 text-sm text-slate-500">
        Pick up exactly where you left off — your progress is saved.
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        {error && <ErrorBanner message={error} />}
        <div>
          <label className="label" htmlFor="email">Email</label>
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="input pl-10"
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="password">Password</label>
          <PasswordInput
            value={password}
            onChange={setPassword}
            placeholder="Enter your password"
            autoComplete="current-password"
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary btn-md w-full">
          {loading ? <Spinner /> : null}
          {loading ? "Signing in…" : "Sign in"}
          {!loading && <ArrowRight size={16} />}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        New to LearnMate AI?{" "}
        <Link href="/register" className="font-semibold text-violet-600 hover:text-violet-700">
          Create an account
        </Link>
      </p>
    </div>
  );
}

export function RegisterForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    try {
      await postJson("/api/auth/register", { name, email, password });
      router.push("/onboarding");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create your account.");
      setLoading(false);
    }
  }

  return (
    <div>
      <h1 className="font-display text-[28px] font-extrabold tracking-tight text-navy-900">
        Create your account
      </h1>
      <p className="mt-1.5 text-sm text-slate-500">
        Two minutes to set up. Then your learning path begins.
      </p>

      <form onSubmit={submit} className="mt-7 space-y-4">
        {error && <ErrorBanner message={error} />}
        <div>
          <label className="label" htmlFor="name">Full name</label>
          <div className="relative">
            <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="name"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your full name"
              autoComplete="name"
              className="input pl-10"
            />
          </div>
        </div>
        <div>
          <label className="label" htmlFor="reg-email">Email</label>
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              id="reg-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              autoComplete="email"
              className="input pl-10"
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="reg-password">Password</label>
            <PasswordInput
              value={password}
              onChange={setPassword}
              placeholder="Min 8 characters"
              autoComplete="new-password"
            />
          </div>
          <div>
            <label className="label" htmlFor="reg-confirm">Confirm password</label>
            <PasswordInput
              value={confirm}
              onChange={setConfirm}
              placeholder="Repeat password"
              autoComplete="new-password"
            />
          </div>
        </div>
        <button type="submit" disabled={loading} className="btn-primary btn-md w-full">
          {loading ? <Spinner /> : null}
          {loading ? "Creating account…" : "Create account"}
          {!loading && <ArrowRight size={16} />}
        </button>
        <p className="text-center text-[11px] leading-relaxed text-slate-400">
          By continuing you agree to keep learning — your data is stored privately and used only
          to personalise your experience.
        </p>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        Already have an account?{" "}
        <Link href="/login" className="font-semibold text-violet-600 hover:text-violet-700">
          Sign in
        </Link>
      </p>
    </div>
  );
}
