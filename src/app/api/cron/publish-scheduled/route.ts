import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { dispatchBroadcast, dispatchNotification } from "@/lib/notifications/dispatcher";
import { secretMatches } from "@/lib/secure-compare";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * 1) الملخص الأسبوعي الهادئ (الجمعة): يجمع مقالات الأسبوع غير المقروءة لكل قارئ مفعّل للخيار.
 * 2) تذكير لطيف لإكمال القراءة: لمقال محفوظ أو نصف مقروء (20%–85%) متوقف منذ 3 إلى 7 أيام.
 */
async function runCalmReaderNudges(): Promise<{ weeklyDigestSent: number; readingRemindersSent: number }> {
  let weeklyDigestSent = 0;
  let readingRemindersSent = 0;

  try {
    const now = new Date();
    const cairoDayStr = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "Africa/Cairo" }).format(now);
    const isFriday = cairoDayStr === "Fri";

    const sevenDaysAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    const threeDaysAgo = new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000);
    const sixDaysAgo = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);

    const users = await prisma.user.findMany({
      where: { banned: false },
      select: { id: true, notificationPrefs: true },
      take: 500,
    });

    /* --- أولًا: الملخص الأسبوعي الهادئ يوم الجمعة --- */
    if (isFriday) {
      const recentArticles = await prisma.article.findMany({
        where: { status: "PUBLISHED", publishedAt: { gte: sevenDaysAgo } },
        orderBy: { publishedAt: "desc" },
        select: { id: true, slug: true, shortCode: true, title: true },
        take: 4,
      });

      if (recentArticles.length > 0) {
        const recentIds = recentArticles.map((a) => a.id);
        const [completedReads, recentDigests] = await Promise.all([
          prisma.readingProgress.findMany({
            where: { articleId: { in: recentIds }, progress: { gte: 85 } },
            select: { userId: true, articleId: true },
          }),
          prisma.notification.findMany({
            where: {
              type: "BROADCAST",
              title: { startsWith: "ملخص الأسبوع الهادئ" },
              createdAt: { gte: sixDaysAgo },
            },
            select: { userId: true },
          }),
        ]);

        const alreadyDigested = new Set(recentDigests.map((n) => n.userId));
        const readByUser = new Map<string, Set<string>>();
        for (const r of completedReads) {
          const s = readByUser.get(r.userId) ?? new Set<string>();
          s.add(r.articleId);
          readByUser.set(r.userId, s);
        }

        for (const u of users) {
          if (alreadyDigested.has(u.id)) continue;
          const prefs = (u.notificationPrefs ?? null) as { weeklyDigest?: boolean } | null;
          if (prefs?.weeklyDigest === false) continue;

          const readSet = readByUser.get(u.id);
          const unread = recentArticles.filter((a) => !readSet?.has(a.id));
          if (unread.length === 0) continue;

          const titles = unread.slice(0, 2).map((a) => `«${a.title}»`).join(" و");
          const singleLink = unread[0].shortCode ? `/a/${unread[0].shortCode}` : `/article/${unread[0].slug}`;
          await dispatchNotification({
            userId: u.id,
            type: "BROADCAST",
            title: "ملخص الأسبوع الهادئ من كلام له لازمة",
            message:
              unread.length === 1
                ? `في انتظارك وقت فراغك مقال هذا الأسبوع: ${titles}.`
                : `مقالان من هذا الأسبوع في انتظارك وقت فراغك: ${titles}.`,
            link: unread.length === 1 ? singleLink : "/#latest-articles",
            pushTag: "weekly-digest",
            channels: "IN_APP_AND_PUSH",
          }).catch(() => {});
          weeklyDigestSent += 1;
        }
      }
    }

    /* --- ثانيًا: تذكير لطيف واحد لإكمال مقال محفوظ أو نصف مقروء منذ 3–7 أيام --- */
    const [halfRead, savedRows, recentReminders] = await Promise.all([
      prisma.readingProgress.findMany({
        where: {
          progress: { gte: 20, lt: 85 },
          updatedAt: { lte: threeDaysAgo, gte: sevenDaysAgo },
          article: { status: "PUBLISHED" },
        },
        orderBy: { updatedAt: "desc" },
        select: {
          userId: true,
          progress: true,
          article: { select: { id: true, slug: true, shortCode: true, title: true } },
        },
        take: 200,
      }),
      prisma.savedArticle.findMany({
        where: {
          createdAt: { lte: threeDaysAgo, gte: sevenDaysAgo },
          article: { status: "PUBLISHED" },
        },
        orderBy: { createdAt: "desc" },
        select: {
          userId: true,
          article: { select: { id: true, slug: true, shortCode: true, title: true } },
        },
        take: 200,
      }),
      prisma.notification.findMany({
        where: {
          type: "BROADCAST",
          title: { startsWith: "مقالٌ ينتظرك لإكماله" },
          createdAt: { gte: sevenDaysAgo },
        },
        select: { userId: true },
      }),
    ]);

    const userPrefsMap = new Map(
      users.map((u) => [u.id, (u.notificationPrefs ?? null) as { readingReminders?: boolean } | null]),
    );
    const alreadyReminded = new Set(recentReminders.map((r) => r.userId));
    const candidateByUser = new Map<string, { slug: string; shortCode: string | null; title: string; progress?: number }>();

    for (const h of halfRead) {
      if (!userPrefsMap.has(h.userId) || alreadyReminded.has(h.userId)) continue;
      if (!candidateByUser.has(h.userId)) {
        candidateByUser.set(h.userId, {
          slug: h.article.slug,
          shortCode: h.article.shortCode,
          title: h.article.title,
          progress: h.progress,
        });
      }
    }
    for (const s of savedRows) {
      if (!userPrefsMap.has(s.userId) || alreadyReminded.has(s.userId) || candidateByUser.has(s.userId)) continue;
      candidateByUser.set(s.userId, {
        slug: s.article.slug,
        shortCode: s.article.shortCode,
        title: s.article.title,
      });
    }

    for (const [userId, item] of candidateByUser) {
      if (userPrefsMap.get(userId)?.readingReminders === false) continue;
      await dispatchNotification({
        userId,
        type: "BROADCAST",
        title: "مقالٌ ينتظرك لإكماله",
        message: item.progress
          ? `توقفت عند ${new Intl.NumberFormat("ar-EG").format(item.progress)}٪ من مقال «${item.title}» — يمكنك متابعة القراءة من حيث توقفت متى شئت.`
          : `حفظت مقال «${item.title}» للقراءة لاحقًا — متى وجدت دقائق هادئة، فهو في انتظارك.`,
        link: item.shortCode ? `/a/${item.shortCode}` : `/article/${item.slug}`,
        pushTag: "reading-reminder",
        channels: "IN_APP_AND_PUSH",
      }).catch(() => {});
      readingRemindersSent += 1;
    }
  } catch {
    /* التذكيرات الهادئة لا تعطل مهمة النشر أبدًا */
  }

  return { weeklyDigestSent, readingRemindersSent };
}

