"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BookOpenCheck,
  ClipboardCheck,
  LayoutDashboard,
  LineChart,
  ListChecks,
  LogOut,
  Menu,
  MessageSquareText,
  Route,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import { Logo, Spinner } from "@/components/ui";
import { ThemeToggle } from "@/components/theme-toggle";
import { initials } from "@/lib/format";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/subjects", label: "My Subjects", icon: BookOpenCheck },
  { href: "/tutor", label: "AI Tutor", icon: MessageSquareText },
  { href: "/assessments", label: "Assessments", icon: ClipboardCheck },
  { href: "/quizzes", label: "Quizzes", icon: ListChecks },
  { href: "/roadmap", label: "Roadmap", icon: Route },
  { href: "/analytics", label: "Analytics", icon: LineChart },
  { href: "/profile", label: "Profile", icon: UserRound },
];

function NavItems({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) {
  return (
    <nav className="space-y-1">
      {NAV.map((item) => {
        const active =
          pathname === item.href || pathname.startsWith(`${item.href}/`);
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            className={`app-nav-link ${active ? "app-nav-link-active" : ""}`}
          >
            <item.icon size={17} strokeWidth={active ? 2.4 : 2} />
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({
  user,
  children,
}: {
  user: { name: string; email: string };
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  async function logout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const userCard = (
    <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3">
      <div className="flex items-center gap-2.5">
        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-gradient-to-br from-violet-500 to-electric-500 text-xs font-bold text-white">
          {initials(user.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13px] font-bold text-navy-900">{user.name}</p>
          <p className="truncate text-[11px] text-slate-500">{user.email}</p>
        </div>
      </div>
      <button
        type="button"
        onClick={logout}
        disabled={loggingOut}
        className="btn-ghost btn-sm mt-2 w-full justify-start text-slate-500"
      >
        {loggingOut ? <Spinner size={14} /> : <LogOut size={14} />}
        Log out
      </button>
      <div className="mt-1 flex items-center justify-between border-t border-slate-200/80 pt-1.5">
        <span className="pl-2 text-[11px] font-medium text-slate-400">Theme</span>
        <ThemeToggle />
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#f7f8fc]">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[252px] flex-col border-r border-slate-200/80 bg-white px-4 py-5 lg:flex">
        <div className="px-2">
          <Link href="/dashboard" aria-label="LearnMate AI dashboard">
            <Logo />
          </Link>
        </div>
        <Link href="/subjects" className="btn-primary btn-sm mt-6 w-full">
          <Sparkles size={14} /> Start learning
        </Link>
        <div className="mt-6 flex-1 overflow-y-auto scroll-thin">
          <p className="mb-2 px-3 text-[10px] font-bold uppercase tracking-widest text-slate-400">
            Learn
          </p>
          <NavItems pathname={pathname} />
        </div>
        {userCard}
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur lg:hidden">
        <Link href="/dashboard">
          <Logo />
        </Link>
        <div className="flex items-center gap-1">
          <ThemeToggle />
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="btn-ghost btn-sm"
            aria-label="Open menu"
          >
            <Menu size={20} />
          </button>
        </div>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 bg-navy-950/40 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 flex w-[280px] animate-fade-in flex-col bg-white px-4 py-5 shadow-float">
            <div className="flex items-center justify-between px-2">
              <Logo />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="btn-ghost btn-sm"
                aria-label="Close menu"
              >
                <X size={18} />
              </button>
            </div>
            <div className="mt-5 flex-1 overflow-y-auto scroll-thin">
              <NavItems pathname={pathname} onNavigate={() => setMobileOpen(false)} />
            </div>
            {userCard}
          </div>
        </div>
      )}

      <div className="lg:pl-[252px]">
        <main className="mx-auto w-full max-w-[1120px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
