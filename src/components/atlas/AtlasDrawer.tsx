"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, Dna, Sparkles, X, Send, ShieldAlert, GitBranch } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { apiAskAssistant, apiGetAtlas } from "@/lib/client-api";
import { Badge, Button, Input } from "@/components/ui/primitives";

export interface AtlasStageItem {
  id: string;
  stageKey: string;
  orderIndex: number;
  titleTr: string;
  titleEn: string;
  summaryTr: string;
  summaryEn: string;
  markerGenes: Array<{ symbol: string; lineage: string; roleTr: string; roleEn: string }>;
  pathways: Array<{ name: string; timingHpi: string; detailTr: string; detailEn: string }>;
}

interface AtlasDrawerProps {
  open: boolean;
  onClose: () => void;
  initialStageKey?: string;
  onOpenAssistant?: (stageKey: string) => void;
}

export function AtlasDrawer({
  open,
  onClose,
  initialStageKey = "expanded_blastocyst",
  onOpenAssistant,
}: AtlasDrawerProps) {
  const { t, lang } = useI18n();
  const [stages, setStages] = useState<AtlasStageItem[]>([]);
  const [activeKey, setActiveKey] = useState(initialStageKey);

  useEffect(() => {
    setActiveKey(initialStageKey);
  }, [initialStageKey]);

  useEffect(() => {
    if (!open || stages.length > 0) return;
    apiGetAtlas()
      .then((d) => {
        if (Array.isArray(d.stages)) setStages(d.stages);
      })
      .catch(() => {});
  }, [open, stages.length]);

  if (!open) return null;

  const activeStage = stages.find((s) => s.stageKey === activeKey) ?? stages[0];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 backdrop-blur-sm">
      <div className="w-full max-w-md bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-teal-400" />
            <h3 className="font-bold text-sm text-white">{t.grade.openAtlas}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Horizontal Stage Pills */}
        <div className="flex gap-1.5 overflow-x-auto px-4 py-2.5 border-b border-slate-800/80 bg-slate-950/50">
          {stages.map((s) => (
            <button
              key={s.stageKey}
              type="button"
              onClick={() => setActiveKey(s.stageKey)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold whitespace-nowrap border transition-colors ${
                s.stageKey === activeStage?.stageKey
                  ? "border-teal-400 bg-teal-500/20 text-teal-200"
                  : "border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200"
              }`}
            >
              {lang === "tr" ? s.titleTr.split(" (")[0] : s.titleEn.split(" (")[0]}
            </button>
          ))}
        </div>

        {/* Stage Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {activeStage ? (
            <>
              <div>
                <h4 className="text-base font-bold text-teal-200">
                  {lang === "tr" ? activeStage.titleTr : activeStage.titleEn}
                </h4>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-slate-300">
                  {lang === "tr" ? activeStage.summaryTr : activeStage.summaryEn}
                </p>
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-teal-300 flex items-center gap-1.5">
                  <Dna className="h-3.5 w-3.5" />
                  {t.atlas.markerGenes}
                </div>
                {activeStage.markerGenes.map((g) => (
                  <div
                    key={g.symbol}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-teal-300">{g.symbol}</span>
                      <Badge variant="indigo">{g.lineage}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {lang === "tr" ? g.roleTr : g.roleEn}
                    </p>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                  <GitBranch className="h-3.5 w-3.5" />
                  {t.atlas.pathways}
                </div>
                {activeStage.pathways.map((p) => (
                  <div
                    key={p.name}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-100">{p.name}</span>
                      <Badge variant="slate">{p.timingHpi}</Badge>
                    </div>
                    <p className="mt-1 text-xs text-slate-400">
                      {lang === "tr" ? p.detailTr : p.detailEn}
                    </p>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="text-xs text-slate-400 py-8 text-center">Loading atlas...</div>
          )}
        </div>

        {onOpenAssistant && activeStage && (
          <div className="p-3.5 border-t border-slate-800 bg-slate-950/70">
            <Button
              size="touch"
              className="w-full"
              onClick={() => {
                onClose();
                onOpenAssistant(activeStage.stageKey);
              }}
            >
              <Sparkles className="h-4 w-4" />
              {t.grade.askAssistant}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

interface AskAtlasSheetProps {
  open: boolean;
  onClose: () => void;
  stageKey?: string;
}

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

export function AskAtlasSheet({ open, onClose, stageKey }: AskAtlasSheetProps) {
  const { t, lang } = useI18n();
  const [messages, setMessages] = useState<ChatMsg[]>([]);
  const [input, setInput] = useState("");
  const [busy, setBusy] = useState(false);

  if (!open) return null;

  const sendQuestion = async (q: string) => {
    const trimmed = q.trim();
    if (!trimmed || busy) return;
    setMessages((prev) => [...prev, { role: "user", content: trimmed }]);
    setInput("");
    setBusy(true);
    try {
      const data = await apiAskAssistant(trimmed, lang, stageKey);
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: data.reply || "No response." },
      ]);
    } catch {
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: "Connection error." },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/75 backdrop-blur-sm">
      <div className="w-full max-w-md bg-slate-900 border-l border-slate-800 h-full flex flex-col shadow-2xl">
        <div className="flex items-center justify-between gap-2 px-4 py-3.5 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2 font-bold text-sm text-white">
              <Sparkles className="h-4.5 w-4.5 text-teal-400" />
              {t.atlas.askTitle}
            </div>
            <p className="text-[11px] text-slate-400">{t.atlas.askSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="px-4 py-2 bg-amber-500/10 border-b border-amber-500/20 flex items-center gap-2 text-[11px] text-amber-200">
          <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-amber-400" />
          <span>Non-Diagnostic Educational Stub · Grounded in Local Atlas JSON</span>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {messages.length === 0 && (
            <div className="space-y-2">
              <p className="text-xs text-slate-400 mb-2">
                {lang === "tr" ? "Örnek sorular:" : "Suggested questions:"}
              </p>
              {t.atlas.quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendQuestion(prompt)}
                  className="w-full text-left rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2.5 text-xs text-slate-200 hover:border-teal-500/50 hover:bg-slate-800/70 transition-colors"
                >
                  {prompt}
                </button>
              ))}
            </div>
          )}

          {messages.map((m, idx) => (
            <div
              key={idx}
              className={`rounded-2xl px-3.5 py-2.5 text-xs sm:text-sm leading-relaxed whitespace-pre-line ${
                m.role === "user"
                  ? "ml-8 bg-teal-500/20 border border-teal-500/35 text-teal-100"
                  : "mr-4 bg-slate-950/80 border border-slate-800 text-slate-200"
              }`}
            >
              {m.content}
            </div>
          ))}

          {busy && (
            <div className="mr-8 rounded-2xl bg-slate-950/80 border border-slate-800 px-3.5 py-2.5 text-xs text-teal-300 animate-pulse">
              {lang === "tr" ? "Atlas referansları taranıyor..." : "Searching developmental atlas..."}
            </div>
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendQuestion(input);
          }}
          className="p-3 border-t border-slate-800 flex items-center gap-2 bg-slate-950/80"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={t.atlas.askPlaceholder}
            className="flex-1"
          />
          <Button type="submit" size="touch" disabled={busy || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </div>
  );
}
