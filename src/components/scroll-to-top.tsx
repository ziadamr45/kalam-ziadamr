"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

/**
 * يضمن عودة التمرير لأعلى الصفحة فورًا عند الانتقال لأي مسار جديد
 * (مع احترام روابط الأقسام الداخلية #hash واستعادة موضع التمرير عند زر الرجوع Back/Forward).
 */
export function ScrollToTop() {
  const pathname = usePathname();
  const prevPathnameRef = useRef<string | null>(null);
  const isPopStateRef = useRef(false);

  useEffect(() => {
    const onPopState = () => {
      isPopStateRef.current = true;
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useLayoutEffect(() => {
    const prev = prevPathnameRef.current;
    prevPathnameRef.current = pathname;

    // لا نعبث بأول تحميل للصفحة (قد يحتوي على #hash أو موضع استعادة)
    if (prev === null || prev === pathname) return;

    // إذا كان الانتقال عبر زر الرجوع/التقدم في المتصفح، نترك للمتصفح استعادة الموضع
    if (isPopStateRef.current) {
      isPopStateRef.current = false;
      return;
    }

    // إذا كان الرابط يستهدف قسمًا داخليًا مثل #publishing-schedule أو #comment-123
    if (typeof window !== "undefined" && window.location.hash) {
      return;
    }

    const reset = () => {
      window.scrollTo({ top: 0, left: 0, behavior: "instant" as ScrollBehavior });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };

    reset();
    const rafId = window.requestAnimationFrame(reset);
    return () => window.cancelAnimationFrame(rafId);
  }, [pathname]);

  return null;
}
