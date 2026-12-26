"use client";

import type { Session } from "next-auth";
import { SessionProvider, signOut, useSession } from "next-auth/react";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { OnboardingExperience } from "@/components/onboarding-experience";
import { DialogProvider } from "@/components/ui/dialogs";
import { AuthGateOverlay } from "@/components/auth-gate";
import { NotificationToasts } from "@/components/notification-bell";
import { PullToRefresh } from "@/components/pull-to-refresh";

/* ============================ الثيم ============================ */

type Theme = "light" | "dark";

function syncThemeToSw(next: Theme) {
  if (typeof window === "undefined" || !("caches" in window)) return;
  window.caches
    .open("kalam-prefs")
    .then((cache) =>
      cache.put(
        "/__theme__",
        new Response(next, { headers: { "Content-Type": "text/plain" } }),
      ),
    )
    .catch(() => {});
}

const ThemeContext = createContext<{
  theme: Theme;
  toggleTheme: () => void;
  /** هل قُرئ الثيم المحفوظ واكتمل الترطيب؟ يُمنع به رسم أيقونة الثيم قبل الجهوزية لمنع الوميض */
  ready: boolean;
}>({ theme: "light", toggleTheme: () => {}, ready: false });

export function useTheme() {
  return useContext(ThemeContext);
}

function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setTheme] = useState<Theme>("light");
  /* الجهوزية: يُرفع في نفس التأثير الذي يقرأ التخزين المحلي — الاثنان يُجمَعان
     في تصيير واحد، فأول رسم للأيقونة بعد الجهوزية يكون صحيحًا من أول مرة */
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored =
      (typeof window !== "undefined" && window.localStorage.getItem("kalam_theme")) as Theme | null;
    const resolved: Theme = stored === "dark" ? "dark" : "light";
    if (stored === "dark" || stored === "light") setTheme(stored);
    syncThemeToSw(resolved);
    setReady(true);
    /* بطاقة تفضيلات القراءة في الملف الشخصي تبلّغ عن تغيير الثيم بهذا
       الحدث كي يبقى زر الترويسة متزامنًا ولا يقلب الثيم عكسيًا */
    const syncExternal = (e: Event) => {
      const next = (e as CustomEvent<Theme>).detail;
      if (next === "dark" || next === "light") {
        setTheme(next);
        syncThemeToSw(next);
      }
    };
    window.addEventListener("kalam-theme-change", syncExternal);
    return () => window.removeEventListener("kalam-theme-change", syncExternal);
  }, []);

  const applyTheme = useCallback((next: Theme) => {
    const root = document.documentElement;
    if (next === "dark") {
      root.setAttribute("data-theme", "dark");
      root.classList.add("dark");
    } else {
      root.removeAttribute("data-theme");
      root.classList.remove("dark");
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next: Theme = prev === "dark" ? "light" : "dark";
      applyTheme(next);
      syncThemeToSw(next);
      try {
        window.localStorage.setItem("kalam_theme", next);
        document.cookie = `kalam_theme=${next}; path=/; max-age=31536000; samesite=lax`;
      } catch {}
      return next;
    });
  }, [applyTheme]);

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme, ready }}>
      {children}
    </ThemeContext.Provider>
  );
}

/* ===================== حارس الزوم لإحساس التطبيق المثبّت (PWA) ===================== */

function isZoomAllowedTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false;
  if (target.closest('[data-allow-zoom="true"]')) return true;
  if (target.closest('[role="dialog"] img')) return true;
  return false;
}

