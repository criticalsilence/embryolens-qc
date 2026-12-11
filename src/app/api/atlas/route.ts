import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { benchmarkAdapter } from "@/lib/benchmark";
import { safeJsonParse } from "@/lib/utils";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const stageKey = searchParams.get("stageKey") || "expanded_blastocyst";
    const perturbation = (searchParams.get("perturbation") || "FGF_ERK") as
      | "FGF_ERK"
      | "YAP1_HIPPO"
      | "CDX2"
      | "NANOG";

    const stages = await prisma.atlasStage.findMany({
      orderBy: { orderIndex: "asc" },
    });

    const formattedStages = stages.map((s) => ({
      id: s.id,
      stageKey: s.stageKey,
      orderIndex: s.orderIndex,
      titleTr: s.titleTr,
      titleEn: s.titleEn,
      summaryTr: s.summaryTr,
      summaryEn: s.summaryEn,
      markerGenes: safeJsonParse<
        Array<{ symbol: string; lineage: string; roleTr: string; roleEn: string }>
      >(s.markerGenesJson, []),
      pathways: safeJsonParse<
        Array<{ name: string; timingHpi: string; detailTr: string; detailEn: string }>
      >(s.pathwaysJson, []),
    }));

    const [t1, t2, t3] = await Promise.all([
      benchmarkAdapter.predictTemporalT1({
        caseId: "atlas-reference",
        days: stageKey === "cleavage_day3" ? [3] : [3, 5],
        stageKey,
      }),
      benchmarkAdapter.predictSpatiotemporalT2({ stageKey }),
      benchmarkAdapter.simulatePerturbationT3({
        stageKey,
        targetGeneOrPathway: ["FGF_ERK", "YAP1_HIPPO", "CDX2", "NANOG"].includes(perturbation)
          ? perturbation
          : "FGF_ERK",
      }),
    ]);

    return NextResponse.json({
      stages: formattedStages,
      benchmark: {
        adapterName: benchmarkAdapter.name,
        adapterVersion: benchmarkAdapter.version,
        mode: benchmarkAdapter.mode,
        t1,
        t2,
        t3,
      },
    });
  } catch (err) {
    console.error("GET /api/atlas error:", err);
    return NextResponse.json({ error: "Failed to load developmental atlas." }, { status: 500 });
  }
}
