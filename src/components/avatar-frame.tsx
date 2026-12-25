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
        <path d="M12 2.5 14.8 9.2 21.5 12 14.8 14.8 12 21.5 9.2 14.8 2.5 12 9.2 9.2 12 2.5Z" fill="currentColor" fillOpacity="0.24" />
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
        <path d="M12 2.5 18.5 13 15 21.5H9L5.5 13 12 2.5Z" fill="currentColor" fillOpacity="0.2" />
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
      <path d="M12 2l8 4v6c0 5-3.4 9.3-8 10-4.6-.7-8-5-8-10V6l8-4z" fill="currentColor" fillOpacity="0.2" />
      <path d="m9 12 2 2 4-4" />
    </svg>
  );
}

type FrameSize = "xs" | "sm" | "md" | "lg";

/** زخرفة متحركة مخصصة لكل إطار بهوية «كلام له لازمة» */
function FrameOrnament({ frameId, size }: { frameId: AvatarFrameId; size: FrameSize }) {
  if (frameId === "none") return null;
  const isTiny = size === "xs";

  if (frameId === "satr-bidaya") {
    return (
      <svg
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden
        className="kalam-frame-spin-slow pointer-events-none absolute -inset-[11%] z-10 h-[122%] w-[122%] max-w-none select-none"
      >
        <circle
          cx="60"
          cy="60"
          r="53"
          stroke="#9A713C"
          strokeWidth={isTiny ? "1.9" : "1.5"}
          strokeOpacity="0.82"
          strokeDasharray="135 198"
          strokeLinecap="round"
        />
        <circle cx="60" cy="7" r={isTiny ? "3.4" : "3"} fill="#D9A441" stroke="#634828" strokeWidth="0.7" />
        <circle cx="60" cy="7" r={isTiny ? "5.6" : "5"} fill="#D9A441" fillOpacity="0.26" />
        <circle cx="60" cy="113" r={isTiny ? "2.4" : "2.1"} fill="#A16A1F" />
      </svg>
    );
  }

  if (frameId === "ink-calm") {
    return (
      <svg
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden
        className="kalam-frame-spin-slow pointer-events-none absolute -inset-[12%] z-10 h-[124%] w-[124%] max-w-none select-none"
      >
        <circle
          cx="60"
          cy="60"
          r="53"
          stroke="#C08A2D"
          strokeWidth={isTiny ? "1.8" : "1.3"}
          strokeOpacity="0.72"
          strokeDasharray="14 9"
          strokeLinecap="round"
        />
        <path d="M60 3.5 L63 7 L60 10.5 L57 7 Z" fill="#EAB949" />
        <path d="M116.5 60 L113 63 L109.5 60 L113 57 Z" fill="#C08A2D" />
        <path d="M60 116.5 L63 113 L60 109.5 L57 113 Z" fill="#EAB949" />
        <path d="M3.5 60 L7 63 L10.5 60 L7 57 Z" fill="#C08A2D" />
      </svg>
    );
  }

  if (frameId === "emerald-leaf") {
    return (
      <>
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden
          className="kalam-frame-spin-reverse pointer-events-none absolute -inset-[12%] z-10 h-[124%] w-[124%] max-w-none select-none"
        >
          <circle
            cx="60"
            cy="60"
            r="53"
            stroke="#2F7A4B"
            strokeWidth={isTiny ? "1.6" : "1.2"}
            strokeOpacity="0.55"
            strokeDasharray="24 14 4 14"
            strokeLinecap="round"
          />
          <circle cx="60" cy="7" r="2.5" fill="#D9A441" />
          <circle cx="60" cy="113" r="2.2" fill="#6EE7B7" />
        </svg>
        {!isTiny && (
          <svg
            viewBox="0 0 120 120"
            fill="none"
            aria-hidden
            className="pointer-events-none absolute -inset-[12%] z-10 h-[124%] w-[124%] max-w-none select-none"
          >
            {/* غصنان من ورق الزيتون والزمرد في أسفل الإطار */}
            <path
              d="M20 84 C26 98 40 108 55 111"
              stroke="#2F7A4B"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path d="M26 91 C19 88 18 81 24 81 C29 81 30 87 26 91 Z" fill="#34D399" fillOpacity="0.85" stroke="#164428" strokeWidth="0.8" />
            <path d="M36 101 C29 101 27 94 33 93 C38 92 40 97 36 101 Z" fill="#2F7A4B" stroke="#D9A441" strokeWidth="0.7" />
            <path d="M47 108 C41 110 38 104 44 102 C49 100 51 105 47 108 Z" fill="#34D399" fillOpacity="0.85" stroke="#164428" strokeWidth="0.8" />

            <path
              d="M100 84 C94 98 80 108 65 111"
              stroke="#2F7A4B"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <path d="M94 91 C101 88 102 81 96 81 C91 81 90 87 94 91 Z" fill="#34D399" fillOpacity="0.85" stroke="#164428" strokeWidth="0.8" />
            <path d="M84 101 C91 101 93 94 87 93 C82 92 80 97 84 101 Z" fill="#2F7A4B" stroke="#D9A441" strokeWidth="0.7" />
            <path d="M73 108 C79 110 82 104 76 102 C71 100 69 105 73 108 Z" fill="#34D399" fillOpacity="0.85" stroke="#164428" strokeWidth="0.8" />
          </svg>
        )}
      </>
    );
  }

  if (frameId === "hibr-asala") {
    return (
      <>
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden
          className="kalam-frame-spin-medium pointer-events-none absolute -inset-[13%] z-10 h-[126%] w-[126%] max-w-none select-none"
        >
          <circle
            cx="60"
            cy="60"
            r="53"
            stroke="#D9A441"
            strokeWidth={isTiny ? "2" : "1.5"}
            strokeDasharray="48 28"
            strokeLinecap="round"
          />
          <circle cx="60" cy="7" r="2.8" fill="#F3CE72" />
          <circle cx="60" cy="113" r="2.8" fill="#F3CE72" />
        </svg>
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden
          className="kalam-frame-spin-reverse pointer-events-none absolute -inset-[13%] z-10 h-[126%] w-[126%] max-w-none select-none"
        >
          <circle
            cx="60"
            cy="60"
            r="48.5"
            stroke="#1C1917"
            strokeOpacity="0.75"
            strokeWidth="1.2"
            strokeDasharray="4 10"
            strokeLinecap="round"
          />
        </svg>
      </>
    );
  }

  if (frameId === "kalam-gold") {
    return (
      <>
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden
          className="kalam-frame-spin-slow pointer-events-none absolute -inset-[15%] z-10 h-[130%] w-[130%] max-w-none select-none"
        >
          {/* أشعة منارة ذهبية دوّارة */}
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
            <line
              key={deg}
              x1="60"
              y1="4"
              x2="60"
              y2={deg % 90 === 0 ? "11.5" : "9"}
              stroke={deg % 90 === 0 ? "#F5D061" : "#D9A441"}
              strokeWidth={deg % 90 === 0 ? "2.1" : "1.3"}
              strokeLinecap="round"
              transform={`rotate(${deg} 60 60)`}
            />
          ))}
          <circle cx="60" cy="60" r="50.5" stroke="#EAB949" strokeWidth="1.1" strokeOpacity="0.65" />
        </svg>
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden
          className="kalam-frame-spin-reverse pointer-events-none absolute -inset-[15%] z-10 h-[130%] w-[130%] max-w-none select-none"
        >
          <path d="M60 1.5 L62 6.5 L67 8.5 L62 10.5 L60 15.5 L58 10.5 L53 8.5 L58 6.5 Z" fill="#FFF6CC" />
          <path d="M60 104.5 L61.8 108.8 L66 110.5 L61.8 112.2 L60 116.5 L58.2 112.2 L54 110.5 L58.2 108.8 Z" fill="#F5D061" />
        </svg>
      </>
    );
  }

  if (frameId === "kalam-lazma") {
    return (
      <>
        {/* نجمة ثمانية هندسية عربية (ربع الحزب) بهوية «كلام له لازمة» تدور بهيبة */}
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden
          className="kalam-frame-spin-slow pointer-events-none absolute -inset-[17%] z-10 h-[134%] w-[134%] max-w-none select-none"
        >
          <rect
            x="21.5"
            y="21.5"
            width="77"
            height="77"
            rx="4"
            stroke="#D9A441"
            strokeWidth={isTiny ? "1.8" : "1.4"}
            strokeOpacity="0.88"
          />
          <rect
            x="21.5"
            y="21.5"
            width="77"
            height="77"
            rx="4"
            stroke="#84531B"
            strokeWidth={isTiny ? "1.6" : "1.25"}
            strokeOpacity="0.82"
            transform="rotate(45 60 60)"
          />
          <circle cx="60" cy="60" r="52.5" stroke="#F5D061" strokeWidth="1" strokeOpacity="0.55" />
          <circle cx="60" cy="5.5" r="2.6" fill="#FFF2CC" />
          <circle cx="114.5" cy="60" r="2.6" fill="#F5D061" />
          <circle cx="60" cy="114.5" r="2.6" fill="#FFF2CC" />
          <circle cx="5.5" cy="60" r="2.6" fill="#F5D061" />
        </svg>
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden
          className="kalam-frame-spin-reverse pointer-events-none absolute -inset-[17%] z-10 h-[134%] w-[134%] max-w-none select-none"
        >
          <circle
            cx="60"
            cy="60"
            r="49"
            stroke="#D9A441"
            strokeWidth="1.2"
            strokeOpacity="0.7"
            strokeDasharray="6 10"
            strokeLinecap="round"
          />
        </svg>
      </>
    );
  }

  /* royal-seal — ختم ثقتك (أرجواني ملكي وذهب خالص مع جوهرة هندسية علوية، بلا تاج) */
  return (
    <>
      <svg
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden
        className="kalam-frame-spin-slow pointer-events-none absolute -inset-[16%] z-10 h-[132%] w-[132%] max-w-none select-none"
      >
        <circle
          cx="60"
          cy="60"
          r="53"
          stroke="#A78BFA"
          strokeWidth={isTiny ? "1.8" : "1.3"}
          strokeOpacity="0.82"
          strokeDasharray="28 14"
          strokeLinecap="round"
        />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <path
            key={deg}
            d="M60 4.5 L62.5 7.5 L60 10.5 L57.5 7.5 Z"
            fill={deg % 90 === 0 ? "#F5D061" : "#C4B5FD"}
            transform={`rotate(${deg} 60 60)`}
          />
        ))}
      </svg>
      <svg
        viewBox="0 0 120 120"
        fill="none"
        aria-hidden
        className="kalam-frame-spin-reverse pointer-events-none absolute -inset-[16%] z-10 h-[132%] w-[132%] max-w-none select-none"
      >
        <circle
          cx="60"
          cy="60"
          r="48.5"
          stroke="#F0C869"
          strokeWidth="1.15"
          strokeOpacity="0.75"
          strokeDasharray="5 11"
          strokeLinecap="round"
        />
      </svg>
      {!isTiny && (
        <svg
          viewBox="0 0 120 120"
          fill="none"
          aria-hidden
          className="pointer-events-none absolute -inset-[16%] z-10 h-[132%] w-[132%] max-w-none select-none"
        >
          {/* جوهرة ختم ملكية مصقولة في القمة */}
          <path
            d="M60 1.5 L66 8.5 L60 15.5 L54 8.5 Z"
            fill="#7C3AED"
            stroke="#F5D061"
            strokeWidth="1.6"
          />
          <path d="M60 4.2 L63 8.5 L60 12.8 L57 8.5 Z" fill="#DDD6FE" fillOpacity="0.65" />
        </svg>
      )}
    </>
  );
}

