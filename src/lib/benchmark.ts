/**
 * Modular Benchmark Adapter Interface inspired by Stanford Qiu Lab's
 * Virtual Embryo 10-year benchmark (virtualembryo.ai / devo-evo.com):
 *
 * - T1: Temporal Trajectory Modeling (predicting morphogenetic state transitions across Day 3 -> Day 5+)
 * - T2: Spatiotemporal Morphogenesis & Lineage Embedding (ICM/TE/Epi/PrE spatial organization + uncertainty)
 * - T3: In-Silico Perturbation Response (hypothetical gene/signaling pathway perturbation e.g. FGF/ERK, YAP1)
 *
 * STRICT NON-DIAGNOSTIC BOUNDARY:
 * All outputs represent educational/research developmental biology modeling metrics
 * and uncertainty intervals — NEVER clinical transfer recommendations or diagnoses.
 */

export interface TemporalTrajectoryPayloadT1 {
  task: "T1_TEMPORAL_TRAJECTORY";
  modelId: string;
  inputDays: number[];
  developmentalPseudotimeHpi: number;
  stageTransitionProbabilities: Array<{
    targetStage: string;
    probability: number;
    ci95: [number, number];
  }>;
  trajectoryEntropy: number;
  nonDiagnosticNote: string;
}

export interface SpatiotemporalLineagePayloadT2 {
  task: "T2_SPATIOTEMPORAL_LINEAGE";
  modelId: string;
  stageKey: string;
  lineageActivityEstimates: Array<{
    lineage: "ICM_Epiblast" | "Primitive_Endoderm" | "Trophectoderm" | "Totipotent_Blastomere";
    relativeSignal: number; // 0..1 normalized educational proxy
    markerGenes: string[];
    epistemicUncertainty: number; // 0..1
  }>;
  spatialSymmetryIndex: number;
  nonDiagnosticNote: string;
}

export interface PerturbationSimulationPayloadT3 {
  task: "T3_IN_SILICO_PERTURBATION";
  modelId: string;
  targetGeneOrPathway: string;
  perturbationType: "knockdown" | "pathway_inhibition" | "overexpression";
  predictedLineageShift: Array<{
    lineage: string;
    baselineRatio: number;
    perturbedRatio: number;
    uncertaintyBand: number;
  }>;
  literatureReference: string;
  nonDiagnosticNote: string;
}

export interface BenchmarkAdapter {
  readonly name: string;
  readonly version: string;
  readonly mode: "mock-reference" | "external-api";
  predictTemporalT1(input: {
    caseId: string;
    seriesGroupId?: string | null;
    days: number[];
    stageKey: string;
  }): Promise<TemporalTrajectoryPayloadT1>;
  predictSpatiotemporalT2(input: {
    stageKey: string;
    caseId?: string;
  }): Promise<SpatiotemporalLineagePayloadT2>;
  simulatePerturbationT3(input: {
    stageKey: string;
    targetGeneOrPathway: "FGF_ERK" | "YAP1_HIPPO" | "CDX2" | "NANOG";
  }): Promise<PerturbationSimulationPayloadT3>;
}

const NON_DIAGNOSTIC_NOTE =
  "Research & educational reference simulation only (Virtual Embryo Benchmark stub). Not for clinical diagnosis or embryo selection.";

/**
 * Default local reference adapter returning biologically grounded T1/T2/T3 JSON payloads.
 * Replace with an HTTP client pointing to an external Virtual Embryo / foundation model endpoint.
 */
export class MockVirtualEmbryoAdapter implements BenchmarkAdapter {
  readonly name = "VirtualEmbryo-RefStub";
  readonly version = "0.1.0-alpha";
  readonly mode = "mock-reference" as const;

