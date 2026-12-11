"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
  Cell,
} from "recharts";
import {
  Activity,
  Award,
  Clock,
  Flame,
  Scale,
  ShieldCheck,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { apiGetStats } from "@/lib/client-api";
import type { BiasIndicator } from "@/lib/uncertainty";
import { formatDurationMs } from "@/lib/utils";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";

interface StatsResponse {
  summary: {
    totalGraded: number;
    totalActiveCases: number;
    consensusAlignmentPct: number;
    calibrationStreakDays: number;
    avgTimeToGradeMs: number;
  };
  biasIndicators: BiasIndicator[];
  parameterBreakdown: Array<{ parameter: string; alignmentPct: number; count: number }>;
  confidenceVsUncertainty: Array<{
    caseCode: string;
    confidencePct: number;
    uncertaintyPct: number;
    agreementPct: number;
  }>;
  recentAssessments: Array<{
    caseId: string;
    caseCode: string;
    dayPostFertilization: number;
    userScoreLabel: string;
    consensusLabel: string;
    alignmentPct: number;
    uncertaintyLevel: "LOW" | "MEDIUM" | "HIGH";
    uncertaintyScore: number;
    confidenceScore: number;
    timeToGradeMs: number;
  }>;
}

export default function DashboardPage() {
  const { t, lang } = useI18n();
  const { user, setAuthModalOpen } = useAuth();
  const [data, setData] = useState<StatsResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    apiGetStats()
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, [user]);

  if (!user) {
    return (
      <Card className="p-8 text-center space-y-4">
        <h2 className="text-lg font-bold text-white">{t.dashboard.title}</h2>
        <Button onClick={() => setAuthModalOpen(true)}>{t.auth.signInBtn}</Button>
      </Card>
    );
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            {t.dashboard.title}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">
            {user.name} · {user.experienceTier} · {t.dashboard.subtitle}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/admin">
            <Button variant="outline" size="touch">
              <ShieldCheck className="h-4 w-4 text-indigo-400" />
              {t.dashboard.openAdmin}
            </Button>
          </Link>
          <Link href="/grade">
            <Button size="touch">
              {t.dashboard.continueGrading}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </Link>
        </div>
      </div>

      {loading || !data ? (
        <Card className="p-10 text-center text-sm text-slate-400">Loading QC analytics...</Card>
      ) : (
        <>
          {/* KPI Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card className="p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{t.dashboard.totalGraded}</span>
                <CheckCircle2 className="h-4 w-4 text-teal-400" />
              </div>
              <div className="mt-2 text-2xl font-bold text-white font-mono">
                {data.summary.totalGraded}
                <span className="text-sm font-normal text-slate-500">
                  {" "}
                  / {data.summary.totalActiveCases}
                </span>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{t.dashboard.alignmentPct}</span>
                <Award className="h-4 w-4 text-emerald-400" />
              </div>
              <div className="mt-2 text-2xl font-bold text-emerald-300 font-mono">
                {data.summary.consensusAlignmentPct}%
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{t.dashboard.streak}</span>
                <Flame className="h-4 w-4 text-amber-400" />
              </div>
              <div className="mt-2 text-2xl font-bold text-amber-300 font-mono">
                {data.summary.calibrationStreakDays}{" "}
                <span className="text-xs font-sans font-medium text-slate-400">
                  {t.dashboard.streakUnit}
                </span>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>{t.dashboard.avgSpeed}</span>
                <Clock className="h-4 w-4 text-indigo-400" />
              </div>
              <div className="mt-2 text-2xl font-bold text-slate-100 font-mono">
                {formatDurationMs(data.summary.avgTimeToGradeMs)}
              </div>
            </Card>
          </div>

          {/* Personal Bias Analysis */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Scale className="h-5 w-5 text-teal-400" />
                {t.dashboard.biasTitle}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {data.biasIndicators.length === 0 ? (
                <p className="text-xs text-slate-400">{t.dashboard.biasEmpty}</p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {data.biasIndicators.map((b) => (
                    <div
                      key={b.parameter}
                      className={`rounded-xl border p-3.5 ${
                        b.direction === "aligned"
                          ? "border-emerald-500/30 bg-emerald-950/20"
                          : "border-amber-500/35 bg-amber-950/20"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="text-xs font-bold text-slate-100">{b.parameter}</span>
                        <Badge
                          variant={
                            b.direction === "aligned"
                              ? "emerald"
                              : b.direction === "stricter"
                              ? "amber"
                              : "indigo"
                          }
                        >
                          {b.direction} ({b.delta >= 0 ? `+${b.delta}` : b.delta})
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {lang === "tr" ? b.messageTr : b.messageEn}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Responsive Recharts Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">{t.dashboard.paramChartTitle}</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.parameterBreakdown}>
                      <XAxis dataKey="parameter" tick={{ fill: "#cbd5e1", fontSize: 11 }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "10px",
                          fontSize: "12px",
                        }}
                      />
                      <Bar dataKey="alignmentPct" name="Alignment %" radius={[6, 6, 0, 0]} barSize={32}>
                        {data.parameterBreakdown.map((entry, i) => (
                          <Cell
                            key={i}
                            fill={entry.alignmentPct >= 75 ? "#14b8a6" : "#f59e0b"}
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Activity className="h-4 w-4 text-indigo-400" />
                  {t.dashboard.confidenceChartTitle}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="h-56 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.confidenceVsUncertainty}>
                      <XAxis dataKey="caseCode" tick={{ fill: "#cbd5e1", fontSize: 11 }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "10px",
                          fontSize: "12px",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "11px" }} />
                      <Bar dataKey="confidencePct" name="Confidence %" fill="#38bdf8" radius={[5, 5, 0, 0]} />
                      <Bar dataKey="uncertaintyPct" name="Peer Entropy %" fill="#f43f5e" radius={[5, 5, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Recent Assessments Table */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-base">{t.dashboard.recentGrades}</CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3">Case</th>
                    <th className="py-2 px-3">Your Score</th>
                    <th className="py-2 px-3">Peer Consensus</th>
                    <th className="py-2 px-3">Match</th>
                    <th className="py-2 px-3">Uncertainty</th>
                    <th className="py-2 pl-3 text-right">Speed</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {data.recentAssessments.map((row) => (
                    <tr key={row.caseId} className="hover:bg-slate-800/35">
                      <td className="py-2.5 pr-3 font-mono font-semibold text-slate-200">
                        {row.caseCode}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-teal-300 font-bold">
                        {row.userScoreLabel}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">
                        {row.consensusLabel}
                      </td>
                      <td className="py-2.5 px-3">
                        <Badge variant={row.alignmentPct >= 67 ? "emerald" : "amber"}>
                          {row.alignmentPct}%
                        </Badge>
                      </td>
                      <td className="py-2.5 px-3">
                        <Badge
                          variant={
                            row.uncertaintyLevel === "LOW"
                              ? "emerald"
                              : row.uncertaintyLevel === "MEDIUM"
                              ? "amber"
                              : "rose"
                          }
                        >
                          {row.uncertaintyLevel} ({row.uncertaintyScore.toFixed(2)})
                        </Badge>
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono text-slate-400">
                        {formatDurationMs(row.timeToGradeMs)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
