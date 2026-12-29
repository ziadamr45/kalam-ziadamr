"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const MIN_SCALE = 1;
const MAX_SCALE = 4;

function clamp(v: number, min: number, max: number) {
  return Math.min(max, Math.max(min, v));
}

export function ZoomableImageLightbox({
  open,
  onClose,
  src,
  alt,
  ariaLabel,
  protectContextMenu = false,
  referrerPolicy,
}: {
  open: boolean;
  onClose: () => void;
  src: string;
  alt: string;
  ariaLabel?: string;
  protectContextMenu?: boolean;
  referrerPolicy?: React.HTMLAttributeReferrerPolicy;
}) {
  const [scale, setScale] = useState(1);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [interacting, setInteracting] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const scaleRef = useRef(1);
  const posRef = useRef({ x: 0, y: 0 });
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  const gestureRef = useRef<{
    mode: "idle" | "pan" | "pinch" | "mouse-pan";
    startDist: number;
    startScale: number;
    startX: number;
    startY: number;
    originX: number;
    originY: number;
    moved: boolean;
  }>({
    mode: "idle",
    startDist: 0,
    startScale: 1,
    startX: 0,
    startY: 0,
    originX: 0,
    originY: 0,
    moved: false,
  });

  const clampPos = useCallback((x: number, y: number, s: number) => {
    if (s <= 1.01) return { x: 0, y: 0 };
    const stage = stageRef.current;
    const img = imgRef.current;
    const baseW = img ? img.offsetWidth : stage ? stage.clientWidth * 0.9 : 320;
    const baseH = img ? img.offsetHeight : stage ? stage.clientHeight * 0.8 : 320;
    const maxX = Math.max(0, ((baseW * s) - baseW) / 2 + 48);
    const maxY = Math.max(0, ((baseH * s) - baseH) / 2 + 48);
    return {
      x: clamp(x, -maxX, maxX),
      y: clamp(y, -maxY, maxY),
    };
  }, []);

  const applyTransform = useCallback(
    (nextScale: number, nextX: number, nextY: number) => {
      const s = clamp(nextScale, MIN_SCALE, MAX_SCALE);
      const p = clampPos(nextX, nextY, s);
      scaleRef.current = s;
      posRef.current = p;
      setScale(s);
      setPos(p);
    },
    [clampPos],
  );

  const resetZoom = useCallback(() => {
    setInteracting(false);
    applyTransform(1, 0, 0);
  }, [applyTransform]);

  const stepZoom = useCallback(
    (delta: number) => {
      setInteracting(false);
      const next = clamp(Math.round((scaleRef.current + delta) * 100) / 100, MIN_SCALE, MAX_SCALE);
      if (next <= 1.02) {
        applyTransform(1, 0, 0);
      } else {
        applyTransform(next, posRef.current.x, posRef.current.y);
      }
    },
    [applyTransform],
  );

  useEffect(() => {
    if (!open) return;
    scaleRef.current = 1;
    posRef.current = { x: 0, y: 0 };
    setScale(1);
    setPos({ x: 0, y: 0 });
    setInteracting(false);

    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (e.key === "+" || e.key === "=") stepZoom(0.5);
      else if (e.key === "-") stepZoom(-0.5);
      else if (e.key === "0") resetZoom();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.documentElement.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, src, onClose, stepZoom, resetZoom]);

  /* ربط أحداث اللمس وعجلة الفأرة بـ passive: false لمنع أي تداخل مع المتصفح */
  useEffect(() => {
    if (!open) return;
    const stage = stageRef.current;
    if (!stage) return;

    const onTouchStart = (e: TouchEvent) => {
      const target = e.target as Element | null;
      if (target?.closest("button")) return;

      if (e.touches.length === 2) {
        const [t1, t2] = [e.touches[0], e.touches[1]];
        const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
        gestureRef.current = {
          mode: "pinch",
          startDist: Math.max(dist, 1),
          startScale: scaleRef.current,
          startX: (t1.clientX + t2.clientX) / 2,
          startY: (t1.clientY + t2.clientY) / 2,
          originX: posRef.current.x,
          originY: posRef.current.y,
          moved: true,
        };
        setInteracting(true);
      } else if (e.touches.length === 1) {
        const t = e.touches[0];
        gestureRef.current = {
          mode: scaleRef.current > 1.02 ? "pan" : "idle",
          startDist: 0,
          startScale: scaleRef.current,
          startX: t.clientX,
          startY: t.clientY,
          originX: posRef.current.x,
          originY: posRef.current.y,
          moved: false,
        };
        if (scaleRef.current > 1.02) setInteracting(true);
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      const g = gestureRef.current;
      if (e.touches.length === 2) {
        e.preventDefault();
        const [t1, t2] = [e.touches[0], e.touches[1]];
        const dist = Math.hypot(t1.clientX - t2.clientX, t1.clientY - t2.clientY);
        if (g.mode !== "pinch") {
          gestureRef.current = {
            mode: "pinch",
            startDist: Math.max(dist, 1),
            startScale: scaleRef.current,
            startX: (t1.clientX + t2.clientX) / 2,
            startY: (t1.clientY + t2.clientY) / 2,
            originX: posRef.current.x,
            originY: posRef.current.y,
            moved: true,
          };
          setInteracting(true);
          return;
        }
        const midX = (t1.clientX + t2.clientX) / 2;
        const midY = (t1.clientY + t2.clientY) / 2;
        const nextScale = clamp(g.startScale * (dist / g.startDist), MIN_SCALE, MAX_SCALE);
        const dx = midX - g.startX;
        const dy = midY - g.startY;
        applyTransform(nextScale, g.originX + dx, g.originY + dy);
      } else if (e.touches.length === 1 && g.mode === "pan") {
        e.preventDefault();
        const t = e.touches[0];
        const dx = t.clientX - g.startX;
        const dy = t.clientY - g.startY;
        if (Math.hypot(dx, dy) > 4) g.moved = true;
        applyTransform(scaleRef.current, g.originX + dx, g.originY + dy);
      }
    };

    const onTouchEnd = (e: TouchEvent) => {
      const g = gestureRef.current;
      if (e.touches.length === 1) {
        const t = e.touches[0];
        gestureRef.current = {
          mode: scaleRef.current > 1.02 ? "pan" : "idle",
          startDist: 0,
          startScale: scaleRef.current,
          startX: t.clientX,
          startY: t.clientY,
          originX: posRef.current.x,
          originY: posRef.current.y,
          moved: true,
        };
        return;
      }

      setInteracting(false);
      if (scaleRef.current < 1.05) {
        applyTransform(1, 0, 0);
      }

      /* النقر المزدوج لتكبير الصورة أو إعادتها فورًا */
      if (!g.moved && e.changedTouches.length === 1) {
        const target = e.target as Element | null;
        if (target && imgRef.current && (target === imgRef.current || imgRef.current.contains(target))) {
          const t = e.changedTouches[0];
          const now = Date.now();
          const prev = lastTapRef.current;
          if (prev && now - prev.time < 280 && Math.hypot(t.clientX - prev.x, t.clientY - prev.y) < 32) {
            lastTapRef.current = null;
            if (scaleRef.current > 1.15) {
              applyTransform(1, 0, 0);
            } else {
              applyTransform(2.4, 0, 0);
            }
          } else {
            lastTapRef.current = { time: now, x: t.clientX, y: t.clientY };
          }
        }
      }

      gestureRef.current.mode = "idle";
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setInteracting(false);
      const factor = e.deltaY < 0 ? 0.25 : -0.25;
      const next = clamp(scaleRef.current + factor, MIN_SCALE, MAX_SCALE);
      if (next <= 1.02) applyTransform(1, 0, 0);
      else applyTransform(next, posRef.current.x, posRef.current.y);
    };

    stage.addEventListener("touchstart", onTouchStart, { passive: true });
    stage.addEventListener("touchmove", onTouchMove, { passive: false });
    stage.addEventListener("touchend", onTouchEnd, { passive: true });
    stage.addEventListener("touchcancel", onTouchEnd, { passive: true });
    stage.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      stage.removeEventListener("touchstart", onTouchStart);
      stage.removeEventListener("touchmove", onTouchMove);
      stage.removeEventListener("touchend", onTouchEnd);
      stage.removeEventListener("touchcancel", onTouchEnd);
      stage.removeEventListener("wheel", onWheel);
    };
  }, [open, applyTransform]);

  if (!open) return null;

  const isZoomed = scale > 1.05;

  return (
    <div
      ref={stageRef}
      role="dialog"
      aria-modal="true"
      aria-label={ariaLabel || alt}
      data-allow-zoom="true"
      onContextMenu={protectContextMenu ? (e) => e.preventDefault() : undefined}
      onClick={() => {
        if (gestureRef.current.moved) {
          gestureRef.current.moved = false;
          return;
        }
        if (isZoomed) {
          resetZoom();
        } else {
          onClose();
        }
      }}
      onMouseDown={(e) => {
        if (!isZoomed || (e.target as Element)?.closest("button")) return;
        e.preventDefault();
        gestureRef.current = {
          mode: "mouse-pan",
          startDist: 0,
          startScale: scaleRef.current,
          startX: e.clientX,
          startY: e.clientY,
          originX: posRef.current.x,
          originY: posRef.current.y,
          moved: false,
        };
        setInteracting(true);
      }}
      onMouseMove={(e) => {
        const g = gestureRef.current;
        if (g.mode !== "mouse-pan") return;
        const dx = e.clientX - g.startX;
        const dy = e.clientY - g.startY;
        if (Math.hypot(dx, dy) > 4) g.moved = true;
        applyTransform(scaleRef.current, g.originX + dx, g.originY + dy);
      }}
      onMouseUp={() => {
        if (gestureRef.current.mode === "mouse-pan") {
          gestureRef.current.mode = "idle";
          setInteracting(false);
        }
      }}
      onMouseLeave={() => {
        if (gestureRef.current.mode === "mouse-pan") {
          gestureRef.current.mode = "idle";
          setInteracting(false);
        }
      }}
      style={{ touchAction: "none" }}
      className="fixed inset-0 z-90 flex items-center justify-center overflow-hidden bg-black/82 p-4 backdrop-blur-sm animate-fade-in select-none"
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          onClose();
        }}
        aria-label="إغلاق معاينة الصورة"
        className="absolute left-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-white/15 text-white transition-colors hover:bg-white/25"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden>
          <path d="M18 6 6 18M6 6l12 12" />
        </svg>
      </button>

      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={imgRef}
        src={src}
        alt={alt}
        draggable={false}
        referrerPolicy={referrerPolicy}
        onClick={(e) => e.stopPropagation()}
        onDoubleClick={(e) => {
          e.stopPropagation();
          setInteracting(false);
          if (scaleRef.current > 1.15) applyTransform(1, 0, 0);
          else applyTransform(2.4, 0, 0);
        }}
        onContextMenu={protectContextMenu ? (e) => e.preventDefault() : undefined}
        style={{
          transform: `translate3d(${pos.x}px, ${pos.y}px, 0) scale(${scale})`,
          transition: interacting ? "none" : "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
          willChange: "transform",
          touchAction: "none",
        }}
        className={`max-h-[84dvh] max-w-[92vw] rounded-2xl object-contain shadow-2xl ${
          isZoomed ? "cursor-grab active:cursor-grabbing" : "cursor-zoom-in"
        }`}
      />

      <div
        onClick={(e) => e.stopPropagation()}
        className="absolute bottom-5 left-1/2 z-10 flex -translate-x-1/2 items-center gap-1 rounded-full bg-black/55 px-2 py-1 text-xs font-bold text-white backdrop-blur-md"
        style={{ paddingBottom: "max(0.25rem, env(safe-area-inset-bottom))" }}
      >
        <button
          type="button"
          onClick={() => stepZoom(-0.5)}
          disabled={scale <= 1.01}
          aria-label="تصغير الصورة"
          className="no-touch-grow flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-white/15 disabled:opacity-35"
        >
          −
        </button>
        <button
          type="button"
          onClick={resetZoom}
          aria-label="إعادة الحجم الأصلي"
          className="no-touch-grow min-w-12 rounded-full px-2 py-1 text-center tabular-nums transition-colors hover:bg-white/15"
        >
          {Math.round(scale * 100)}%
        </button>
        <button
          type="button"
          onClick={() => stepZoom(0.5)}
          disabled={scale >= MAX_SCALE}
          aria-label="تكبير الصورة"
          className="no-touch-grow flex h-8 w-8 items-center justify-center rounded-full transition-colors hover:bg-white/15 disabled:opacity-35"
        >
          +
        </button>
      </div>
    </div>
  );
}
