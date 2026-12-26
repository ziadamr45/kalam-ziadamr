import type {
  Article,
  Prisma,
  Section,
} from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { RETIRED_SECTION_SLUGS } from "@/lib/sections";
import { cache } from "react";
import { unstable_cache } from "next/cache";

export type ArticleWithSection = Article & { section: Section | null };

export type ArticleCardSection = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  color: string | null;
  icon: string | null;
};

export type ArticleCardRecord = {
  id: string;
  slug: string;
  shortCode: string | null;
  title: string;
  summary: string;
  coverImage: string | null;
  readingTimeSec: number;
  publishedAt: Date | null;
  updatedAt: Date;
  sectionId: string | null;
  views: number;
  completedReads: number;
  section: ArticleCardSection | null;
};

export type PersonalizedArticle = ArticleCardRecord & { reason: string };

const ARTICLE_CARD_SELECT = {
  id: true,
  slug: true,
  shortCode: true,
  title: true,
  summary: true,
  coverImage: true,
  readingTimeSec: true,
  publishedAt: true,
  updatedAt: true,
  sectionId: true,
  views: true,
  completedReads: true,
  section: {
    select: {
      id: true,
      slug: true,
      name: true,
      description: true,
      color: true,
      icon: true,
    },
  },
} satisfies Prisma.ArticleSelect;

function getPublishedWhere(): Prisma.ArticleWhereInput {
  const now = new Date();
  return {
    OR: [
      { status: "PUBLISHED", publishedAt: { lte: now } },
      { status: "SCHEDULED", scheduledAt: { lte: now } },
    ],
  };
}

function hydrateCardDates(rows: ArticleCardRecord[]): ArticleCardRecord[] {
  return rows.map((r) => ({
    ...r,
    publishedAt: r.publishedAt ? new Date(r.publishedAt) : null,
    updatedAt: new Date(r.updatedAt),
  }));
}

async function withDbRetry<T>(fn: () => Promise<T>, attempts = 3): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= attempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (attempt < attempts) {
        await new Promise((r) => setTimeout(r, 250 * 2 ** (attempt - 1)));
      }
    }
  }
  console.error("[kalam:db-retry] استنفد الاستعلام محاولاته الثلاث", lastErr);
  throw lastErr;
}

const getCachedLatestArticles = unstable_cache(
  async (limit: number): Promise<ArticleCardRecord[]> =>
    withDbRetry(() =>
      prisma.article.findMany({
        where: getPublishedWhere(),
        orderBy: { publishedAt: "desc" },
        take: limit,
        select: ARTICLE_CARD_SELECT,
      }),
    ),
  ["latest-articles-v3"],
  { revalidate: 120, tags: ["articles"] },
);

export async function getLatestArticles(limit = 9): Promise<ArticleCardRecord[]> {
  const rows = await getCachedLatestArticles(limit);
  return hydrateCardDates(rows);
}

const getCachedArticlesBySection = unstable_cache(
  async (sectionSlug: string, limit: number): Promise<ArticleCardRecord[]> =>
    withDbRetry(() =>
      prisma.article.findMany({
        where: { ...getPublishedWhere(), section: { slug: sectionSlug } },
        orderBy: { publishedAt: "desc" },
        take: limit,
        select: ARTICLE_CARD_SELECT,
      }),
    ),
  ["section-articles-v3"],
  { revalidate: 120, tags: ["articles", "sections"] },
);

export async function getArticlesBySection(
  sectionSlug: string,
  limit = 30,
): Promise<ArticleCardRecord[]> {
  const rows = await getCachedArticlesBySection(sectionSlug, limit);
  return hydrateCardDates(rows);
}

export function safeDecodeSlug(raw: string): string {
  if (!raw) return raw;
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}

