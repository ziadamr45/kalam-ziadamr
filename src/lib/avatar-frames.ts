/**
 * ============================================================
 * منظومة إطارات الصورة الشخصية — بهوية وروح «كلام له لازمة»
 * ============================================================
 * تُفتح الإطارات تلقائيًا بالإنجازات والرتب الفكرية أو التوثيق،
 * دون المساس برصيد الأثر (impactScore) نهائيًا.
 * السلّم التصاعدي:
 * سطرك الأول (٢٥) ← مدادك الرصين (٥٠) ← غصن أثرك (١٥٠) ← حبر أصالتك (٢٥٠)
 * ← منارة فكرك (٣٥٠) ← كلمتك لها لازمة (٥٠٠) ← ختم ثقتك (توثيق / VIP / ٧٠٠+)
 */

export type AvatarFrameId =
  | "none"
  | "satr-bidaya"
  | "ink-calm"
  | "emerald-leaf"
  | "hibr-asala"
  | "kalam-gold"
  | "kalam-lazma"
  | "royal-seal";

export type AvatarFrameBadgeKind = "kaf" | "diamond" | "nib" | "seal";

export type AvatarFrameMeta = {
  id: AvatarFrameId;
  name: string;
  unlockHint: string;
  minScore?: number;
  requiresPrivilegeOrScore?: number;
  ringBackground: string;
  ringGlow?: string;
  /** رابط صورة الإطار المجسّم الشفاف (WebP على Cloudinary) */
  imageUrl?: string;
  /** نسبة اتساع الإطار المجسّم حول الدائرة ليتطابق القطر الداخلي بدقة مع الصورة */
  overlayScale?: number;
  /** مستوى الحركة الفخمة للإطار (gentle للإطارات الأساسية، luxury لإطارات النخبة) */
  motionTier?: "gentle" | "luxury";
  /** لون الهالة المضيئة خلف الإطار */
  auraColor?: string;
  badgeKind?: AvatarFrameBadgeKind;
  badgeBg?: string;
  badgeFg?: string;
};