function AppZoomGuard() {
  useEffect(() => {
    const isStandalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true;

    if (!isStandalone) return;

    const onGesture: EventListener = (e) => {
      if (isZoomAllowedTarget(e.target)) return;
      e.preventDefault();
    };

    const onTouchMove = (e: TouchEvent) => {
      if (e.touches.length <= 1) return;
      if (isZoomAllowedTarget(e.target)) return;
      e.preventDefault();
    };

    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      if (isZoomAllowedTarget(e.target)) return;
      e.preventDefault();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      if (e.key === "+" || e.key === "-" || e.key === "=" || e.key === "0") {
        e.preventDefault();
      }
    };

    document.addEventListener("gesturestart", onGesture, { passive: false });
    document.addEventListener("gesturechange", onGesture, { passive: false });
    document.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("gesturestart", onGesture);
      document.removeEventListener("gesturechange", onGesture);
      document.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return null;
}

/* ===================== تسجيل Service Worker ===================== */

function ServiceWorkerRegistrar() {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    if (process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
    const onSwMessage = (event: MessageEvent) => {
      const data = event.data as { type?: string; url?: string } | null;
      if (data?.type !== "FOCUS_URL" || !data.url) return;
      try {
        const target = new URL(data.url, window.location.origin);
        if (target.pathname !== window.location.pathname) {
          window.location.href = target.href;
          return;
        }
        if (target.hash && window.location.hash !== target.hash) {
          window.history.replaceState(null, "", target.href);
        }
        const m = target.hash.match(/^#comment-([a-zA-Z0-9_-]+)$/);
        if (m?.[1]) {
          window.dispatchEvent(new CustomEvent("kalam:focus-comment", { detail: { id: m[1] } }));
        }
      } catch {}
    };
    navigator.serviceWorker.addEventListener("message", onSwMessage);
    return () => {
      navigator.serviceWorker.removeEventListener("message", onSwMessage);
    };
  }, []);
  return null;
}

/* ===================== حارس إبطال ومزامنة الجلسة ===================== */

const WAS_LOGGED_IN_KEY = "kalam_was_logged_in";
const AVATAR_CACHE_KEY = "kalam_avatar_cache";
const SESSION_ENDED_KEY = "kalam_session_ended";

/** إشارة إنهاء الجلسة — تُقرأ مرة واحدة ثم تُمسح */
export function consumeSessionEndedFlag(): boolean {
  try {
    if (sessionStorage.getItem(SESSION_ENDED_KEY) === "1") {
      sessionStorage.removeItem(SESSION_ENDED_KEY);
      return true;
    }
  } catch {}
  return false;
}

function SessionRevocationWatcher() {
  const { data: session, status, update } = useSession();
  const terminating = useRef(false);
  const syncing = useRef(false);
  const statusRef = useRef(status);
  const sessionRef = useRef(session);
  const updateRef = useRef(update);

  useEffect(() => {
    statusRef.current = status;
    sessionRef.current = session;
    updateRef.current = update;
  }, [status, session, update]);

  useEffect(() => {
    let cancelled = false;
    let resumeTimer: ReturnType<typeof setTimeout> | null = null;
    let retryTimer: ReturnType<typeof setTimeout> | null = null;

    /** البروتوكول الكامل — يُنفَّذ مرة واحدة للحياة في الصفحة */
    const terminateSession = async (showNotice: boolean): Promise<void> => {
      if (terminating.current) return;
      terminating.current = true;
      try {
        /* ١: المسح الصارم الخادمي — موت الكوكي httpOnly فورًا */
        await fetch("/api/auth/revoke-cleanup", { cache: "no-store" }).catch(() => {});
        /* ٢: تنظيف حالة Auth.js من جهة العميل — بلا تحويل تلقائي */
        await signOut({ redirect: false }).catch(() => {});
      } catch {}
      try {
        /* ٣: لا آثار محلية للحساب + ختم التنبيه فقط عند الإبطال الفعلي */
        window.localStorage.removeItem(WAS_LOGGED_IN_KEY);
        window.localStorage.removeItem(AVATAR_CACHE_KEY);
        if (showNotice) {
          window.sessionStorage.setItem(SESSION_ENDED_KEY, "1");
        }
      } catch {}
      /* ٤: الرئيسية بنظافة كاملة — الكوكي مات فلا حلقة تعود */
      if (!cancelled) window.location.replace("/");
    };

    const syncClientSession = async (): Promise<void> => {
      if (syncing.current || cancelled) return;
      syncing.current = true;
      try {
        await updateRef.current();
      } catch {
      } finally {
        syncing.current = false;
      }
    };

    const check = async (allowRetry = false): Promise<void> => {
      if (terminating.current) return;
      if (typeof navigator !== "undefined" && navigator.onLine === false) return;
      try {
        const res = await fetch("/api/auth/session", { cache: "no-store" });
        if (!res.ok) {
          if (allowRetry && !cancelled) {
            if (retryTimer) clearTimeout(retryTimer);
            retryTimer = setTimeout(() => void check(false), 2000);
          }
          return; // خطأ شبكة/خادم مؤقت — لا يُعتبر إبطالًا
        }
        const data = (await res.json()) as {
          deviceRevoked?: boolean;
          user?: { id?: string | null; email?: string | null } | null;
          expires?: string;
        } | null;
        if (cancelled) return;

        /* الحالة الأولى: الخادم أعلن إبطال الجهاز صراحة */
        if (data?.deviceRevoked) {
          void terminateSession(true);
          return;
        }

        const hasUser = Boolean(data?.user && (data.user.id || data.user.email || data.expires));
        try {
          if (hasUser) {
            /* جلسة حية — يُختم مؤشر الدخول للاستيقاظ عليه لاحقًا */
            window.localStorage.setItem(WAS_LOGGED_IN_KEY, "1");
            /* شفاء ذاتي: إذا كانت حالة SessionProvider على العميل متعثرة
               (مثلًا بعد استئناف PWA من الخلفية لحظة انقطاع الشبكة) نعيد
               مزامنتها فورًا لتعود التعليقات والمحاور والهيدر متطابقة */
            if (
              statusRef.current !== "authenticated" ||
              !sessionRef.current?.user?.id
            ) {
              void syncClientSession();
            }
          } else if (window.localStorage.getItem(WAS_LOGGED_IN_KEY) === "1") {
            /* جلسة انتهت أو خرج المستخدم — تنظيف صامت ومزامنة العميل */
            window.localStorage.removeItem(WAS_LOGGED_IN_KEY);
            window.localStorage.removeItem(AVATAR_CACHE_KEY);
            if (statusRef.current === "authenticated") {
              void syncClientSession();
            }
          }
        } catch {}
      } catch {
        /* شبكة متقطعة عند الاستيقاظ من الخلفية — إعادة محاولة واحدة سريعة */
        if (allowRetry && !cancelled) {
          if (retryTimer) clearTimeout(retryTimer);
          retryTimer = setTimeout(() => void check(false), 2000);
        }
      }
    };

    /* عند عودة PWA من الخلفية: تأخير قصير لالتقاط الشبكة قبل الفحص
       مع إعادة محاولة واحدة لو الشبكة لسه بتستيقظ */
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => {
        void check(true);
      }, 600);
    };

    const onOnline = () => {
      if (resumeTimer) clearTimeout(resumeTimer);
      resumeTimer = setTimeout(() => {
        void check(true);
      }, 400);
    };

    void check(true);
    const timer = setInterval(() => void check(false), 30_000);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("online", onOnline);
    return () => {
      cancelled = true;
      if (resumeTimer) clearTimeout(resumeTimer);
      if (retryTimer) clearTimeout(retryTimer);
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("online", onOnline);
    };
  }, []);
  return null;
}

