import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { computeCaseConsensus } from "@/lib/uncertainty";
import { safeJsonParse } from "@/lib/utils";

export async function GET() {
  try {
    const cases = await prisma.embryoCase.findMany({
      where: { active: true },
      include: {
        grades: true,
      },
      orderBy: { createdAt: "asc" },
    });

    const rows = cases.map((c) => {
      const meta = safeJsonParse<Record<string, unknown>>(c.metadataJson, {});
      const consensus = computeCaseConsensus(
        c.id,
        c.stageType,
        c.dayPostFertilization,
        c.grades
      );

      return {
        caseId: c.id,
        caseCode: String(meta.caseCode || c.id),
        seriesGroupId: c.seriesGroupId,
        stageType: c.stageType,
        dayPostFertilization: c.dayPostFertilization,
        privacyVerified: c.privacyVerified,
        totalGrades: consensus.totalGrades,
        consensusLabel: consensus.consensusLabel,
        overallAgreementPct: consensus.overallAgreementPct,
        uncertaintyScore: consensus.uncertaintyScore,
        uncertaintyLevel: consensus.uncertaintyLevel,
        meanConfidence: consensus.meanConfidence,
        meanTimeMs: consensus.meanTimeMs,
        topFlags: consensus.topFlags,
      };
    });

    const totalGrades = rows.reduce((acc, r) => acc + r.totalGrades, 0);
    const highUncertaintyCases = rows.filter((r) => r.uncertaintyLevel === "HIGH").length;
    const meanLabAgreement =
      rows.length > 0
        ? Math.round(rows.reduce((acc, r) => acc + r.overallAgreementPct, 0) / rows.length)
        : 0;

    return NextResponse.json({
      kpis: {
        totalCases: rows.length,
        totalGrades,
        highUncertaintyCases,
        meanLabAgreement,
      },
      cases: rows,
    });
  } catch (err) {
    console.error("GET /api/admin/summary error:", err);
    return NextResponse.json({ error: "Failed to load admin summary." }, { status: 500 });
  }
}
