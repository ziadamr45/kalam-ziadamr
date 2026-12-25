"use client";

import { useCallback, useEffect, useState } from "react";
import { signOut } from "next-auth/react";
import { useDialogs } from "@/components/ui/dialogs";

/**
 * لوحة «الأجهزة المتصلة» — إدارة جلسات الحساب من صفحة الملف الشخصي:
 * - هيكل تحميل متحرك (Skeleton) يمنع القفزة البصرية أثناء الجلب.
 * - عرض طراز الهاتف الحقيقي عند توفره (عبر Client Hints) بوضوح.
 * - شارة مختصرة «الجهاز الحالي» ومحاذاة موحّدة لزر الإبطال في كل البطاقات.
 */

type DeviceRow = {
  id: string;
  deviceHash: string;
  browser: string | null;
  os: string | null;
  deviceType: string | null;
  lastIp: string | null;
  location: string | null;
  lastActiveAt: string;
  createdAt: string;
};

const TYPE_LABELS: Record<string, string> = {
  mobile: "هاتف",
  tablet: "جهاز لوحي",
  desktop: "حاسوب",
};

const fmt = new Intl.DateTimeFormat("ar-EG", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Africa/Cairo",
});

function formatDeviceTitle(d: { deviceType: string | null; browser: string | null; os: string | null }): string {
  const baseType = TYPE_LABELS[d.deviceType ?? ""] ?? "جهاز";
  const rawOs = (d.os ?? "").trim();
  const browser = (d.browser ?? "").trim();

  // إذا كان نظام التشغيل يتضمن طراز الجهاز بصيغة "Android • OPPO CPH2591"
  if (rawOs.includes("•")) {
    const [osPart, modelPart] = rawOs.split("•").map((s) => s.trim());
    const headline = modelPart ? `${baseType} ${modelPart}` : baseType;
    const sub = [browser, osPart].filter(Boolean).join(" على ");
    return sub ? `${headline} (${sub})` : headline;
  }

  const sub = [browser || "متصفح", rawOs || "نظام غير معروف"].join(" على ");
  return `${baseType} — ${sub}`;
}

function DeviceGlyph({ type }: { type: string | null }) {
  const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  if (type === "mobile") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
        <rect x="7" y="2.5" width="10" height="19" rx="2.5" />
        <path d="M11 18.5h2" />
      </svg>
    );
  }
  if (type === "tablet") {
    return (
      <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
        <rect x="4.5" y="3" width="15" height="18" rx="2.5" />
        <path d="M11 17.8h2" />
      </svg>
    );
  }
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" {...stroke}>
      <rect x="2.5" y="4" width="19" height="12.5" rx="2" />
      <path d="M8 20.5h8M12 16.5v4" />
    </svg>
  );
}

function DevicesSkeleton() {
  return (
    <div className="mt-4 space-y-2.5" aria-busy="true" aria-label="جارٍ تحميل الأجهزة المتصلة">
      {[0, 1].map((i) => (
        <div
          key={i}
          className="flex flex-col gap-3 rounded-2xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
          style={{ borderColor: "var(--border)", background: "var(--bg-soft)" }}
        >
          <div className="flex items-start gap-3">
            <div className="h-9 w-9 shrink-0 animate-pulse rounded-xl" style={{ background: "var(--border)" }} />
            <div className="space-y-2 pt-0.5">
              <div className="h-3.5 w-44 animate-pulse rounded-md" style={{ background: "var(--border)" }} />
              <div className="h-2.5 w-56 animate-pulse rounded-md opacity-75" style={{ background: "var(--border)" }} />
            </div>
          </div>
          <div className="h-8 w-36 shrink-0 animate-pulse rounded-xl sm:self-center" style={{ background: "var(--border)" }} />
        </div>
      ))}
    </div>
  );
}

