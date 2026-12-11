"use client";

import React, { useState } from "react";
import { ShieldAlert, Microscope, UserCheck, Sparkles, X, CheckCircle2 } from "lucide-react";
import { useAuth } from "@/lib/auth-context";
import { apiAuthSubmit } from "@/lib/client-api";
import { useI18n } from "@/lib/i18n";
import { Button, Badge, Input } from "@/components/ui/primitives";

const EXPERIENCE_TIERS = ["<2y", "2-5y", "5-10y", "10+y"] as const;

export function OnboardingModal() {
  const { user, demoUsers, authModalOpen, setAuthModalOpen, switchDemoUser, refreshUser } =
    useAuth();
  const { t, lang, toggleLang } = useI18n();

  const [tab, setTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<"Embryologist" | "LabAdmin">("Embryologist");
  const [experienceTier, setExperienceTier] = useState<string>("2-5y");
  const [researchConsent, setResearchConsent] = useState(true);
  const [nonDiagAck, setNonDiagAck] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!authModalOpen) return null;

  const handleDemo = async (demoEmail: string) => {
    setBusy(true);
    setError(null);
    try {
      await switchDemoUser(demoEmail);
    } catch {
      setError("Demo login failed.");
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (tab === "register" && (!researchConsent || !nonDiagAck)) {
      setError(t.auth.consentRequired);
      return;
    }

    setBusy(true);
    try {
      const payload =
        tab === "login"
          ? { email, password }
          : { email, password, name, role, experienceTier, researchConsent };

      const res = await apiAuthSubmit(tab, payload);
      if (!res.ok) {
        setError(res.data?.error || "Authentication failed.");
        return;
      }
      await refreshUser();
      setAuthModalOpen(false);
    } catch {
      setError("Network error.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/85 backdrop-blur-md p-0 sm:p-4 overflow-y-auto">
      <div className="relative w-full max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-800 bg-slate-900 p-5 sm:p-6 shadow-2xl max-h-[94dvh] overflow-y-auto">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-500/15 border border-teal-500/35 text-teal-300">
              <Microscope className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">{t.auth.welcome}</h2>
              <p className="text-xs text-slate-400">{t.auth.subtitle}</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleLang}
              className="rounded-lg border border-slate-700 bg-slate-800 px-2.5 py-1.5 text-xs font-semibold text-teal-300 hover:bg-slate-700"
            >
              {lang === "tr" ? "EN" : "TR"}
            </button>
            {user && (
              <button
                type="button"
                onClick={() => setAuthModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
        </div>

        {/* Strict Non-Diagnostic Disclaimer Banner */}
        <div className="mb-4 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200 flex gap-2.5">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400 mt-0.5" />
          <div>
            <p className="font-semibold text-amber-300">{t.disclaimerTitle}</p>
            <p className="mt-0.5 leading-relaxed text-amber-100/85">{t.disclaimerBody}</p>
          </div>
        </div>

        {/* Quick Demo User Switcher */}
        <div className="mb-5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-teal-300 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5" />
              {t.auth.quickDemoTitle}
            </span>
            <span className="text-[11px] text-slate-400">{t.auth.quickDemoSub}</span>
          </div>
          <div className="grid grid-cols-1 gap-2">
            {demoUsers.map((du) => {
              const isActive = user?.id === du.id;
              return (
                <button
                  key={du.id}
                  type="button"
                  disabled={busy}
                  onClick={() => handleDemo(du.email)}
                  className={`flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition-all min-h-12 ${
                    isActive
                      ? "border-teal-400 bg-teal-500/15"
                      : "border-slate-800 bg-slate-950/60 hover:border-teal-500/50 hover:bg-slate-800/70"
                  }`}
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-100">{du.name}</span>
                      {isActive && <CheckCircle2 className="h-4 w-4 text-teal-400" />}
                    </div>
                    <p className="text-xs text-slate-400">{du.email}</p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Badge variant={du.role === "LabAdmin" ? "indigo" : "teal"}>
                      {du.role === "LabAdmin" ? t.auth.roleAdmin : t.auth.roleEmbryologist}
                    </Badge>
                    <Badge variant="slate">{du.experienceTier}</Badge>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="relative my-4 flex items-center">
          <div className="flex-grow border-t border-slate-800" />
          <span className="mx-3 text-[11px] uppercase tracking-wider text-slate-500">
            {t.auth.orEmail}
          </span>
          <div className="flex-grow border-t border-slate-800" />
        </div>

        {/* Login / Register Toggle */}
        <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-950/70 p-1 mb-4 border border-slate-800">
          <button
            type="button"
            onClick={() => {
              setTab("login");
              setError(null);
            }}
            className={`min-h-10 rounded-lg text-sm font-medium transition-colors ${
              tab === "login"
                ? "bg-slate-800 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {t.auth.loginTab}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("register");
              setError(null);
            }}
            className={`min-h-10 rounded-lg text-sm font-medium transition-colors ${
              tab === "register"
                ? "bg-slate-800 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            {t.auth.registerTab}
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          {tab === "register" && (
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {t.auth.fullName}
              </label>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Dr. Caner..."
                required
              />
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {t.auth.email}
              </label>
              <Input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@ivflab.org"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1">
                {t.auth.password}
              </label>
              <Input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          {tab === "register" && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    {t.auth.role}
                  </label>
                  <select
                    value={role}
                    onChange={(e) => setRole(e.target.value as "Embryologist" | "LabAdmin")}
                    className="flex min-h-11 w-full rounded-xl border border-slate-700 bg-slate-950/70 px-3 text-sm text-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                  >
                    <option value="Embryologist">{t.auth.roleEmbryologist}</option>
                    <option value="LabAdmin">{t.auth.roleAdmin}</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1">
                    {t.auth.experienceTier}
                  </label>
                  <div className="grid grid-cols-2 gap-1.5">
                    {EXPERIENCE_TIERS.map((tier) => (
                      <button
                        key={tier}
                        type="button"
                        onClick={() => setExperienceTier(tier)}
                        className={`h-9 rounded-lg border text-xs font-semibold transition-colors ${
                          experienceTier === tier
                            ? "border-teal-400 bg-teal-500/20 text-teal-200"
                            : "border-slate-700 bg-slate-950/60 text-slate-400 hover:text-slate-200"
                        }`}
                      >
                        {tier}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <label className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={researchConsent}
                  onChange={(e) => setResearchConsent(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-600 accent-teal-500"
                />
                <span className="text-xs leading-relaxed text-slate-300">
                  {t.auth.consentLabel}
                </span>
              </label>

              <label className="flex items-start gap-2.5 rounded-xl border border-slate-800 bg-slate-950/60 p-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={nonDiagAck}
                  onChange={(e) => setNonDiagAck(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-slate-600 accent-teal-500"
                />
                <span className="text-xs leading-relaxed text-slate-300">
                  {t.auth.disclaimerConfirm}
                </span>
              </label>
            </>
          )}

          {error && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
              {error}
            </div>
          )}

          <Button type="submit" size="lg" className="w-full" disabled={busy}>
            <UserCheck className="h-4 w-4" />
            {tab === "login" ? t.auth.signInBtn : t.auth.createAccountBtn}
          </Button>
        </form>
      </div>
    </div>
  );
}