export const getArticleBySlug = cache(async (
  slug: string,
): Promise<ArticleWithSection | null> => {
  if (!slug) return null;
  const decoded = safeDecodeSlug(slug);
  return withDbRetry(() =>
    prisma.article.findFirst({
      where: {
        AND: [
          { OR: [{ slug: decoded }, { slug }] },
          {
            OR: [
              { status: "PUBLISHED" },
              { status: "SCHEDULED", scheduledAt: { lte: new Date() } },
            ],
          },
        ],
      },
      include: { section: true },
    }),
  );
});

/**
 * المسار القصير /a/<code> — رمز ASCII قصير يدل على مقال منشور.
 * يعيد المقال كاملًا (مع القسم) أو null إن لم يوجد رمز مطابق لمقال منشور.
 * المسار /article/<slug> يبقى شغالًا كما هو.
 */
export const getArticleByShortCode = cache(async (
  code: string,
): Promise<ArticleWithSection | null> => {
  const normalized = (code ?? "").trim().toLowerCase();
  if (!normalized) return null;
  return withDbRetry(() =>
    prisma.article.findFirst({
      where: { shortCode: normalized, ...getPublishedWhere() },
      include: { section: true },
    }),
  );
});

/** Routing must distinguish a database failure from a missing/retired section. */
export const getRoutingSections = cache(async () =>
  withDbRetry(() => prisma.section.findMany({
    where: { active: true, slug: { notIn: [...RETIRED_SECTION_SLUGS] } },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  })),
);

export async function getPublishedSlugs(): Promise<{ slug: string }[]> {
  try {
    return await withDbRetry(() =>
      prisma.article.findMany({
        where: getPublishedWhere(),
        select: { slug: true },
      }),
    );
  } catch {
    return [];
  }
}

const getCachedActiveSections = unstable_cache(
  async () =>
    withDbRetry(() =>
      prisma.section.findMany({
        where: { active: true, slug: { notIn: [...RETIRED_SECTION_SLUGS] } },
        orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
        include: {
          _count: {
            select: {
              articles: {
                where: { status: "PUBLISHED" },
              },
            },
          },
        },
      }),
    ),
  ["active-sections-v2"],
  { revalidate: 120, tags: ["sections", "articles"] },
);

export async function getActiveSections() {
  try {
    const sections = await getCachedActiveSections();
    if (sections.length > 0) return sections;
  } catch {}
  return null;
}

const getCachedRelatedArticles = unstable_cache(
  async (
    articleId: string,
    sectionId: string | null,
    limit: number,
  ): Promise<ArticleCardRecord[]> => {
    const wherePublished = getPublishedWhere();
    const sameSection = await withDbRetry(() =>
      prisma.article.findMany({
        where: {
          ...wherePublished,
          id: { not: articleId },
          ...(sectionId ? { sectionId } : {}),
        },
        orderBy: { publishedAt: "desc" },
        take: limit,
        select: ARTICLE_CARD_SELECT,
      }),
    );

    if (sameSection.length >= limit || !sectionId) {
      return sameSection;
    }

    const excludeIds = [articleId, ...sameSection.map((a) => a.id)];
    const fallback = await withDbRetry(() =>
      prisma.article.findMany({
        where: {
          ...wherePublished,
          id: { notIn: excludeIds },
        },
        orderBy: { publishedAt: "desc" },
        take: limit - sameSection.length,
        select: ARTICLE_CARD_SELECT,
      }),
    );

    return [...sameSection, ...fallback];
  },
  ["related-articles-v3"],
  { revalidate: 300, tags: ["articles"] },
);

export async function getRelatedArticles(
  articleId: string,
  sectionId: string | null,
  limit = 3,
): Promise<ArticleCardRecord[]> {
  const rows = await getCachedRelatedArticles(articleId, sectionId, limit);
  return hydrateCardDates(rows);
}