export function DevicesPanel() {
  const { confirm, toast } = useDialogs();
  const [devices, setDevices] = useState<DeviceRow[]>([]);
  const [currentHash, setCurrentHash] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [busyHash, setBusyHash] = useState<string | null>(null);

  const load = useCallback(async (): Promise<void> => {
    try {
      const res = await fetch("/api/profile/devices", { cache: "no-store" });
      if (res.status === 401) return;
      const data = (await res.json()) as { devices: DeviceRow[]; currentDeviceHash: string | null };
      const cur = data.currentDeviceHash ?? null;
      const list = [...(data.devices ?? [])].sort((a, b) => {
        if (a.deviceHash === cur) return -1;
        if (b.deviceHash === cur) return 1;
        return 0;
      });
      setDevices(list);
      setCurrentHash(cur);
    } catch {
      /* شبكة متقطعة */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    const beat = setInterval(() => void load(), 5 * 60 * 1000);
    return () => clearInterval(beat);
  }, [load]);

  const revoke = useCallback(
    async (device: DeviceRow): Promise<void> => {
      const isCurrent = device.deviceHash === currentHash;
      const label = formatDeviceTitle(device);
      const ok = await confirm({
        title: isCurrent ? "إبطال جلستك الحالية" : "إبطال جلسة جهاز",
        body: isCurrent
          ? "تنبيه: هذه هي الجلسة التي أنت فاتح منها الآن — إبطالها سيخرجك من الحساب فورًا. هل تريد المتابعة؟"
          : `ستُبطل جلسة «${label}» فورًا ويجد صاحبها نفسه خارج الحساب عند أول تفاعل. هل تريد المتابعة؟`,
        confirmLabel: isCurrent ? "نعم، أبطِلها واخرجني" : "نعم، أبطِل الجلسة",
        tone: "danger",
      });
      if (!ok) return;

      setBusyHash(device.deviceHash);
      try {
        const res = await fetch("/api/profile/devices", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ deviceHash: device.deviceHash }),
        });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) throw new Error(data.error ?? "تعذر إبطال الجلسة");
        setDevices((prev) => prev.filter((d) => d.deviceHash !== device.deviceHash));
        if (isCurrent) {
          try {
            window.localStorage.removeItem("kalam_was_logged_in");
          } catch {}
          await signOut({ redirectTo: "/" });
          return;
        }
        toast(`أُبطلت جلسة «${label}» فورًا`);
      } catch (err) {
        toast(err instanceof Error ? err.message : "تعذر إبطال الجلسة", "error");
      } finally {
        setBusyHash(null);
      }
    },
    [currentHash, confirm, toast],
  );

  return (
    <div>
      <h2 className="text-lg font-extrabold" style={{ color: "var(--ink)" }}>
        الأجهزة المتصلة
      </h2>
      <p className="mt-1 text-xs leading-6" style={{ color: "var(--ink-muted)" }}>
        كل جهاز سجّل الدخول إلى حسابك يُوثّق هنا تلقائيًا، ويمكنك إبطال جلسة أي جهاز عن بُعد بضغطة واحدة.
      </p>

      {loading ? (
        <DevicesSkeleton />
      ) : devices.length === 0 ? (
        <p className="mt-4 text-xs leading-6" style={{ color: "var(--ink-muted)" }}>
          لا أجهزة موثقة بعد — سجّل الدخول من جهاز وسيظهر هنا تلقائيًا.
        </p>
      ) : (
        <ul className="mt-4 space-y-2.5">
          {devices.map((d) => {
            const isCurrent = d.deviceHash === currentHash;
            const label = formatDeviceTitle(d);
            return (
              <li
                key={d.id}
                className="flex flex-col gap-3 rounded-2xl border px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
                style={{
                  borderColor: isCurrent ? "rgba(60,122,78,0.42)" : "var(--border)",
                  background: isCurrent ? "rgba(60,122,78,0.05)" : "transparent",
                }}
              >
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl"
                    style={{
                      background: isCurrent ? "rgba(60,122,78,0.14)" : "var(--bg-soft)",
                      color: isCurrent ? "#3c7a4e" : "var(--ink-muted)",
                    }}
                    aria-hidden
                  >
                    <DeviceGlyph type={d.deviceType} />
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <b className="text-xs leading-5" style={{ color: "var(--ink)" }}>
                        {label}
                      </b>
                      {isCurrent && (
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                          style={{ background: "rgba(60,122,78,0.15)", color: "#2f6e42" }}
                        >
                          <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: "#3c7a4e" }} />
                          الجهاز الحالي
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[11px] leading-5" style={{ color: "var(--ink-muted)" }}>
                      آخر نشاط: {fmt.format(new Date(d.lastActiveAt))}
                      {d.location ? ` · موقع الشبكة التقريبي: ${d.location}` : ""}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => void revoke(d)}
                  disabled={busyHash === d.deviceHash}
                  className="shrink-0 self-start rounded-xl border px-3.5 py-2 text-[11px] font-bold transition-transform active:scale-[0.98] disabled:opacity-50 sm:self-center"
                  style={
                    isCurrent
                      ? { borderColor: "rgba(220,38,38,0.35)", color: "#DC2626" }
                      : { borderColor: "var(--border)", color: "var(--ink-muted)" }
                  }
                >
                  {busyHash === d.deviceHash
                    ? "جارٍ الإبطال.."
                    : isCurrent
                      ? "تسجيل الخروج من هذا الجهاز"
                      : "إبطال جلسة هذا الجهاز"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
