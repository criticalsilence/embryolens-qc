"use client";

import React, { useEffect, useState } from "react";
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
  Download,
  FileSpreadsheet,
  FileJson,
  ShieldCheck,
  AlertTriangle,
  Layers,
  Lock,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { apiGetAdminSummary, triggerResearchExport } from "@/lib/client-api";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";

interface AdminSummaryResponse {
  kpis: {
    totalCases: number;
    totalGrades: number;
    highUncertaintyCases: number;
    meanLabAgreement: number;
  };
  cases: Array<{
    caseId: string;
    caseCode: string;
    seriesGroupId: string | null;
    stageType: string;
    dayPostFertilization: number;
    privacyVerified: boolean;
    totalGrades: number;
    consensusLabel: string;
    overallAgreementPct: number;
    uncertaintyScore: number;
    uncertaintyLevel: "LOW" | "MEDIUM" | "HIGH";
    meanConfidence: number;
    meanTimeMs: number;
    topFlags: Array<{ flag: string; count: number; pct: number }>;
  }>;
}

export default function AdminPage() {
  const { t } = useI18n();
  const [data, setData] = useState<AdminSummaryResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiGetAdminSummary()
      .then((d) => setData(d))
      .catch(() => setData(null))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-indigo-400" />
            {t.admin.title}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-400">{t.admin.subtitle}</p>
        </div>

        {/* One-Click CSV & JSONL Research Export Buttons */}
        <div className="flex items-center gap-2.5">
          <Button size="touch" onClick={() => triggerResearchExport("csv")}>
            <FileSpreadsheet className="h-4 w-4" />
            {t.admin.exportCsv}
          </Button>
          <Button variant="secondary" size="touch" onClick={() => triggerResearchExport("jsonl")}>
            <FileJson className="h-4 w-4 text-teal-300" />
            {t.admin.exportJsonl}
          </Button>
        </div>
      </div>

      {/* Privacy & Anonymization Export Guarantee */}
      <div className="rounded-2xl border border-teal-500/30 bg-teal-950/25 px-4 py-3 text-xs text-teal-100/90 flex items-start gap-2.5">
        <Lock className="h-4 w-4 shrink-0 text-teal-400 mt-0.5" />
        <div className="space-y-1">
          <p>{t.admin.privacyExportNote}</p>
          <p className="text-[11px] text-slate-400">{t.admin.adminNotice}</p>
        </div>
      </div>

      {loading || !data ? (
        <Card className="p-10 text-center text-sm text-slate-400">Loading lab QC summary...</Card>
      ) : (
        <>
          {/* KPI Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Card className="p-4">
              <div className="text-xs text-slate-400">{t.admin.totalCases}</div>
              <div className="mt-2 text-2xl font-bold text-white font-mono">
                {data.kpis.totalCases}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-slate-400">{t.admin.totalGrades}</div>
              <div className="mt-2 text-2xl font-bold text-teal-300 font-mono">
                {data.kpis.totalGrades}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-slate-400 flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5 text-rose-400" />
                {t.admin.highUncertaintyCases}
              </div>
              <div className="mt-2 text-2xl font-bold text-rose-300 font-mono">
                {data.kpis.highUncertaintyCases}
              </div>
            </Card>
            <Card className="p-4">
              <div className="text-xs text-slate-400">{t.admin.meanLabAgreement}</div>
              <div className="mt-2 text-2xl font-bold text-emerald-300 font-mono">
                {data.kpis.meanLabAgreement}%
              </div>
            </Card>
          </div>

          {/* Inter-Observer Uncertainty Distribution Chart */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">
                Inter-Observer Entropy by Case (0.00 = Unanimous, 1.00 = Max Disagreement)
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={data.cases.map((c) => ({
                      code: c.caseCode.replace("QC-", ""),
                      entropy: c.uncertaintyScore,
                      level: c.uncertaintyLevel,
                    }))}
                  >
                    <XAxis dataKey="code" tick={{ fill: "#cbd5e1", fontSize: 10 }} />
                    <YAxis domain={[0, 1]} tick={{ fill: "#94a3b8", fontSize: 11 }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#0f172a",
                        borderColor: "#334155",
                        borderRadius: "10px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="entropy" name="Shannon Entropy" radius={[6, 6, 0, 0]} barSize={28}>
                      {data.cases.map((c, idx) => (
                        <Cell
                          key={idx}
                          fill={
                            c.uncertaintyLevel === "LOW"
                              ? "#10b981"
                              : c.uncertaintyLevel === "MEDIUM"
                              ? "#f59e0b"
                              : "#f43f5e"
                          }
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>

          {/* Per-Case Inter-Observer Agreement Table */}
          <Card>
            <CardHeader className="pb-3 flex flex-row items-center justify-between">
              <CardTitle className="text-base">{t.admin.caseTableTitle}</CardTitle>
              <button
                type="button"
                onClick={() => triggerResearchExport("csv")}
                className="text-xs text-teal-400 hover:underline flex items-center gap-1"
              >
                <Download className="h-3.5 w-3.5" />
                CSV
              </button>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2 pr-3">{t.admin.colCase}</th>
                    <th className="py-2 px-3">{t.admin.colStage}</th>
                    <th className="py-2 px-3">{t.admin.colGrades}</th>
                    <th className="py-2 px-3">{t.admin.colConsensus}</th>
                    <th className="py-2 px-3">{t.admin.colAgreement}</th>
                    <th className="py-2 px-3">{t.admin.colEntropy}</th>
                    <th className="py-2 px-3">{t.admin.colUncertainty}</th>
                    <th className="py-2 pl-3 text-right">{t.admin.colConf}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70">
                  {data.cases.map((row) => (
                    <tr key={row.caseId} className="hover:bg-slate-800/35">
                      <td className="py-2.5 pr-3">
                        <div className="font-mono font-bold text-slate-100">{row.caseCode}</div>
                        {row.seriesGroupId && (
                          <span className="inline-flex items-center gap-1 text-[10px] text-indigo-300">
                            <Layers className="h-3 w-3" />
                            {row.seriesGroupId}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-300">
                        Day {row.dayPostFertilization}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-200">{row.totalGrades}</td>
                      <td className="py-2.5 px-3 font-mono font-bold text-teal-300">
                        {row.consensusLabel}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-200">
                        {row.overallAgreementPct}%
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-300">
                        {row.uncertaintyScore.toFixed(2)}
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
                          {row.uncertaintyLevel}
                        </Badge>
                      </td>
                      <td className="py-2.5 pl-3 text-right font-mono text-slate-300">
                        {row.meanConfidence.toFixed(1)}/5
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
