"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Microscope,
  Camera,
  BookOpen,
  BarChart3,
  ShieldCheck,
  ShieldAlert,
  Languages,
  UserCircle2,
  LogOut,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { Badge } from "@/components/ui/primitives";
import { OnboardingModal } from "./OnboardingModal";

export function AppShell({ children }: { children: React.ReactNode }) {
  const rawPathname = usePathname();
  const pathname = (rawPathname || "/").replace(/\/$/, "") || "/";
  const { t, lang, toggleLang } = useI18n();
  const { user, setAuthModalOpen, logout } = useAuth();

  const navItems = [
    { href: "/grade", label: t.nav.grade, icon: Microscope },
    { href: "/upload", label: t.nav.upload, icon: Camera },
    { href: "/atlas", label: t.nav.atlas, icon: BookOpen },
    { href: "/dashboard", label: t.nav.stats, icon: BarChart3 },
  ];

  const desktopNavItems = [
    ...navItems,
    { href: "/admin", label: t.nav.admin, icon: ShieldCheck },
  ];

  return (
    <div className="min-h-dvh bg-background text-foreground flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-slate-800/90 bg-slate-950/90 backdrop-blur-xl z-30">
        <div className="flex items-center gap-3 px-5 py-5 border-b border-slate-800/80">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-teal-500/15 border border-teal-500/40 text-teal-300">
            <Microscope className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="font-bold text-slate-100 tracking-tight truncate">
              {t.appTitle}
            </div>
            <div className="text-[11px] text-teal-400/90 font-medium truncate">
              IVF Lab QC · PWA
            </div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1.5">
          {desktopNavItems.map((item) => {
            const active =
              pathname === item.href || (item.href === "/grade" && pathname === "/");
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-3 text-sm font-medium transition-all ${
                  active
                    ? "bg-teal-500/15 text-teal-300 border border-teal-500/30 shadow-sm"
                    : "text-slate-400 hover:bg-slate-900 hover:text-slate-100 border border-transparent"
                }`}
              >
                <Icon className="h-4.5 w-4.5 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Desktop Sidebar Footer: Language, Profile, Non-Diagnostic Badge */}
        <div className="p-3.5 border-t border-slate-800/80 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={toggleLang}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-slate-200 hover:border-teal-500/50 hover:text-teal-300"
            >
              <Languages className="h-3.5 w-3.5 text-teal-400" />
              {lang === "tr" ? "TR / EN" : "EN / TR"}
            </button>
            {user && (
              <button
                type="button"
                onClick={logout}
                className="flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-slate-400 hover:bg-slate-800 hover:text-rose-300"
                title={t.auth.logout}
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setAuthModalOpen(true)}
            className="w-full rounded-xl border border-slate-800 bg-slate-900/90 p-2.5 text-left hover:border-teal-500/40 transition-colors"
          >
            <div className="flex items-center gap-2.5">
              <UserCircle2 className="h-8 w-8 shrink-0 text-teal-400" />
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-slate-100 truncate">
                  {user ? user.name : t.auth.signInBtn}
                </div>
                <div className="flex items-center gap-1 mt-0.5">
                  {user && (
                    <>
                      <span className="text-[10px] text-slate-400">{user.experienceTier}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-[10px] text-teal-400">{user.role}</span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </button>

          <div className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-2.5 text-[10px] leading-relaxed text-amber-200/90">
            <span className="font-semibold text-amber-300">Non-Diagnostic QC:</span>{" "}
            {lang === "tr"
              ? "Tıbbi cihaz değildir; klinik tanı veya transfer önerisi sunmaz."
              : "Not a clinical device; no diagnosis or transfer guidance."}
          </div>
        </div>
      </aside>

      {/* Main Content Wrapper */}
      <div className="flex-1 flex flex-col md:pl-64 min-h-dvh">
        {/* Mobile Top Bar */}
        <header className="sticky top-0 z-30 flex md:hidden items-center justify-between gap-2 border-b border-slate-800/80 bg-slate-950/90 backdrop-blur-lg px-3.5 py-2.5">
          <Link href="/grade" className="flex items-center gap-2 min-w-0">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/15 border border-teal-500/35 text-teal-300">
              <Microscope className="h-4.5 w-4.5" />
            </div>
            <span className="font-bold text-sm text-white tracking-tight truncate">
              {t.appTitle}
            </span>
          </Link>

          <div className="flex items-center gap-1.5">
            <Link
              href="/admin"
              className={`rounded-lg border px-2 py-1.5 text-[11px] font-semibold flex items-center gap-1 ${
                pathname === "/admin"
                  ? "border-indigo-400/60 bg-indigo-500/20 text-indigo-200"
                  : "border-slate-700 bg-slate-900 text-slate-300"
              }`}
            >
              <ShieldCheck className="h-3.5 w-3.5" />
              <span className="hidden xs:inline">{t.nav.admin}</span>
            </Link>
            <button
              type="button"
              onClick={toggleLang}
              className="rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-[11px] font-bold text-teal-300"
            >
              {lang === "tr" ? "TR" : "EN"}
            </button>
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] text-slate-200"
            >
              <UserCircle2 className="h-3.5 w-3.5 text-teal-400" />
              <span className="max-w-[74px] truncate">
                {user ? user.name.split(" ")[0] : "Login"}
              </span>
            </button>
          </div>
        </header>

        {/* Main View */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 py-4 sm:py-6 pb-24 md:pb-8">
          {children}

          {/* Persistent Non-Diagnostic Footer */}
          <footer className="mt-10 rounded-2xl border border-amber-500/25 bg-amber-950/20 px-4 py-3 text-xs text-amber-200/85 flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
            <div className="flex-1 leading-relaxed">
              <span>{t.disclaimerShort}</span>
              {user?.researchConsentAt && (
                <Badge variant="teal" className="ml-2 mt-1 sm:mt-0">
                  {t.auth.consentedBadge}
                </Badge>
              )}
            </div>
          </footer>
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav className="fixed bottom-0 inset-x-0 z-30 md:hidden border-t border-slate-800/90 bg-slate-950/95 backdrop-blur-xl safe-bottom">
          <div className="grid grid-cols-4 h-16">
            {navItems.map((item) => {
              const active =
                pathname === item.href || (item.href === "/grade" && pathname === "/");
              const Icon = item.icon;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                    active ? "text-teal-300" : "text-slate-400"
                  }`}
                >
                  <div
                    className={`flex h-8 w-12 items-center justify-center rounded-full transition-colors ${
                      active ? "bg-teal-500/20" : "bg-transparent"
                    }`}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </div>

      <OnboardingModal />
    </div>
  );
}
