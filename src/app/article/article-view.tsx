import type { Metadata } from "next";
import { articleAudioRevision } from "@/lib/audio-storage";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ReadingProgress } from "@/components/reading-progress";
import { BackToTop } from "@/components/back-to-top";
import ContinueReadingBadge from "@/components/continue-reading-badge";
import { ArticleCard } from "@/components/article-card";
import { ArticleReader } from "@/components/article-reader";
import { PrintMasthead } from "@/components/print-masthead";
import { CommentsSection } from "@/components/comments-section";
import { DiscussCompanion } from "@/components/discuss-companion";
import { ImpactReadTracker } from "@/components/impact-read-tracker";
import { InteractionSlot } from "@/components/interaction-buttons";
import { displayName, displayAvatar } from "@/lib/identity";
import { requiredReadSeconds } from "@/lib/impact";
import { hasPrivilege } from "@/lib/vip";
import { verificationSealColor, verificationSealLabel, parseSocialLinks } from "@/lib/verification-meta";
import type { ArticleWithSection } from "@/lib/db-queries";
import { getRelatedArticles, getApprovedComments, getCommentVoteStats, getInteractionCounts } from "@/lib/db-queries";
import { getSiteConfig } from "@/lib/site-config";
import { formatArabicDate } from "@/lib/utils";
import { formatReadingTime } from "@/lib/readingTime";

/**
 * عرض المقال المشترك بين المسارين:
 *  - /article/<slug>  السلَج العربي (يبقى شغالًا كما هو)
 *  - /a/<code>        المسار القصير ASCII (هو الـcanonical الآن)
 * المحتوى واحد، والفرق الوحيد في المسار الأساسي الذي يُعلن في الميتاداتا.
 */

const CLOUDINARY_UPLOAD_PREFIX = "https://res.cloudinary.com/e2umhdt0/image/upload/";
const WATERMARK_TRANSFORM = "l_kalam:brand:watermark-pill,fl_relative,w_0.17,g_south_west,x_16,y_16/";
export const OG_LIGHT_IMAGE =
  "https://res.cloudinary.com/e2umhdt0/image/upload/v1794765233/kalam/brand/og-default-light.png";

function withCoverWatermark(url: string | null): string | null {
  if (!url) return null;
  if (!url.startsWith(CLOUDINARY_UPLOAD_PREFIX)) return url;
  if (url.includes("l_kalam:brand:watermark-pill")) return url;
  return `${CLOUDINARY_UPLOAD_PREFIX}${WATERMARK_TRANSFORM}${url.slice(CLOUDINARY_UPLOAD_PREFIX.length)}`;
}

/** المسار الأساسي للمقال: القصير إن وُجد كود، وإلا السلَج */
export function canonicalPathFor(article: { slug: string; shortCode?: string | null }): string {
  return article.shortCode
    ? `/a/${article.shortCode}`
    : `/article/${encodeURIComponent(article.slug)}`;
}

/** تقصير وصف الميتاداتا على حدود كلمة كاملة */
function cleanMetaText(raw: string): string {
  const one = raw.replace(/\s+/g, " ").trim();
  if (one.length <= 165) return one;
  const cut = one.slice(0, 165);
  const lastSpace = cut.lastIndexOf(" ");
  return (lastSpace > 100 ? cut.slice(0, lastSpace) : cut).trimEnd() + "…";
}

export function buildArticleMetadata(article: ArticleWithSection): Metadata {
  const metaDescription = cleanMetaText(article.summary);
  const canonicalPath = canonicalPathFor(article);
  const coverUrl = article.coverImage || OG_LIGHT_IMAGE;

  return {
    title: article.title,
    description: metaDescription,
    alternates: { canonical: canonicalPath },
    openGraph: {
      type: "article",
      url: canonicalPath,
      title: article.title,
      description: metaDescription,
      publishedTime: article.publishedAt?.toISOString(),
      modifiedTime: article.updatedAt.toISOString(),
      images: [{ url: coverUrl, width: 1200, height: 630 }],
    },
    twitter: {
      card: "summary_large_image",
      title: article.title,
      description: metaDescription,
      images: [coverUrl],
    },
  };
}