export async function GET(request: Request) {
  const authHeader = request.headers.get("authorization");
  const secret =
    authHeader?.replace(/^Bearer\s+/i, "") ||
    new URL(request.url).searchParams.get("secret");

  if (!secretMatches(secret, process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const due = await prisma.article.findMany({
      where: { status: "SCHEDULED", scheduledAt: { lte: new Date() } },
      select: { id: true, slug: true, shortCode: true, title: true, sectionId: true },
    });

    const paths = new Set<string>(["/"]);
    let published = 0;

    if (due.length > 0) {
      const sectionIds = [...new Set(due.map((a) => a.sectionId).filter(Boolean))] as string[];
      const sections = sectionIds.length
        ? await prisma.section.findMany({
            where: { id: { in: sectionIds } },
            select: { id: true, slug: true },
          })
        : [];
      const sectionSlugById = new Map(sections.map((s) => [s.id, s.slug]));

      for (const article of due) {
        await prisma.article.update({
          where: { id: article.id },
          data: { status: "PUBLISHED", publishedAt: new Date() },
        });
        published += 1;
        paths.add(`/article/${article.slug}`);
        if (article.shortCode) paths.add(`/a/${article.shortCode}`);
        const sectionSlug = article.sectionId ? sectionSlugById.get(article.sectionId) : null;
        if (sectionSlug) paths.add(`/section/${sectionSlug}`);
      }

      for (const path of paths) {
        try {
          revalidatePath(path);
        } catch {}
      }

      try {
        for (const article of due) {
          await dispatchBroadcast({
            type: "ARTICLE_PUBLISHED",
            title: `مقال جديد: ${article.title}`,
            message: "مقالٌ جديد على منصة «كلام له لازمة» — في انتظارك وقت فراغك وهدوء بالك.",
            link: article.shortCode ? `/a/${article.shortCode}` : `/article/${article.slug}`,
            pushTag: "new-article",
          });
        }
      } catch {}
    }

    const nudges = await runCalmReaderNudges();

    return NextResponse.json({
      ok: true,
      published,
      revalidated: due.length > 0 ? [...paths] : [],
      ...nudges,
    });
  } catch {
    return NextResponse.json({ error: "فشل تنفيذ المهمة" }, { status: 500 });
  }
}
