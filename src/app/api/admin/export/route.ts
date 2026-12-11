import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { anonymizeUserId } from "@/lib/auth";
import { computeCaseConsensus } from "@/lib/uncertainty";
import { safeJsonParse } from "@/lib/utils";

function escapeCsvCell(value: unknown): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const format = searchParams.get("format") === "jsonl" ? "jsonl" : "csv";

    const cases = await prisma.embryoCase.findMany({
      where: { active: true },
      include: {
        grades: {
          include: {
            user: {
              select: {
                id: true,
                experienceTier: true,
                researchConsentAt: true,
              },
            },
          },
          orderBy: { createdAt: "asc" },
        },
      },
      orderBy: { createdAt: "asc" },
    });

    const records = [];

    for (const c of cases) {
      const consensus = computeCaseConsensus(
        c.id,
        c.stageType,
        c.dayPostFertilization,
        c.grades
      );

      for (const g of c.grades) {
        // Only export records from users who gave explicit research consent
        if (!g.user.researchConsentAt) continue;
        const flags = safeJsonParse<string[]>(g.flagsJson, []);

        records.push({
          case_id: c.id,
          series_group_id: c.seriesGroupId ?? "",
          day: c.dayPostFertilization,
          stage_type: c.stageType,
          anonymized_user_hash: anonymizeUserId(g.userId),
          experience_tier: g.user.experienceTier,
          gardner_exp: g.expansion ?? "",
          gardner_icm: g.icm ?? "",
          gardner_te: g.te ?? "",
          day3_cell_count: g.cellCount ?? "",
          day3_fragmentation: g.fragmentation ?? "",
          day3_symmetry: g.symmetry ?? "",
          confidence: g.confidenceScore,
          uncertainty_score: consensus.uncertaintyScore,
          time_to_grade_ms: g.timeToGradeMs,
          flags: flags.join("|"),
          created_at: g.createdAt.toISOString(),
        });
      }
    }

    const timestamp = new Date().toISOString().slice(0, 10);

    if (format === "jsonl") {
      const jsonl = records
        .map((r) =>
          JSON.stringify({
            ...r,
            flags: r.flags ? r.flags.split("|") : [],
          })
        )
        .join("\n");

      return new NextResponse(jsonl + (jsonl ? "\n" : ""), {
        status: 200,
        headers: {
          "Content-Type": "application/x-ndjson; charset=utf-8",
          "Content-Disposition": `attachment; filename="embryolens-qc-export-${timestamp}.jsonl"`,
          "Cache-Control": "no-store",
        },
      });
    }

    const headers = [
      "case_id",
      "series_group_id",
      "day",
      "stage_type",
      "anonymized_user_hash",
      "experience_tier",
      "gardner_exp",
      "gardner_icm",
      "gardner_te",
      "day3_cell_count",
      "day3_fragmentation",
      "day3_symmetry",
      "confidence",
      "uncertainty_score",
      "time_to_grade_ms",
      "flags",
      "created_at",
    ] as const;

    const csvLines = [
      headers.join(","),
      ...records.map((r) => headers.map((h) => escapeCsvCell(r[h])).join(",")),
    ];

    return new NextResponse(csvLines.join("\r\n") + "\r\n", {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="embryolens-qc-export-${timestamp}.csv"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (err) {
    console.error("GET /api/admin/export error:", err);
    return NextResponse.json({ error: "Export failed." }, { status: 500 });
  }
}