export async function ArticleView({ article }: { article: ArticleWithSection }) {

  const [related, comments, counts, siteCfg, voteStats] = await Promise.all([
    getRelatedArticles(article.id, article.sectionId, 3),
    getApprovedComments(article.id),
    getInteractionCounts(article.id),
    getSiteConfig(),
    getCommentVoteStats(article.id),
  ]);

  const tashkeelAllowed =
    siteCfg.TASHKEEL_ENABLED && article.tashkeelEnabled;

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://kalam-ziadamr.vercel.app").replace(/\/$/, "");
  const articleFullUrl = `${siteUrl}${canonicalPathFor(article)}`;
  const watermarkedPrintCover = withCoverWatermark(article.coverImage);

  const breadcrumbItems = [
    { "@type": "ListItem", position: 1, name: "الرئيسية", item: siteUrl },
    ...(article.section
      ? [
          {
            "@type": "ListItem",
            position: 2,
            name: article.section.name,
            item: `${siteUrl}/section/${encodeURIComponent(article.section.slug)}`,
          },
        ]
      : []),
    {
      "@type": "ListItem",
      position: article.section ? 3 : 2,
      name: article.title,
      item: articleFullUrl,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: article.title,
        description: cleanMetaText(article.summary),
        url: articleFullUrl,
        image: [article.coverImage || OG_LIGHT_IMAGE],
        datePublished: article.publishedAt?.toISOString(),
        dateModified: article.updatedAt.toISOString(),
        ...(article.section ? { articleSection: article.section.name } : {}),
        author: { "@type": "Organization", name: "كلام له لازمة", url: siteUrl },
        publisher: {
          "@type": "Organization",
          name: "كلام له لازمة",
          url: siteUrl,
          logo: { "@type": "ImageObject", url: `${siteUrl}/icons/icon-512.png?v=6` },
        },
        mainEntityOfPage: { "@type": "WebPage", "@id": articleFullUrl },
        inLanguage: "ar",
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbItems,
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ReadingProgress />
      <SiteHeader />
      <BackToTop />

      <main className="flex-1">
        <article id="printable-article" className="mx-auto max-w-3xl px-4 pt-22 pb-24 sm:px-6 sm:pt-28 sm:pb-28">
          <PrintMasthead url={articleFullUrl} />

          <div className="print-only print-cover-page" aria-hidden>
            {article.section && (
              <span className="print-cover-section">{article.section.name}</span>
            )}
            <div className="print-cover-title">{article.title}</div>
            <div className="print-cover-meta">
              فريق كلام له لازمة · {formatArabicDate(article.publishedAt)} · مدة القراءة المتوقعة:{" "}
              {formatReadingTime(article.readingTimeSec)}
            </div>
            <div className="print-cover-rule" aria-hidden />
            {watermarkedPrintCover && (
              <div className="print-cover-figure">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={watermarkedPrintCover} alt="" />
              </div>
            )}
            {article.summary.trim() && (
              <div className="print-cover-summary">
                <p className="print-cover-summary-label">المختصر</p>
                {article.summary
                  .split(/\n+/)
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
              </div>
            )}
          </div>

          {article.section && (
            <div className="page-chrome mb-3 text-center sm:mb-5">
              <Link
                href={`/section/${article.section.slug}`}
                prefetch={true}
                className="inline-block rounded-full px-4 py-1.5 text-xs font-semibold transition-transform hover:scale-105"
                style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
              >
                {article.section.name}
              </Link>
            </div>
          )}

          <header className="page-chrome text-center">
            <h1
              className="font-body text-3xl font-bold leading-[1.55] sm:text-4xl sm:leading-[1.85]"
              style={{ color: "var(--ink)" }}
            >
              {article.title}
            </h1>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs sm:mt-5" style={{ color: "var(--ink-muted)" }}>
              <span className="inline-flex items-center gap-1.5">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
                فريق كلام له لازمة
              </span>
              <span className="inline-flex items-center gap-1.5">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <rect width="18" height="18" x="3" y="4" rx="2" />
                  <path d="M16 2v4M8 2v4M3 10h18" />
                </svg>
                {formatArabicDate(article.publishedAt)}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                مدة القراءة المتوقعة: {formatReadingTime(article.readingTimeSec)}
              </span>
            </div>
            <div className="mx-auto mt-5 h-[3px] w-16 rounded-full sm:mt-6" style={{ background: "linear-gradient(90deg, var(--accent), var(--accent-strong))" }} />
            <ContinueReadingBadge slug={article.slug} articleId={article.id} />
          </header>

          <ArticleReader
            article={{
              id: article.id,
              slug: article.slug,
              shortCode: article.shortCode,
              title: article.title,
              summary: article.summary,
              content: article.content,
              contentWithTashkeel: article.contentWithTashkeel,
              audioUrl: article.audioUrl,
              audioRevision: articleAudioRevision(article.id, article.audioGeneratedAt),
              audioDurationSec: article.audioDurationSec,
              audioCues: article.audioCues,
              audioWords: article.audioWords,
              coverImage: article.coverImage,
              readingTimeSec: article.readingTimeSec,
            }}
            tashkeelAllowed={tashkeelAllowed}
            audioEnabled={siteCfg.AUDIO_PLAYER_ENABLED}
          />

          {siteCfg.AI_DISCUSS_ENABLED && (
            <DiscussCompanion
              articleId={article.id}
              articleTitle={article.title}
              articleShortCode={article.shortCode ?? null}
              articleSlug={article.slug}
            />
          )}

          <div className="page-chrome no-print mt-10 border-t pt-8" style={{ borderColor: "var(--border)" }}>
            <p className="mb-4 text-center text-sm" style={{ color: "var(--ink-muted)" }}>
              هل كان لهذا الكلام لازمة؟
            </p>
            <div className="flex flex-wrap items-center justify-center gap-4">
              <InteractionSlot
                articleId={article.id}
                initialLikes={counts.likes}
                initialDislikes={counts.dislikes}
              />
            </div>
          </div>

          <ImpactReadTracker
            articleId={article.id}
            requiredSeconds={requiredReadSeconds(article.content)}
          />

          {siteCfg.COMMENTS_ENABLED ? (
            <CommentsSection
              articleId={article.id}
              articleSlug={article.slug}
              initialComments={comments.map((c) => ({
                id: c.id,
                parentId: c.parentId ?? null,
                content: c.content,
                createdAt: c.createdAt.toISOString(),
                editedAt: c.editedAt ? c.editedAt.toISOString() : null,
                authorId: c.user?.id ?? null,
                authorName: displayName(c.user),
                authorImage: displayAvatar(c.user),
                authorFrame: c.user?.avatarFrame ?? null,
                authorBio: c.user?.bio ?? null,
                authorRank: c.user?.intellectualRank ?? null,
                isInspiring: c.isInspiring,
                authorVerified: c.user?.isVerified ?? false,
                authorSealColor: c.user?.isVerified
                  ? verificationSealColor(c.user.verificationType)
                  : null,
                authorSealLabel: c.user?.isVerified
                  ? verificationSealLabel(c.user.verificationType, c.user.verificationLabel)
                  : null,
                authorIsVip: c.user?.isVip ?? false,
                authorBadgeTitle: c.user?.vipBadgeTitle ?? null,
                authorBadgeColor: c.user?.vipBadgeColor ?? null,
                authorAccent:
                  c.user && hasPrivilege(c.user.vipPrivileges, "vipCommentBorder")
                    ? c.user.vipBadgeColor
                    : null,
                authorCard:
                  (c.user?.isVerified || c.user?.isVip) && c.user
                    ? {
                        extendedBio: c.user.extendedBio ?? null,
                        links: parseSocialLinks(c.user.verifiedSocialLinks),
                      }
                    : null,
                selfPinned: Boolean(c.selfPinnedAt),
                likes: voteStats[c.id]?.likes ?? 0,
                dislikes: voteStats[c.id]?.dislikes ?? 0,
              }))}
            />
          ) : (
            <section className="page-chrome no-print mt-12 border-t pt-10 text-center" style={{ borderColor: "var(--border)" }}>
              <p className="rounded-2xl border border-dashed px-6 py-8 text-sm leading-8" style={{ color: "var(--ink-muted)", borderColor: "var(--border)" }}>
                الحوار متوقف مؤقتًا بقرار إداري. القراءة متاحة كالعادة،
                <br />
                وسيعود الكلام حين تكون له لازمة.
              </p>
            </section>
          )}
          <div className="print-only print-colophon" aria-hidden>
            <div className="print-colophon-ornament">✦</div>
            <p className="print-colophon-line">انتهت هذه النسخة، قراءة هادئة تكون لها لازمة</p>
            <p className="print-colophon-brand">منصة كلام له لازمة · {article.title}</p>
            <p className="print-colophon-url">{`${siteUrl.replace(/^https?:\/\//, "")}${canonicalPathFor(article)}`}</p>
          </div>
        </article>

        {related.length > 0 && (
          <section className="page-chrome no-print mx-auto max-w-5xl px-4 pb-24 sm:px-6">
            <h2 className="font-ui mb-6 text-xl font-bold" style={{ color: "var(--ink)" }}>
              كلامٌ آخر له لازمة
            </h2>
            <div className="grid gap-5 sm:grid-cols-3">
              {related.map((a, i) => (
                <ArticleCard
                  key={a.id}
                  index={i}
                  article={{
                    id: a.id,
                    slug: a.slug,
                    shortCode: a.shortCode,
                    title: a.title,
                    summary: a.summary,
                    readingTimeSec: a.readingTimeSec,
                    publishedAt: a.publishedAt,
                    section: a.section ? { name: a.section.name, slug: a.section.slug } : null,
                  }}
                />
              ))}
            </div>
          </section>
        )}
      </main>
      <div className="no-print pb-16" style={{ background: "var(--bg-soft)" }}>
        <SiteFooter />
      </div>
    </>
  );
}
