"use client";

import React, { useEffect, useRef, useState } from "react";
import { ShieldCheck, Eraser, Crop, EyeOff, Undo2, RotateCcw, Check } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Button, Badge } from "@/components/ui/primitives";

type SanitizerTool = "mask" | "blur" | "crop";

interface Stroke {
  tool: "mask" | "blur";
  points: Array<{ x: number; y: number }>;
  radius: number;
}

interface CropRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface PrivacySanitizerProps {
  sourceFile: File;
  onSanitized: (cleanDataUrl: string, stats: { width: number; height: number; bytes: number }) => void;
}

/**
 * Mandatory Client-Side Privacy Sanitizer:
 * 1. Decodes image into HTML5 <canvas> and re-encodes to JPEG, guaranteeing 100% EXIF/GPS/camera metadata removal.
 * 2. Lets embryologists paint black-out or pixelate-blur masks over microscope monitor text (PHI/timestamps)
 *    AND define a touch/mouse crop box before anything ever leaves the device.
 */
export function PrivacySanitizer({ sourceFile, onSanitized }: PrivacySanitizerProps) {
  const { t } = useI18n();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);

  const [tool, setTool] = useState<SanitizerTool>("mask");
  const [brushSize, setBrushSize] = useState(28);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const [cropRect, setCropRect] = useState<CropRect | null>(null);
  const [imgDims, setImgDims] = useState({ w: 800, h: 800 });
  const [isReady, setIsReady] = useState(false);
  const [confirmed, setConfirmed] = useState(false);

  const activeStrokeRef = useRef<Stroke | null>(null);
  const cropStartRef = useRef<{ x: number; y: number } | null>(null);

  // Load file into offscreen Image element (automatically strips EXIF when drawn onto Canvas)
  useEffect(() => {
    const objectUrl = URL.createObjectURL(sourceFile);
    const img = new Image();
    img.onload = () => {
      const maxDim = 1024;
      const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(240, Math.round(img.naturalWidth * scale));
      const h = Math.max(240, Math.round(img.naturalHeight * scale));
      imgRef.current = img;
      setImgDims({ w, h });
      setStrokes([]);
      setCropRect(null);
      setIsReady(true);
      setConfirmed(false);
    };
    img.src = objectUrl;
    return () => URL.revokeObjectURL(objectUrl);
  }, [sourceFile]);

  // Redraw canvas whenever strokes or crop change
  const renderCanvas = (includeCropGuide = true) => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    canvas.width = imgDims.w;
    canvas.height = imgDims.h;

    ctx.clearRect(0, 0, imgDims.w, imgDims.h);
    ctx.drawImage(img, 0, 0, imgDims.w, imgDims.h);

    // Apply all redaction strokes
    const allStrokes = activeStrokeRef.current
      ? [...strokes, activeStrokeRef.current]
      : strokes;

    for (const s of allStrokes) {
      if (s.points.length === 0) continue;
      if (s.tool === "mask") {
        ctx.save();
        ctx.strokeStyle = "#020617";
        ctx.fillStyle = "#020617";
        ctx.lineWidth = s.radius * 2;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(s.points[0].x, s.points[0].y);
        for (let i = 1; i < s.points.length; i++) {
          ctx.lineTo(s.points[i].x, s.points[i].y);
        }
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(s.points[0].x, s.points[0].y, s.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else {
        // Pixelated privacy blur brush (irreversible mosaic redaction)
        ctx.save();
        const block = Math.max(10, Math.round(s.radius * 0.55));
        for (const pt of s.points) {
          const rx = Math.max(0, Math.floor(pt.x - s.radius));
          const ry = Math.max(0, Math.floor(pt.y - s.radius));
          const rw = Math.min(imgDims.w - rx, Math.ceil(s.radius * 2));
          const rh = Math.min(imgDims.h - ry, Math.ceil(s.radius * 2));
          if (rw <= 0 || rh <= 0) continue;

          for (let by = ry; by < ry + rh; by += block) {
            for (let bx = rx; bx < rx + rw; bx += block) {
              const px = Math.min(imgDims.w - 1, bx + Math.floor(block / 2));
              const py = Math.min(imgDims.h - 1, by + Math.floor(block / 2));
              const pixel = ctx.getImageData(px, py, 1, 1).data;
              ctx.fillStyle = `rgb(${pixel[0]}, ${pixel[1]}, ${pixel[2]})`;
              ctx.fillRect(bx, by, block, block);
            }
          }
        }
        ctx.restore();
      }
    }

    // Draw interactive crop guide overlay
    if (includeCropGuide && cropRect && cropRect.w > 12 && cropRect.h > 12) {
      ctx.save();
      ctx.fillStyle = "rgba(2, 6, 23, 0.55)";
      ctx.fillRect(0, 0, imgDims.w, cropRect.y);
      ctx.fillRect(0, cropRect.y + cropRect.h, imgDims.w, imgDims.h - (cropRect.y + cropRect.h));
      ctx.fillRect(0, cropRect.y, cropRect.x, cropRect.h);
      ctx.fillRect(cropRect.x + cropRect.w, cropRect.y, imgDims.w - (cropRect.x + cropRect.w), cropRect.h);

      ctx.strokeStyle = "#2dd4bf";
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.strokeRect(cropRect.x, cropRect.y, cropRect.w, cropRect.h);
      ctx.restore();
    }
  };

  useEffect(() => {
    if (isReady) renderCanvas(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady, strokes, cropRect, imgDims]);

  const exportSanitized = () => {
    const srcCanvas = canvasRef.current;
    if (!srcCanvas || !imgRef.current) return;

    // Render clean (without dashed crop overlay) first
    renderCanvas(false);

    const outCanvas = document.createElement("canvas");
    const useCrop = cropRect && cropRect.w > 24 && cropRect.h > 24;
    const sx = useCrop ? Math.round(cropRect.x) : 0;
    const sy = useCrop ? Math.round(cropRect.y) : 0;
    const sw = useCrop ? Math.round(cropRect.w) : imgDims.w;
    const sh = useCrop ? Math.round(cropRect.h) : imgDims.h;

    outCanvas.width = sw;
    outCanvas.height = sh;
    const octx = outCanvas.getContext("2d");
    if (!octx) return;
    octx.drawImage(srcCanvas, sx, sy, sw, sh, 0, 0, sw, sh);

    // Re-encode as clean JPEG (0% EXIF/GPS/ICC camera metadata retained)
    const cleanDataUrl = outCanvas.toDataURL("image/jpeg", 0.9);
    const bytes = Math.round((cleanDataUrl.length * 3) / 4);

    // Restore visual crop guide on interactive canvas
    renderCanvas(true);
    setConfirmed(true);
    onSanitized(cleanDataUrl, { width: sw, height: sh, bytes });
  };

  // Auto-emit initial EXIF-stripped image immediately when loaded so zero raw files ever touch upload
  useEffect(() => {
    if (isReady) {
      const timer = setTimeout(() => {
        exportSanitized();
      }, 60);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReady]);

  const getCanvasPoint = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: Math.max(0, Math.min(canvas.width, (clientX - rect.left) * scaleX)),
      y: Math.max(0, Math.min(canvas.height, (clientY - rect.top) * scaleY)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    const pt = getCanvasPoint(e.clientX, e.clientY);
    setConfirmed(false);

    if (tool === "crop") {
      cropStartRef.current = pt;
      setCropRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
    } else {
      activeStrokeRef.current = {
        tool,
        points: [pt],
        radius: brushSize,
      };
      renderCanvas(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const pt = getCanvasPoint(e.clientX, e.clientY);
    if (tool === "crop" && cropStartRef.current) {
      const start = cropStartRef.current;
      setCropRect({
        x: Math.min(start.x, pt.x),
        y: Math.min(start.y, pt.y),
        w: Math.abs(pt.x - start.x),
        h: Math.abs(pt.y - start.y),
      });
    } else if (activeStrokeRef.current) {
      activeStrokeRef.current.points.push(pt);
      renderCanvas(true);
    }
  };

  const handlePointerUp = () => {
    if (tool === "crop") {
      cropStartRef.current = null;
      if (cropRect && (cropRect.w < 24 || cropRect.h < 24)) {
        setCropRect(null);
      }
    } else if (activeStrokeRef.current) {
      const finished = activeStrokeRef.current;
      activeStrokeRef.current = null;
      setStrokes((prev) => [...prev, finished]);
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border border-teal-500/30 bg-slate-950/75 p-3.5 sm:p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldCheck className="h-4.5 w-4.5 text-emerald-400 shrink-0" />
          <span className="text-xs sm:text-sm font-semibold text-emerald-300">
            {t.upload.exifStripped}
          </span>
        </div>
        <Badge variant={confirmed ? "emerald" : "amber"}>
          {confirmed ? "Sanitized Ready" : "Apply Edits"}
        </Badge>
      </div>

      {/* Interactive Tool Selector */}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setTool("mask")}
          className={`min-h-11 rounded-xl border px-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
            tool === "mask"
              ? "border-teal-400 bg-teal-500/20 text-teal-200"
              : "border-slate-700 bg-slate-900 text-slate-300"
          }`}
        >
          <EyeOff className="h-4 w-4" />
          <span>{t.upload.toolMask}</span>
        </button>
        <button
          type="button"
          onClick={() => setTool("blur")}
          className={`min-h-11 rounded-xl border px-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
            tool === "blur"
              ? "border-teal-400 bg-teal-500/20 text-teal-200"
              : "border-slate-700 bg-slate-900 text-slate-300"
          }`}
        >
          <Eraser className="h-4 w-4" />
          <span>{t.upload.toolBlur}</span>
        </button>
        <button
          type="button"
          onClick={() => setTool("crop")}
          className={`min-h-11 rounded-xl border px-2.5 text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
            tool === "crop"
              ? "border-teal-400 bg-teal-500/20 text-teal-200"
              : "border-slate-700 bg-slate-900 text-slate-300"
          }`}
        >
          <Crop className="h-4 w-4" />
          <span>{t.upload.toolCrop}</span>
        </button>
      </div>

      {/* Brush Size Control for Mask/Blur */}
      {tool !== "crop" && (
        <div className="flex items-center gap-3 px-1">
          <span className="text-xs text-slate-400 whitespace-nowrap">Brush: {brushSize}px</span>
          <input
            type="range"
            min={12}
            max={64}
            value={brushSize}
            onChange={(e) => setBrushSize(Number(e.target.value))}
            className="w-full accent-teal-400"
          />
        </div>
      )}

      {/* Touch-Friendly Canvas */}
      <div className="relative overflow-hidden rounded-xl border border-slate-700 bg-black flex items-center justify-center">
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          className="max-h-[380px] w-auto max-w-full touch-pan-none cursor-crosshair"
        />
      </div>

      <p className="text-[11px] text-slate-400 leading-relaxed">{t.upload.sanitizerHint}</p>

      {/* Action Buttons */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setStrokes((prev) => prev.slice(0, -1));
              setConfirmed(false);
            }}
            disabled={strokes.length === 0}
          >
            <Undo2 className="h-3.5 w-3.5" />
            {t.upload.undo}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              setStrokes([]);
              setCropRect(null);
              setConfirmed(false);
            }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            {t.upload.reset}
          </Button>
        </div>

        <Button type="button" size="sm" onClick={exportSanitized}>
          <Check className="h-4 w-4" />
          {t.upload.applySanitizer}
        </Button>
      </div>
    </div>
  );
}
