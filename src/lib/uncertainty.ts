export interface GradeRecordLike {
  userId: string;
  expansion: number | null;
  icm: string | null;
  te: string | null;
  cellCount: number | null;
  fragmentation: string | null;
  symmetry: string | null;
  confidenceScore: number;
  flagsJson: string;
  timeToGradeMs: number;
}

export interface ParameterDistribution {
  parameter: string;
  mode: string | null;
  modeAgreementPct: number;
  normalizedEntropy: number; // 0.0 (unanimous) -> 1.0 (maximum disagreement)
  totalResponses: number;
  counts: Array<{ value: string; count: number; pct: number }>;
  userValue?: string | null;
  userMatchesMode?: boolean;
}

export type UncertaintyLevel = "LOW" | "MEDIUM" | "HIGH";

export interface CaseConsensusSummary {
  caseId: string;
  stageType: string;
  totalGrades: number;
  meanConfidence: number;
  meanTimeMs: number;
  uncertaintyScore: number; // 0.00 - 1.00 normalized Shannon entropy average
  uncertaintyLevel: UncertaintyLevel;
  overallAgreementPct: number;
  consensusLabel: string; // e.g., "4BB" or "8c · <10% · Even"
  parameters: ParameterDistribution[];
  topFlags: Array<{ flag: string; count: number; pct: number }>;
}

/**
 * Computes normalized Shannon entropy H(X) / log2(K) for a categorical parameter.
 * Always bounded in [0, 1]. Higher value = higher inter-observer uncertainty.
 */
export function computeParameterDistribution(
  parameter: string,
  values: Array<string | null | undefined>,
  possibleCategories: number,
  userValue?: string | null
): ParameterDistribution {
  const valid = values.filter((v): v is string => v !== null && v !== undefined && v !== "");
  const total = valid.length;
  if (total === 0) {
    return {
      parameter,
      mode: null,
      modeAgreementPct: 0,
      normalizedEntropy: 0,
      totalResponses: 0,
      counts: [],
      userValue: userValue ?? null,
      userMatchesMode: false,
    };
  }

  const freq = new Map<string, number>();
  for (const v of valid) {
    freq.set(v, (freq.get(v) ?? 0) + 1);
  }

  const counts = Array.from(freq.entries())
    .map(([value, count]) => ({
      value,
      count,
      pct: Math.round((count / total) * 100),
    }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));

  const mode = counts[0]?.value ?? null;
  const modeAgreementPct = counts[0]?.pct ?? 0;

  let entropy = 0;
  for (const entry of counts) {
    const p = entry.count / total;
    if (p > 0) entropy -= p * Math.log2(p);
  }
  const maxEntropy = Math.log2(Math.max(2, possibleCategories));
  const normalizedEntropy = Math.min(1, Math.max(0, Number((entropy / maxEntropy).toFixed(3))));

  return {
    parameter,
    mode,
    modeAgreementPct,
    normalizedEntropy,
    totalResponses: total,
    counts,
    userValue: userValue ?? null,
    userMatchesMode: Boolean(userValue && mode && userValue === mode),
  };
}

export function classifyUncertainty(score: number): UncertaintyLevel {
  if (score < 0.25) return "LOW";
  if (score < 0.5) return "MEDIUM";
  return "HIGH";
}