/* ================== تنبيه «تم إنهاء جلستك» اللطيف ================== */

function SessionEndedToast() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    if (consumeSessionEndedFlag()) {
      setShow(true);
      const t = setTimeout(() => setShow(false), 8000);
      return () => clearTimeout(t);
    }
  }, []);

  if (!show) return null;
  return (
    <div
      role="status"
      className="animate-fade-up fixed inset-x-4 bottom-6 z-90 mx-auto max-w-md rounded-2xl border px-5 py-4 shadow-lift"
      style={{ background: "var(--surface)", borderColor: "var(--border)" }}
    >
      <div className="flex items-start gap-3">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          stroke="var(--accent-strong)"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="mt-0.5 shrink-0"
        >
          <rect x="3" y="11" width="18" height="11" rx="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        <div>
          <p className="font-ui text-sm font-bold" style={{ color: "var(--ink)", textAlign: "right" }}>
            تم إنهاء جلستك على هذا الجهاز
          </p>
          <p className="font-body mt-1 text-xs leading-6" style={{ color: "var(--ink-muted)", textAlign: "right" }}>
            يمكنك تسجيل الدخول مرة أخرى في أي وقت، قراءاتك محفوظة بأمان.
          </p>
        </div>
        <button
          onClick={() => setShow(false)}
          aria-label="إغلاق التنبيه"
          className="ms-auto shrink-0 rounded-full p-1 transition-colors hover:bg-(--accent-soft)"
          style={{ color: "var(--ink-muted)" }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

export function Providers({
  children,
  session,
}: {
  children: React.ReactNode;
  session?: Session | null;
}) {
  return (
    <SessionProvider
      session={session}
      refetchOnWindowFocus={false}
      refetchWhenOffline={false}
    >
      <ThemeProvider>
        {/* نظام النوافذ والتنبيهات الموحد — لا نوافذ متصفح تقليدية إطلاقًا */}
        <DialogProvider>
          <PullToRefresh />
          {children}
          {/* تجربة التهيئة الموحدة — لا ترسم شيئًا إلا للأعضاء الجدد بعد حسم الجلسة */}
          <OnboardingExperience />
          {/* بوابة المصادقة الموحدة للتفاعل الفكري — نافذة دخول ذكية تحتفظ بنية التفاعل */}
          <AuthGateOverlay />
          {/* التوست اللحظي للإشعارات الواردة أثناء التصفح (SSE) */}
          <NotificationToasts />
          {/* حارس إبطال ومزامنة الجلسة — شفاء ذاتي عند استئناف التطبيق من الخلفية */}
          <SessionRevocationWatcher />
          {/* تنبيه انتهاء الجلسة بعد الإبطال الفعلي */}
          <SessionEndedToast />
          <AppZoomGuard />
          <ServiceWorkerRegistrar />
        </DialogProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
