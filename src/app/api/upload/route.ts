import { NextRequest, NextResponse } from "next/server";
import crypto from "node:crypto";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { decodeBase64DataUrl, getStorageAdapter } from "@/lib/storage";

interface UploadFrameInput {
  imageDataUrl: string;
  dayPostFertilization: number;
  hpi?: number | null;
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ error: "Authentication required to upload cases." }, { status: 401 });
    }

    const body = await req.json();
    const privacyVerified = Boolean(body.privacyVerified);
    if (!privacyVerified) {
      return NextResponse.json(
        { error: "Mandatory privacy verification confirmation is required before upload." },
        { status: 400 }
      );
    }

    const stageType = String(body.stageType || "DAY5_6_BLASTOCYST");
    const maternalAgeBracket = body.maternalAgeBracket ? String(body.maternalAgeBracket) : null;
    const note = String(body.educationalNote || "").trim();
    const frames = Array.isArray(body.frames) ? (body.frames as UploadFrameInput[]) : [];

    if (frames.length === 0 || frames.length > 6) {
      return NextResponse.json(
        { error: "Please provide between 1 and 6 sanitized images." },
        { status: 400 }
      );
    }

    const storage = getStorageAdapter();
    const seriesGroupId =
      frames.length > 1 || stageType === "LONGITUDINAL_SERIES"
        ? `SER-${crypto.randomBytes(3).toString("hex").toUpperCase()}`
        : null;

    const createdCases = [];

    for (let i = 0; i < frames.length; i++) {
      const frame = frames[i];
      const { buffer, mimeType } = decodeBase64DataUrl(frame.imageDataUrl);
      const stored = await storage.saveImage({
        buffer,
        mimeType,
        prefix: seriesGroupId ? seriesGroupId.toLowerCase() : "embryo",
      });

      const day = Math.min(7, Math.max(1, Number(frame.dayPostFertilization) || 5));
      const hpi = frame.hpi ? Number(frame.hpi) : null;
      const effectiveStageType =
        frames.length > 1
          ? "LONGITUDINAL_SERIES"
          : day <= 3
          ? "DAY3_CLEAVAGE"
          : "DAY5_6_BLASTOCYST";

      const atlasStageKey =
        day <= 3 ? "cleavage_day3" : day === 4 ? "morula_compaction" : "expanded_blastocyst";

      const caseCode = seriesGroupId
        ? `${seriesGroupId}-D${day}`
        : `QC-D${day}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

      const created = await prisma.embryoCase.create({
        data: {
          seriesGroupId,
          stageType: effectiveStageType,
          dayPostFertilization: day,
          imageUrl: stored.url,
          privacyVerified: true,
          metadataJson: JSON.stringify({
            caseCode,
            hpi,
            maternalAgeBracket,
            imagingModality: "Client-Sanitized Mobile/Desktop Upload (EXIF Stripped)",
            storageProvider: stored.provider,
            atlasStageKey,
            seriesLabel: seriesGroupId ? `Longitudinal ${seriesGroupId}` : undefined,
          }),
          educationalNoteTr:
            note ||
            "Embriyolog tarafından istemci tarafında EXIF temizlenerek ve gizlilik maskesi uygulanarak yüklenen anonim kalibrasyon vakası.",
          educationalNoteEn:
            note ||
            "Anonymized QC calibration case uploaded with mandatory client-side EXIF stripping and privacy masking.",
          uploadedById: user.id,
          active: true,
        },
      });
      createdCases.push(created);
    }

    return NextResponse.json(
      {
        cases: createdCases,
        seriesGroupId,
      },
      { status: 201 }
    );
  } catch (err) {
    console.error("POST /api/upload error:", err);
    const msg = err instanceof Error ? err.message : "Upload failed.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
