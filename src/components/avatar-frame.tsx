import {
  getAvatarFrameMeta,
  type AvatarFrameBadgeKind,
  type AvatarFrameId,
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

const ORNAMENT_BOX: Record<FrameSize, string> = {
  xs: "-inset-[3px] h-[calc(100%+6px)] w-[calc(100%+6px)]",
  sm: "-inset-[4px] h-[calc(100%+8px)] w-[calc(100%+8px)]",
  md: "-inset-[6px] h-[calc(100%+12px)] w-[calc(100%+12px)]",
  lg: "-inset-[9px] h-[calc(100%+18px)] w-[calc(100%+18px)]",
};

/**
 * الزخرفة الهندسية/الفنية المتحركة المحيطة بالصورة لكل إطار.
 * تعمل بأبعاد صريحة في كل المقاسات (xs للهيدر، sm للتعليقات، md للمعرض، lg للملف الشخصي).
 */
function FrameOrnament({ frameId, size }: { frameId: AvatarFrameId; size: FrameSize }) {
  if (frameId === "none") return null;

  const boxClass = `pointer-events-none absolute ${ORNAMENT_BOX[size]}`;
  const strokeScale = size === "xs" ? 1.55 : size === "sm" ? 1.3 : size === "md" ? 1.08 : 1;

  if (frameId === "satr-bidaya") {
    return (
      <svg viewBox="0 0 120 120" fill="none" aria-hidden className={boxClass}>
        <circle cx="60" cy="60" r="56.5" stroke="#9B8E7B" strokeWidth={1.3 * strokeScale} strokeOpacity="0.78" />
        <circle cx="60" cy="60" r="53" stroke="#C8BCA8" strokeWidth={0.9 * strokeScale} strokeDasharray="3 3" strokeOpacity="0.88" />
        <circle cx="60" cy="3.5" r="2.2" fill="#8C7B65" />
        <circle cx="60" cy="116.5" r="2.2" fill="#8C7B65" />
      </svg>
    );
  }

  if (frameId === "ink-calm") {
    return (
      <svg viewBox="0 0 120 120" fill="none" aria-hidden className={boxClass}>
        <circle cx="60" cy="60" r="56.5" stroke="#B8822A" strokeWidth={1.6 * strokeScale} strokeOpacity="0.9" />
        <circle cx="60" cy="60" r="52.5" stroke="#7A4D16" strokeWidth={1.1 * strokeScale} strokeDasharray="7 4" strokeOpacity="0.72" />
        <path d="M60 1.2 63.2 4.4 60 7.6 56.8 4.4Z" fill="#C08A2D" />
        <path d="M60 112.4 63.2 115.6 60 118.8 56.8 115.6Z" fill="#C08A2D" />
        <path d="M1.2 60 4.4 56.8 7.6 60 4.4 63.2Z" fill="#C08A2D" />
        <path d="M112.4 60 115.6 56.8 118.8 60 115.6 63.2Z" fill="#C08A2D" />
      </svg>
    );
  }

  if (frameId === "emerald-leaf") {
    return (
      <svg viewBox="0 0 120 120" fill="none" aria-hidden className={boxClass}>
        <circle cx="60" cy="60" r="55.5" stroke="#2F7A4B" strokeWidth={1.6 * strokeScale} strokeOpacity="0.85" />
        <circle cx="60" cy="60" r="52.2" stroke="#D4AF37" strokeWidth={0.9 * strokeScale} strokeOpacity="0.7" />
        <g fill="#2F7A4B" stroke="#D4AF37" strokeWidth="0.6">
          <path d="M9 50 C4 43 7 35 13 38 C14 43 13 48 9 50Z" />
          <path d="M6 65 C1 58 4 50 10 53 C11 58 10 63 6 65Z" />
          <path d="M11 80 C6 74 8 66 14 68 C15 73 14 78 11 80Z" />
          <path d="M21 94 C15 89 17 81 23 82 C25 87 24 91 21 94Z" />
          <path d="M111 50 C116 43 113 35 107 38 C106 43 107 48 111 50Z" />
          <path d="M114 65 C119 58 116 50 110 53 C109 58 110 63 114 65Z" />
          <path d="M109 80 C114 74 112 66 106 68 C105 73 106 78 109 80Z" />
          <path d="M99 94 C105 89 103 81 97 82 C95 87 96 91 99 94Z" />
        </g>
        <path d="M60 1.5 62.6 5.2 66.5 6 62.6 6.8 60 10.5 57.4 6.8 53.5 6 57.4 5.2Z" fill="#D4AF37" />
      </svg>
    );
  }

  if (frameId === "hibr-asala") {
    return (
      <svg viewBox="0 0 120 120" fill="none" aria-hidden className={boxClass}>
        <circle cx="60" cy="60" r="56.5" stroke="#1C1917" strokeWidth={2.3 * strokeScale} />
        <circle
          cx="60"
          cy="60"
          r="56.5"
          stroke="#E2B857"
          strokeWidth={0.95 * strokeScale}
          strokeDasharray="16 6 2 6"
          className="kalam-frame-spin-slow"
          style={{ transformOrigin: "60px 60px" }}
        />
        <circle cx="60" cy="60" r="52.5" stroke="#C99432" strokeWidth={1.1 * strokeScale} strokeOpacity="0.9" />
        <path d="M12 34 C6 48 6 72 12 86" stroke="#E2B857" strokeWidth={1.5 * strokeScale} strokeLinecap="round" />
        <path d="M108 34 C114 48 114 72 108 86" stroke="#E2B857" strokeWidth={1.5 * strokeScale} strokeLinecap="round" />
        <path d="M51 5.5 Q60 1 69 5.5 Q60 9.5 51 5.5Z" fill="#1C1917" stroke="#E2B857" strokeWidth="1" />
        <circle cx="60" cy="5.5" r="1.6" fill="#F0C869" />
      </svg>
    );
  }

  if (frameId === "kalam-gold") {
    return (
      <svg viewBox="0 0 120 120" fill="none" aria-hidden className={boxClass}>
        <circle cx="60" cy="60" r="55" stroke="#EAB949" strokeWidth={1.8 * strokeScale} className="kalam-frame-pulse" />
        <circle cx="60" cy="60" r="51.2" stroke="#FFF4C2" strokeWidth={1 * strokeScale} strokeOpacity="0.92" />
        <g
          stroke="#D99B26"
          strokeWidth={1.45 * strokeScale}
          strokeLinecap="round"
          className="kalam-frame-spin-slow"
          style={{ transformOrigin: "60px 60px" }}
        >
          <line x1="60" y1="1.2" x2="60" y2="6.5" />
          <line x1="60" y1="113.5" x2="60" y2="118.8" />
          <line x1="1.2" y1="60" x2="6.5" y2="60" />
          <line x1="113.5" y1="60" x2="118.8" y2="60" />
          <line x1="18.5" y1="18.5" x2="22.8" y2="22.8" />
          <line x1="97.2" y1="97.2" x2="101.5" y2="101.5" />
          <line x1="101.5" y1="18.5" x2="97.2" y2="22.8" />
          <line x1="22.8" y1="97.2" x2="18.5" y2="101.5" />
        </g>
        <path
          d="M60 0.8 62.6 5.1 67 6.6 62.6 8.1 60 12.4 57.4 8.1 53 6.6 57.4 5.1Z"
          fill="#F5C94C"
          stroke="#9E6814"
          strokeWidth="0.7"
        />
      </svg>
    );
  }

  if (frameId === "kalam-lazma") {
    return (
      <svg viewBox="0 0 120 120" fill="none" aria-hidden className={boxClass}>
        <g className="kalam-frame-spin-reverse" style={{ transformOrigin: "60px 60px" }}>
          <rect
            x="13"
            y="13"
            width="94"
            height="94"
            rx="13"
            stroke="#C48929"
            strokeWidth={1.65 * strokeScale}
            strokeOpacity="0.92"
          />
          <rect
            x="13"
            y="13"
            width="94"
            height="94"
            rx="13"
            transform="rotate(45 60 60)"
            stroke="#84531B"
            strokeWidth={1.65 * strokeScale}
            strokeOpacity="0.9"
          />
        </g>
        <circle cx="60" cy="60" r="53.5" stroke="#F0D088" strokeWidth={1 * strokeScale} strokeOpacity="0.82" />
        <circle cx="60" cy="3.2" r="2.2" fill="#D49B35" />
        <circle cx="60" cy="116.8" r="2.2" fill="#D49B35" />
        <circle cx="3.2" cy="60" r="2.2" fill="#D49B35" />
        <circle cx="116.8" cy="60" r="2.2" fill="#D49B35" />
      </svg>
    );
  }

  // royal-seal — ختم سيادي أرجواني وذهبي فخم (بلا تاج كرتوني): هالة مزدوجة منسوجة + جوهرة خماسية علوية متوهجة
  return (
    <svg viewBox="0 0 120 120" fill="none" aria-hidden className={boxClass}>
      <circle
        cx="60"
        cy="60"
        r="57"
        stroke="#7C3AED"
        strokeWidth={1.85 * strokeScale}
        strokeDasharray="10 4 2 4"
        strokeLinecap="round"
        className="kalam-frame-spin-slow"
        style={{ transformOrigin: "60px 60px" }}
      />
      <circle cx="60" cy="60" r="53.5" stroke="#EAB308" strokeWidth={1.45 * strokeScale} className="kalam-frame-pulse" />
      <circle cx="60" cy="60" r="50.5" stroke="#C4B5FD" strokeWidth={0.85 * strokeScale} strokeOpacity="0.85" />
      {/* جوهرة الختم السيادي العلوية + فصّين جانبيين رقيقين */}
      <path d="M60 1.2 63.6 5.6 60 10 56.4 5.6Z" fill="#FDE047" stroke="#5B21B6" strokeWidth="1" />
      <circle cx="60" cy="5.6" r="1.4" fill="#6D28D9" />
      <circle cx="4" cy="60" r="2.3" fill="#6D28D9" stroke="#FDE047" strokeWidth="0.9" />
      <circle cx="116" cy="60" r="2.3" fill="#6D28D9" stroke="#FDE047" strokeWidth="0.9" />
      <path d="M60 113.5 62.4 116.3 60 119.1 57.6 116.3Z" fill="#EAB308" />
    </svg>
  );
}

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
  const dimClass =
    size === "xs"
      ? "h-7 w-7 text-xs"
      : size === "sm"
        ? "h-9 w-9 text-sm"
        : size === "md"
          ? "h-12 w-12 text-base"
          : "h-22 w-22 text-3xl";
  const padClass =
    size === "xs"
      ? "p-[2px]"
      : size === "sm"
        ? "p-[2.5px]"
        : size === "md"
          ? "p-[3.5px]"
          : "p-[4.5px]";
  const ringClass =
    size === "xs" || size === "sm"
      ? "ring-[1.5px] ring-(--surface)"
      : "ring-2 ring-(--surface)";
  const badgeClass =
    size === "xs"
      ? "h-3.5 w-3.5 -bottom-0.5 -right-0.5 border"
      : size === "sm"
        ? "h-4 w-4 -bottom-0.5 -right-0.5 border"
        : size === "md"
          ? "h-5 w-5 -bottom-1 -right-1 border"
          : "h-7 w-7 -bottom-1 -right-1 border-2";
  const glyphSize = size === "xs" ? 7 : size === "sm" ? 8 : size === "md" ? 10 : 13;

  const hasAnimatedRing =
    frame.id === "kalam-gold" || frame.id === "kalam-lazma" || frame.id === "royal-seal";

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${padClass}`}
      style={{
        background: frame.ringBackground,
        boxShadow: frame.ringGlow,
      }}
    >
      {hasAnimatedRing && (
        <span
          aria-hidden
          className="kalam-frame-shimmer pointer-events-none absolute inset-0 rounded-full opacity-55"
          style={{ background: frame.ringBackground }}
        />
      )}

      <FrameOrnament frameId={frame.id} size={size} />

      {src ? (
        /* eslint-disable-next-line @next/next/no-img-element */
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          draggable={false}
          className={`relative z-1 ${dimClass} ${ringClass} rounded-full object-cover`}
          style={{ background: "var(--surface)" }}
        />
      ) : (
        <span
          className={`relative z-1 ${dimClass} ${ringClass} flex items-center justify-center rounded-full font-bold`}
          style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
        >
          {fallbackLetter}
        </span>
      )}
      {frame.badgeKind && (
        <span
          aria-hidden
          className={`absolute z-2 ${badgeClass} flex items-center justify-center rounded-full shadow-soft`}
          style={{
            background: frame.badgeBg ?? "var(--accent)",
            color: frame.badgeFg ?? "#ffffff",
            borderColor: "var(--surface)",
          }}
        >
          <FrameGlyph kind={frame.badgeKind} size={glyphSize} />
        </span>
      )}
    </span>
  );
}