export function computeCaseConsensus(
  caseId: string,
  stageType: string,
  dayPostFertilization: number,
  grades: GradeRecordLike[],
  userGrade?: GradeRecordLike | null
): CaseConsensusSummary {
  const isDay3 = stageType === "DAY3_CLEAVAGE" || dayPostFertilization <= 3;

  const parameters: ParameterDistribution[] = isDay3
    ? [
        computeParameterDistribution(
          "cellCount",
          grades.map((g) => (g.cellCount != null ? String(g.cellCount) : null)),
          6,
          userGrade?.cellCount != null ? String(userGrade.cellCount) : null
        ),
        computeParameterDistribution(
          "fragmentation",
          grades.map((g) => g.fragmentation),
          3,
          userGrade?.fragmentation ?? null
        ),
        computeParameterDistribution(
          "symmetry",
          grades.map((g) => g.symmetry),
          2,
          userGrade?.symmetry ?? null
        ),
      ]
    : [
        computeParameterDistribution(
          "expansion",
          grades.map((g) => (g.expansion != null ? String(g.expansion) : null)),
          6,
          userGrade?.expansion != null ? String(userGrade.expansion) : null
        ),
        computeParameterDistribution(
          "icm",
          grades.map((g) => g.icm),
          3,
          userGrade?.icm ?? null
        ),
        computeParameterDistribution(
          "te",
          grades.map((g) => g.te),
          3,
          userGrade?.te ?? null
        ),
      ];

  const activeParams = parameters.filter((p) => p.totalResponses > 0);
  const uncertaintyScore =
    activeParams.length > 0
      ? Number(
          (
            activeParams.reduce((acc, p) => acc + p.normalizedEntropy, 0) / activeParams.length
          ).toFixed(3)
        )
      : 0;

  const overallAgreementPct =
    activeParams.length > 0
      ? Math.round(
          activeParams.reduce((acc, p) => acc + p.modeAgreementPct, 0) / activeParams.length
        )
      : 0;

  const meanConfidence =
    grades.length > 0
      ? Number(
          (
            grades.reduce((acc, g) => acc + (g.confidenceScore || 0), 0) / grades.length
          ).toFixed(2)
        )
      : 0;

  const meanTimeMs =
    grades.length > 0
      ? Math.round(
          grades.reduce((acc, g) => acc + (g.timeToGradeMs || 0), 0) / grades.length
        )
      : 0;

  // Tally quality flags
  const flagMap = new Map<string, number>();
  for (const g of grades) {
    try {
      const flags = JSON.parse(g.flagsJson || "[]") as string[];
      for (const f of flags) {
        flagMap.set(f, (flagMap.get(f) ?? 0) + 1);
      }
    } catch {
      // ignore malformed flags
    }
  }

  const topFlags = Array.from(flagMap.entries())
    .map(([flag, count]) => ({
      flag,
      count,
      pct: grades.length > 0 ? Math.round((count / grades.length) * 100) : 0,
    }))
    .sort((a, b) => b.count - a.count);

  const consensusLabel = isDay3
    ? `${parameters[0]?.mode ?? "—"}c · ${parameters[1]?.mode ?? "—"} · ${parameters[2]?.mode ?? "—"}`
    : `${parameters[0]?.mode ?? "—"}${parameters[1]?.mode ?? ""}${parameters[2]?.mode ?? ""}`;

  return {
    caseId,
    stageType,
    totalGrades: grades.length,
    meanConfidence,
    meanTimeMs,
    uncertaintyScore,
    uncertaintyLevel: classifyUncertainty(uncertaintyScore),
    overallAgreementPct,
    consensusLabel,
    parameters,
    topFlags,
  };
}

const ABC_ORDINAL: Record<string, number> = { A: 3, B: 2, C: 1 };

export interface BiasIndicator {
  parameter: "ICM" | "TE" | "Expansion" | "Fragmentation";
  delta: number; // negative = stricter than peers, positive = more lenient than peers
  direction: "stricter" | "lenient" | "aligned";
  messageTr: string;
  messageEn: string;
}

/**
 * Compares an individual embryologist's grades against peer averages
 * to surface calibration bias (non-diagnostic QC feedback).
 */
