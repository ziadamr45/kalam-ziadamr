import type { MetadataRoute } from "next";
import { getPublishedArticleLinks, getSectionSlugs } from "@/lib/db-queries";

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || "https://kalam-ziadamr.vercel.app";

/* إعادة تحقق ساعية — خريطة الموقع تعكس المقالات الجديدة دون انتظار نشر جديد */
export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, sectionSlugs] = await Promise.all([
    getPublishedArticleLinks(),
    getSectionSlugs(),
  ]);

  const staticEntries: MetadataRoute.Sitemap = [
    { url: SITE_URL, changeFrequency: "daily", priority: 1 },
    { url: `${SITE_URL}/about`, changeFrequency: "monthly", priority: 0.6 },
    { url: `${SITE_URL}/contact`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/dialogue-ethics`, changeFrequency: "monthly", priority: 0.3 },
    { url: `${SITE_URL}/privacy`, changeFrequency: "yearly", priority: 0.3 },
    { url: `${SITE_URL}/terms`, changeFrequency: "yearly", priority: 0.3 },
  ];

  const sectionEntries: MetadataRoute.Sitemap = sectionSlugs.map((slug) => ({
    url: `${SITE_URL}/section/${encodeURIComponent(slug)}`,
    changeFrequency: "daily" as const,
    priority: 0.7,
  }));

  /* الروابط القصيرة هي الـcanonical الآن — تُعلن في الخريطة، والسلَج يبقى شغالًا */
  const articleEntries: MetadataRoute.Sitemap = articles.map((a) => ({
    url: a.shortCode ? `${SITE_URL}/a/${a.shortCode}` : `${SITE_URL}/article/${encodeURIComponent(a.slug)}`,
    lastModified: a.updatedAt,
    changeFrequency: "weekly",
    priority: 0.9,
  }));

  return [...staticEntries, ...sectionEntries, ...articleEntries];
}
