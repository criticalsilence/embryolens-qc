"use client";

import React, { useRef, useState, useEffect } from "react";
import { ZoomIn, ZoomOut, RotateCcw, Grid3X3, Contrast, Layers } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { Badge } from "@/components/ui/primitives";

export interface SeriesFrame {
  id: string;
  dayPostFertilization: number;
  imageUrl: string;
  stageType: string;
  hpi?: number;
}

interface MicroscopyViewerProps {
  imageUrl: string;
  caseCode: string;
  dayPostFertilization: number;
  hpi?: number;
  seriesFrames?: SeriesFrame[];
  activeCaseId?: string;
  onImageLoaded?: () => void;
}

export function MicroscopyViewer({
  imageUrl,
  caseCode,
  dayPostFertilization,
  hpi,
  seriesFrames = [],
  activeCaseId,
  onImageLoaded,
}: MicroscopyViewerProps) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement>(null);

  const [displayUrl, setDisplayUrl] = useState(imageUrl);
  const [previewDay, setPreviewDay] = useState(dayPostFertilization);
  const [scale, setScale] = useState(1);
  const [translate, setTranslate] = useState({ x: 0, y: 0 });
  const [showGrid, setShowGrid] = useState(false);
  const [contrastBoost, setContrastBoost] = useState(false);

  // Pointer & pinch tracking refs
  const draggingRef = useRef(false);
  const lastPointRef = useRef({ x: 0, y: 0 });
  const pinchStartDistRef = useRef<number | null>(null);
  const pinchStartScaleRef = useRef(1);
  const lastTapRef = useRef(0);

  useEffect(() => {
    setDisplayUrl(imageUrl);
    setPreviewDay(dayPostFertilization);
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  }, [imageUrl, dayPostFertilization]);

  const clampScale = (s: number) => Math.min(4.5, Math.max(1, Number(s.toFixed(2))));

  const resetView = () => {
    setScale(1);
    setTranslate({ x: 0, y: 0 });
  };

  const adjustZoom = (delta: number) => {
    setScale((prev) => {
      const next = clampScale(prev + delta);
      if (next <= 1) setTranslate({ x: 0, y: 0 });
      return next;
    });
  };

  // Desktop wheel zoom
  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    adjustZoom(delta);
  };

  // Mouse drag pan
  const handleMouseDown = (e: React.MouseEvent) => {
    if (scale <= 1) return;
    draggingRef.current = true;
    lastPointRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingRef.current || scale <= 1) return;
    const dx = e.clientX - lastPointRef.current.x;
    const dy = e.clientY - lastPointRef.current.y;
    lastPointRef.current = { x: e.clientX, y: e.clientY };
    setTranslate((prev) => ({
      x: Math.max(-220 * scale, Math.min(220 * scale, prev.x + dx)),
      y: Math.max(-220 * scale, Math.min(220 * scale, prev.y + dy)),
    }));
  };

  const handleMouseUp = () => {
    draggingRef.current = false;
  };

  // Mobile Touch: Pinch-to-Zoom + Single-finger Pan + Double-Tap Zoom
  const getTouchDistance = (t1: React.Touch, t2: React.Touch) =>
    Math.hypot(t2.clientX - t1.clientX, t2.clientY - t1.clientY);

  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      pinchStartDistRef.current = getTouchDistance(e.touches[0], e.touches[1]);
      pinchStartScaleRef.current = scale;
      draggingRef.current = false;
    } else if (e.touches.length === 1) {
      const now = Date.now();
      if (now - lastTapRef.current < 280) {
        // Double tap toggles 2.2x zoom
        if (scale > 1.1) {
          resetView();
        } else {
          setScale(2.2);
        }
        lastTapRef.current = 0;
        return;
      }
      lastTapRef.current = now;
      if (scale > 1) {
        draggingRef.current = true;
        lastPointRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      }
    }
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStartDistRef.current) {
      const dist = getTouchDistance(e.touches[0], e.touches[1]);
      const ratio = dist / pinchStartDistRef.current;
      const next = clampScale(pinchStartScaleRef.current * ratio);
      setScale(next);
      if (next <= 1) setTranslate({ x: 0, y: 0 });
    } else if (e.touches.length === 1 && draggingRef.current && scale > 1) {
      const dx = e.touches[0].clientX - lastPointRef.current.x;
      const dy = e.touches[0].clientY - lastPointRef.current.y;
      lastPointRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
      setTranslate((prev) => ({
        x: Math.max(-220 * scale, Math.min(220 * scale, prev.x + dx)),
        y: Math.max(-220 * scale, Math.min(220 * scale, prev.y + dy)),
      }));
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (e.touches.length < 2) {
      pinchStartDistRef.current = null;
    }
    if (e.touches.length === 0) {
      draggingRef.current = false;
    }
  };

  const hasLongitudinal = seriesFrames.length > 1;
  const isViewingSibling = displayUrl !== imageUrl;

  return (
    <div className="space-y-2.5">
      {/* Main Interactive Microscopy Viewport */}
      <div
        ref={containerRef}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        className={`relative aspect-square w-full overflow-hidden rounded-2xl border border-slate-700/90 bg-slate-950 select-none touch-pan-none ${
          scale > 1 ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
        }`}
      >
        <div
          className="h-full w-full flex items-center justify-center transition-transform duration-75 ease-out"
          style={{
            transform: `translate(${translate.x}px, ${translate.y}px) scale(${scale})`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={displayUrl}
            alt={caseCode}
            draggable={false}
            onLoad={onImageLoaded}
            className="h-full w-full object-contain pointer-events-none"
            style={{
              filter: contrastBoost ? "contrast(1.28) brightness(1.04) saturate(0.85)" : "none",
            }}
          />
        </div>

        {/* Optional Reticle Grid Overlay */}
        {showGrid && (
          <div
            className="pointer-events-none absolute inset-0 opacity-35"
            style={{
              backgroundImage:
                "linear-gradient(to right, rgba(45,212,191,0.5) 1px, transparent 1px), linear-gradient(to bottom, rgba(45,212,191,0.5) 1px, transparent 1px)",
              backgroundSize: "48px 48px",
            }}
          />
        )}

        {/* Top-left Case Badges */}
        <div className="pointer-events-none absolute top-3 left-3 flex flex-wrap items-center gap-1.5">
          <Badge variant="slate" className="bg-slate-950/80 backdrop-blur-md font-mono text-[11px]">
            {caseCode}
          </Badge>
          <Badge variant="teal" className="bg-slate-950/80 backdrop-blur-md">
            {t.grade.dayLabel} {previewDay}
            {hpi && !isViewingSibling ? ` · ${hpi} ${t.grade.hpiLabel}` : ""}
          </Badge>
          {isViewingSibling && (
            <Badge variant="amber" className="bg-slate-950/85 backdrop-blur-md">
              Reference Frame
            </Badge>
          )}
        </div>

        {/* Top-right Zoom Indicator */}
        <div className="pointer-events-none absolute top-3 right-3">
          <span className="rounded-full bg-slate-950/80 border border-slate-700 px-2.5 py-1 font-mono text-[11px] text-teal-300 backdrop-blur-md">
            {scale.toFixed(1)}x
          </span>
        </div>

        {/* Bottom Floating Microscopy Toolbar */}
        <div className="absolute bottom-3 inset-x-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-slate-950/85 border border-slate-700/80 p-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => adjustZoom(-0.5)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-slate-800 active:scale-95"
              aria-label="Zoom out"
            >
              <ZoomOut className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => adjustZoom(0.5)}
              className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-200 hover:bg-slate-800 active:scale-95"
              aria-label="Zoom in"
            >
              <ZoomIn className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={resetView}
              className="flex h-9 px-2.5 items-center gap-1 rounded-lg text-xs font-medium text-slate-300 hover:bg-slate-800"
              title={t.grade.resetZoom}
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="flex items-center gap-1 rounded-xl bg-slate-950/85 border border-slate-700/80 p-1 backdrop-blur-md">
            <button
              type="button"
              onClick={() => setShowGrid((v) => !v)}
              className={`flex h-9 px-2.5 items-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
                showGrid ? "bg-teal-500/25 text-teal-200" : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Grid3X3 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.grade.gridOverlay}</span>
            </button>
            <button
              type="button"
              onClick={() => setContrastBoost((v) => !v)}
              className={`flex h-9 px-2.5 items-center gap-1.5 rounded-lg text-xs font-medium transition-colors ${
                contrastBoost ? "bg-teal-500/25 text-teal-200" : "text-slate-300 hover:bg-slate-800"
              }`}
            >
              <Contrast className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{t.grade.contrastBoost}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Longitudinal Series Timepoint Strip (T1/T2 Trajectory Context) */}
      {hasLongitudinal && (
        <div className="rounded-xl border border-indigo-500/30 bg-indigo-950/25 p-2.5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
              <Layers className="h-3.5 w-3.5" />
              {t.grade.trajectoryTitle}
            </span>
            <span className="text-[11px] text-slate-400">
              {seriesFrames.map((f) => `D${f.dayPostFertilization}`).join(" → ")}
            </span>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto">
            {seriesFrames.map((frame) => {
              const selected = displayUrl === frame.imageUrl;
              const isGradingTarget = frame.id === activeCaseId;
              return (
                <button
                  key={frame.id}
                  type="button"
                  onClick={() => {
                    setDisplayUrl(frame.imageUrl);
                    setPreviewDay(frame.dayPostFertilization);
                    resetView();
                  }}
                  className={`flex items-center gap-2 rounded-xl border px-2.5 py-1.5 text-left transition-all shrink-0 ${
                    selected
                      ? "border-teal-400 bg-teal-500/20 text-teal-100"
                      : "border-slate-700 bg-slate-900/80 text-slate-300 hover:border-slate-500"
                  }`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={frame.imageUrl}
                    alt={`Day ${frame.dayPostFertilization}`}
                    className="h-10 w-10 rounded-lg object-cover border border-slate-700"
                  />
                  <div>
                    <div className="text-xs font-bold">
                      {t.grade.dayLabel} {frame.dayPostFertilization}
                      {isGradingTarget ? " ★" : ""}
                    </div>
                    {frame.hpi && (
                      <div className="text-[10px] text-slate-400">{frame.hpi} hpi</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <p className="text-[11px] text-slate-400 text-center">{t.grade.zoomHint}</p>
    </div>
  );
}
