import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getArticleBySlug, getPublishedSlugs, safeDecodeSlug } from "@/lib/db-queries";
import { ArticleView, buildArticleMetadata } from "@/app/article/article-view";

export const revalidate = 3600;

export async function generateStaticParams() {
  try {
    const slugs = await getPublishedSlugs();
    return slugs.map((s) => ({ slug: s.slug }));
  } catch {
    return [];
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug: rawSlug } = await params;
  const article = await getArticleBySlug(safeDecodeSlug(rawSlug));
  if (!article) notFound();
  /* السلَج يبقى شغالًا، لكن الـcanonical يشير إلى المسار القصير حين يوجد كود */
  return buildArticleMetadata(article);
}

export default async function ArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug: rawSlug } = await params;
  const article = await getArticleBySlug(safeDecodeSlug(rawSlug));
  if (!article) notFound();
  return <ArticleView article={article} />;
}
