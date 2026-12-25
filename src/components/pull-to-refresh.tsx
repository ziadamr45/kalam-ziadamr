"use client";

import { useEffect, useRef, useState } from "react";

const TRIGGER_PX = 76;
const MAX_PULL_PX = 104;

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
        }, 260);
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

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-50 flex justify-center transition-transform duration-200 ease-out"
      style={{
        transform: `translateY(${Math.max(12, pull - 20)}px)`,
        opacity: Math.min(1, progress * 1.15),
      }}
    >
      <div
        className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-full border shadow-lift backdrop-blur-md"
        style={{
          background: "color-mix(in srgb, var(--surface) 94%, transparent)",
          borderColor: ready || refreshing ? "var(--accent)" : "var(--border)",
        }}
      >
        <span
          className={refreshing ? "kalam-ptr-pulse" : ""}
          style={{
            display: "inline-flex",
            transform: refreshing ? undefined : `scale(${0.82 + progress * 0.22}) rotate(${(progress - 1) * 18}deg)`,
            transition: refreshing ? undefined : "transform 80ms linear",
          }}
        >
          {/* شعار الوضع الساطع في الساطع، وشعار الوضع الداكن في الداكن تلقائيًا */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/icon-light-192.png"
            alt=""
            width={28}
            height={28}
            className="h-7 w-7 rounded-full object-cover dark:hidden"
            aria-hidden
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/icons/icon-192.png"
            alt=""
            width={28}
            height={28}
            className="hidden h-7 w-7 rounded-full object-cover dark:block"
            aria-hidden
          />
        </span>
      </div>
    </div>
  );
}