  async predictTemporalT1(input: {
    caseId: string;
    seriesGroupId?: string | null;
    days: number[];
    stageKey: string;
  }): Promise<TemporalTrajectoryPayloadT1> {
    const isLongitudinal = input.days.length > 1;
    const maxDay = Math.max(...input.days, 3);
    const pseudotime = maxDay <= 3 ? 69.5 : maxDay === 4 ? 93.0 : maxDay === 5 ? 116.5 : 134.0;

    return {
      task: "T1_TEMPORAL_TRAJECTORY",
      modelId: `${this.name}:${this.version}`,
      inputDays: input.days,
      developmentalPseudotimeHpi: pseudotime,
      stageTransitionProbabilities:
        maxDay <= 3
          ? [
              { targetStage: "Compacting Morula (Day 4)", probability: 0.72, ci95: [0.58, 0.84] },
              { targetStage: "Delayed Cleavage", probability: 0.19, ci95: [0.1, 0.31] },
              { targetStage: "Developmental Arrest", probability: 0.09, ci95: [0.03, 0.19] },
            ]
          : [
              { targetStage: "Expanded Blastocyst (Exp 4)", probability: 0.64, ci95: [0.51, 0.77] },
              { targetStage: "Hatching Blastocyst (Exp 5)", probability: 0.26, ci95: [0.15, 0.39] },
              { targetStage: "Collapsed / Slow Cavitation", probability: 0.1, ci95: [0.04, 0.21] },
            ],
      trajectoryEntropy: isLongitudinal ? 0.31 : 0.48,
      nonDiagnosticNote: NON_DIAGNOSTIC_NOTE,
    };
  }

  async predictSpatiotemporalT2(input: {
    stageKey: string;
  }): Promise<SpatiotemporalLineagePayloadT2> {
    const stageProfiles: Record<string, SpatiotemporalLineagePayloadT2["lineageActivityEstimates"]> =
      {
        zygote: [
          {
            lineage: "Totipotent_Blastomere",
            relativeSignal: 0.96,
            markerGenes: ["DPPA3", "ZSCAN4", "Maternal mRNAs"],
            epistemicUncertainty: 0.12,
          },
        ],
        cleavage_day3: [
          {
            lineage: "Totipotent_Blastomere",
            relativeSignal: 0.84,
            markerGenes: ["OCT4/POU5F1", "LEUTX", "DUXA"],
            epistemicUncertainty: 0.22,
          },
          {
            lineage: "Trophectoderm",
            relativeSignal: 0.16,
            markerGenes: ["GATA3 (early priming)"],
            epistemicUncertainty: 0.35,
          },
        ],
        morula_compaction: [
          {
            lineage: "Totipotent_Blastomere",
            relativeSignal: 0.42,
            markerGenes: ["OCT4/POU5F1", "CDH1 (E-cadherin)"],
            epistemicUncertainty: 0.28,
          },
          {
            lineage: "Trophectoderm",
            relativeSignal: 0.58,
            markerGenes: ["YAP1 (nuclear)", "GATA3", "CDX2"],
            epistemicUncertainty: 0.24,
          },
        ],
        early_blastocyst: [
          {
            lineage: "ICM_Epiblast",
            relativeSignal: 0.44,
            markerGenes: ["OCT4/POU5F1", "SOX2", "NANOG"],
            epistemicUncertainty: 0.26,
          },
          {
            lineage: "Trophectoderm",
            relativeSignal: 0.56,
            markerGenes: ["CDX2", "GATA3", "KRT18"],
            epistemicUncertainty: 0.19,
          },
        ],
        expanded_blastocyst: [
          {
            lineage: "ICM_Epiblast",
            relativeSignal: 0.32,
            markerGenes: ["NANOG", "SOX2", "OCT4/POU5F1"],
            epistemicUncertainty: 0.18,
          },
          {
            lineage: "Primitive_Endoderm",
            relativeSignal: 0.18,
            markerGenes: ["GATA6", "SOX17", "PDGFRA"],
            epistemicUncertainty: 0.27,
          },
          {
            lineage: "Trophectoderm",
            relativeSignal: 0.5,
            markerGenes: ["CDX2", "GATA3", "GATA2"],
            epistemicUncertainty: 0.15,
          },
        ],
        hatching_blastocyst: [
          {
            lineage: "ICM_Epiblast",
            relativeSignal: 0.28,
            markerGenes: ["NANOG", "OCT4/POU5F1", "KLF17"],
            epistemicUncertainty: 0.19,
          },
          {
            lineage: "Primitive_Endoderm",
            relativeSignal: 0.2,
            markerGenes: ["GATA6", "SOX17", "FOXA2"],
            epistemicUncertainty: 0.23,
          },
          {
            lineage: "Trophectoderm",
            relativeSignal: 0.52,
            markerGenes: ["CDX2", "GATA3", "CCR7 (polar TE)"],
            epistemicUncertainty: 0.16,
          },
        ],
      };

    return {
      task: "T2_SPATIOTEMPORAL_LINEAGE",
      modelId: `${this.name}:${this.version}`,
      stageKey: input.stageKey,
      lineageActivityEstimates:
        stageProfiles[input.stageKey] ?? stageProfiles.expanded_blastocyst,
      spatialSymmetryIndex: input.stageKey === "cleavage_day3" ? 0.87 : 0.74,
      nonDiagnosticNote: NON_DIAGNOSTIC_NOTE,
    };
  }

