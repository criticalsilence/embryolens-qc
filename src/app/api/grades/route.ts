import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { computeCaseConsensus } from "@/lib/uncertainty";
import { safeJsonParse } from "@/lib/utils";

const VALID_ABC = new Set(["A", "B", "C"]);
const VALID_FRAG = new Set(["<10%", "10-25%", ">25%"]);
const VALID_SYM = new Set(["Even", "Uneven"]);

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Please sign in to submit a grade." }, { status: 401 });
    }

    const body = await req.json();
    const caseId = String(body.caseId || "");
    if (!caseId) {
      return NextResponse.json({ error: "caseId is required." }, { status: 400 });
    }

    const embryoCase = await prisma.embryoCase.findUnique({ where: { id: caseId } });
    if (!embryoCase) {
      return NextResponse.json({ error: "Embryo case not found." }, { status: 404 });
    }

    const isDay3 =
      embryoCase.stageType === "DAY3_CLEAVAGE" || embryoCase.dayPostFertilization <= 3;

    const confidenceScore = Math.min(5, Math.max(1, Number(body.confidenceScore) || 3));
    const timeToGradeMs = Math.max(0, Math.min(600000, Math.round(Number(body.timeToGradeMs) || 0)));
    const flags = Array.isArray(body.flags)
      ? body.flags.map((f: unknown) => String(f)).slice(0, 8)
      : [];

    let expansion: number | null = null;
    let icm: string | null = null;
    let te: string | null = null;
    let cellCount: number | null = null;
    let fragmentation: string | null = null;
    let symmetry: string | null = null;

    if (isDay3) {
      cellCount = Number(body.cellCount);
      if (!Number.isInteger(cellCount) || cellCount < 1 || cellCount > 16) {
        return NextResponse.json({ error: "Valid Day 3 cell count (1–16) is required." }, { status: 400 });
      }
      if (!VALID_FRAG.has(body.fragmentation)) {
        return NextResponse.json({ error: "Valid fragmentation bracket is required." }, { status: 400 });
      }
      if (!VALID_SYM.has(body.symmetry)) {
        return NextResponse.json({ error: "Valid symmetry selection is required." }, { status: 400 });
      }
      fragmentation = body.fragmentation;
      symmetry = body.symmetry;
    } else {
      expansion = Number(body.expansion);
      if (!Number.isInteger(expansion) || expansion < 1 || expansion > 6) {
        return NextResponse.json({ error: "Valid Gardner expansion (1–6) is required." }, { status: 400 });
      }
      if (expansion >= 3) {
        if (!VALID_ABC.has(body.icm) || !VALID_ABC.has(body.te)) {
          return NextResponse.json(
            { error: "ICM (A/B/C) and TE (A/B/C) are required for expansion 3–6." },
            { status: 400 }
          );
        }
        icm = body.icm;
        te = body.te;
      } else {
        icm = VALID_ABC.has(body.icm) ? body.icm : null;
        te = VALID_ABC.has(body.te) ? body.te : null;
      }
    }

    const saved = await prisma.grade.upsert({
      where: {
        caseId_userId: {
          caseId,
          userId: user.id,
        },
      },
      update: {
        expansion,
        icm,
        te,
        cellCount,
        fragmentation,
        symmetry,
        confidenceScore,
        flagsJson: JSON.stringify(flags),
        timeToGradeMs,
      },
      create: {
        caseId,
        userId: user.id,
        expansion,
        icm,
        te,
        cellCount,
        fragmentation,
        symmetry,
        confidenceScore,
        flagsJson: JSON.stringify(flags),
        timeToGradeMs,
      },
    });

    const allGrades = await prisma.grade.findMany({ where: { caseId } });
    const consensus = computeCaseConsensus(
      caseId,
      embryoCase.stageType,
      embryoCase.dayPostFertilization,
      allGrades,
      saved
    );

    return NextResponse.json({
      grade: {
        ...saved,
        flags: safeJsonParse<string[]>(saved.flagsJson, []),
      },
      consensus,
      educationalNoteTr: embryoCase.educationalNoteTr,
      educationalNoteEn: embryoCase.educationalNoteEn,
    });
  } catch (err) {
    console.error("POST /api/grades error:", err);
    return NextResponse.json({ error: "Failed to save grade." }, { status: 500 });
  }
}
