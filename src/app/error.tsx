"use client";

import { useEffect } from "react";

function isTransientNetworkOrChunkError(error: Error): boolean {
  const msg = `${error?.name || ""} ${error?.message || ""}`;
  return /network error|failed to fetch|load failed|chunkloaderror|loading chunk|dynamically imported module/i.test(
    msg,
  );
}

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const transient = isTransientNetworkOrChunkError(error);

  useEffect(() => {
    console.error(error);

    /* عند أخطاء الشبكة العابرة أو تحديث النشرة: محاولة تحديث نظيف مرة واحدة تلقائيًا */
    if (transient && typeof window !== "undefined") {
      try {
        const key = "kalam_net_reload_at";
        const last = Number(sessionStorage.getItem(key) || "0");
        const now = Date.now();
        if (navigator.onLine && now - last > 60_000) {
          sessionStorage.setItem(key, String(now));
          window.location.reload();
          return;
        }
      } catch {}
    }

    /* رفع الأخطاء الحقيقية لحظيًا إلى لوحة الأدمن دون إغراقها بانقطاع إنترنت عابر لدى القارئ */
    if (!transient) {
      try {
        fetch("/api/errors", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: error.message || "خطأ غير معروف",
            stack: error.stack?.slice(0, 3000) || null,
            path: window.location.pathname,
          }),
          keepalive: true,
        }).catch(() => {});
      } catch {}
    }
  }, [error, transient]);

  const handleRetry = () => {
    if (transient && typeof window !== "undefined") {
      window.location.reload();
      return;
    }
    reset();
  };

  return (
    <main className="flex min-h-screen flex-1 items-center justify-center px-4">
      <div className="max-w-md text-center">
        <h1 className="font-body text-3xl font-bold" style={{ color: "var(--ink)" }}>
          {transient ? "انقطع الاتصال مؤقتًا" : "حدث خلل بسيط"}
        </h1>
        <p className="font-body mt-4 leading-9" style={{ color: "var(--ink-muted)" }}>
          {transient ? (
            <>
              يبدو أن الاتصال بالإنترنت تقطّع لحظيًا أو أن المنصة حُدّثت للتو.
              <br />
              أعد تحميل الصفحة للمتابعة بسلاسة.
            </>
          ) : (
            <>
              شيء ما لم يعمل كما يجب.. جرّب مرة أخرى.
              <br />
              إن تكرر الأمر فقد وصل إشعاره للإدارة بالفعل وسنعالجه سريعًا.
            </>
          )}
        </p>
        <button
          type="button"
          onClick={handleRetry}
          className="mt-8 rounded-full px-6 py-3 text-sm font-semibold shadow-soft transition-all hover:scale-105"
          style={{ background: "var(--accent)", color: "var(--on-accent)" }}
        >
          {transient ? "إعادة تحميل الصفحة" : "إعادة المحاولة"}
        </button>
      </div>
    </main>
  );
}
