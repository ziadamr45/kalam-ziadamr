import type { CSSProperties } from "react";
import {
  getAvatarFrameMeta,
  type AvatarFrameBadgeKind,
} from "@/lib/avatar-frames";

export function FrameGlyph({ kind, size = 12 }: { kind: AvatarFrameBadgeKind; size?: number }) {
  if (kind === "kaf") {
    return (
      <svg width={size} height={size} viewBox="16 14 96 112" fill="none" aria-hidden>
        <path
          d="M98 25.5 L98 36.8 L72 48 C68.2 49.8 68.5 52.8 71.8 57.2 L83.5 72.5 C87.8 78.2 86 95 74 95 L28 95 L28 84.3 L70.8 84.3 C75.5 84.3 76.2 78.8 72.8 74 L60.2 56.8 C55.8 50.6 57.2 42.5 65 39 Z"
          fill="currentColor"
        />
        <path d="M80.5 120.5 L46.5 120.5" stroke="currentColor" strokeWidth="8" strokeLinecap="round" />
      </svg>
    );
  }
  if (kind === "diamond") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M12 2.5 14.8 9.2 21.5 12 14.8 14.8 12 21.5 9.2 14.8 2.5 12 9.2 9.2 12 2.5Z" fill="currentColor" fillOpacity="0.22" />
        <circle cx="12" cy="12" r="2.2" fill="currentColor" />
      </svg>
    );
  }
  if (kind === "nib") {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M12 2.5 18.5 13 15 21.5H9L5.5 13 12 2.5Z" fill="currentColor" fillOpacity="0.18" />
        <path d="M12 2.5V12" />
        <circle cx="12" cy="13.2" r="1.5" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      <path d="M12 2l8 4v6c0 5-3.4 9.3-8 10-4.6-.7-8-5-8-10V6l8-4z" fill="currentColor" fillOpacity="0.18" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

type FrameSize = "xs" | "sm" | "md" | "lg";

const FRAME_MARGIN: Record<FrameSize, string> = {
  xs: "m-[3px]",
  sm: "m-[5px]",
  md: "m-[10px]",
  lg: "m-[16px]",
};

export function FramedAvatar({
  src,
  alt,
  fallbackLetter,
  frameId,
  size = "lg",
}: {
  src?: string | null;
  alt: string;
  fallbackLetter: string;
  frameId?: string | null;
  size?: FrameSize;
}) {
  const frame = getAvatarFrameMeta(frameId);
  const has3DFrame = Boolean(frame.imageUrl);
  const isLuxury = frame.motionTier === "luxury";

  const dimClass =
    size === "xs"
      ? "h-7 w-7 text-xs"
      : size === "sm"
        ? "h-9 w-9 text-sm"
        : size === "md"
          ? "h-12 w-12 text-base"
          : "h-22 w-22 text-3xl";

  const padClass = has3DFrame
    ? "p-0"
    : size === "xs"
      ? "p-[1.5px]"
      : size === "sm"
        ? "p-[2px]"
        : size === "md"
          ? "p-[2.5px]"
          : "p-[3px]";

  const ringClass = has3DFrame
    ? ""
    : size === "xs" || size === "sm"
      ? "ring-[1.5px] ring-(--surface)"
      : "ring-2 ring-(--surface)";

  const overlayPct = `${((frame.overlayScale ?? 1.66) * 100).toFixed(1)}%`;

  const auraStyle: CSSProperties = {
    background: frame.ringBackground,
    opacity: isLuxury ? 0.55 : 0.28,
  };

  const overlayStyle: CSSProperties = {
    width: overlayPct,
    height: overlayPct,
    maxWidth: "none",
    ["--frame-aura" as string]: frame.auraColor ?? "rgba(192, 138, 45, 0.42)",
  };

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${padClass} ${
        has3DFrame ? FRAME_MARGIN[size] : ""
      }`}
      style={
        has3DFrame
          ? undefined
          : {
              background: frame.ringBackground,
              boxShadow: frame.ringGlow,
            }
      }
    >
      {/* هالة مضيئة دوّارة خلف الإطار المجسّم لإطارات النخبة */}
      {has3DFrame && isLuxury && (
        <span
          aria-hidden
          className="kalam-frame-shimmer pointer-events-none absolute -inset-[3px] z-0 rounded-full blur-[5px]"
          style={auraStyle}
        />
      )}

      {src ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          draggable={false}
          className={`relative z-[1] ${dimClass} ${ringClass} rounded-full object-cover`}
          style={{ background: "var(--surface)" }}
        />
      ) : (
        <span
          className={`relative z-[1] ${dimClass} ${ringClass} flex items-center justify-center rounded-full font-bold`}
          style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
        >
          {fallbackLetter}
        </span>
      )}

      {/* الإطار المجسّم الشفاف (3D WebP من Cloudinary) بحركة لمعان وتنفّس ناعمة */}
      {has3DFrame && frame.imageUrl && (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={frame.imageUrl}
          alt=""
          aria-hidden
          draggable={false}
          decoding="async"
          className={`pointer-events-none absolute left-1/2 top-1/2 z-10 max-w-none select-none object-contain ${
            isLuxury ? "kalam-frame-3d-luxury" : "kalam-frame-3d-gentle"
          }`}
          style={overlayStyle}
        />
      )}
    </span>
  );
}
