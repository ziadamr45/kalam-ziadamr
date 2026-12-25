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
  /** هل تدور حلقة اللمعان المعدنية حول الإطار؟ */
  shimmerRing?: boolean;
  /** لون الهالة المضيئة خلف الإطار */
  auraColor?: string;
  badgeKind?: AvatarFrameBadgeKind;
  badgeBg?: string;
  badgeFg?: string;
  badgeRim?: string;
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
    ringBackground: "linear-gradient(135deg, #f3e8d2 0%, #b8986b 52%, #7a6042 100%)",
    ringGlow: "0 0 0 1.5px rgba(184,152,107,0.28), 0 4px 12px -4px rgba(122,96,66,0.34)",
    auraColor: "rgba(184, 152, 107, 0.28)",
  },
  {
    id: "ink-calm",
    name: "مدادك الرصين",
    unlockHint: "يُفتح عند ٥٠ نقطة (محاور واعد)",
    minScore: 50,
    ringBackground: "linear-gradient(135deg, #f7df9f 0%, #c08a2d 48%, #6e4212 100%)",
    ringGlow: "0 0 0 1.5px rgba(192,138,45,0.32), 0 5px 15px -4px rgba(132,83,27,0.42)",
    auraColor: "rgba(192, 138, 45, 0.34)",
  },
  {
    id: "emerald-leaf",
    name: "غصن أثرك",
    unlockHint: "يُفتح عند ١٥٠ نقطة (عقل رصين)",
    minScore: 150,
    ringBackground: "linear-gradient(135deg, #b5e8c3 0%, #2f7a4b 48%, #164428 100%)",
    ringGlow: "0 0 0 1.5px rgba(47,122,75,0.34), 0 5px 16px -4px rgba(22,68,40,0.46)",
    auraColor: "rgba(47, 122, 75, 0.38)",
  },
  {
    id: "hibr-asala",
    name: "حبر أصالتك",
    unlockHint: "يُفتح عند ٢٥٠ نقطة أثر",
    minScore: 250,
    ringBackground: "conic-gradient(from 0deg, #f3ce72, #1c1917, #c99432, #2b2420, #f3ce72)",
    ringGlow: "0 0 0 1.5px rgba(201,148,50,0.42), 0 6px 18px -4px rgba(20,17,16,0.54)",
    shimmerRing: true,
    auraColor: "rgba(217, 164, 65, 0.42)",
    badgeKind: "nib",
    badgeBg: "#1C1917",
    badgeFg: "#F3CE72",
    badgeRim: "#D9A441",
  },
  {
    id: "kalam-gold",
    name: "منارة فكرك",
    unlockHint: "يُفتح عند ٣٥٠ نقطة (أهل الكلمة)",
    minScore: 350,
    ringBackground: "conic-gradient(from 0deg, #fff6cc, #eab949, #a86c14, #fce49c, #d99b26, #fff6cc)",
    ringGlow: "0 0 0 2px rgba(234,185,73,0.44), 0 7px 22px -4px rgba(184,125,30,0.58)",
    shimmerRing: true,
    auraColor: "rgba(234, 185, 73, 0.52)",
    badgeKind: "diamond",
    badgeBg: "#A16A1F",
    badgeFg: "#FFFDF5",
    badgeRim: "#FCE49C",
  },
  {
    id: "kalam-lazma",
    name: "كلمتك لها لازمة",
    unlockHint: "يُفتح عند ٥٠٠ نقطة أثر (تاج النقاط)",
    minScore: 500,
    ringBackground: "conic-gradient(from 45deg, #fff2cc, #d9a441, #5a340e, #f2d282, #84531b, #fff2cc)",
    ringGlow: "0 0 0 2px rgba(217,164,65,0.48), 0 8px 24px -4px rgba(132,83,27,0.62)",
    shimmerRing: true,
    auraColor: "rgba(217, 164, 65, 0.58)",
    badgeKind: "kaf",
    badgeBg: "#84531B",
    badgeFg: "#FFF9EE",
    badgeRim: "#F5D061",
  },
  {
    id: "royal-seal",
    name: "ختم ثقتك",
    unlockHint: "لحاملي التوثيق الرسمي أو VIP أو ٧٠٠+ نقطة",
    requiresPrivilegeOrScore: 700,
    ringBackground: "conic-gradient(from 0deg, #f3e8ff, #7c3aed, #f0c869, #4c1d95, #d9a441, #7c3aed, #f3e8ff)",
    ringGlow: "0 0 0 2px rgba(124,58,237,0.38), 0 8px 26px -4px rgba(91,33,182,0.58)",
    shimmerRing: true,
    auraColor: "rgba(139, 92, 246, 0.54)",
    badgeKind: "seal",
    badgeBg: "#5B21B6",
    badgeFg: "#FEF3C7",
    badgeRim: "#F0C869",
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
