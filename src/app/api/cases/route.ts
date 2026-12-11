import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { computeCaseConsensus } from "@/lib/uncertainty";
import { safeJsonParse } from "@/lib/utils";

export async function GET() {
  try {
    const user = await getCurrentUser();
    const cases = await prisma.embryoCase.findMany({
      where: { active: true },
      include: {
        grades: true,
      },
      orderBy: [{ createdAt: "asc" }],
    });

    // Build series lookup so each longitudinal frame knows its sibling timepoints
    const seriesMap = new Map<
      string,
      Array<{ id: string; dayPostFertilization: number; imageUrl: string; stageType: string; hpi?: number }>
    >();

    for (const c of cases) {
      if (c.seriesGroupId) {
        const meta = safeJsonParse<Record<string, unknown>>(c.metadataJson, {});
        const list = seriesMap.get(c.seriesGroupId) ?? [];
        list.push({
          id: c.id,
          dayPostFertilization: c.dayPostFertilization,
          imageUrl: c.imageUrl,
          stageType: c.stageType,
          hpi: typeof meta.hpi === "number" ? meta.hpi : undefined,
        });
        seriesMap.set(c.seriesGroupId, list);
      }
    }

    for (const list of seriesMap.values()) {
      list.sort((a, b) => a.dayPostFertilization - b.dayPostFertilization);
    }

    const payload = cases.map((c) => {
      const metadata = safeJsonParse<Record<string, unknown>>(c.metadataJson, {});
      const userGrade = user ? c.grades.find((g) => g.userId === user.id) ?? null : null;
      const consensus = computeCaseConsensus(
        c.id,
        c.stageType,
        c.dayPostFertilization,
        c.grades,
        userGrade
      );

      return {
        id: c.id,
        seriesGroupId: c.seriesGroupId,
        stageType: c.stageType,
        dayPostFertilization: c.dayPostFertilization,
        imageUrl: c.imageUrl,
        privacyVerified: c.privacyVerified,
        metadata,
        educationalNoteTr: c.educationalNoteTr,
        educationalNoteEn: c.educationalNoteEn,
        createdAt: c.createdAt,
        seriesFrames: c.seriesGroupId ? seriesMap.get(c.seriesGroupId) ?? [] : [],
        userGrade: userGrade
          ? {
              id: userGrade.id,
              expansion: userGrade.expansion,
              icm: userGrade.icm,
              te: userGrade.te,
              cellCount: userGrade.cellCount,
              fragmentation: userGrade.fragmentation,
              symmetry: userGrade.symmetry,
              confidenceScore: userGrade.confidenceScore,
              flags: safeJsonParse<string[]>(userGrade.flagsJson, []),
              timeToGradeMs: userGrade.timeToGradeMs,
              createdAt: userGrade.createdAt,
            }
          : null,
        // Only reveal full consensus details if user already graded this case (blinded QC!)
        consensus: userGrade ? consensus : null,
        peerGradeCount: c.grades.length,
      };
    });

    return NextResponse.json({ cases: payload });
  } catch (err) {
    console.error("GET /api/cases error:", err);
    return NextResponse.json({ error: "Failed to load embryo cases." }, { status: 500 });
  }
}