/** مختارات مخصصة لحساب القارئ: تعرض مقالًا أو مقالين بحد أقصى (وليس كل المنصة) مع سبب الاختيار */
export async function getPersonalizedArticles(
  userId: string,
): Promise<PersonalizedArticle[]> {
  try {
    const wherePublished = getPublishedWhere();
    const [totalPublished, saved, interactions, progresses] = await Promise.all([
      prisma.article.count({ where: wherePublished }),
      prisma.savedArticle.findMany({
        where: { userId },
        take: 10,
        orderBy: { createdAt: "desc" },
        select: { article: { select: { sectionId: true } } },
      }),
      prisma.interaction.findMany({
        where: { userId, value: 1 },
        take: 10,
        orderBy: { updatedAt: "desc" },
        select: { article: { select: { sectionId: true } } },
      }),
      prisma.readingProgress.findMany({
        where: { userId },
        take: 10,
        orderBy: { updatedAt: "desc" },
        select: { articleId: true, progress: true, article: { select: { sectionId: true } } },
      }),
    ]);

    if (totalPublished === 0) return [];
    const pickLimit = totalPublished <= 4 ? 1 : 2;
    const completedIds = progresses.filter((p) => p.progress >= 90).map((p) => p.articleId);
    const inProgressIds = progresses.filter((p) => p.progress > 5 && p.progress < 90).map((p) => p.articleId);
    const preferredSectionIds = Array.from(
      new Set(
        [
          ...saved.map((s) => s.article.sectionId),
          ...interactions.map((i) => i.article.sectionId),
          ...progresses.map((p) => p.article.sectionId),
        ].filter((id): id is string => Boolean(id)),
      ),
    );

    if (inProgressIds.length > 0) {
      const resumeRows = await prisma.article.findMany({
        where: { ...wherePublished, id: { in: inProgressIds } },
        orderBy: { updatedAt: "desc" },
        take: pickLimit,
        select: ARTICLE_CARD_SELECT,
      });
      if (resumeRows.length > 0) {
        return resumeRows.map((a) => ({ ...a, reason: "بدأت قراءته ولم تُتمه بعد" }));
      }
    }

    if (preferredSectionIds.length > 0) {
      const unreadMatched = await prisma.article.findMany({
        where: {
          ...wherePublished,
          sectionId: { in: preferredSectionIds },
          ...(completedIds.length > 0 ? { id: { notIn: completedIds } } : {}),
        },
        orderBy: [{ views: "desc" }, { publishedAt: "desc" }],
        take: pickLimit,
        select: ARTICLE_CARD_SELECT,
      });
      if (unreadMatched.length > 0) {
        return unreadMatched.map((a) => ({
          ...a,
          reason: a.section ? `من قسم «${a.section.name}» الذي يهمك` : "مقترح بحسب اهتماماتك",
        }));
      }
    }

    const unreadGeneral = await prisma.article.findMany({
      where: {
        ...wherePublished,
        ...(completedIds.length > 0 ? { id: { notIn: completedIds } } : {}),
      },
      orderBy: [{ views: "desc" }, { publishedAt: "desc" }],
      take: pickLimit,
      select: ARTICLE_CARD_SELECT,
    });
    if (unreadGeneral.length > 0) {
      return unreadGeneral.map((a) => ({ ...a, reason: "الأكثر تفاعلًا ولم تقرأه بعد" }));
    }

    const topFallback = await prisma.article.findMany({
      where: {
        ...wherePublished,
        ...(preferredSectionIds.length > 0 ? { sectionId: { in: preferredSectionIds } } : {}),
      },
      orderBy: [{ views: "desc" }, { completedReads: "desc" }],
      take: pickLimit,
      select: ARTICLE_CARD_SELECT,
    });
    return topFallback.map((a) => ({
      ...a,
      reason: "الأكثر تفاعلًا من اهتماماتك",
    }));
  } catch {
    return [];
  }
}

