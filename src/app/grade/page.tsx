"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Sparkles,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Layers,
  Send,
  AlertCircle,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { apiGetCases, apiSubmitGrade } from "@/lib/client-api";
import type { CaseConsensusSummary } from "@/lib/uncertainty";
import { formatGardnerCode } from "@/lib/utils";
import { MicroscopyViewer, type SeriesFrame } from "@/components/viewer/MicroscopyViewer";
import { ConsensusUncertaintyCard } from "@/components/grade/ConsensusUncertaintyCard";
import { AtlasDrawer, AskAtlasSheet } from "@/components/atlas/AtlasDrawer";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Progress,
} from "@/components/ui/primitives";

interface CaseItem {
  id: string;
  seriesGroupId: string | null;
  stageType: string;
  dayPostFertilization: number;
  imageUrl: string;
  privacyVerified: boolean;
  metadata: {
    caseCode?: string;
    hpi?: number;
    maternalAgeBracket?: string;
    imagingModality?: string;
    seriesLabel?: string;
    atlasStageKey?: string;
  };
  educationalNoteTr: string;
  educationalNoteEn: string;
  seriesFrames: SeriesFrame[];
  peerGradeCount: number;
  userGrade: {
    id: string;
    expansion: number | null;
    icm: string | null;
    te: string | null;
    cellCount: number | null;
    fragmentation: string | null;
    symmetry: string | null;
    confidenceScore: number;
    flags: string[];
    timeToGradeMs: number;
  } | null;
  consensus: CaseConsensusSummary | null;
}

const FLAG_OPTIONS = [
  "Vacuoles",
  "Multinucleation",
  "Arrest Risk",
  "Out of Focus",
] as const;

const DAY3_CELLS = [4, 5, 6, 7, 8, 9, 10] as const;
const FRAG_OPTIONS = ["<10%", "10-25%", ">25%"] as const;

