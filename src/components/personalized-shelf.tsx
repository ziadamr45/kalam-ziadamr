"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { formatReadingTime } from "@/lib/readingTime";

export type PersonalizedArticleItem = {
  id: string;
  slug: string;
  shortCode?: string | null;
  title: string;
  summary: string;
  readingTimeSec: number;
  reason: string;
  section: { name: string; slug: string } | null;
};

type ShelfCacheEntry = {
  userId: string | null;
  articles: PersonalizedArticleItem[];
  fetchedAt: number;
};

const CACHE_TTL_MS = 5 * 60 * 1000;
const STORAGE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const SHELF_STORAGE_KEY = "kalam_personalized_shelf_v1";
const WAS_LOGGED_IN_KEY = "kalam_was_logged_in";

let shelfCache: ShelfCacheEntry | null = null;
let inflightFetch: Promise<{ unauthorized: boolean; articles: PersonalizedArticleItem[] | null }> | null = null;

function readStoredShelf(): ShelfCacheEntry | null {
  try {
    const raw = window.localStorage.getItem(SHELF_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<ShelfCacheEntry> | null;
    if (!parsed || !Array.isArray(parsed.articles) || typeof parsed.fetchedAt !== "number") {
      return null;
    }
    if (Date.now() - parsed.fetchedAt > STORAGE_MAX_AGE_MS) {
      window.localStorage.removeItem(SHELF_STORAGE_KEY);
      return null;
    }
    return {
      userId: typeof parsed.userId === "string" ? parsed.userId : null,
      articles: parsed.articles,
      fetchedAt: parsed.fetchedAt,
    };
  } catch {
    return null;
  }
}

function writeStoredShelf(entry: ShelfCacheEntry) {
  shelfCache = entry;
  try {
    window.localStorage.setItem(SHELF_STORAGE_KEY, JSON.stringify(entry));
  } catch {}
}

function clearStoredShelf() {
  shelfCache = null;
  try {
    window.localStorage.removeItem(SHELF_STORAGE_KEY);
  } catch {}
}

function fetchPersonalizedOnce(): Promise<{ unauthorized: boolean; articles: PersonalizedArticleItem[] | null }> {
  if (inflightFetch) return inflightFetch;
  inflightFetch = fetch("/api/personalized", { cache: "no-store" })
    .then(async (res) => {
      if (res.status === 401) return { unauthorized: true, articles: null };
      if (!res.ok) return { unauthorized: false, articles: null };
      const data = (await res.json()) as { articles?: PersonalizedArticleItem[] } | null;
      return { unauthorized: false, articles: Array.isArray(data?.articles) ? data.articles : null };
    })
    .catch(() => ({ unauthorized: false, articles: null }))
    .finally(() => {
      inflightFetch = null;
    });
  return inflightFetch;
}

export function PersonalizedShelf({ articles: initialArticles }: { articles?: PersonalizedArticleItem[] }) {
  const { data: session, status } = useSession();
  const userId = session?.user?.id ?? null;

  const [articles, setArticles] = useState<PersonalizedArticleItem[]>(() => {
    if (initialArticles) return initialArticles;
    if (
      shelfCache &&
      (!userId || !shelfCache.userId || shelfCache.userId === userId) &&
      Date.now() - shelfCache.fetchedAt < STORAGE_MAX_AGE_MS
    ) {
      return shelfCache.articles;
    }
    return [];
  });
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (initialArticles) {
      setArticles(initialArticles);
      return;
    }
    if (status === "unauthenticated") {
      clearStoredShelf();
      setArticles([]);
      return;
    }

    let wasLoggedIn = false;
    try {
      wasLoggedIn = window.localStorage.getItem(WAS_LOGGED_IN_KEY) === "1";
    } catch {}

    /* عرض فوري من الكاش المحلي قبل اكتمال الشبكة دون أي تعارض ترطيب */
    const stored = shelfCache ?? readStoredShelf();
    if (stored && (!userId || !stored.userId || stored.userId === userId)) {
      shelfCache = stored;
      if (stored.articles.length > 0) {
        setArticles(stored.articles);
      }
      /* كاش حديث لنفس المستخدم — لا داعي لطلب جديد */
      if (userId && stored.userId === userId && Date.now() - stored.fetchedAt < CACHE_TTL_MS) {
        return;
      }
    }

    /* ابدأ جلب التوصيات بالتوازي مع فحص الجلسة بدل انتظار useSession() */
    const shouldFetch = (status === "authenticated" && Boolean(userId)) || (status === "loading" && wasLoggedIn);
    if (!shouldFetch) return;

    let cancelled = false;
    void fetchPersonalizedOnce().then(({ unauthorized, articles: fresh }) => {
      if (cancelled) return;
      if (unauthorized) {
        clearStoredShelf();
        setArticles([]);
        return;
      }
      if (!fresh) return;
      writeStoredShelf({
        userId: userId ?? shelfCache?.userId ?? null,
        articles: fresh,
        fetchedAt: Date.now(),
      });
      setArticles(fresh);
    });

    return () => {
      cancelled = true;
    };
  }, [initialArticles, status, userId]);

  if (articles.length === 0) return null;

  return (
    <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
      <div
        className="rounded-3xl border p-5 shadow-soft transition-all sm:p-6"
        style={{ background: "var(--surface)", borderColor: "var(--border)" }}
      >
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          className="flex w-full cursor-pointer items-center justify-between gap-4 text-right"
        >
          <div className="min-w-0">
            <p className="font-ui flex items-center gap-2.5 text-base font-bold sm:text-lg" style={{ color: "var(--ink)" }}>
              <span
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
                aria-hidden
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M19 21l-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z" />
                  <path d="M12 7v4M10 9h4" />
                </svg>
              </span>
              الأكثر لازمة بالنسبة لك
            </p>
            <p className="mt-1 text-xs leading-6" style={{ color: "var(--ink-muted)" }}>
              مختار مخصّص لحسابك بحسب قراءاتك واهتماماتك — اضغط {open ? "لإخفائه" : "لعرضه"}
            </p>
          </div>
          <span
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-transform duration-300"
            style={{
              borderColor: "var(--border)",
              background: "var(--bg-soft)",
              color: "var(--accent-strong)",
              transform: open ? "rotate(180deg)" : "rotate(0deg)",
            }}
            aria-hidden
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </span>
        </button>

        {open && (
          <div className={`mt-5 grid gap-4 border-t pt-5 ${articles.length > 1 ? "sm:grid-cols-2" : ""}`} style={{ borderColor: "var(--border)" }}>
            {articles.map((a) => (
              <Link
                key={a.id}
                href={a.shortCode ? `/a/${a.shortCode}` : `/article/${encodeURIComponent(a.slug)}`}
                prefetch={true}
                className="group block rounded-2xl border p-4 transition-all hover:-translate-y-0.5 hover:border-(--accent)"
                style={{ background: "var(--bg-soft)", borderColor: "var(--border)" }}
              >
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  {a.section && (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
                    >
                      {a.section.name}
                    </span>
                  )}
                  <span className="text-[11px] font-medium" style={{ color: "var(--ink-muted)" }}>
                    • {a.reason}
                  </span>
                </div>
                <h3
                  className="font-ui text-base font-bold leading-7 transition-colors group-hover:text-(--accent)"
                  style={{ color: "var(--ink)" }}
                >
                  {a.title}
                </h3>
                <p className="font-body mt-1.5 line-clamp-2 text-xs leading-6" style={{ color: "var(--ink-muted)" }}>
                  {a.summary}
                </p>
                <span className="mt-2.5 block text-[11px]" style={{ color: "var(--ink-muted)" }}>
                  {formatReadingTime(a.readingTimeSec)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
