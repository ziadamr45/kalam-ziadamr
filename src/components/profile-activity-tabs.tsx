"use client";

import { useState } from "react";
import Link from "next/link";
import { formatArabicDate } from "@/lib/utils";

export type ProfileCommentItem = {
  id: string;
  parentId: string | null;
  content: string;
  status: string;
  createdAt: string;
  article: { slug: string; title: string } | null;
  parentAuthor: string | null;
  parentContent: string | null;
};

export type ProfileLikedArticleItem = {
  id: string;
  likedAt: string;
  article: {
    slug: string;
    title: string;
    summary: string;
    sectionName: string | null;
  };
};

const STATUS_LABEL: Record<string, { text: string; color: string }> = {
  PENDING: { text: "بانتظار المراجعة", color: "#b58a2c" },
  APPROVED: { text: "منشور", color: "#3c7a4e" },
  REJECTED: { text: "مرفوض", color: "#b4443c" },
};

const AR_NUM = new Intl.NumberFormat("ar-EG");

export function ProfileActivityTabs({
  comments,
  likedArticles,
  approvedCount,
}: {
  comments: ProfileCommentItem[];
  likedArticles: ProfileLikedArticleItem[];
  approvedCount: number;
}) {
  const [subTab, setSubTab] = useState<"comments" | "likes">("comments");

  return (
    <section id="my-activity" className="mx-auto mt-8 max-w-3xl scroll-mt-24 px-4 pb-16 sm:px-6 sm:pb-20">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-ui text-lg font-bold" style={{ color: "var(--ink)" }}>
          مشاركاتي
        </h2>

        <div
          className="inline-flex items-center gap-1 rounded-full border p-1"
          style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          role="tablist"
          aria-label="تصفية مشاركاتي"
        >
          <button
            type="button"
            role="tab"
            aria-selected={subTab === "comments"}
            onClick={() => setSubTab("comments")}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all"
            style={{
              background: subTab === "comments" ? "var(--accent)" : "transparent",
              color: subTab === "comments" ? "#fff" : "var(--ink-muted)",
            }}
          >
            <span>تعليقاتي وردودي</span>
            <span
              className="rounded-full px-1.5 py-0.5 text-[10px]"
              style={{
                background: subTab === "comments" ? "rgba(255,255,255,0.22)" : "var(--bg-soft)",
                color: subTab === "comments" ? "#fff" : "var(--ink-muted)",
              }}
            >
              {AR_NUM.format(comments.length)}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={subTab === "likes"}
            onClick={() => setSubTab("likes")}
            className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-all"
            style={{
              background: subTab === "likes" ? "var(--accent)" : "transparent",
              color: subTab === "likes" ? "#fff" : "var(--ink-muted)",
            }}
          >
            <span>مقالات أعجبتني</span>
            <span
              className="rounded-full px-1.5 py-0.5 text-[10px]"
              style={{
                background: subTab === "likes" ? "rgba(255,255,255,0.22)" : "var(--bg-soft)",
                color: subTab === "likes" ? "#fff" : "var(--ink-muted)",
              }}
            >
              {AR_NUM.format(likedArticles.length)}
            </span>
          </button>
        </div>
      </div>

      {subTab === "comments" ? (
        <>
          {comments.length === 0 ? (
            <div className="rounded-2xl border border-dashed p-10 text-center" style={{ borderColor: "var(--border)", color: "var(--ink-muted)" }}>
              <p className="font-body text-base leading-8">
                لم تشارك في الحوار بعد..
                <br />
                رأيك فيه لازمة — عبّر بأدب.
              </p>
              <Link
                href="/"
                className="mt-4 inline-block rounded-full px-5 py-2 text-sm font-bold transition-all hover:scale-105"
                style={{ background: "var(--accent)", color: "#fff" }}
              >
                تصفّح المقالات
              </Link>
            </div>
          ) : (
            <ul className="space-y-3">
              {comments.map((c) => {
                const badge = STATUS_LABEL[c.status] ?? STATUS_LABEL.PENDING;
                const isReply = Boolean(c.parentId);
                const commentHref = c.article?.slug ? `/article/${c.article.slug}#comment-${c.id}` : null;
                return (
                  <li
                    key={c.id}
                    className="rounded-2xl border p-5 shadow-soft transition-colors hover:border-(--accent)"
                    style={{ background: "var(--surface)", borderColor: "var(--border)" }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      {commentHref && c.article ? (
                        <Link
                          href={commentHref}
                          prefetch={true}
                          className="text-xs font-bold hover:underline"
                          style={{ color: "var(--accent-strong)" }}
                        >
                          {c.article.title}
                        </Link>
                      ) : (
                        <span className="text-xs" style={{ color: "var(--ink-muted)" }}>
                          مقال محذوف
                        </span>
                      )}
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                        style={{ background: "var(--accent-soft)", color: badge.color }}
                      >
                        {badge.text}
                      </span>
                    </div>
                    {isReply && (
                      <div
                        className="mt-2.5 rounded-xl border-r-2 px-3 py-2 text-right"
                        style={{ background: "var(--bg-soft)", borderColor: "var(--accent)" }}
                      >
                        <p className="flex items-center gap-1.5 text-[11px] font-bold" style={{ color: "var(--accent-strong)" }}>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <polyline points="9 14 4 9 9 4" />
                            <path d="M20 20v-7a4 4 0 0 0-4-4H4" />
                          </svg>
                          <span>رد على {c.parentAuthor || "قارئ"}</span>
                        </p>
                        {c.parentContent && (
                          <p className="mt-0.5 line-clamp-1 text-[11px]" style={{ color: "var(--ink-muted)" }}>
                            «{c.parentContent}»
                          </p>
                        )}
                      </div>
                    )}
                    <p className="mt-3 text-sm leading-7" style={{ color: "var(--ink)" }}>
                      {c.content}
                    </p>
                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[10px]" style={{ color: "var(--ink-muted)" }}>
                        {formatArabicDate(c.createdAt)}
                      </p>
                      {commentHref && (
                        <Link
                          href={commentHref}
                          prefetch={true}
                          className="inline-flex items-center gap-1 text-[11px] font-bold hover:underline"
                          style={{ color: "var(--accent-strong)" }}
                        >
                          <span>{isReply ? "الانتقال إلى الرد" : "الانتقال إلى التعليق"}</span>
                          <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                            <path d="M19 12H5" />
                            <path d="m11 6-6 6 6 6" />
                          </svg>
                        </Link>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {approvedCount > 0 && (
            <p className="mt-6 text-center text-[11px]" style={{ color: "var(--ink-muted)" }}>
              نُشر {AR_NUM.format(approvedCount)} من مشاركاتك هنا.
            </p>
          )}
        </>
      ) : likedArticles.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-10 text-center" style={{ borderColor: "var(--border)", color: "var(--ink-muted)" }}>
          <p className="font-body text-base leading-8">
            لم تُسجّل إعجابًا بمقال بعد..
            <br />
            حين يلامس مقالٌ قلبك أو فكرك، سيُحفظ هنا للرجوع إليه بسهولة.
          </p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-full px-5 py-2 text-sm font-bold transition-all hover:scale-105"
            style={{ background: "var(--accent)", color: "#fff" }}
          >
            تصفّح المقالات
          </Link>
        </div>
      ) : (
        <ul className="space-y-3">
          {likedArticles.map((item) => (
            <li
              key={item.id}
              className="rounded-2xl border p-5 shadow-soft transition-colors hover:border-(--accent)"
              style={{ background: "var(--surface)", borderColor: "var(--border)" }}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                {item.article.sectionName && (
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[10px] font-bold"
                    style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
                  >
                    {item.article.sectionName}
                  </span>
                )}
                <span className="text-[10px]" style={{ color: "var(--ink-muted)" }}>
                  أعجبك في {formatArabicDate(item.likedAt)}
                </span>
              </div>
              <Link
                href={`/article/${item.article.slug}`}
                prefetch={true}
                className="font-body mt-2 block text-base font-bold leading-7 hover:underline"
                style={{ color: "var(--ink)" }}
              >
                {item.article.title}
              </Link>
              {item.article.summary && (
                <p className="mt-1.5 line-clamp-2 text-xs leading-6" style={{ color: "var(--ink-muted)" }}>
                  {item.article.summary}
                </p>
              )}
              <div className="mt-3 flex justify-end">
                <Link
                  href={`/article/${item.article.slug}`}
                  prefetch={true}
                  className="inline-flex items-center gap-1 text-[11px] font-bold hover:underline"
                  style={{ color: "var(--accent-strong)" }}
                >
                  <span>قراءة المقال</span>
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path d="M19 12H5" />
                    <path d="m11 6-6 6 6 6" />
                  </svg>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
