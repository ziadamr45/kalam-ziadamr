import type { MetadataRoute } from "next";
import { cookies, headers } from "next/headers";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

type Shortcut = NonNullable<MetadataRoute.Manifest["shortcuts"]>[number];

type ManifestWithLaunchHandler = MetadataRoute.Manifest & {
  launch_handler?: { client_mode?: string | string[] };
};

const STATIC_SHORTCUTS: Shortcut[] = [
  {
    name: "أحدث المقالات",
    short_name: "المقالات",
    description: "تصفح أحدث المقالات الفكرية المنشورة",
    url: "/#latest-articles",
    icons: [{ src: "/icons/shortcut-articles.png", sizes: "96x96", type: "image/png" }],
  },
  {
    name: "قراءاتي المحفوظة",
    short_name: "المحفوظات",
    description: "الوصول السريع إلى مكتبتك وقراءاتك المحفوظة",
    url: "/saved",
    icons: [{ src: "/icons/shortcut-saved.png", sizes: "96x96", type: "image/png" }],
  },
  {
    name: "البحث الفكري",
    short_name: "بحث",
    description: "ابحث في المقالات والأفكار",
    url: "/search",
    icons: [{ src: "/icons/shortcut-search.png", sizes: "96x96", type: "image/png" }],
  },
];

/* ============================ شاشات التثبيت ============================ */
/* صور المعاينة في نافذة التثبيت (Rich Install UI) — ملتقطة من المنصة الحقيقية
   في الوضعين الساطع والداكن:
   - التليفون: 1170×2532 من حالة الزائر (التقاط 3× حاد).
   - التابلت: 820×1180 والكمبيوتر: 1920×1080 من حالة عضو مسجَّل (الأفاتار في
     الهيدر بدل زر الدخول) — الالتقاط بدقة 1× لأن أداة المتصفح لا تتيح
     deviceScaleFactor.
   كروم يفرض شرطين: كل صور form_factor الواحد بنفس نسبة الأبعاد، وصور narrow
   للجوال و wide لسطح المكتب. لذلك يختار الخادم طقم الصور حسب نوع الجهاز من
   User-Agent، ويختار الوضع من كوكي kalam_theme نفسه الذي تختار به الأيقونات. */

type DeviceClass = "phone" | "tablet" | "desktop";

/* صفحات الشاشات. الصفحات التي تحتاج حسابًا (ملفي، مكتبتي) تُلتقط من حالة عضو
   مسجَّل، فلا تُضاف لطقم التليفون الذي يُلتقط من حالة الزائر. */
const SCREEN_PAGES = [
  { key: "home", label: "الواجهة الرئيسية — شعار المنصة وأحدث المقالات والأقسام" },
  { key: "article", label: "صفحة المقال — تشكيل حرفي متقن ومشغل تلاوة صوتي متزامن" },
  { key: "discuss", label: "المحاور الفكري — ناقش أفكار المقال في حوار فكري رصين", signedInOnly: true },
  { key: "section", label: "صفحة القسم — مقالات مرتبة من الأحدث" },
  { key: "search", label: "البحث الفكري — نتائج فورية مع تظليل الكلمة" },
  { key: "library", label: "مكتبتي — قراءاتك المحفوظة متزامنة عبر أجهزتك", signedInOnly: true },
  { key: "profile", label: "ملفي — حسابك وإنجازاتك في رحلتك الفكرية", signedInOnly: true },
  { key: "about", label: "عن المنصة — الفكرة والمنهج" },
] as const;

const SCREEN_SETS: Record<DeviceClass, { prefix: string; sizes: string; formFactor: "narrow" | "wide" }> = {
  phone: { prefix: "phone", sizes: "1170x2532", formFactor: "narrow" },
  tablet: { prefix: "acct-tablet", sizes: "820x1180", formFactor: "narrow" },
  desktop: { prefix: "acct-desktop", sizes: "1920x1080", formFactor: "wide" },
};

