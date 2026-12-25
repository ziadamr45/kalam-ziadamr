import Link from "next/link";
import { Suspense, type CSSProperties } from "react";
import type { Metadata } from "next";
import { auth } from "@/lib/auth";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ArticleCard } from "@/components/article-card";
import { PersonalizedShelf } from "@/components/personalized-shelf";
import { FirstVisitHint } from "@/components/first-visit-hint";
import { getLatestArticles, getActiveSections, getPersonalizedArticles } from "@/lib/db-queries";
import { getSiteConfig } from "@/lib/site-config";
import { SECTIONS } from "@/lib/sections";
import PushPromptCapsule from "@/components/push-prompt-capsule";

export const revalidate = 300;

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

const PHILOSOPHY = [
  {
    title: "لا حشو",
    body: "كل سطر يُكتب مرتين في ذهننا قبل أن يُنشر مرة.. إن لم يُضف شيئًا، لا يُنشر أصلًا.",
  },
  {
    title: "لا ضجيج",
    body: "بلا إعلانات مزعجة ولا إشعارات مطاردة. هنا تقرأ في هدوء تام، والواجهة تختفي ليتركز ذهنك.",
  },
  {
    title: "لا سطحية",
    body: "مقالات تمرّ عبر قائمة فحص أخلاقي وشرعي صارمة قبل النشر.. إن لم يكن لها لازمة، فهي ليست منّا.",
  },
];

/** يتدفق بشكل مستقل عبر Suspense حتى لا يؤخر فتح الصفحة الرئيسية للمستخدمين */
async function PersonalizedShelfStream() {
  const session = await auth().catch(() => null);
  const userId = session?.user?.id ?? null;
  if (!userId) return null;

  const personalized = await getPersonalizedArticles(userId);
  if (personalized.length === 0) return null;

  return (
    <PersonalizedShelf
      articles={personalized.map((a) => ({
        id: a.id,
        slug: a.slug,
        title: a.title,
        summary: a.summary,
        readingTimeSec: a.readingTimeSec,
        reason: a.reason,
        section: a.section ? { name: a.section.name, slug: a.section.slug } : null,
      }))}
    />
  );
}

