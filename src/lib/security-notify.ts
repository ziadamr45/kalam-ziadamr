import "server-only";
import { createHash } from "crypto";
import { prisma } from "@/lib/prisma";
import { dispatchNotification } from "@/lib/notifications/dispatcher";
import { logEvent } from "@/lib/audit";

export type UaInfo = { deviceType: string; browser: string; os: string; model: string | null };

function normalizeDeviceModel(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const cleaned = raw
    .replace(/^["']|["']$/g, "")
    .replace(/\s*Build\/.*$/i, "")
    .replace(/\s*MIUI\/.*$/i, "")
    .trim();
  if (!cleaned || cleaned.length < 2 || cleaned === "K" || /^(android|linux|mobile|wv|u)$/i.test(cleaned)) {
    return null;
  }
  if (/^SM-/i.test(cleaned)) return `Samsung ${cleaned}`;
  if (/^CPH\d/i.test(cleaned)) return `OPPO ${cleaned}`;
  if (/^RMX\d/i.test(cleaned)) return `Realme ${cleaned}`;
  if (/^V\d{4}/i.test(cleaned)) return `Vivo ${cleaned}`;
  return cleaned.slice(0, 48);
}

export function parseUserAgent(
  ua: string | null | undefined,
  headers?: Headers | { get(name: string): string | null },
): UaInfo {
  const s = (ua ?? "").slice(0, 400);
  const lower = s.toLowerCase();

  let deviceType = "desktop";
  if (/ipad|tablet|playbook|silk|kindle/.test(lower)) deviceType = "tablet";
  else if (/mobi|iphone|android.*mobile|windows phone/.test(lower)) deviceType = "mobile";
  else if (/android/.test(lower)) deviceType = "tablet";

  let browser = "متصفح";
  if (/edg\//.test(lower)) browser = "Edge";
  else if (/opr\/|opera/.test(lower)) browser = "Opera";
  else if (/samsungbrowser/.test(lower)) browser = "Samsung Internet";
  else if (/firefox\//.test(lower)) browser = "Firefox";
  else if (/chrome\//.test(lower)) browser = "Chrome";
  else if (/safari\//.test(lower)) browser = "Safari";

  let baseOs = "نظام غير معروف";
  if (/windows/.test(lower)) baseOs = "Windows";
  else if (/iphone|ipad|ipod/.test(lower)) baseOs = "iOS";
  else if (/mac os x|macintosh/.test(lower)) baseOs = "macOS";
  else if (/android/.test(lower)) baseOs = "Android";
  else if (/linux/.test(lower)) baseOs = "Linux";

  /* استخراج موديل الجهاز الحقيقي: أولًا من Client Hints (Sec-CH-UA-Model)، ثم من User-Agent */
  let model = normalizeDeviceModel(headers?.get("sec-ch-ua-model"));
  if (!model && /android/i.test(s)) {
    const androidMatch = s.match(/Android\s+[\d.]+;\s*([^;)]+)/i);
    model = normalizeDeviceModel(androidMatch?.[1]);
  }
  if (!model) {
    if (/iphone/i.test(s)) model = "iPhone";
    else if (/ipad/i.test(s)) model = "iPad";
  }

  const os = model ? `${baseOs} · ${model}` : baseOs;
  return { deviceType, browser, os, model };
}

const DEVICE_LABELS: Record<string, string> = {
  mobile: "هاتف",
  tablet: "جهاز لوحي",
  desktop: "حاسوب",
};

export function formatDeviceLabel(
  deviceType: string | null | undefined,
  browser: string | null | undefined,
  os: string | null | undefined,
): string {
  const dev = DEVICE_LABELS[deviceType ?? ""] ?? "جهاز";
  const b = browser || "متصفح";
  const rawOs = os || "نظام غير معروف";
  const parts = rawOs.split(" · ");
  if (parts.length === 2 && parts[1]) {
    return `${dev} ${parts[1]} (${b} على ${parts[0]})`;
  }
  return `${dev} (${b} على ${rawOs})`;
}

type GeoInfo = { city?: string | null; region?: string | null; country?: string | null };

const geoCache = new Map<string, { at: number; geo: GeoInfo }>();
const GEO_TTL_MS = 60 * 60 * 1000;

export async function resolveGeo(
  ip: string | null,
  headers?: Headers | { get(name: string): string | null },
): Promise<GeoInfo> {
  if (headers) {
    const city = headers.get("x-vercel-ip-city");
    const region = headers.get("x-vercel-ip-country-region");
    const country = headers.get("x-vercel-ip-country");
    if (city || country) {
      return {
        city: city ? decodeURIComponent(city) : null,
        region: region ?? null,
        country: country ?? null,
      };
    }
  }

  if (!ip || /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|::1|unknown)/i.test(ip)) {
    return {};
  }
  const cached = geoCache.get(ip);
  if (cached && Date.now() - cached.at < GEO_TTL_MS) return cached.geo;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 2500);
    const res = await fetch(`https://ipwho.is/${encodeURIComponent(ip)}`, {
      signal: controller.signal,
    });
    clearTimeout(timer);
    const data = (await res.json()) as {
      success?: boolean;
      city?: string | null;
      region?: string | null;
      country_code?: string | null;
    };
    const geo: GeoInfo = {
      city: data.city ?? null,
      region: data.region ?? null,
      country: data.country_code ?? null,
    };
    geoCache.set(ip, { at: Date.now(), geo });
    return geo;
  } catch {
    return {};
  }
}

export function deviceFingerprint(userId: string, ua: string | null | undefined): string {
  return createHash("sha256")
    .update(`${userId}-${(ua ?? "unknown-ua").trim()}`)
    .digest("hex");
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function securityEmailHtml(input: {
  deviceLabel: string;
  locationLabel: string;
  whenLabel: string;
}): string {
  const { deviceLabel, locationLabel, whenLabel } = input;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://kalam-ziadamr.vercel.app";
  const logoUrl = `${siteUrl}/icons/icon-192.png`;
  const securityUrl = `${siteUrl}/profile?tab=security`;

  return `<!DOCTYPE html>
<html lang="ar" dir="rtl"><body style="margin:0;padding:24px 12px;background:#F5EFE4;font-family:'Segoe UI',Tahoma,Arial,sans-serif;direction:rtl;text-align:right;">
<div dir="rtl" style="direction:rtl;text-align:right;">
<table dir="rtl" align="center" role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E7DEC9;border-radius:16px;overflow:hidden;direction:rtl;text-align:right;">
  <tr>
    <td dir="rtl" align="right" style="background:#1F1A14;padding:18px 24px;border-bottom:3px solid #A16A1F;direction:rtl;text-align:right;">
      <table dir="rtl" role="presentation" width="100%" cellspacing="0" cellpadding="0" style="direction:rtl;text-align:right;">
        <tr>
          <td style="vertical-align:middle;width:44px;">
            <img src="${logoUrl}" width="40" height="40" alt="كلام له لازمة" style="display:block;border-radius:10px;border:1px solid rgba(255,255,255,0.18);"/>
          </td>
          <td dir="rtl" align="right" style="vertical-align:middle;padding-right:12px;direction:rtl;text-align:right;">
            <div style="color:#FAF6EE;font-size:17px;font-weight:700;line-height:1.3;text-align:right;">كلام له لازمة</div>
            <div style="color:#D6C7AE;font-size:11.5px;margin-top:2px;text-align:right;">مش كل كلام لازم يتقال.. بس فيه كلام له لازمة.</div>
          </td>
        </tr>
      </table>
    </td>
  </tr>
  <tr>
    <td dir="rtl" align="right" style="padding:26px 24px 22px;color:#2B241A;line-height:1.9;direction:rtl;text-align:right;">
      <div style="display:inline-block;padding:4px 12px;border-radius:999px;background:#FEF2F2;color:#B91C1C;font-size:11.5px;font-weight:700;margin-bottom:14px;border:1px solid #FECACA;">تنبيه أمني لحماية حسابك</div>
      <h1 dir="rtl" style="margin:0 0 12px;font-size:19px;color:#1F1A14;line-height:1.55;direction:rtl;text-align:right;">تسجيل دخول من جهاز جديد</h1>
      <p dir="rtl" style="margin:0 0 16px;font-size:14.5px;color:#4A3F32;direction:rtl;text-align:right;">رصدنا دخولًا جديدًا إلى حسابك من جهاز لم نعتد رؤيته من قبل. إن كنت أنت من سجّل الدخول، فاطمئن ولا حاجة لأي إجراء.</p>
      <table dir="rtl" align="right" role="presentation" width="100%" cellspacing="0" cellpadding="0" style="width:100%;border-collapse:collapse;background:#FAF6EE;border:1px solid #E7DEC9;border-radius:12px;overflow:hidden;direction:rtl;text-align:right;">
        <tr><td align="right" style="padding:11px 14px;border-bottom:1px solid #E7DEC9;font-weight:700;width:36%;font-size:13px;color:#6B5F4D;text-align:right;">الجهاز</td><td align="right" style="padding:11px 14px;border-bottom:1px solid #E7DEC9;font-size:13.5px;color:#1F1A14;font-weight:600;text-align:right;">${escapeHtml(deviceLabel)}</td></tr>
        <tr><td align="right" style="padding:11px 14px;border-bottom:1px solid #E7DEC9;font-weight:700;font-size:13px;color:#6B5F4D;text-align:right;">موقع الشبكة التقريبي</td><td align="right" style="padding:11px 14px;border-bottom:1px solid #E7DEC9;font-size:13.5px;color:#1F1A14;text-align:right;">${escapeHtml(locationLabel)}</td></tr>
        <tr><td align="right" style="padding:11px 14px;font-weight:700;font-size:13px;color:#6B5F4D;text-align:right;">التاريخ والوقت</td><td align="right" style="padding:11px 14px;font-size:13.5px;color:#1F1A14;text-align:right;">${escapeHtml(whenLabel)}</td></tr>
      </table>
      <p dir="rtl" style="margin:12px 0 0;font-size:11.5px;color:#7C6F5B;clear:both;text-align:right;">ملاحظة: قد يظهر موقع الشبكة كمدينة مجاورة (مثل القاهرة) بحسب توجيه مزوّد الإنترنت.</p>
      <div dir="rtl" style="margin-top:20px;text-align:right;">
        <a href="${securityUrl}" style="display:inline-block;background:#A16A1F;color:#FFFFFF;text-decoration:none;padding:11px 24px;border-radius:999px;font-size:14px;font-weight:700;">مراجعة الأجهزة والجلسات</a>
      </div>
      <p dir="rtl" style="margin:20px 0 6px;font-size:13.5px;color:#1F1A14;direction:rtl;text-align:right;"><b>إن لم تكن أنت من سجّل الدخول:</b></p>
      <ul dir="rtl" style="margin:0;padding-right:20px;padding-left:0;color:#5C4F3E;font-size:13px;direction:rtl;text-align:right;">
        <li style="margin-bottom:4px;text-align:right;">أبطِل جلسة الجهاز فورًا من صفحة «الأمان والجلسات».</li>
        <li style="margin-bottom:4px;text-align:right;">غيّر كلمة مرور حساب Google الخاص بك وفعّل التحقق بخطوتين.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td dir="rtl" align="right" style="padding:15px 24px;background:#FAF6EE;border-top:1px solid #E7DEC9;color:#6B5F4D;font-size:11.5px;line-height:1.85;direction:rtl;text-align:right;">
      رسالة أمنية آلية من منصة <a href="${siteUrl}" style="color:#A16A1F;text-decoration:none;font-weight:700;">كلام له لازمة</a> أُرسلت لحظة رصد الدخول حمايةً لحسابك.
    </td>
  </tr>
</table>
</div>
</body></html>`;
}

export async function captureLoginSecurity(input: {
  userId: string;
  email?: string | null;
  userAgent: string | null;
  ip: string | null;
  geoHeaders?: Headers | { get(name: string): string | null };
}): Promise<void> {
  try {
    const ua = parseUserAgent(input.userAgent, input.geoHeaders);
    const hash = deviceFingerprint(input.userId, input.userAgent);

    const recentCut = new Date(Date.now() - 5 * 60 * 1000);
    const duplicate = await prisma.loginLog.findFirst({
      where: { userId: input.userId, deviceHash: hash, createdAt: { gte: recentCut } },
      select: { id: true },
    });
    if (duplicate) return;

    const knownDevice = await prisma.userDevice.findUnique({
      where: { userId_deviceHash: { userId: input.userId, deviceHash: hash } },
      select: { id: true },
    });
    const isNewDevice = !knownDevice;

    const geo = isNewDevice ? await resolveGeo(input.ip, input.geoHeaders) : {};
    const locationLabel0 = [geo.city, geo.country].filter(Boolean).join("، ") || null;

    await prisma.userDevice.upsert({
      where: { userId_deviceHash: { userId: input.userId, deviceHash: hash } },
      create: {
        userId: input.userId,
        deviceHash: hash,
        browser: ua.browser,
        os: ua.os,
        deviceType: ua.deviceType,
        lastIp: input.ip,
        location: locationLabel0,
        lastActiveAt: new Date(),
      },
      update: {
        browser: ua.browser,
        os: ua.os,
        deviceType: ua.deviceType,
        lastIp: input.ip,
        lastActiveAt: new Date(),
      },
    });

    const row = await prisma.loginLog.create({
      data: {
        userId: input.userId,
        email: input.email ?? null,
        ip: input.ip,
        userAgent: input.userAgent?.slice(0, 400) ?? null,
        deviceType: ua.deviceType,
        browser: ua.browser,
        os: ua.os,
        city: geo.city ?? null,
        region: geo.region ?? null,
        country: geo.country ?? null,
        deviceHash: hash,
        isNewDevice,
      },
      select: { id: true, createdAt: true },
    });

    if (!isNewDevice) return;

    const deviceLabel = formatDeviceLabel(ua.deviceType, ua.browser, ua.os);
    const locationLabel = [geo.city, geo.region, geo.country].filter(Boolean).join("، ") || "غير معروف";
    const whenLabel = new Intl.DateTimeFormat("ar-EG", {
      dateStyle: "full",
      timeStyle: "short",
      timeZone: "Africa/Cairo",
    }).format(row.createdAt);
    const title = "إشعار أمان: تسجيل دخول جديد لحسابك";

    await logEvent({
      type: "SECURITY_NEW_DEVICE_LOGIN",
      actorType: "USER",
      actorId: input.userId,
      actorLabel: input.email ?? null,
      message: `دخول من جهاز جديد: ${deviceLabel} — ${locationLabel}`,
      meta: {
        deviceHash: hash,
        ip: input.ip ?? null,
        deviceType: ua.deviceType,
        browser: ua.browser,
        os: ua.os,
        model: ua.model,
        location: locationLabel,
      },
    }).catch(() => {});
    const message = `رصدنا دخولًا من جهاز جديد: ${deviceLabel}، موقع الشبكة التقريبي: ${locationLabel}، بتاريخ ${whenLabel}. إن لم تكن أنت، فأبطِل الجلسة من صفحة الأمان فورًا.`;

    const result = await dispatchNotification({
      userId: input.userId,
      type: "SECURITY_NEW_LOGIN",
      title,
      message,
      link: "/profile?tab=security",
      pushTag: "security-login",
      metadata: { device: deviceLabel, location: locationLabel, ip: input.ip ?? null, when: whenLabel },
      channels: "ALL",
      forceEmail: true,
      forceInApp: true,
      emailHtml: input.email ? securityEmailHtml({ deviceLabel, locationLabel, whenLabel }) : null,
    }).catch(() => ({ inApp: false, pushSent: false, emailSent: false, adminPushed: false }));

    const channels: string[] = [];
    if (result.emailSent) channels.push("email");
    if (result.pushSent) channels.push("push");
    if (result.inApp) channels.push("inapp");

    await prisma.loginLog
      .update({ where: { id: row.id }, data: { notified: true, channels: channels.join(",") } })
      .catch(() => {});
  } catch {
    /* الأمن يراقب ولا يعترض — أي عطل هنا صامت كليًا */
  }
}
