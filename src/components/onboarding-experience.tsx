"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useSession } from "next-auth/react";
import { BrandMark } from "@/components/brand-mark";

/**
 * بطاقة الترحيب الفخمة — تصميم تحريري دافئ يليق بهوية «كلام له لازمة».
 * - لا تُختم بالضغط العرضي على الخلفية، بل بزر «ابدأ رحلتك الفكرية» أو زر الإغلاق أو Escape.
 * - تستمع لحدث `kalam:replay-onboarding` لتُعرض فورًا دون إعادة تحميل الصفحة.
 */

type WelcomePillar = { num: string; icon: React.ReactNode; title: string; body: string };

const AR_NUM = new Intl.NumberFormat("ar-EG");

function BookSoundIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 6.5c-1.8-1.6-4.4-2-7.5-1.7v13.4c3.1-.3 5.7.1 7.5 1.7 1.8-1.6 4.4-2 7.5-1.7V4.8c-3.1-.3-5.7.1-7.5 1.7Z" />
      <path d="M12 6.5V20" />
      <path d="M16.5 8.5c-1.2.2-2 .6-2.8 1.2M16.5 11.5c-1.2.2-2 .6-2.8 1.2" />
    </svg>
  );
}

function DialogueIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M21 12a8 8 0 0 1-11.6 7.1L4 21l1.9-5.4A8 8 0 1 1 21 12Z" />
      <path d="M8.5 10.5h7M8.5 13.5h4.5" />
    </svg>
  );
}

function ImpactIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M12 3v3m0 12v3M3 12h3m12 0h3" />
      <circle cx="12" cy="12" r="6.5" />
      <path d="M12 8.5l1.2 2.3 2.3 1.2-2.3 1.2L12 15.5l-1.2-2.3-2.3-1.2 2.3-1.2L12 8.5Z" />
    </svg>
  );
}

function buildPillars(
  cfg: { title: string; text: string }[],
  threshold: number,
): WelcomePillar[] {
  const thresholdAr = AR_NUM.format(threshold);
  const defaults: Array<{ num: string; icon: React.ReactNode; title: string; body: string }> = [
    {
      num: "١",
      icon: <BookSoundIcon />,
      title: "اقرأ واستمع بالتشكيل الكامل",
      body: "قراءة متأنية واستماع صوتي متزامن مع النص، مع تبديل التشكيل الحرفي بضغطة واحدة متى شئت.",
    },
    {
      num: "٢",
      icon: <DialogueIcon />,
      title: "محاور فكري وحوار نقي",
      body: "ناقش أفكار كل مقال مع محاور يزن كلماتك، وشارك في حوار رصين بلا ضجيج ولا حسابات وهمية.",
    },
    {
      num: "٣",
      icon: <ImpactIcon />,
      title: "رصيد الأثر ومجلس أهل الكلمة",
      body: `كل قراءة وتعليق رصين يرفع رصيدك ويفتح لك إطارات تقديرية؛ وعند ${thresholdAr} نقطة ينفتح لك باب «أهل الكلمة» لاقتراح موضوعات المنصة.`,
    },
  ];
  return defaults.map((d, i) => ({
    num: d.num,
    icon: d.icon,
    title: cfg[i]?.title ?? d.title,
    body: cfg[i]?.text
      ? cfg[i].text.replace(/\b350\b/g, thresholdAr)
      : d.body,
  }));
}