const FRAME_MARGIN: Record<FrameSize, string> = {
  xs: "m-[2px]",
  sm: "m-[4px]",
  md: "m-[7px]",
  lg: "m-[12px]",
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
  const hasFrame = frame.id !== "none";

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
          ? "p-[3px]"
          : "p-[3.5px]";

  const ringClass =
    size === "xs" || size === "sm"
      ? "ring-[1.5px] ring-(--surface)"
      : "ring-2 ring-(--surface)";

  const badgeSizeClass =
    size === "xs"
      ? "h-3.5 w-3.5 -bottom-0.5 -left-0.5 border"
      : size === "sm"
        ? "h-4 w-4 -bottom-0.5 -left-0.5 border-[1.5px]"
        : size === "md"
          ? "h-5 w-5 -bottom-0.5 -left-0.5 border-[1.5px]"
          : "h-7 w-7 bottom-0 left-0 border-[1.5px]";

  const badgeIconPx = size === "xs" ? 8 : size === "sm" ? 9 : size === "md" ? 11 : 15;

  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center rounded-full ${padClass} ${
        hasFrame ? FRAME_MARGIN[size] : ""
      }`}
      style={{
        boxShadow: frame.ringGlow,
      }}
    >
      {/* هالة مضيئة تتنفس خلف الإطار */}
      {hasFrame && frame.auraColor && (
        <span
          aria-hidden
          className="kalam-frame-pulse pointer-events-none absolute -inset-[4px] z-0 rounded-full blur-[6px]"
          style={{ background: frame.auraColor }}
        />
      )}

      {/* الحلقة المعدنية الأساسية (تلمع وتدور لإطارات النخبة) */}
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-0 z-0 rounded-full ${
          frame.shimmerRing ? "kalam-frame-shimmer" : ""
        }`}
        style={{ background: frame.ringBackground }}
      />

      {/* الصورة الشخصية */}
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

      {/* الزخرفة المتحركة بهوية المنصة */}
      <FrameOrnament frameId={frame.id} size={size} />

      {/* شارة الميدالية الفخمة (تظهر في الهيدر وكافة المقاسات) */}
      {frame.badgeKind && (
        <span
          aria-hidden
          className={`pointer-events-none absolute z-20 flex items-center justify-center rounded-full shadow-md ${badgeSizeClass}`}
          style={{
            background: frame.badgeBg ?? "var(--accent)",
            color: frame.badgeFg ?? "#fff",
            borderColor: frame.badgeRim ?? "var(--surface)",
            boxShadow:
              frame.id === "kalam-lazma"
                ? "0 0 10px rgba(217,164,65,0.65), 0 2px 5px rgba(0,0,0,0.28)"
                : "0 2px 6px rgba(0,0,0,0.25)",
          }}
        >
          <FrameGlyph kind={frame.badgeKind} size={badgeIconPx} />
        </span>
      )}
    </span>
  );
}