export default function GradePage() {
  const { t, lang } = useI18n();
  const { user, setAuthModalOpen } = useAuth();

  const [cases, setCases] = useState<CaseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterMode, setFilterMode] = useState<"ungraded" | "all">("all");
  const [activeIndex, setActiveIndex] = useState(0);

  // Grading form state
  const [expansion, setExpansion] = useState<number | null>(null);
  const [icm, setIcm] = useState<string | null>(null);
  const [te, setTe] = useState<string | null>(null);
  const [cellCount, setCellCount] = useState<number | null>(null);
  const [fragmentation, setFragmentation] = useState<string | null>(null);
  const [symmetry, setSymmetry] = useState<string | null>(null);
  const [confidence, setConfidence] = useState<number>(4);
  const [flags, setFlags] = useState<string[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [revealedConsensus, setRevealedConsensus] = useState<{
    consensus: CaseConsensusSummary;
    userScoreLabel: string;
    timeMs: number;
  } | null>(null);

  // Drawers
  const [atlasOpen, setAtlasOpen] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  // Silent stopwatch from image render to grade submit
  const renderStartRef = useRef<number>(Date.now());

  const loadCases = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiGetCases();
      const list: CaseItem[] = data.cases ?? [];
      setCases(list);
      // Jump to first ungraded case on initial load for smooth calibration flow
      const firstUngradedIdx = list.findIndex((c) => !c.userGrade);
      if (firstUngradedIdx >= 0) {
        setActiveIndex(firstUngradedIdx);
      }
    } catch (err) {
      console.error("Failed to fetch cases:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadCases();
  }, [loadCases, user?.id]);

  const filteredCases = useMemo(() => {
    if (filterMode === "ungraded") {
      return cases.filter((c) => !c.userGrade);
    }
    return cases;
  }, [cases, filterMode]);

  const safeIndex = Math.min(activeIndex, Math.max(0, filteredCases.length - 1));
  const currentCase = filteredCases[safeIndex] ?? null;
  const isDay3 = currentCase
    ? currentCase.stageType === "DAY3_CLEAVAGE" || currentCase.dayPostFertilization <= 3
    : false;

  // Populate form state whenever currentCase changes
  useEffect(() => {
    if (!currentCase) return;
    renderStartRef.current = performance.now();
    setError(null);

    if (currentCase.userGrade) {
      const g = currentCase.userGrade;
      setExpansion(g.expansion);
      setIcm(g.icm);
      setTe(g.te);
      setCellCount(g.cellCount);
      setFragmentation(g.fragmentation);
      setSymmetry(g.symmetry);
      setConfidence(g.confidenceScore || 4);
      setFlags(g.flags || []);

      if (currentCase.consensus) {
        const label = isDay3
          ? `${g.cellCount ?? "—"}c · ${g.fragmentation ?? "—"} · ${g.symmetry ?? "—"}`
          : formatGardnerCode(g.expansion, g.icm, g.te);
        setRevealedConsensus({
          consensus: currentCase.consensus,
          userScoreLabel: label,
          timeMs: g.timeToGradeMs,
        });
      } else {
        setRevealedConsensus(null);
      }
    } else {
      setExpansion(null);
      setIcm(null);
      setTe(null);
      setCellCount(null);
      setFragmentation(null);
      setSymmetry(null);
      setConfidence(4);
      setFlags([]);
      setRevealedConsensus(null);
    }
  }, [currentCase?.id, isDay3]);

  const toggleFlag = (flag: string) => {
    setFlags((prev) =>
      prev.includes(flag) ? prev.filter((f) => f !== flag) : [...prev, flag]
    );
  };

  const canSubmit = useMemo(() => {
    if (!currentCase) return false;
    if (isDay3) {
      return Boolean(cellCount && fragmentation && symmetry);
    }
    if (!expansion) return false;
    if (expansion >= 3) {
      return Boolean(icm && te);
    }
    return true;
  }, [currentCase, isDay3, cellCount, fragmentation, symmetry, expansion, icm, te]);

  const handleSubmit = async () => {
    if (!currentCase) return;
    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    const elapsedMs = Math.max(400, Math.round(performance.now() - renderStartRef.current));
    setSubmitting(true);
    setError(null);

    try {
      const { ok, data } = await apiSubmitGrade({
        caseId: currentCase.id,
        expansion: isDay3 ? null : expansion,
        icm: isDay3 ? null : icm,
        te: isDay3 ? null : te,
        cellCount: isDay3 ? cellCount : null,
        fragmentation: isDay3 ? fragmentation : null,
        symmetry: isDay3 ? symmetry : null,
        confidenceScore: confidence,
        flags,
        timeToGradeMs: elapsedMs,
      });
      if (!ok) {
        setError(data.error || "Failed to submit grade.");
        return;
      }

      const userScoreLabel = isDay3
        ? `${cellCount ?? "—"}c · ${fragmentation ?? "—"} · ${symmetry ?? "—"}`
        : formatGardnerCode(expansion, icm, te);

      setRevealedConsensus({
        consensus: data.consensus,
        userScoreLabel,
        timeMs: elapsedMs,
      });

      // Update local cases array without resetting current case view
      setCases((prev) =>
        prev.map((c) =>
          c.id === currentCase.id
            ? {
                ...c,
                userGrade: {
                  id: data.grade.id,
                  expansion: data.grade.expansion,
                  icm: data.grade.icm,
                  te: data.grade.te,
                  cellCount: data.grade.cellCount,
                  fragmentation: data.grade.fragmentation,
                  symmetry: data.grade.symmetry,
                  confidenceScore: data.grade.confidenceScore,
                  flags: data.grade.flags,
                  timeToGradeMs: data.grade.timeToGradeMs,
                },
                consensus: data.consensus,
                peerGradeCount: data.consensus.totalGrades,
              }
            : c
        )
      );
    } catch {
      setError("Network error while saving grade.");
    } finally {
      setSubmitting(false);
    }
  };

  const goNext = () => {
    if (safeIndex < filteredCases.length - 1) {
      setActiveIndex(safeIndex + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const goPrev = () => {
    if (safeIndex > 0) {
      setActiveIndex(safeIndex - 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const gradedCount = cases.filter((c) => Boolean(c.userGrade)).length;
  const progressPct = cases.length > 0 ? Math.round((gradedCount / cases.length) * 100) : 0;
  const activeAtlasStageKey =
    currentCase?.metadata?.atlasStageKey ||
    (isDay3 ? "cleavage_day3" : "expanded_blastocyst");

  return (
    <div className="space-y-4">
      {/* Top Calibration Queue Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            {t.grade.title}
          </h1>
          <div className="mt-1 flex items-center gap-2 text-xs text-slate-400">
            <span>
              {gradedCount} / {cases.length} {t.grade.queueProgress}
            </span>
            <span>·</span>
            <span className="text-teal-400 font-semibold">{progressPct}%</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-800 bg-slate-950/80 p-1">
            <button
              type="button"
              onClick={() => {
                setFilterMode("all");
                setActiveIndex(0);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                filterMode === "all"
                  ? "bg-slate-800 text-white"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.grade.allCases} ({cases.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setFilterMode("ungraded");
                setActiveIndex(0);
              }}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                filterMode === "ungraded"
                  ? "bg-teal-500/20 text-teal-200"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {t.grade.ungradedOnly} ({cases.length - gradedCount})
            </button>
          </div>
        </div>
      </div>

      <Progress value={progressPct} />

      {loading ? (
        <Card className="p-12 text-center text-sm text-slate-400">
          Loading IVF calibration queue...
        </Card>
      ) : !currentCase ? (
        <Card className="p-8 text-center space-y-4">
          <CheckCircle2 className="h-12 w-12 text-emerald-400 mx-auto" />
          <h2 className="text-lg font-bold text-white">{t.grade.allDoneTitle}</h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">{t.grade.allDoneBody}</p>
          <Button onClick={() => setFilterMode("all")}>{t.grade.viewAllCases}</Button>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: Microscopy Viewer & Reference Actions */}
          <div className="lg:col-span-6 space-y-3">
            {/* Case Navigation Strip */}
            <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-800 bg-slate-900/80 px-3 py-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={goPrev}
                disabled={safeIndex === 0}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>

              <div className="flex flex-wrap items-center justify-center gap-1.5 text-xs">
                <span className="font-mono font-bold text-slate-200">
                  {t.grade.queueProgress} {safeIndex + 1}/{filteredCases.length}
                </span>
                {currentCase.seriesGroupId && (
                  <Badge variant="indigo">
                    <Layers className="h-3 w-3" />
                    {t.grade.longitudinalBadge}
                  </Badge>
                )}
                {currentCase.userGrade && (
                  <Badge variant="emerald">
                    <CheckCircle2 className="h-3 w-3" />
                    {lang === "tr" ? "Skorlandı" : "Graded"}
                  </Badge>
                )}
              </div>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={goNext}
                disabled={safeIndex >= filteredCases.length - 1}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>

            <MicroscopyViewer
              imageUrl={currentCase.imageUrl}
              caseCode={currentCase.metadata?.caseCode || currentCase.id}
              dayPostFertilization={currentCase.dayPostFertilization}
              hpi={currentCase.metadata?.hpi}
              seriesFrames={currentCase.seriesFrames}
              activeCaseId={currentCase.id}
              onImageLoaded={() => {
                if (!currentCase.userGrade) {
                  renderStartRef.current = performance.now();
                }
              }}
            />

            {/* Contextual Developmental Atlas & Assistant Triggers */}
            <div className="grid grid-cols-2 gap-2.5">
              <Button
                type="button"
                variant="outline"
                size="touch"
                onClick={() => setAtlasOpen(true)}
                className="w-full"
              >
                <BookOpen className="h-4 w-4 text-teal-400" />
                {t.grade.openAtlas}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="touch"
                onClick={() => setAssistantOpen(true)}
                className="w-full"
              >
                <Sparkles className="h-4 w-4 text-indigo-400" />
                {t.grade.askAssistant}
              </Button>
            </div>
          </div>

          {/* Right Column: Thumb-Friendly Grading Controls + Instant Consensus */}
          <div className="lg:col-span-6 space-y-4">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <CardTitle>
                    {isDay3 ? t.grade.istanbulTitle : t.grade.gardnerTitle}
                  </CardTitle>
                  {currentCase.metadata?.maternalAgeBracket && (
                    <Badge variant="slate">
                      Age {currentCase.metadata.maternalAgeBracket}
                    </Badge>
                  )}
                </div>
                {currentCase.userGrade && (
                  <p className="text-xs text-teal-300/90 mt-1">{t.grade.alreadyGraded}</p>
                )}
              </CardHeader>

              <CardContent className="space-y-5">
                {isDay3 ? (
                  <>
                    {/* Day 3 Cell Count */}
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                        {t.grade.cellCount}
                      </label>
                      <div className="grid grid-cols-4 sm:grid-cols-7 gap-2">
                        {DAY3_CELLS.map((num) => (
                          <button
                            key={num}
                            type="button"
                            onClick={() => setCellCount(num)}
                            className={`min-h-12 rounded-xl border text-base font-bold transition-all active:scale-95 ${
                              cellCount === num
                                ? "border-teal-400 bg-teal-500 text-slate-950 shadow-md shadow-teal-950/60"
                                : "border-slate-700 bg-slate-950/70 text-slate-200 hover:border-teal-500/50"
                            }`}
                          >
                            {num === 10 ? "10+" : num}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Day 3 Fragmentation */}
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                        {t.grade.fragmentation}
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        {FRAG_OPTIONS.map((frag) => (
                          <button
                            key={frag}
                            type="button"
                            onClick={() => setFragmentation(frag)}
                            className={`min-h-12 rounded-xl border text-sm font-bold transition-all active:scale-95 ${
                              fragmentation === frag
                                ? "border-teal-400 bg-teal-500 text-slate-950 shadow-md"
                                : "border-slate-700 bg-slate-950/70 text-slate-200 hover:border-teal-500/50"
                            }`}
                          >
                            {frag}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Day 3 Symmetry */}
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                        {t.grade.symmetry}
                      </label>
                      <div className="grid grid-cols-2 gap-2.5">
                        {(["Even", "Uneven"] as const).map((sym) => (
                          <button
                            key={sym}
                            type="button"
                            onClick={() => setSymmetry(sym)}
                            className={`min-h-12 rounded-xl border text-sm font-bold transition-all active:scale-95 ${
                              symmetry === sym
                                ? "border-teal-400 bg-teal-500 text-slate-950 shadow-md"
                                : "border-slate-700 bg-slate-950/70 text-slate-200 hover:border-teal-500/50"
                            }`}
                          >
                            {sym === "Even" ? t.grade.even : t.grade.uneven}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Blastocyst Expansion 1-6 */}
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                        {t.grade.expansion}
                      </label>
                      <div className="grid grid-cols-6 gap-2">
                        {[1, 2, 3, 4, 5, 6].map((exp) => (
                          <button
                            key={exp}
                            type="button"
                            onClick={() => setExpansion(exp)}
                            className={`min-h-12 rounded-xl border text-lg font-bold transition-all active:scale-95 ${
                              expansion === exp
                                ? "border-teal-400 bg-teal-500 text-slate-950 shadow-md shadow-teal-950/60"
                                : "border-slate-700 bg-slate-950/70 text-slate-100 hover:border-teal-500/50"
                            }`}
                          >
                            {exp}
                          </button>
                        ))}
                      </div>
                      {expansion !== null && expansion <= 2 && (
                        <p className="mt-1.5 text-[11px] text-amber-300/90">
                          {t.grade.earlyBlastHint}
                        </p>
                      )}
                    </div>

                    {/* ICM A/B/C */}
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                        {t.grade.icm}
                      </label>
                      <div className="grid grid-cols-3 gap-2.5">
                        {(["A", "B", "C"] as const).map((grade) => (
                          <button
                            key={grade}
                            type="button"
                            onClick={() => setIcm(grade)}
                            className={`min-h-12 rounded-xl border text-lg font-bold transition-all active:scale-95 ${
                              icm === grade
                                ? "border-teal-400 bg-teal-500 text-slate-950 shadow-md"
                                : "border-slate-700 bg-slate-950/70 text-slate-100 hover:border-teal-500/50"
                            }`}
                          >
                            {grade}
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* TE A/B/C */}
                    <div>
                      <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                        {t.grade.te}
                      </label>
                      <div className="grid grid-cols-3 gap-2.5">
                        {(["A", "B", "C"] as const).map((grade) => (
                          <button
                            key={grade}
                            type="button"
                            onClick={() => setTe(grade)}
                            className={`min-h-12 rounded-xl border text-lg font-bold transition-all active:scale-95 ${
                              te === grade
                                ? "border-teal-400 bg-teal-500 text-slate-950 shadow-md"
                                : "border-slate-700 bg-slate-950/70 text-slate-100 hover:border-teal-500/50"
                            }`}
                          >
                            {grade}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Confidence 1-5 Large Touch Targets */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <label className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                      {t.grade.confidence}
                    </label>
                    <span className="text-xs font-mono font-bold text-teal-300">
                      {confidence} / 5
                    </span>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {[1, 2, 3, 4, 5].map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setConfidence(c)}
                        className={`min-h-12 rounded-xl border text-base font-bold transition-all active:scale-95 ${
                          confidence === c
                            ? "border-indigo-400 bg-indigo-500/30 text-indigo-100"
                            : "border-slate-700 bg-slate-950/70 text-slate-300 hover:border-slate-500"
                        }`}
                      >
                        {c}
                      </button>
                    ))}
                  </div>
                  <div className="flex justify-between mt-1 text-[10px] text-slate-500 px-0.5">
                    <span>{t.grade.confidenceLow}</span>
                    <span>{t.grade.confidenceHigh}</span>
                  </div>
                </div>

                {/* Quick Morphological Flag Chips */}
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-300 mb-2">
                    {t.grade.flags}
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {FLAG_OPTIONS.map((flag) => {
                      const active = flags.includes(flag);
                      return (
                        <button
                          key={flag}
                          type="button"
                          onClick={() => toggleFlag(flag)}
                          className={`min-h-10 rounded-full border px-3.5 text-xs font-semibold transition-all active:scale-95 ${
                            active
                              ? "border-amber-400 bg-amber-500/20 text-amber-200"
                              : "border-slate-700 bg-slate-950/60 text-slate-300 hover:border-slate-500"
                          }`}
                        >
                          {active ? "✓ " : "+ "}
                          {flag}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {error && (
                  <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{error}</span>
                  </div>
                )}

                <Button
                  type="button"
                  size="lg"
                  className="w-full"
                  disabled={!canSubmit || submitting}
                  onClick={handleSubmit}
                >
                  <Send className="h-4 w-4" />
                  {submitting ? t.grade.submitting : t.grade.submitBtn}
                </Button>
              </CardContent>
            </Card>

            {/* Instant Consensus & Uncertainty Card */}
            {revealedConsensus && (
              <ConsensusUncertaintyCard
                consensus={revealedConsensus.consensus}
                userScoreLabel={revealedConsensus.userScoreLabel}
                userTimeMs={revealedConsensus.timeMs}
                educationalNoteTr={currentCase.educationalNoteTr}
                educationalNoteEn={currentCase.educationalNoteEn}
                onNextCase={goNext}
                hasNextCase={safeIndex < filteredCases.length - 1}
              />
            )}
          </div>
        </div>
      )}

      {/* Collapsible Reference Drawer & Assistant Sheet */}
      <AtlasDrawer
        open={atlasOpen}
        onClose={() => setAtlasOpen(false)}
        initialStageKey={activeAtlasStageKey}
        onOpenAssistant={() => setAssistantOpen(true)}
      />
      <AskAtlasSheet
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        stageKey={activeAtlasStageKey}
      />
    </div>
  );
}
