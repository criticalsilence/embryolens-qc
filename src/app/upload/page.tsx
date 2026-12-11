"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  Camera,
  Images,
  ShieldCheck,
  Trash2,
  UploadCloud,
  CheckCircle2,
  ArrowRight,
  AlertCircle,
  Layers,
} from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { useAuth } from "@/lib/auth-context";
import { apiUploadCase } from "@/lib/client-api";
import { PrivacySanitizer } from "@/components/upload/PrivacySanitizer";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Input,
} from "@/components/ui/primitives";

interface PendingFrame {
  id: string;
  file: File;
  sanitizedDataUrl: string | null;
  dims?: { width: number; height: number; bytes: number };
  dayPostFertilization: number;
  hpi: string;
}

export default function UploadPage() {
  const { t } = useI18n();
  const { user, setAuthModalOpen } = useAuth();

  const cameraInputRef = useRef<HTMLInputElement>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);

  const [frames, setFrames] = useState<PendingFrame[]>([]);
  const [activeFrameId, setActiveFrameId] = useState<string | null>(null);
  const [stageType, setStageType] = useState<
    "DAY3_CLEAVAGE" | "DAY5_6_BLASTOCYST" | "LONGITUDINAL_SERIES"
  >("DAY5_6_BLASTOCYST");
  const [maternalAgeBracket, setMaternalAgeBracket] = useState<string>("");
  const [educationalNote, setEducationalNote] = useState<string>("");
  const [privacyConfirmed, setPrivacyConfirmed] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    count: number;
    seriesGroupId: string | null;
  } | null>(null);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const incoming = Array.from(fileList).slice(0, 6 - frames.length);
    const nextFrames: PendingFrame[] = incoming.map((file, idx) => {
      const totalIndex = frames.length + idx;
      const defaultDay =
        incoming.length > 1 || frames.length > 0
          ? totalIndex === 0
            ? 3
            : 5
          : stageType === "DAY3_CLEAVAGE"
          ? 3
          : 5;
      return {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        sanitizedDataUrl: null,
        dayPostFertilization: defaultDay,
        hpi: defaultDay === 3 ? "68" : "116",
      };
    });

    const combined = [...frames, ...nextFrames];
    setFrames(combined);
    if (combined.length > 1) {
      setStageType("LONGITUDINAL_SERIES");
    }
    setActiveFrameId(nextFrames[0]?.id ?? combined[0]?.id ?? null);
    setSuccessInfo(null);
    setError(null);
  };

  const removeFrame = (id: string) => {
    const remaining = frames.filter((f) => f.id !== id);
    setFrames(remaining);
    if (activeFrameId === id) {
      setActiveFrameId(remaining[0]?.id ?? null);
    }
  };

  const activeFrame = frames.find((f) => f.id === activeFrameId) ?? frames[0] ?? null;

  const allSanitized = frames.length > 0 && frames.every((f) => Boolean(f.sanitizedDataUrl));

  const handlePublish = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!privacyConfirmed) {
      setError("Privacy confirmation checkbox is required.");
      return;
    }
    if (!allSanitized) {
      setError("Please wait for all frames to complete client-side EXIF sanitization.");
      return;
    }

    setUploading(true);
    setError(null);
    try {
      const { ok, data } = await apiUploadCase({
        stageType,
        maternalAgeBracket: maternalAgeBracket || null,
        educationalNote,
        privacyVerified: true,
        frames: frames.map((f) => ({
          imageDataUrl: f.sanitizedDataUrl || "",
          dayPostFertilization: f.dayPostFertilization,
          hpi: f.hpi ? Number(f.hpi) : null,
        })),
      });
      if (!ok) {
        setError(data.error || "Upload failed.");
        return;
      }

      setSuccessInfo({
        count: data.cases?.length ?? frames.length,
        seriesGroupId: data.seriesGroupId ?? null,
      });
      setFrames([]);
      setActiveFrameId(null);
      setPrivacyConfirmed(false);
      setEducationalNote("");
    } catch {
      setError("Network error while uploading.");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
          {t.upload.title}
        </h1>
        <p className="mt-1 text-xs sm:text-sm text-slate-400 leading-relaxed">
          {t.upload.subtitle}
        </p>
      </div>

      {/* Success Banner */}
      {successInfo && (
        <Card className="border-emerald-500/40 bg-emerald-950/30">
          <CardContent className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-bold text-emerald-200">{t.upload.successTitle}</h3>
                <p className="text-xs text-emerald-100/80 mt-0.5">
                  {t.upload.successBody} ({successInfo.count}{" "}
                  {successInfo.seriesGroupId ? `· ${successInfo.seriesGroupId}` : ""})
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <Link href="/grade" className="flex-1 sm:flex-none">
                <Button size="touch" className="w-full">
                  {t.upload.goGrade}
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </Link>
              <Button
                variant="outline"
                size="touch"
                onClick={() => setSuccessInfo(null)}
              >
                {t.upload.uploadAnother}
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 1: Mobile Camera Capture + Multi-file Gallery Picker */}
      <Card>
        <CardContent className="p-4 sm:p-5 space-y-3">
          <input
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            className="hidden"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
          <input
            ref={galleryInputRef}
            type="file"
            accept="image/*"
            multiple
            className="hidden"
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Button
              type="button"
              size="lg"
              onClick={() => cameraInputRef.current?.click()}
              className="min-h-14 text-sm sm:text-base"
            >
              <Camera className="h-5 w-5" />
              {t.upload.cameraBtn}
            </Button>
            <Button
              type="button"
              variant="secondary"
              size="lg"
              onClick={() => galleryInputRef.current?.click()}
              className="min-h-14 text-sm sm:text-base"
            >
              <Images className="h-5 w-5 text-teal-400" />
              {t.upload.galleryBtn}
            </Button>
          </div>

          <p className="text-xs text-slate-400 flex items-center gap-1.5">
            <Layers className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
            <span>{t.upload.seriesHint}</span>
          </p>
        </CardContent>
      </Card>

      {/* Step 2: Mandatory Client-Side Privacy Sanitizer */}
      {frames.length > 0 && activeFrame && (
        <div className="space-y-4">
          {/* Multi-frame longitudinal selector bar */}
          {frames.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {frames.map((frame, idx) => (
                <div
                  key={frame.id}
                  className={`flex items-center gap-2 rounded-xl border px-3 py-2 shrink-0 cursor-pointer transition-all ${
                    frame.id === activeFrame.id
                      ? "border-teal-400 bg-teal-500/15"
                      : "border-slate-800 bg-slate-900"
                  }`}
                  onClick={() => setActiveFrameId(frame.id)}
                >
                  <span className="text-xs font-bold text-slate-200">
                    {t.upload.frameLabel} {idx + 1} · D{frame.dayPostFertilization}
                  </span>
                  {frame.sanitizedDataUrl ? (
                    <Badge variant="emerald">EXIF ✓</Badge>
                  ) : (
                    <Badge variant="amber">...</Badge>
                  )}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFrame(frame.id);
                    }}
                    className="text-slate-400 hover:text-rose-400"
                    title={t.upload.removeFrame}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          <Card>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="h-5 w-5 text-emerald-400" />
                  {t.upload.sanitizerTitle}
                </CardTitle>
                {frames.length === 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFrame(activeFrame.id)}
                  >
                    <Trash2 className="h-4 w-4 text-rose-400" />
                  </Button>
                )}
              </div>
              <CardDescription>{activeFrame.file.name}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <PrivacySanitizer
                key={activeFrame.id}
                sourceFile={activeFrame.file}
                onSanitized={(cleanDataUrl, stats) => {
                  setFrames((prev) =>
                    prev.map((f) =>
                      f.id === activeFrame.id
                        ? { ...f, sanitizedDataUrl: cleanDataUrl, dims: stats }
                        : f
                    )
                  );
                }}
              />

              {/* Per-frame Day & hpi selector */}
              <div className="grid grid-cols-2 gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {t.upload.dayNumber}
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {[3, 4, 5, 6].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() =>
                          setFrames((prev) =>
                            prev.map((f) =>
                              f.id === activeFrame.id ? { ...f, dayPostFertilization: d } : f
                            )
                          )
                        }
                        className={`min-h-10 rounded-lg border text-xs font-bold ${
                          activeFrame.dayPostFertilization === d
                            ? "border-teal-400 bg-teal-500/20 text-teal-200"
                            : "border-slate-700 bg-slate-900 text-slate-400"
                        }`}
                      >
                        D{d}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {t.upload.hpiOptional}
                  </label>
                  <Input
                    type="number"
                    min={12}
                    max={180}
                    value={activeFrame.hpi}
                    onChange={(e) =>
                      setFrames((prev) =>
                        prev.map((f) =>
                          f.id === activeFrame.id ? { ...f, hpi: e.target.value } : f
                        )
                      )
                    }
                    placeholder="116"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Step 3: Anonymized Metadata & Mandatory Privacy Checkbox */}
          <Card>
            <CardHeader className="pb-3">
              <CardTitle>{t.upload.metadataTitle}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-2">
                  {t.upload.stageType}
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  {(
                    [
                      { key: "DAY3_CLEAVAGE", label: t.upload.stageDay3 },
                      { key: "DAY5_6_BLASTOCYST", label: t.upload.stageDay5 },
                      { key: "LONGITUDINAL_SERIES", label: t.upload.stageSeries },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setStageType(opt.key)}
                      className={`min-h-12 rounded-xl border px-3 text-xs sm:text-sm font-semibold transition-all ${
                        stageType === opt.key
                          ? "border-teal-400 bg-teal-500/20 text-teal-200"
                          : "border-slate-700 bg-slate-950/60 text-slate-300"
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {t.upload.maternalAge}
                  </label>
                  <div className="grid grid-cols-4 gap-1.5">
                    {["", "<35", "35-39", "40+"].map((bracket) => (
                      <button
                        key={bracket || "none"}
                        type="button"
                        onClick={() => setMaternalAgeBracket(bracket)}
                        className={`min-h-11 rounded-xl border text-xs font-semibold ${
                          maternalAgeBracket === bracket
                            ? "border-teal-400 bg-teal-500/20 text-teal-200"
                            : "border-slate-700 bg-slate-950/60 text-slate-400"
                        }`}
                      >
                        {bracket || "N/A"}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-slate-300 mb-1.5">
                    {t.upload.noteOptional}
                  </label>
                  <Input
                    value={educationalNote}
                    onChange={(e) => setEducationalNote(e.target.value)}
                    placeholder="e.g. Borderline ICM B/C focus..."
                  />
                </div>
              </div>

              {/* Mandatory Privacy Confirmation Checkbox */}
              <label className="flex items-start gap-3 rounded-2xl border border-emerald-500/35 bg-emerald-950/25 p-4 cursor-pointer">
                <input
                  type="checkbox"
                  checked={privacyConfirmed}
                  onChange={(e) => setPrivacyConfirmed(e.target.checked)}
                  className="mt-0.5 h-5 w-5 rounded accent-emerald-500"
                />
                <span className="text-xs sm:text-sm font-medium text-emerald-100 leading-relaxed">
                  {t.upload.privacyCheckbox}
                </span>
              </label>

              {error && (
                <div className="rounded-xl border border-rose-500/40 bg-rose-500/15 px-3.5 py-2.5 text-xs text-rose-200 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <Button
                type="button"
                size="lg"
                className="w-full"
                disabled={!privacyConfirmed || !allSanitized || uploading}
                onClick={handlePublish}
              >
                <UploadCloud className="h-5 w-5" />
                {uploading ? t.upload.uploading : t.upload.uploadBtn}
              </Button>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