  async simulatePerturbationT3(input: {
    stageKey: string;
    targetGeneOrPathway: "FGF_ERK" | "YAP1_HIPPO" | "CDX2" | "NANOG";
  }): Promise<PerturbationSimulationPayloadT3> {
    const library: Record<
      "FGF_ERK" | "YAP1_HIPPO" | "CDX2" | "NANOG",
      Omit<PerturbationSimulationPayloadT3, "task" | "modelId" | "nonDiagnosticNote">
    > = {
      FGF_ERK: {
        targetGeneOrPathway: "FGF/ERK Signaling",
        perturbationType: "pathway_inhibition",
        predictedLineageShift: [
          { lineage: "Epiblast (NANOG+)", baselineRatio: 0.55, perturbedRatio: 0.82, uncertaintyBand: 0.09 },
          { lineage: "Primitive Endoderm (GATA6+)", baselineRatio: 0.45, perturbedRatio: 0.18, uncertaintyBand: 0.11 },
        ],
        literatureReference:
          "Human ICM shows partial FGF/ERK sensitivity compared to mouse (Kuijk et al., 2012; Roode et al., 2012).",
      },
      YAP1_HIPPO: {
        targetGeneOrPathway: "Hippo / YAP1 Polarity Axis",
        perturbationType: "knockdown",
        predictedLineageShift: [
          { lineage: "Trophectoderm (CDX2+/GATA3+)", baselineRatio: 0.65, perturbedRatio: 0.24, uncertaintyBand: 0.12 },
          { lineage: "Inner Cell Mass (OCT4+/SOX2+)", baselineRatio: 0.35, perturbedRatio: 0.76, uncertaintyBand: 0.12 },
        ],
        literatureReference:
          "Apical polarity & nuclear YAP1-TEAD4 are essential for first lineage segregation into TE (Gerri et al., Nature 2020).",
      },
      CDX2: {
        targetGeneOrPathway: "CDX2 Transcription Factor",
        perturbationType: "knockdown",
        predictedLineageShift: [
          { lineage: "Trophectoderm Maintenance", baselineRatio: 0.68, perturbedRatio: 0.38, uncertaintyBand: 0.14 },
          { lineage: "Cavity Collapse Risk Proxy", baselineRatio: 0.12, perturbedRatio: 0.51, uncertaintyBand: 0.15 },
        ],
        literatureReference:
          "CDX2 reinforces TE epithelial integrity and represses OCT4 in outer blastomeres during blastocyst expansion.",
      },
      NANOG: {
        targetGeneOrPathway: "NANOG Pluripotency Network",
        perturbationType: "knockdown",
        predictedLineageShift: [
          { lineage: "Naive Epiblast", baselineRatio: 0.56, perturbedRatio: 0.19, uncertaintyBand: 0.1 },
          { lineage: "Primitive Endoderm / Differentiated ICM", baselineRatio: 0.44, perturbedRatio: 0.81, uncertaintyBand: 0.11 },
        ],
        literatureReference:
          "NANOG sustains human epiblast identity and mutually antagonizes GATA6 during ICM lineage sorting.",
      },
    };

    return {
      task: "T3_IN_SILICO_PERTURBATION",
      modelId: `${this.name}:${this.version}`,
      ...library[input.targetGeneOrPathway],
      nonDiagnosticNote: NON_DIAGNOSTIC_NOTE,
    };
  }
}

export const benchmarkAdapter: BenchmarkAdapter = new MockVirtualEmbryoAdapter();
