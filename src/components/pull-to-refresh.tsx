"use client";

import { useEffect, useRef, useState } from "react";

const TRIGGER_PX = 76;
const MAX_PULL_PX = 104;
const RING_RADIUS = 19;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

export function PullToRefresh() {
  const [pull, setPull] = useState(0);
  const [refreshing, setRefreshing] = useState(false);
  const startYRef = useRef<number | null>(null);
  const pullingRef = useRef(false);
  const pullRef = useRef(0);

  useEffect(() => {
    const isCoarse =
      typeof window !== "undefined" &&
      (window.matchMedia?.("(pointer: coarse)").matches || "ontouchstart" in window);
    if (!isCoarse) return;

    const onTouchStart = (e: TouchEvent) => {
      if (refreshing || e.touches.length !== 1) return;
      if (window.scrollY > 2) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("input, textarea, [contenteditable='true'], [role='dialog']")) return;
      startYRef.current = e.touches[0].clientY;
      pullingRef.current = false;
    };

    const onTouchMove = (e: TouchEvent) => {
      if (refreshing || startYRef.current === null) return;
      if (window.scrollY > 2) {
        startYRef.current = null;
        if (pullRef.current > 0) {
          pullRef.current = 0;
          setPull(0);
        }
        return;
      }
      const dy = e.touches[0].clientY - startYRef.current;
      if (dy <= 6) return;
      pullingRef.current = true;
      const damped = Math.min(MAX_PULL_PX, Math.round(dy * 0.52));
      pullRef.current = damped;
      setPull(damped);
    };

    const onTouchEnd = () => {
      if (startYRef.current === null) return;
      startYRef.current = null;
      if (pullingRef.current && pullRef.current >= TRIGGER_PX) {
        setRefreshing(true);
        pullRef.current = 56;
        setPull(56);
        window.setTimeout(() => {
          window.location.reload();
        }, 280);
      } else {
        pullRef.current = 0;
        setPull(0);
      }
      pullingRef.current = false;
    };

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    window.addEventListener("touchcancel", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [refreshing]);

  if (pull <= 0 && !refreshing) return null;

  const progress = Math.min(1, pull / TRIGGER_PX);
  const ready = progress >= 1;
  /* يبدأ ويستقر أسفل الهيدر مباشرةً (68px+) فلا يغطّي الشعار أو شريط التنقل */
  const translateY = refreshing ? 72 : Math.round(62 + progress * 24);
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress * 0.92);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-40 flex justify-center transition-transform duration-200 ease-out"
      style={{
        transform: `translateY(${translateY}px)`,
        opacity: Math.min(1, progress * 1.25),
      }}
    >
      <div
        className="relative flex h-12 w-12 items-center justify-center rounded-full shadow-lift backdrop-blur-md"
        style={{
          background: "color-mix(in srgb, var(--surface) 94%, transparent)",
        }}
      >
        <svg
          width="48"
          height="48"
          viewBox="0 0 48 48"
          className={`absolute inset-0 ${refreshing ? "kalam-stroke-spin" : ""}`}
          aria-hidden
        >
          <circle
            cx="24"
            cy="24"
            r={RING_RADIUS}
            fill="none"
            stroke="var(--border)"
            strokeWidth="2"
          />
          <circle
            cx="24"
            cy="24"
            r={RING_RADIUS}
            fill="none"
            stroke={ready || refreshing ? "var(--accent)" : "var(--accent-strong)"}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeDasharray={RING_CIRCUMFERENCE}
            strokeDashoffset={refreshing ? undefined : dashOffset}
            className={refreshing ? "kalam-stroke-dash" : ""}
            style={{
              transform: "rotate(-90deg)",
              transformOrigin: "center",
              transition: refreshing ? undefined : "stroke-dashoffset 80ms linear",
            }}
          />
        </svg>
        <span
          className="relative inline-flex items-center justify-center"
          style={{
            transform: refreshing ? "scale(0.96)" : `scale(${0.86 + progress * 0.14})`,
            transition: "transform 120ms ease-out",
          }}
        >
          {/* شعار الوضع الساطع في الساطع، وشعار الوضع الداكن في الداكن تلقائيًا */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/icon-light-192.png"
            alt=""
            width={26}
            height={26}
            className="h-6.5 w-6.5 rounded-full object-cover dark:hidden"
            aria-hidden
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/icon-192.png"
            alt=""
            width={26}
            height={26}
            className="hidden h-6.5 w-6.5 rounded-full object-cover dark:block"
            aria-hidden
          />
        </span>
      </div>
    </div>
  );
}