const SCREEN_VERSION = 5; /* v5: + ملفي والمحاور الفكري ومكتبتي في طقم التابلت والكمبيوتر */

function deviceFromUserAgent(ua: string): DeviceClass {
  const s = ua.toLowerCase();
  if (!s) return "desktop";
  if (/ipad|tablet|playbook|silk/.test(s)) return "tablet";
  if (s.includes("android") && !s.includes("mobile")) return "tablet";
  if (s.includes("macintosh") && s.includes("mobile")) return "tablet";
  if (/mobi|iphone|ipod|android|windows phone/.test(s)) return "phone";
  return "desktop";
}

function buildScreenshots(device: DeviceClass, mode: "light" | "dark"): MetadataRoute.Manifest["screenshots"] {
  const set = SCREEN_SETS[device];
  const pages = SCREEN_PAGES.filter((page) => device !== "phone" || !("signedInOnly" in page));
  return pages.map((page) => ({
    src: `/screenshots/${set.prefix}-${mode}-${page.key}.png?v=${SCREEN_VERSION}`,
    sizes: set.sizes,
    type: "image/png",
    form_factor: set.formFactor,
    label: mode === "dark" ? `${page.label} — الوضع الداكن` : page.label,
  }));
}

export default async function manifest(): Promise<MetadataRoute.Manifest> {
  let light = true;
  try {
    light = (await cookies()).get("kalam_theme")?.value !== "dark";
  } catch {}

  let device: DeviceClass = "desktop";
  try {
    device = deviceFromUserAgent((await headers()).get("user-agent") ?? "");
  } catch {}

  const icons: MetadataRoute.Manifest["icons"] = light
    ? [
        { src: "/icons/icon-light-192.png?v=6", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/icons/icon-light-512.png?v=6", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "/icons/icon-light-maskable-512.png?v=6", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ]
    : [
        { src: "/icons/icon-192.png?v=6", sizes: "192x192", type: "image/png", purpose: "any" },
        { src: "/icons/icon-512.png?v=6", sizes: "512x512", type: "image/png", purpose: "any" },
        { src: "/icons/maskable-512.png?v=6", sizes: "512x512", type: "image/png", purpose: "maskable" },
      ];

  const shortcuts: Shortcut[] = [...STATIC_SHORTCUTS];
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (userId) {
      const rows = await prisma.readingProgress.findMany({
        where: { userId, article: { status: "PUBLISHED" } },
        orderBy: { updatedAt: "desc" },
        take: 1,
        select: { article: { select: { title: true } } },
      });
      if (rows[0]) {
        const title = rows[0].article.title.trim().slice(0, 32);
        shortcuts.unshift({
          name: title.length >= 32 ? `متابعة القراءة: ${title}…` : `متابعة القراءة: ${title}`,
          short_name: "متابعة",
          description: "افتح آخر موضع قراءة لك فورًا — أينما توقفت",
          url: "/continue",
          icons: [{ src: "/icons/shortcut-continue.png", sizes: "96x96", type: "image/png" }],
        });
      }
    }
  } catch {}

  const manifest: ManifestWithLaunchHandler = {
    name: "كلام له لازمة | منصة فكرية واعية",
    short_name: "كلام له لازمة",
    description:
      "منصة فكرية نقية: بلا ضجيج، بلا إعلانات، بلا حشو. مقالات مقروءة ومسموعة، ومحاورة فكرية هادفة لصناعة أثر حقيقي.",
    id: "/",
    start_url: "/",
    display: "standalone",
    dir: "rtl",
    lang: "ar",
    orientation: "portrait",
    background_color: light ? "#FDFBF7" : "#141311",
    theme_color: light ? "#F8F4EC" : "#1C1B19",
    categories: ["news", "education", "lifestyle"],
    launch_handler: { client_mode: "navigate-existing" },
    shortcuts,
    icons,
    screenshots: buildScreenshots(device, light ? "light" : "dark"),
  };
  return manifest;
}