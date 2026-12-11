import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { computeCaseConsensus, computeGraderBias } from "@/lib/uncertainty";
import { formatGardnerCode, safeJsonParse } from "@/lib/utils";

export async function GET() {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const userGrades = await prisma.grade.findMany({
      where: { userId: user.id },
      include: {
        embryoCase: {
          include: {
            grades: true,
          },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    const totalCases = await prisma.embryoCase.count({ where: { active: true } });

    const paramHits: Record<string, { matches: number; total: number }> = {
      expansion: { matches: 0, total: 0 },
      icm: { matches: 0, total: 0 },
      te: { matches: 0, total: 0 },
      cellCount: { matches: 0, total: 0 },
      fragmentation: { matches: 0, total: 0 },
      symmetry: { matches: 0, total: 0 },
    };

    const biasPairs: Array<{ user: (typeof userGrades)[number]; peers: (typeof userGrades)[number]["embryoCase"]["grades"] }> = [];
    const recentAssessments = [];
    const confidenceVsUncertainty = [];

    let totalMatches = 0;
    let totalChecks = 0;
    let totalTimeMs = 0;

    for (const ug of userGrades) {
      const c = ug.embryoCase;
      const peers = c.grades.filter((g) => g.userId !== user.id);
      const consensus = computeCaseConsensus(
        c.id,
        c.stageType,
        c.dayPostFertilization,
        peers.length > 0 ? peers : c.grades,
        ug
      );

      if (peers.length > 0) {
        biasPairs.push({ user: ug, peers });
      }

      let caseMatches = 0;
      let caseChecks = 0;
      for (const p of consensus.parameters) {
        if (p.userValue && p.mode) {
          caseChecks++;
          totalChecks++;
          if (paramHits[p.parameter]) {
            paramHits[p.parameter].total++;
          }
          if (p.userMatchesMode) {
            caseMatches++;
            totalMatches++;
            if (paramHits[p.parameter]) {
              paramHits[p.parameter].matches++;
            }
          }
        }
      }

      totalTimeMs += ug.timeToGradeMs || 0;
      const meta = safeJsonParse<Record<string, unknown>>(c.metadataJson, {});
      const isDay3 = c.stageType === "DAY3_CLEAVAGE" || c.dayPostFertilization <= 3;

      const userScoreLabel = isDay3
        ? `${ug.cellCount ?? "—"}c · ${ug.fragmentation ?? "—"} · ${ug.symmetry ?? "—"}`
        : formatGardnerCode(ug.expansion, ug.icm, ug.te);

      recentAssessments.push({
        caseId: c.id,
        caseCode: String(meta.caseCode || c.id),
        dayPostFertilization: c.dayPostFertilization,
        stageType: c.stageType,
        userScoreLabel,
        consensusLabel: consensus.consensusLabel,
        alignmentPct: caseChecks > 0 ? Math.round((caseMatches / caseChecks) * 100) : 100,
        uncertaintyLevel: consensus.uncertaintyLevel,
        uncertaintyScore: consensus.uncertaintyScore,
        confidenceScore: ug.confidenceScore,
        timeToGradeMs: ug.timeToGradeMs,
        gradedAt: ug.createdAt,
      });

      confidenceVsUncertainty.push({
        caseCode: String(meta.caseCode || c.id).replace("QC-", ""),
        confidencePct: Math.round((ug.confidenceScore / 5) * 100),
        uncertaintyPct: Math.round(consensus.uncertaintyScore * 100),
        agreementPct: consensus.overallAgreementPct,
      });
    }

    // Calculate calibration streak (consecutive distinct days with at least one grade)
    const uniqueDayKeys = Array.from(
      new Set(userGrades.map((g) => g.createdAt.toISOString().slice(0, 10)))
    ).sort((a, b) => b.localeCompare(a));

    let streakDays = 0;
    if (uniqueDayKeys.length > 0) {
      streakDays = 1;
      for (let i = 1; i < uniqueDayKeys.length; i++) {
        const prev = new Date(uniqueDayKeys[i - 1]).getTime();
        const curr = new Date(uniqueDayKeys[i]).getTime();
        const diffDays = Math.round((prev - curr) / (1000 * 60 * 60 * 24));
        if (diffDays <= 1) {
          streakDays++;
        } else {
          break;
        }
      }
    }

    const parameterBreakdown = Object.entries(paramHits)
      .filter(([, v]) => v.total > 0)
      .map(([param, v]) => ({
        parameter: param,
        alignmentPct: Math.round((v.matches / v.total) * 100),
        count: v.total,
      }));

    const biasIndicators = computeGraderBias(biasPairs);

    return NextResponse.json({
      user,
      summary: {
        totalGraded: userGrades.length,
        totalActiveCases: totalCases,
        consensusAlignmentPct: totalChecks > 0 ? Math.round((totalMatches / totalChecks) * 100) : 0,
        calibrationStreakDays: streakDays,
        avgTimeToGradeMs:
          userGrades.length > 0 ? Math.round(totalTimeMs / userGrades.length) : 0,
      },
      biasIndicators,
      parameterBreakdown,
      confidenceVsUncertainty: confidenceVsUncertainty.reverse(),
      recentAssessments,
    });
  } catch (err) {
    console.error("GET /api/stats error:", err);
    return NextResponse.json({ error: "Failed to compute personal QC stats." }, { status: 500 });
  }
}
