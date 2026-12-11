"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from "recharts";
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Info,
  Sparkles,
  Users,
  ArrowRight,
} from "lucide-react";
import type { CaseConsensusSummary } from "@/lib/uncertainty";
import { useI18n } from "@/lib/i18n";
import { formatDurationMs } from "@/lib/utils";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle } from "@/components/ui/primitives";

interface ConsensusUncertaintyCardProps {
  consensus: CaseConsensusSummary;
  userScoreLabel: string;
  userTimeMs: number;
  educationalNoteTr: string;
  educationalNoteEn: string;
  onNextCase?: () => void;
  hasNextCase?: boolean;
}

const PARAM_LABELS: Record<string, { tr: string; en: string }> = {
  expansion: { tr: "Ekspansiyon", en: "Expansion" },
  icm: { tr: "ICM", en: "ICM" },
  te: { tr: "Trofektoderm (TE)", en: "Trophectoderm (TE)" },
  cellCount: { tr: "Hücre Sayısı", en: "Cell Count" },
  fragmentation: { tr: "Fragmantasyon", en: "Fragmentation" },
  symmetry: { tr: "Simetri", en: "Symmetry" },
};

export function ConsensusUncertaintyCard({
  consensus,
  userScoreLabel,
  userTimeMs,
  educationalNoteTr,
  educationalNoteEn,
  onNextCase,
  hasNextCase,
}: ConsensusUncertaintyCardProps) {
  const { t, lang } = useI18n();

  const uncertaintyBadge =
    consensus.uncertaintyLevel === "LOW"
      ? {
          variant: "emerald" as const,
          label: t.grade.uncertaintyLow,
          icon: CheckCircle2,
        }
      : consensus.uncertaintyLevel === "MEDIUM"
      ? {
          variant: "amber" as const,
          label: t.grade.uncertaintyMedium,
          icon: Activity,
        }
      : {
          variant: "rose" as const,
          label: t.grade.uncertaintyHigh,
          icon: AlertTriangle,
        };

  const UncIcon = uncertaintyBadge.icon;

  // Build Recharts parameter agreement dataset
  const chartData = consensus.parameters
    .filter((p) => p.totalResponses > 0)
    .map((p) => ({
      name: PARAM_LABELS[p.parameter]?.[lang] ?? p.parameter,
      agreementPct: p.modeAgreementPct,
      entropyPct: Math.round(p.normalizedEntropy * 100),
      mode: p.mode,
      matches: p.userMatchesMode,
    }));

  const learningNote = lang === "tr" ? educationalNoteTr : educationalNoteEn;

  return (
    <Card className="border-teal-500/40 bg-slate-900/90 overflow-hidden">
      <CardHeader className="border-b border-slate-800/80 bg-gradient-to-r from-teal-950/60 via-slate-900 to-slate-900 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle className="flex items-center gap-2 text-teal-200">
            <Sparkles className="h-5 w-5 text-teal-400" />
            {t.grade.consensusTitle}
          </CardTitle>
          <Badge variant={uncertaintyBadge.variant} className="text-xs px-3 py-1">
            <UncIcon className="h-3.5 w-3.5" />
            {uncertaintyBadge.label} (H={consensus.uncertaintyScore.toFixed(2)})
          </Badge>
        </div>
        <p className="text-[11px] text-slate-400 mt-1">{t.grade.noAbsoluteTruth}</p>
      </CardHeader>

      <CardContent className="pt-4 space-y-5">
        {/* Top Comparison Strip: Personal Score vs Multi-Expert Consensus */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          <div className="rounded-xl border border-teal-500/30 bg-teal-500/10 p-3">
            <div className="text-[11px] text-teal-300/90 font-medium">{t.grade.yourScore}</div>
            <div className="mt-1 text-lg sm:text-xl font-bold text-white font-mono">
              {userScoreLabel}
            </div>
          </div>

          <div className="rounded-xl border border-slate-700 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400 font-medium">{t.grade.peerConsensus}</div>
            <div className="mt-1 text-lg sm:text-xl font-bold text-teal-300 font-mono">
              {consensus.consensusLabel}
            </div>
          </div>

          <div className="rounded-xl border border-slate-700 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
              <Users className="h-3 w-3" />
              {t.grade.avgConfidence}
            </div>
            <div className="mt-1 text-lg font-bold text-slate-100">
              {consensus.meanConfidence.toFixed(1)}{" "}
              <span className="text-xs font-normal text-slate-400">/ 5.0</span>
            </div>
            <div className="text-[10px] text-slate-500">
              n={consensus.totalGrades} {t.grade.peerCount}
            </div>
          </div>

          <div className="rounded-xl border border-slate-700 bg-slate-950/70 p-3">
            <div className="text-[11px] text-slate-400 font-medium flex items-center gap-1">
              <Clock className="h-3 w-3" />
              {t.grade.yourSpeed}
            </div>
            <div className="mt-1 text-lg font-bold text-slate-100">
              {formatDurationMs(userTimeMs)}
            </div>
            <div className="text-[10px] text-slate-500">
              Lab avg: {formatDurationMs(consensus.meanTimeMs)}
            </div>
          </div>
        </div>

        {/* Parameter-by-Parameter Consensus Distribution */}
        <div className="space-y-3">
          {consensus.parameters
            .filter((p) => p.totalResponses > 0)
            .map((param) => {
              const label = PARAM_LABELS[param.parameter]?.[lang] ?? param.parameter;
              return (
                <div
                  key={param.parameter}
                  className="rounded-xl border border-slate-800 bg-slate-950/60 p-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-slate-200">{label}</span>
                      {param.userValue && (
                        <Badge variant={param.userMatchesMode ? "emerald" : "amber"}>
                          {lang === "tr" ? "Siz" : "You"}: {param.userValue}
                        </Badge>
                      )}
                    </div>
                    <span className="text-xs text-slate-400">
                      {t.grade.agreement}:{" "}
                      <strong className="text-teal-300">{param.modeAgreementPct}%</strong>{" "}
                      <span className="text-slate-500">
                        (H={param.normalizedEntropy.toFixed(2)})
                      </span>
                    </span>
                  </div>

                  {/* Distribution pills */}
                  <div className="flex flex-wrap gap-1.5">
                    {param.counts.map((c) => {
                      const isMode = c.value === param.mode;
                      const isUser = c.value === param.userValue;
                      return (
                        <div
                          key={c.value}
                          className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs ${
                            isUser && isMode
                              ? "border-emerald-400/60 bg-emerald-500/15 text-emerald-200"
                              : isMode
                              ? "border-teal-500/40 bg-teal-500/10 text-teal-200"
                              : isUser
                              ? "border-amber-400/60 bg-amber-500/15 text-amber-200"
                              : "border-slate-800 bg-slate-900 text-slate-400"
                          }`}
                        >
                          <span className="font-mono font-bold">{c.value}</span>
                          <span className="text-[11px] opacity-85">{c.pct}%</span>
                          <span className="text-[10px] opacity-60">({c.count})</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
        </div>

        {/* Visual Agreement Chart */}
        {chartData.length > 0 && (
          <div className="h-40 w-full rounded-xl border border-slate-800 bg-slate-950/60 p-2.5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} layout="vertical" margin={{ left: 10, right: 16, top: 4, bottom: 4 }}>
                <XAxis type="number" domain={[0, 100]} tick={{ fill: "#94a3b8", fontSize: 11 }} unit="%" />
                <YAxis type="category" dataKey="name" width={105} tick={{ fill: "#e2e8f0", fontSize: 11 }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#0f172a",
                    borderColor: "#334155",
                    borderRadius: "10px",
                    fontSize: "12px",
                  }}
                />
                <Bar dataKey="agreementPct" name={t.grade.agreement} radius={[0, 6, 6, 0]} barSize={18}>
                  {chartData.map((entry, idx) => (
                    <Cell
                      key={idx}
                      fill={entry.agreementPct >= 75 ? "#14b8a6" : entry.agreementPct >= 50 ? "#f59e0b" : "#f43f5e"}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Peer Flags Summary */}
        {consensus.topFlags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-slate-400 mr-1">{t.grade.flags}:</span>
            {consensus.topFlags.map((f) => (
              <Badge key={f.flag} variant="indigo">
                {f.flag} · {f.pct}%
              </Badge>
            ))}
          </div>
        )}

        {/* Concise Biological & Morphological Learning Note */}
        {learningNote && (
          <div className="rounded-xl border border-slate-700/80 bg-slate-950/75 p-3.5 flex gap-2.5">
            <Info className="h-4.5 w-4.5 shrink-0 text-teal-400 mt-0.5" />
            <div>
              <div className="text-xs font-semibold text-teal-300 mb-1">
                {t.grade.learningNote}
              </div>
              <p className="text-xs sm:text-sm leading-relaxed text-slate-300">{learningNote}</p>
            </div>
          </div>
        )}

        {onNextCase && hasNextCase && (
          <Button size="lg" className="w-full" onClick={onNextCase}>
            {t.grade.nextCaseBtn}
            <ArrowRight className="h-4 w-4" />
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