export default async function HomePage() {
  const [articles, dbSections, cfg] = await Promise.all([
    getLatestArticles(9),
    getActiveSections(),
    getSiteConfig().catch(() => null),
  ]);

  const sections =
    dbSections && dbSections.length > 0
      ? dbSections.map((s) => ({
          slug: s.slug,
          name: s.name,
          description: s.description ?? "",
          color: s.color ?? null,
          icon: s.icon ?? null,
        }))
      : SECTIONS.map((s) => ({ ...s, color: null, icon: null }));

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <FirstVisitHint
          id="home-tour"
          mode="tour"
          steps={[
            {
              selector: "[data-tour='first-article']",
              title: "من هنا تبدأ القراءة",
              text: "اضغط على أي مقال لقراءته بالتشكيل أو الاستماع إليه صوتيًا ومناقشة أفكاره.",
            },
            {
              selector: "#sections-grid",
              title: "أقسام المنصة",
              text: "من هنا تتصفّح المقالات مصنّفة حسب موضوعاتها الفكرية والمعرفية.",
            },
            {
              selector: "[data-tour='search-btn']",
              title: "البحث السريع",
              text: "من هنا تبحث في كل مقالات المنصة وعناوينها وأفكارها فورًا.",
            },
            {
              selector: "[data-tour='account-avatar']",
              title: "تسجيل الدخول وحسابك",
              text: "من هنا تسجّل دخولك بحساب جوجل بضغطة واحدة لحفظ المقالات، والمشاركة في الحوار، ومتابعة رصيد أثرك وإطاراتك وإعداداتك.",
            },
          ]}
        />

        <section className="relative overflow-hidden pt-22 pb-10 text-center sm:pt-28 sm:pb-14">
          <div
            aria-hidden
            className="pointer-events-none absolute inset-x-0 top-0 h-72 opacity-60"
            style={{
              background:
                "radial-gradient(60% 100% at 50% 0%, var(--accent-soft) 0%, transparent 70%)",
            }}
          />
          <div className="relative mx-auto max-w-3xl px-4 sm:px-6">
            <h1 className="font-body text-4xl font-bold leading-[1.6] sm:text-5xl sm:leading-[1.6]" style={{ color: "var(--ink)" }}>
              {cfg?.SITE_NAME ?? "كلام له لازمة"}
            </h1>
            <div className="mx-auto my-5 h-[3px] w-24 rounded-full" style={{ background: "linear-gradient(90deg, var(--accent), var(--accent-strong))" }} />
            <p className="font-body text-xl leading-9 sm:text-2xl sm:leading-10" style={{ color: "var(--ink-muted)" }}>
              {(cfg?.WELCOME_MESSAGE ?? "مش كل كلام لازم يتقال.. بس فيه كلام له لازمة.").split("\n").map((line, i) => (
                <span key={i}>
                  {i > 0 && <br />}
                  {line}
                </span>
              ))}
            </p>
          </div>
        </section>

        <section id="latest-articles" className="mx-auto max-w-5xl scroll-mt-24 px-4 pb-16 sm:px-6">
          <div className="mb-6 flex flex-col items-start gap-1.5 sm:mb-8 sm:flex-row sm:items-center sm:justify-between">
            <h2 className="font-ui text-2xl font-bold" style={{ color: "var(--ink)" }}>
              أحدث ما له لازمة
            </h2>
            <Link
              href="/about#publishing-schedule"
              className="group font-ui inline-flex flex-wrap items-center gap-x-2 gap-y-1 py-0.5 text-xs font-medium transition-all duration-300 sm:rounded-full sm:border sm:border-(--border) sm:bg-(--surface) sm:px-3.5 sm:py-1.5 sm:font-semibold sm:hover:border-(--accent) sm:hover:bg-(--accent-soft)"
              style={{ color: "var(--ink-muted)" }}
            >
              <span
                className="h-1.5 w-1.5 shrink-0 rounded-full transition-colors group-hover:bg-(--accent-strong)"
                style={{ background: "var(--accent)" }}
                aria-hidden
              />
              <span className="transition-colors group-hover:text-(--accent-strong)">
                مقالان أسبوعيًا · الإثنين والخميس
              </span>
              <span
                className="inline-flex items-center gap-1 font-semibold transition-colors sm:hidden"
                style={{ color: "var(--accent-strong)" }}
              >
                <span>· عرض الجدول</span>
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                  className="transition-transform duration-300 group-hover:-translate-x-0.5"
                >
                  <path d="M19 12H5" />
                  <path d="m11 6-6 6 6 6" />
                </svg>
              </span>
              <svg
                width="13"
                height="13"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden
                className="hidden transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:text-(--accent-strong) sm:inline-block"
              >
                <path d="M19 12H5" />
                <path d="m11 6-6 6 6 6" />
              </svg>
            </Link>
          </div>

          {articles.length === 0 ? (
            <div
              className="rounded-2xl border border-dashed p-12 text-center"
              style={{ borderColor: "var(--border)", color: "var(--ink-muted)" }}
            >
              <p className="font-body text-lg leading-9">
                الكلام الأول الذي «له لازمة» قادم قريبًا..
                <br />
                الجاري الآن اختيار الكلمات التي تستحق.
              </p>
            </div>
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {articles.map((a, i) => (
                <ArticleCard
                  key={a.id}
                  index={i}
                  article={{
                    id: a.id,
                    slug: a.slug,
                    title: a.title,
                    summary: a.summary,
                    readingTimeSec: a.readingTimeSec,
                    publishedAt: a.publishedAt,
                    section: a.section ? { name: a.section.name, slug: a.section.slug } : null,
                  }}
                />
              ))}
            </div>
          )}
        </section>

        <Suspense fallback={null}>
          <PersonalizedShelfStream />
        </Suspense>

        <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6">
          <h2 className="font-ui mb-8 text-2xl font-bold" style={{ color: "var(--ink)" }}>
            الأقسام
          </h2>
          <div id="sections-grid" className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {sections.map((s) => {
              const customColor = s.color || "#a16a1f";
              const hasCustom = Boolean(s.color);
              return (
                <Link
                  key={s.slug}
                  href={`/section/${s.slug}`}
                  className={`group relative overflow-hidden rounded-2xl border p-5 shadow-soft transition-all duration-500 ease-fluid hover:-translate-y-1 hover:shadow-lift ${hasCustom ? "section-card-custom" : ""}`}
                  style={
                    hasCustom
                      ? ({ "--sec-color": customColor } as CSSProperties)
                      : { background: "var(--surface)", borderColor: "var(--border)" }
                  }
                >
                  <div className="flex items-center gap-2.5">
                    {s.icon && (
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-lg ${hasCustom ? "section-card-icon" : ""}`}
                        style={hasCustom ? undefined : { backgroundColor: "var(--accent-soft)" }}
                        aria-hidden
                      >
                        {s.icon}
                      </span>
                    )}
                    <h3
                      className={`font-ui text-lg font-bold transition-colors ${hasCustom ? "section-card-title" : ""}`}
                      style={hasCustom ? undefined : { color: "var(--ink)" }}
                    >
                      {s.name}
                    </h3>
                  </div>
                  <p className="font-body mt-2 line-clamp-2 text-sm leading-8" style={{ color: "var(--ink-muted)" }}>
                    {s.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </section>

        <section className="mx-auto max-w-5xl px-4 pb-16 sm:px-6 sm:pb-20">
          <div className="rounded-3xl border p-8 sm:p-10" style={{ background: "var(--bg-soft)", borderColor: "var(--border)" }}>
            <h2 className="font-ui mb-2 text-center text-2xl font-bold" style={{ color: "var(--ink)" }}>
              لماذا هنا؟
            </h2>
            <p className="mb-8 text-center text-sm" style={{ color: "var(--ink-muted)" }}>
              لأن وقتك أمانة.. والكلام الذي لا يُحسب لا يستحق شاشتك.
            </p>
            <div className="grid gap-6 sm:grid-cols-3">
              {PHILOSOPHY.map((p) => (
                <div key={p.title} className="text-center">
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full" style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M20 6 9 17l-5-5" />
                    </svg>
                  </div>
                  <h3 className="font-ui font-bold" style={{ color: "var(--ink)" }}>{p.title}</h3>
                  <p className="font-body mt-2 text-sm leading-8" style={{ color: "var(--ink-muted)" }}>{p.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </main>
      <PushPromptCapsule />
      <SiteFooter />
    </>
  );
}
