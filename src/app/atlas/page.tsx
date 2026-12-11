"use client";

import React, { useEffect, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  Dna,
  GitBranch,
  Sparkles,
  Cpu,
  FlaskConical,
  Code2,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { apiGetAtlas } from "@/lib/client-api";
import type {
  TemporalTrajectoryPayloadT1,
  SpatiotemporalLineagePayloadT2,
  PerturbationSimulationPayloadT3,
} from "@/lib/benchmark";
import { AskAtlasSheet, type AtlasStageItem } from "@/components/atlas/AtlasDrawer";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/primitives";

interface BenchmarkBundle {
  adapterName: string;
  adapterVersion: string;
  mode: string;
  t1: TemporalTrajectoryPayloadT1;
  t2: SpatiotemporalLineagePayloadT2;
  t3: PerturbationSimulationPayloadT3;
}

const PERTURBATION_TARGETS = [
  { key: "FGF_ERK", label: "FGF / ERK Inhibition" },
  { key: "YAP1_HIPPO", label: "Hippo / YAP1 KD" },
  { key: "CDX2", label: "CDX2 KD" },
  { key: "NANOG", label: "NANOG KD" },
] as const;

export default function AtlasPage() {
  const { t, lang } = useI18n();
  const [stages, setStages] = useState<AtlasStageItem[]>([]);
  const [activeKey, setActiveKey] = useState("expanded_blastocyst");
  const [perturbation, setPerturbation] = useState<"FGF_ERK" | "YAP1_HIPPO" | "CDX2" | "NANOG">(
    "FGF_ERK"
  );
  const [benchmark, setBenchmark] = useState<BenchmarkBundle | null>(null);
  const [benchTab, setBenchTab] = useState<"T1" | "T2" | "T3">("T2");
  const [showRawJson, setShowRawJson] = useState(false);
  const [assistantOpen, setAssistantOpen] = useState(false);

  useEffect(() => {
    apiGetAtlas(activeKey, perturbation)
      .then((d) => {
        if (Array.isArray(d.stages)) setStages(d.stages);
        if (d.benchmark) setBenchmark(d.benchmark);
      })
      .catch(() => {});
  }, [activeKey, perturbation]);

  const activeStage = stages.find((s) => s.stageKey === activeKey) ?? stages[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
            {t.atlas.title}
          </h1>
          <p className="mt-1 text-xs sm:text-sm text-slate-400 max-w-2xl">
            {t.atlas.subtitle}
          </p>
        </div>
        <Button size="touch" onClick={() => setAssistantOpen(true)}>
          <Sparkles className="h-4 w-4" />
          {t.atlas.askTitle}
        </Button>
      </div>

      {/* Interactive Developmental Timeline */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-sm uppercase tracking-wider text-teal-300">
            {t.atlas.timelineTitle}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {stages.map((stage, idx) => {
              const selected = stage.stageKey === activeStage?.stageKey;
              return (
                <button
                  key={stage.stageKey}
                  type="button"
                  onClick={() => setActiveKey(stage.stageKey)}
                  className={`flex flex-col items-start min-w-[155px] rounded-2xl border p-3 text-left transition-all shrink-0 ${
                    selected
                      ? "border-teal-400 bg-teal-500/15 shadow-md shadow-teal-950/50"
                      : "border-slate-800 bg-slate-950/60 hover:border-slate-600"
                  }`}
                >
                  <span className="text-[10px] font-mono uppercase text-teal-400">
                    Stage 0{idx + 1}
                  </span>
                  <span className="mt-1 text-xs font-bold text-slate-100 leading-snug">
                    {lang === "tr" ? stage.titleTr : stage.titleEn}
                  </span>
                </button>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Selected Stage Biological Detail */}
      {activeStage && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <Card className="lg:col-span-5">
            <CardHeader>
              <Badge variant="teal" className="w-fit mb-1">
                {activeStage.stageKey}
              </Badge>
              <CardTitle>
                {lang === "tr" ? activeStage.titleTr : activeStage.titleEn}
              </CardTitle>
              <CardDescription className="text-slate-300 leading-relaxed pt-1">
                {lang === "tr" ? activeStage.summaryTr : activeStage.summaryEn}
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-xs font-semibold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                <GitBranch className="h-3.5 w-3.5" />
                {t.atlas.pathways}
              </div>
              {activeStage.pathways.map((p) => (
                <div
                  key={p.name}
                  className="rounded-xl border border-slate-800 bg-slate-950/70 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-100">{p.name}</span>
                    <Badge variant="slate">{p.timingHpi}</Badge>
                  </div>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                    {lang === "tr" ? p.detailTr : p.detailEn}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="lg:col-span-7">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Dna className="h-5 w-5 text-teal-400" />
                {t.atlas.markerGenes}
              </CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {activeStage.markerGenes.map((g) => (
                <div
                  key={g.symbol}
                  className="rounded-2xl border border-slate-800 bg-slate-950/75 p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-sm font-bold text-teal-300">
                      {g.symbol}
                    </span>
                    <Badge variant="indigo">{g.lineage}</Badge>
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    {lang === "tr" ? g.roleTr : g.roleEn}
                  </p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Virtual Embryo Benchmark Layer (Modular T1 / T2 / T3 Stub) */}
      {benchmark && (
        <Card className="border-indigo-500/35">
          <CardHeader>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Cpu className="h-5 w-5 text-indigo-400" />
                  {t.atlas.benchmarkTitle}
                </CardTitle>
                <CardDescription className="mt-1">{t.atlas.benchmarkSub}</CardDescription>
              </div>
              <div className="flex items-center gap-2">
                <Badge variant="indigo">
                  {benchmark.adapterName} v{benchmark.adapterVersion}
                </Badge>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setShowRawJson((v) => !v)}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  JSON
                </Button>
              </div>
            </div>

            {/* T1 / T2 / T3 Tabs */}
            <div className="grid grid-cols-3 gap-2 pt-3">
              {(
                [
                  { id: "T1", label: t.atlas.tabT1 },
                  { id: "T2", label: t.atlas.tabT2 },
                  { id: "T3", label: t.atlas.tabT3 },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBenchTab(tab.id)}
                  className={`min-h-11 rounded-xl border text-xs sm:text-sm font-semibold transition-all ${
                    benchTab === tab.id
                      ? "border-indigo-400 bg-indigo-500/20 text-indigo-100"
                      : "border-slate-800 bg-slate-950/60 text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {benchTab === "T1" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-300">
                  <Badge variant="teal">
                    Pseudotime: {benchmark.t1.developmentalPseudotimeHpi} hpi
                  </Badge>
                  <Badge variant="amber">
                    Trajectory Entropy: {benchmark.t1.trajectoryEntropy}
                  </Badge>
                  <Badge variant="slate">
                    Input Days: [{benchmark.t1.inputDays.join(", ")}]
                  </Badge>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {benchmark.t1.stageTransitionProbabilities.map((st) => (
                    <div
                      key={st.targetStage}
                      className="rounded-xl border border-slate-800 bg-slate-950/75 p-3"
                    >
                      <div className="text-xs font-semibold text-slate-200">{st.targetStage}</div>
                      <div className="mt-1.5 text-xl font-bold font-mono text-teal-300">
                        {Math.round(st.probability * 100)}%
                      </div>
                      <div className="text-[11px] text-slate-400">
                        95% CI: [{Math.round(st.ci95[0] * 100)}% – {Math.round(st.ci95[1] * 100)}%]
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {benchTab === "T2" && (
              <div className="space-y-3">
                <div className="h-56 w-full rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={benchmark.t2.lineageActivityEstimates.map((item) => ({
                        lineage: item.lineage.replace(/_/g, " "),
                        signalPct: Math.round(item.relativeSignal * 100),
                        uncertaintyPct: Math.round(item.epistemicUncertainty * 100),
                      }))}
                    >
                      <XAxis dataKey="lineage" tick={{ fill: "#cbd5e1", fontSize: 11 }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "10px",
                          fontSize: "12px",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="signalPct" name="Relative Lineage Signal %" fill="#14b8a6" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="uncertaintyPct" name="Epistemic Uncertainty %" fill="#818cf8" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex flex-wrap gap-2">
                  {benchmark.t2.lineageActivityEstimates.map((item) => (
                    <Badge key={item.lineage} variant="slate">
                      {item.lineage.replace(/_/g, " ")}: {item.markerGenes.join(", ")}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {benchTab === "T3" && (
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-2 flex items-center gap-1.5">
                    <FlaskConical className="h-3.5 w-3.5 text-indigo-400" />
                    {t.atlas.selectPerturbation}
                  </label>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {PERTURBATION_TARGETS.map((pt) => (
                      <button
                        key={pt.key}
                        type="button"
                        onClick={() => setPerturbation(pt.key)}
                        className={`min-h-11 rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                          perturbation === pt.key
                            ? "border-indigo-400 bg-indigo-500/20 text-indigo-100"
                            : "border-slate-800 bg-slate-950/70 text-slate-400"
                        }`}
                      >
                        {pt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="h-52 w-full rounded-xl border border-slate-800 bg-slate-950/70 p-3">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={benchmark.t3.predictedLineageShift.map((s) => ({
                        lineage: s.lineage,
                        baseline: Math.round(s.baselineRatio * 100),
                        perturbed: Math.round(s.perturbedRatio * 100),
                      }))}
                    >
                      <XAxis dataKey="lineage" tick={{ fill: "#cbd5e1", fontSize: 11 }} />
                      <YAxis domain={[0, 100]} unit="%" tick={{ fill: "#94a3b8", fontSize: 11 }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "#0f172a",
                          borderColor: "#334155",
                          borderRadius: "10px",
                          fontSize: "12px",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="baseline" name="Baseline %" fill="#475569" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="perturbed" name="Perturbed %" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <p className="text-xs text-slate-400 italic">
                  {benchmark.t3.literatureReference}
                </p>
              </div>
            )}

            {showRawJson && (
              <pre className="max-h-64 overflow-auto rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-[11px] text-teal-200">
                {JSON.stringify(
                  benchTab === "T1"
                    ? benchmark.t1
                    : benchTab === "T2"
                    ? benchmark.t2
                    : benchmark.t3,
                  null,
                  2
                )}
              </pre>
            )}
          </CardContent>
        </Card>
      )}

      <AskAtlasSheet
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        stageKey={activeStage?.stageKey}
      />
    </div>
  );
}
