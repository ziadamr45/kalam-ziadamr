import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticleByShortCode, getPublishedArticleLinks, safeDecodeSlug } from "@/lib/db-queries";
import { ArticleView, buildArticleMetadata } from "@/app/article/article-view";

/**
 * المسار القصير للمقالات: /a/<code>
 * سلَج المقال عربي فيُرمَّز في تليجرام وغيره إلى %D9%87…؛ هذا المسار يعطي رابطًا
 * ASCII قصيرًا ويخدم المقال نفسه مباشرة (200 بلا تحويل) فيبقى العنوان في المتصفح
 * قصيرًا، وهو الـcanonical والـog:url. المسار /article/<slug> يبقى شغالًا كما هو.
 */
export const revalidate = 3600;

export async function generateStaticParams() {
  const links = await getPublishedArticleLinks();
  return links
    .filter((a): a is { slug: string; shortCode: string; updatedAt: Date } => Boolean(a.shortCode))
    .map((a) => ({ code: a.shortCode }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ code: string }>;
}): Promise<Metadata> {
  const { code } = await params;
  const article = await getArticleByShortCode(safeDecodeSlug(code ?? ""));
  if (!article) notFound();
  return buildArticleMetadata(article);
}

export default async function ShortArticlePage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const article = await getArticleByShortCode(safeDecodeSlug(code ?? ""));
  if (!article) notFound();
  return <ArticleView article={article} />;
}