export function OnboardingExperience() {
  const { data: session, status } = useSession();
  const [stage, setStage] = useState<"idle" | "checking" | "ready">("idle");
  const [cfgCards, setCfgCards] = useState<{ title: string; text: string }[]>([]);
  const [cfgEnabled, setCfgEnabled] = useState(true);
  const [cfgThreshold, setCfgThreshold] = useState(350);
  const finishingRef = useRef(false);
  const userId = session?.user?.id ?? null;

  const checkEligibility = useCallback(() => {
    let alive = true;
    setStage("checking");
    Promise.all([
      fetch("/api/onboarding").then((r) => r.json()).catch(() => ({})),
      fetch("/api/public-config").then((r) => r.json()).catch(() => ({})),
    ]).then(([ob, cfg]) => {
      if (!alive) return;
      const c = cfg as {
        ONBOARDING_ENABLED?: boolean;
        ONBOARDING_SLIDES?: { title: string; text: string }[];
        IMPACT_ELDERS_THRESHOLD?: number;
      };
      if (c && Array.isArray(c.ONBOARDING_SLIDES) && c.ONBOARDING_SLIDES.length > 0) {
        setCfgCards(c.ONBOARDING_SLIDES.slice(0, 3));
      }
      if (typeof c?.IMPACT_ELDERS_THRESHOLD === "number" && c.IMPACT_ELDERS_THRESHOLD > 0) {
        setCfgThreshold(c.IMPACT_ELDERS_THRESHOLD);
      }
      if (c && c.ONBOARDING_ENABLED === false) {
        setCfgEnabled(false);
        setStage("idle");
        return;
      }
      setCfgEnabled(true);
      const d = ob as { needed?: boolean };
      setStage(d.needed ? "ready" : "idle");
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (status !== "authenticated" || !userId) return;
    return checkEligibility();
  }, [status, userId, checkEligibility]);

  useEffect(() => {
    const onReplay = () => {
      setCfgEnabled(true);
      setStage("ready");
    };
    window.addEventListener("kalam:replay-onboarding", onReplay);
    return () => window.removeEventListener("kalam:replay-onboarding", onReplay);
  }, []);

  const finish = useCallback(async () => {
    if (finishingRef.current) return;
    finishingRef.current = true;
    setStage("idle");
    try {
      await fetch("/api/onboarding", { method: "POST" });
    } catch {}
    finishingRef.current = false;
  }, []);

  useEffect(() => {
    if (stage !== "ready") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") void finish();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [stage, finish]);

  if (stage !== "ready" || !cfgEnabled) return null;

  const pillars = buildPillars(cfgCards, cfgThreshold);
  const firstName = (session?.user?.name || "").trim().split(/\s+/)[0] || "";

  return (
    <div
      className="fixed inset-0 z-90 flex items-center justify-center p-3.5 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label="ترحيب بالعضو الجديد"
    >
      <div className="absolute inset-0 bg-stone-950/60 backdrop-blur-md animate-fade-in" />

      <div
        className="relative flex max-h-[calc(100dvh_-_1.75rem)] w-full max-w-[540px] flex-col overflow-hidden rounded-[28px] border shadow-lift animate-fade-in sm:max-h-[calc(100dvh_-_2.5rem)]"
        style={{
          background: "var(--surface)",
          borderColor: "color-mix(in srgb, var(--accent) 28%, var(--border))",
        }}
      >
        {/* زر الإغلاق */}
        <button
          type="button"
          onClick={() => void finish()}
          aria-label="إغلاق الترحيب"
          className="absolute left-3.5 top-3.5 z-20 flex h-9 w-9 items-center justify-center rounded-full border transition-colors hover:bg-(--accent-soft)"
          style={{
            color: "var(--ink-muted)",
            background: "color-mix(in srgb, var(--surface) 82%, transparent)",
            borderColor: "var(--border)",
          }}
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" aria-hidden>
            <path d="M18 6 6 18M6 6l12 12" />
          </svg>
        </button>

        <div className="flex-1 overflow-y-auto overscroll-contain">
          {/* الترويسة التحريرية الدافئة مع زخرفة هندسية رقيقة */}
          <div
            className="relative overflow-hidden border-b px-6 pb-6 pt-8 text-center sm:px-9 sm:pb-7 sm:pt-9"
            style={{
              background:
                "radial-gradient(85% 110% at 50% 0%, color-mix(in srgb, var(--accent-soft) 95%, transparent) 0%, var(--bg-soft) 72%, var(--surface) 100%)",
              borderColor: "var(--border)",
            }}
          >
            {/* زخرفة هندسية عربية خفيفة في الخلفية */}
            <svg
              aria-hidden
              viewBox="0 0 200 200"
              className="pointer-events-none absolute -top-14 left-1/2 h-48 w-48 -translate-x-1/2 opacity-[0.08]"
              style={{ color: "var(--accent-strong)" }}
            >
              <rect x="35" y="35" width="130" height="130" rx="16" fill="none" stroke="currentColor" strokeWidth="1.5" />
              <rect x="35" y="35" width="130" height="130" rx="16" fill="none" stroke="currentColor" strokeWidth="1.5" transform="rotate(45 100 100)" />
              <circle cx="100" cy="100" r="56" fill="none" stroke="currentColor" strokeWidth="1" />
            </svg>

            <div className="relative mx-auto mb-3.5 inline-flex h-15 w-15 items-center justify-center rounded-full border p-1 shadow-soft"
              style={{
                background: "var(--surface)",
                borderColor: "color-mix(in srgb, var(--accent) 42%, var(--border))",
              }}
              aria-hidden
            >
              <div
                className="flex h-full w-full items-center justify-center rounded-full"
                style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
              >
                <BrandMark size={26} inheritColor />
              </div>
            </div>

            <div className="relative flex items-center justify-center gap-2">
              <span className="h-px w-6" style={{ background: "color-mix(in srgb, var(--accent) 45%, transparent)" }} />
              <p className="font-ui text-[11px] font-bold tracking-wide" style={{ color: "var(--accent-strong)" }}>
                مجلس الكلمة الهادئة
              </p>
              <span className="h-px w-6" style={{ background: "color-mix(in srgb, var(--accent) 45%, transparent)" }} />
            </div>

            <h2 className="font-body relative mt-2 text-2xl font-bold leading-9 sm:text-[26px]" style={{ color: "var(--ink)" }}>
              {firstName ? `أهلًا بك يا ${firstName}` : "أهلًا بك بين أهل الكلمة"}
            </h2>
            <p className="relative mx-auto mt-2 max-w-md text-xs leading-6 sm:text-[13px] sm:leading-7" style={{ color: "var(--ink-muted)" }}>
              في «كلام له لازمة» نزن الكلمة بميزان الأثر. هذه ثلاث ركائز تفتح لك التجربة كاملة في لمحة واحدة:
            </p>
          </div>

          {/* الركائز الثلاث بترتيب أفقي رحب ومقروء */}
          <div className="space-y-2.5 px-5 py-5 sm:px-8 sm:py-6">
            {pillars.map((p) => (
              <div
                key={p.title}
                className="flex items-start gap-3.5 rounded-2xl border px-4 py-3.5 text-right transition-colors"
                style={{
                  background: "var(--bg-soft)",
                  borderColor: "var(--border)",
                }}
              >
                <div className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border"
                  style={{
                    background: "var(--surface)",
                    borderColor: "color-mix(in srgb, var(--accent) 24%, var(--border))",
                    color: "var(--accent-strong)",
                  }}
                  aria-hidden
                >
                  {p.icon}
                  <span
                    className="absolute -right-1.5 -top-1.5 flex h-4.5 w-4.5 items-center justify-center rounded-full text-[10px] font-bold text-white"
                    style={{ background: "var(--accent)" }}
                  >
                    {p.num}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-ui text-[13px] font-bold leading-5" style={{ color: "var(--ink)" }}>
                    {p.title}
                  </p>
                  <p className="mt-1 text-xs leading-6" style={{ color: "var(--ink-muted)" }}>
                    {p.body}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* التذييل وزر البدء */}
        <div
          className="shrink-0 border-t px-5 pb-4 pt-3.5 sm:px-8 sm:pb-5 sm:pt-4"
          style={{ borderColor: "var(--border)", background: "var(--surface)" }}
        >
          <button
            type="button"
            onClick={() => void finish()}
            className="flex w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-bold text-white shadow-soft transition-all hover:opacity-95 active:scale-[0.985] sm:py-3.5"
            style={{
              background: "linear-gradient(135deg, var(--accent-strong) 0%, var(--accent) 100%)",
            }}
          >
            <span>ابدأ رحلتك الفكرية</span>
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <path d="M19 12H5" />
              <path d="m11 6-6 6 6 6" />
            </svg>
          </button>
          <p className="mt-2.5 text-center text-[11px]" style={{ color: "var(--ink-muted)" }}>
            ستظهر لك تلميحات خفيفة عند دخول أي ميزة لأول مرة فقط، دون إزعاج.
          </p>
        </div>
      </div>
    </div>
  );
}
