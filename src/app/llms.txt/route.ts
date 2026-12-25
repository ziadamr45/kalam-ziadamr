import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { RETIRED_SECTION_SLUGS } from "@/lib/sections";
import { getSiteConfig } from "@/lib/site-config";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://kalam-ziadamr.vercel.app";

export const revalidate = 3600;

export async function GET() {
  try {
    const now = new Date();
    const [cfg, sections, articles] = await Promise.all([
      getSiteConfig().catch(() => null),
      prisma.section
        .findMany({
          where: { active: true, slug: { notIn: [...RETIRED_SECTION_SLUGS] } },
          orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
          select: { slug: true, name: true, description: true },
        })
        .catch(() => []),
      prisma.article
        .findMany({
          where: {
            OR: [
              { status: "PUBLISHED", publishedAt: { lte: now } },
              { status: "SCHEDULED", scheduledAt: { lte: now } },
            ],
          },
          orderBy: { publishedAt: "desc" },
          take: 100,
          select: {
            title: true,
            slug: true,
            shortCode: true,
            summary: true,
            readingTimeSec: true,
            publishedAt: true,
            section: { select: { name: true } },
          },
        })
        .catch(() => []),
    ]);

    const siteName = cfg?.SITE_NAME || "كلام له لازمة";
    const siteDesc =
      cfg?.SITE_META_DESC ||
      "مش كل كلام لازم يتقال.. بس فيه كلام له لازمة. منصة فكرية ومعرفية عربية: مقالات رصينة، بلا ضجيج، بلا إعلانات — كلام يستحق وقتك.";

    const sectionLines = sections.map((s) => {
      const url = `${SITE_URL}/section/${encodeURIComponent(s.slug)}`;
      return `- [${s.name}](${url})${s.description ? `: ${s.description}` : ""}`;
    });

    const articleLines = articles.map((a) => {
      const url = a.shortCode
        ? `${SITE_URL}/a/${a.shortCode}`
        : `${SITE_URL}/article/${encodeURIComponent(a.slug)}`;
      const mins = Math.max(1, Math.round((a.readingTimeSec || 180) / 60));
      const dateStr = a.publishedAt ? a.publishedAt.toISOString().slice(0, 10) : "";
      const summary = a.summary.replace(/\s+/g, " ").trim();
      const meta = [a.section?.name ? `القسم: ${a.section.name}` : null, `مدة القراءة: ${mins} دقائق`, dateStr ? `النشر: ${dateStr}` : null]
        .filter(Boolean)
        .join(" | ");
      return `- [${a.title}](${url}) (${meta}): ${summary}`;
    });

    const body = [
      `# ${siteName}`,
      "",
      `> ${siteDesc}`,
      "",
      `- الموقع الرسمي: ${SITE_URL}`,
      `- المؤسس والمطوّر: زياد عمرو (Ziad Amr)`,
      `- خريطة الموقع: ${SITE_URL}/sitemap.xml`,
      `- إجمالي المقالات المنشورة حاليًا: ${articles.length}`,
      "",
      "## الأقسام",
      ...(sectionLines.length > 0 ? sectionLines : ["- لا توجد أقسام مسجلة حاليًا"]),
      "",
      "## المقالات المنشورة",
      ...(articleLines.length > 0 ? articleLines : ["- لا توجد مقالات منشورة حاليًا"]),
      "",
      "## صفحات المنصة",
      `- [عن المنصة](${SITE_URL}/about): فلسفة «كلام له لازمة» وميثاق احترام الوقت وجدول النشر`,
      `- [اتصل بنا](${SITE_URL}/contact): التواصل مع إدارة المنصة`,
      `- [أخلاقيات الحوار والتعليق](${SITE_URL}/dialogue-ethics)`,
      `- [سياسة الخصوصية](${SITE_URL}/privacy)`,
      `- [شروط الاستخدام](${SITE_URL}/terms)`,
      "",
    ].join("\n");

    return new NextResponse(body, {
      status: 200,
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
      },
    });
  } catch {
    return new NextResponse(`# كلام له لازمة\n\nالموقع الرسمي: ${SITE_URL}\n`, {
      status: 200,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}