export function computeGraderBias(
  pairs: Array<{
    user: GradeRecordLike;
    peers: GradeRecordLike[];
  }>
): BiasIndicator[] {
  const results: BiasIndicator[] = [];

  const computeOrdinalBias = (
    param: "ICM" | "TE",
    extractor: (g: GradeRecordLike) => string | null
  ) => {
    const diffs: number[] = [];
    for (const { user, peers } of pairs) {
      const uVal = extractor(user);
      if (!uVal || !(uVal in ABC_ORDINAL)) continue;
      const peerVals = peers
        .map(extractor)
        .filter((v): v is string => Boolean(v && v in ABC_ORDINAL))
        .map((v) => ABC_ORDINAL[v]);
      if (peerVals.length === 0) continue;
      const peerMean = peerVals.reduce((a, b) => a + b, 0) / peerVals.length;
      diffs.push(ABC_ORDINAL[uVal] - peerMean);
    }
    if (diffs.length === 0) return;
    const avgDelta = Number((diffs.reduce((a, b) => a + b, 0) / diffs.length).toFixed(2));
    const direction: BiasIndicator["direction"] =
      avgDelta <= -0.22 ? "stricter" : avgDelta >= 0.22 ? "lenient" : "aligned";

    const labelTr = param === "ICM" ? "ICM" : "TE (Trofektoderm)";
    const labelEn = param === "ICM" ? "ICM" : "TE (Trophectoderm)";

    results.push({
      parameter: param,
      delta: avgDelta,
      direction,
      messageTr:
        direction === "stricter"
          ? `${labelTr} skorlamasında meslektaşlarınıza kıyasla hafifçe daha katı puanlama eğilimindesiniz (${avgDelta}).`
          : direction === "lenient"
          ? `${labelTr} skorlamasında meslektaşlarınıza kıyasla hafifçe daha iyimser puanlama eğilimindesiniz (+${avgDelta}).`
          : `${labelTr} skorlamanız meslektaş konsensüsüyle yüksek kalibrasyon uyumunda (${avgDelta >= 0 ? "+" : ""}${avgDelta}).`,
      messageEn:
        direction === "stricter"
          ? `You grade ${labelEn} slightly stricter than peers (${avgDelta}).`
          : direction === "lenient"
          ? `You grade ${labelEn} slightly more leniently than peers (+${avgDelta}).`
          : `Your ${labelEn} grading is closely calibrated with peer consensus (${avgDelta >= 0 ? "+" : ""}${avgDelta}).`,
    });
  };

  computeOrdinalBias("ICM", (g) => g.icm);
  computeOrdinalBias("TE", (g) => g.te);

  // Expansion bias
  const expDiffs: number[] = [];
  for (const { user, peers } of pairs) {
    if (user.expansion == null) continue;
    const peerExps = peers
      .map((p) => p.expansion)
      .filter((v): v is number => v != null);
    if (peerExps.length === 0) continue;
    const peerMean = peerExps.reduce((a, b) => a + b, 0) / peerExps.length;
    expDiffs.push(user.expansion - peerMean);
  }
  if (expDiffs.length > 0) {
    const avgDelta = Number((expDiffs.reduce((a, b) => a + b, 0) / expDiffs.length).toFixed(2));
    const direction: BiasIndicator["direction"] =
      avgDelta <= -0.3 ? "stricter" : avgDelta >= 0.3 ? "lenient" : "aligned";
    results.push({
      parameter: "Expansion",
      delta: avgDelta,
      direction,
      messageTr:
        direction === "stricter"
          ? `Ekspansiyon evrelemesinde meslektaşlara göre biraz daha konservatif eğilim (${avgDelta}).`
          : direction === "lenient"
          ? `Ekspansiyon evrelemesinde meslektaşlara göre biraz daha ileri evre eğilimi (+${avgDelta}).`
          : `Ekspansiyon evrelemeniz meslektaş dağılımıyla dengeli (${avgDelta >= 0 ? "+" : ""}${avgDelta}).`,
      messageEn:
        direction === "stricter"
          ? `You score Expansion slightly more conservatively than peers (${avgDelta}).`
          : direction === "lenient"
          ? `You score Expansion slightly higher than peers (+${avgDelta}).`
          : `Your Expansion staging is well-aligned with peer consensus (${avgDelta >= 0 ? "+" : ""}${avgDelta}).`,
    });
  }

  return results;
}