export const AVATAR_FRAMES: AvatarFrameMeta[] = [
  {
    id: "none",
    name: "بلا إطار",
    unlockHint: "متاح لك منذ التسجيل",
    minScore: 0,
    ringBackground: "var(--border)",
  },
  {
    id: "satr-bidaya",
    name: "سطرك الأول",
    unlockHint: "يُفتح عند ٢٥ نقطة أثر",
    minScore: 25,
    ringBackground: "linear-gradient(135deg, #ebe3d5 0%, #b4a48e 52%, #746756 100%)",
    ringGlow: "0 0 0 1.5px rgba(155,142,123,0.22), 0 4px 12px -4px rgba(111,101,86,0.32)",
    imageUrl:
      "https://res.cloudinary.com/e2umhdt0/image/upload/f_auto,q_auto/v1798217080/kalam/frames/satr-bidaya.webp",
    overlayScale: 1.66,
    motionTier: "gentle",
    auraColor: "rgba(180, 164, 142, 0.38)",
  },
  {
    id: "ink-calm",
    name: "مدادك الرصين",
    unlockHint: "يُفتح عند ٥٠ نقطة (محاور واعد)",
    minScore: 50,
    ringBackground: "linear-gradient(135deg, #f3d89c 0%, #c08a2d 48%, #6e4212 100%)",
    ringGlow: "0 0 0 1.5px rgba(192,138,45,0.28), 0 5px 15px -4px rgba(132,83,27,0.42)",
    imageUrl:
      "https://res.cloudinary.com/e2umhdt0/image/upload/f_auto,q_auto/v1798217304/kalam/frames/ink-calm.webp",
    overlayScale: 1.72,
    motionTier: "gentle",
    auraColor: "rgba(192, 138, 45, 0.44)",
  },
  {
    id: "emerald-leaf",
    name: "غصن أثرك",
    unlockHint: "يُفتح عند ١٥٠ نقطة (عقل رصين)",
    minScore: 150,
    ringBackground: "linear-gradient(135deg, #a7e0b6 0%, #2f7a4b 50%, #164428 100%)",
    ringGlow: "0 0 0 1.5px rgba(47,122,75,0.3), 0 5px 16px -4px rgba(22,68,40,0.45)",
    imageUrl:
      "https://res.cloudinary.com/e2umhdt0/image/upload/f_auto,q_auto/v1798217304/kalam/frames/emerald-leaf.webp",
    overlayScale: 1.66,
    motionTier: "gentle",
    auraColor: "rgba(47, 122, 75, 0.45)",
  },
  {
    id: "hibr-asala",
    name: "حبر أصالتك",
    unlockHint: "يُفتح عند ٢٥٠ نقطة أثر",
    minScore: 250,
    ringBackground: "linear-gradient(135deg, #e2b857 0%, #2c2521 48%, #141110 82%, #c99432 100%)",
    ringGlow: "0 0 0 1.5px rgba(201,148,50,0.38), 0 6px 18px -4px rgba(20,17,16,0.52)",
    imageUrl:
      "https://res.cloudinary.com/e2umhdt0/image/upload/f_auto,q_auto/v1798217306/kalam/frames/hibr-asala.webp",
    overlayScale: 1.66,
    motionTier: "luxury",
    auraColor: "rgba(226, 184, 87, 0.52)",
    badgeKind: "nib",
    badgeBg: "#1C1917",
    badgeFg: "#F0C869",
  },
  {
    id: "kalam-gold",
    name: "منارة فكرك",
    unlockHint: "يُفتح عند ٣٥٠ نقطة (أهل الكلمة)",
    minScore: 350,
    ringBackground: "conic-gradient(from 0deg, #fff6cc, #eab949, #a86c14, #fce49c, #d99b26, #fff6cc)",
    ringGlow: "0 0 0 2px rgba(234,185,73,0.42), 0 7px 22px -4px rgba(184,125,30,0.58)",
    imageUrl:
      "https://res.cloudinary.com/e2umhdt0/image/upload/f_auto,q_auto/v1798217554/kalam/frames/kalam-gold.webp",
    overlayScale: 1.66,
    motionTier: "luxury",
    auraColor: "rgba(234, 185, 73, 0.58)",
    badgeKind: "diamond",
    badgeBg: "#B87D1E",
    badgeFg: "#FFFDF5",
  },
  {
    id: "kalam-lazma",
    name: "كلمتك لها لازمة",
    unlockHint: "يُفتح عند ٥٠٠ نقطة أثر (تاج النقاط)",
    minScore: 500,
    ringBackground: "conic-gradient(from 45deg, #f8e9c2, #c48929, #4a2a0b, #e8c373, #84531b, #f8e9c2)",
    ringGlow: "0 0 0 2px rgba(196,137,41,0.42), 0 7px 24px -4px rgba(132,83,27,0.56)",
    imageUrl:
      "https://res.cloudinary.com/e2umhdt0/image/upload/f_auto,q_auto/v1798217554/kalam/frames/kalam-lazma.webp",
    overlayScale: 1.78,
    motionTier: "luxury",
    auraColor: "rgba(212, 155, 53, 0.6)",
    badgeKind: "kaf",
    badgeBg: "#84531B",
    badgeFg: "#FFF9EE",
  },
  {
    id: "royal-seal",
    name: "ختم ثقتك",
    unlockHint: "لحاملي التوثيق الرسمي أو VIP أو ٧٠٠+ نقطة",
    requiresPrivilegeOrScore: 700,
    ringBackground: "conic-gradient(from 0deg, #e9d5ff, #7c3aed, #d9a441, #4c1d95, #f5d061, #7c3aed, #e9d5ff)",
    ringGlow: "0 0 0 2px rgba(124,58,237,0.34), 0 7px 26px -4px rgba(91,33,182,0.55)",
    imageUrl:
      "https://res.cloudinary.com/e2umhdt0/image/upload/f_auto,q_auto/v1798217554/kalam/frames/royal-seal.webp",
    overlayScale: 1.78,
    motionTier: "luxury",
    auraColor: "rgba(139, 92, 246, 0.62)",
    badgeKind: "seal",
    badgeBg: "#5B21B6",
    badgeFg: "#FEF3C7",
  },
];

export function getAvatarFrameMeta(id: string | null | undefined): AvatarFrameMeta {
  return AVATAR_FRAMES.find((f) => f.id === id) ?? AVATAR_FRAMES[0];
}

export function isFrameUnlocked(
  frameId: string | null | undefined,
  user: { impactScore: number; isVerified?: boolean; isVip?: boolean },
): boolean {
  const frame = AVATAR_FRAMES.find((f) => f.id === frameId);
  if (!frame) return false;
  if (frame.id === "none") return true;
  if (typeof frame.requiresPrivilegeOrScore === "number") {
    return Boolean(user.isVerified || user.isVip || user.impactScore >= frame.requiresPrivilegeOrScore);
  }
  return user.impactScore >= (frame.minScore ?? 0);
}