export async function getApprovedComments(articleId: string) {
  return withDbRetry(() =>
    prisma.comment.findMany({
      where: { articleId, status: "APPROVED" },
      orderBy: [
        { isInspiring: "desc" },
        { selfPinnedAt: { sort: "desc", nulls: "last" } },
        { user: { isVerified: "desc" } },
        { createdAt: "desc" },
      ],
      take: 100,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            image: true,
            customName: true,
            customImage: true,
            avatarFrame: true,
            bio: true,
            impactScore: true,
            intellectualRank: true,
            isVerified: true,
            verificationType: true,
            verificationLabel: true,
            verifiedAt: true,
            isVip: true,
            vipBadgeTitle: true,
            vipBadgeColor: true,
            vipPrivileges: true,
            extendedBio: true,
            verifiedSocialLinks: true,
          },
        },
      },
    }),
  );
}

const getCachedCommentVoteStats = unstable_cache(
  async (articleId: string): Promise<Record<string, { likes: number; dislikes: number }>> => {
    const comments = await withDbRetry(() =>
      prisma.comment.findMany({
        where: { articleId, status: "APPROVED" },
        select: { id: true },
      }),
    );
    const ids = comments.map((c) => c.id);
    if (!ids.length) return {};
    const grouped = await withDbRetry(() =>
      prisma.commentVote.groupBy({
        by: ["commentId", "value"],
        where: { commentId: { in: ids } },
        _count: { value: true },
      }),
    );
    const stats: Record<string, { likes: number; dislikes: number }> = {};
    for (const g of grouped) {
      const row = (stats[g.commentId] ??= { likes: 0, dislikes: 0 });
      if (g.value === "LIKE") row.likes = g._count.value;
      else row.dislikes = g._count.value;
    }
    return stats;
  },
  ["comment-vote-stats-v1"],
  { revalidate: 60, tags: ["articles", "comments"] },
);

export async function getCommentVoteStats(articleId: string) {
  return getCachedCommentVoteStats(articleId);
}

const getCachedInteractionCounts = unstable_cache(
  async (articleId: string): Promise<{ likes: number; dislikes: number }> => {
    const grouped = await withDbRetry(() =>
      prisma.interaction.groupBy({
        by: ["value"],
        where: { articleId },
        _count: { value: true },
      }),
    );
    const likes = grouped.find((g) => g.value === 1)?._count.value ?? 0;
    const dislikes = grouped.find((g) => g.value === -1)?._count.value ?? 0;
    return { likes, dislikes };
  },
  ["interaction-counts-v1"],
  { revalidate: 60, tags: ["articles"] },
);

export async function getInteractionCounts(articleId: string) {
  return getCachedInteractionCounts(articleId);
}

export async function getMyVote(
  articleId: string,
  opts: { userId?: string | null; visitorFp?: string | null },
): Promise<number | null> {
  try {
    const where: Prisma.InteractionWhereInput = { articleId };
    if (opts.userId) where.userId = opts.userId;
    else if (opts.visitorFp) where.visitorFp = opts.visitorFp;
    else return null;
    const row = await withDbRetry(() =>
      prisma.interaction.findFirst({ where }),
    );
    return row?.value ?? null;
  } catch {
    return null;
  }
}

/** روابط المقالات المنشورة لخريطة الموقع — القصير إن وُجد كود، بلا تحميل المتن */
export async function getPublishedArticleLinks(): Promise<
  { slug: string; shortCode: string | null; updatedAt: Date }[]
> {
  try {
    return await withDbRetry(() =>
      prisma.article.findMany({
        where: getPublishedWhere(),
        select: { slug: true, shortCode: true, updatedAt: true },
      }),
    );
  } catch {
    return [];
  }
}

export async function getSectionSlugs(): Promise<string[]> {
  try {
    const sections = await withDbRetry(() =>
      prisma.section.findMany({
        where: { active: true, slug: { notIn: [...RETIRED_SECTION_SLUGS] } },
        select: { slug: true },
      }),
    );
    return sections.map((s) => s.slug);
  } catch {
    return [];
  }
}
