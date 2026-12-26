import type { Metadata } from "next";
import Link from "next/link";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { OG_LIGHT_IMAGE } from "@/app/article/article-view";
import { getActiveSections } from "@/lib/db-queries";

export const revalidate = 3600;

const ABOUT_DESC =
  "فلسفة «كلام له لازمة» ومعايير النشر الصارمة ومواعيد النشر الهادئة قبل أن يرى أي مقال النور.";

export const metadata: Metadata = {
  title: "عن المنصة",
  description: ABOUT_DESC,
  alternates: { canonical: "/about" },
  openGraph: {
    type: "website",
    url: "/about",
    title: "عن المنصة | كلام له لازمة",
    description: ABOUT_DESC,
    images: [{ url: OG_LIGHT_IMAGE, width: 1200, height: 630, alt: "عن منصة كلام له لازمة" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "عن المنصة | كلام له لازمة",
    description: ABOUT_DESC,
    images: [OG_LIGHT_IMAGE],
  },
};

const CHECKLIST = [
  "هل يضيف المقال قيمة حقيقية قابلة للإحساس أو التطبيق؟",
  "هل هو خالٍ من الحشو والتكرار والسطحية؟",
  "هل الفكرة واضحة من العنوان والمختصر دون تشتيت؟",
  "هل اللغة فصحى بيضاء رصينة ومحترمة ومخالصة للقارئ؟",
  "هل تم التحقق الحرفي من كل آية قرآنية (النص والسورة والرقم) وصحة كل حديث (لا ضعيف ولا موضوع)؟",
  "هل يخلو المقال من الفتوى بغير علم أو التمييع في الثوابت الشرعية؟",
  "هل الفكرة والأمثلة والغلاف مناسبة لجميع الأعمار والأسر؟",
  "هل النسخة المشكولة دقيقة إعرابيًا وتشكيليًا مع ضبط تنوين الفتح قبل الألف؟",
  "هل يحترم المقال وقت القارئ ويخلو من أساليب الإثارة أو الاستفزاز أو تشتيت الانتباه؟",
  "هل تستحق هذه الكلمات أن تكون «لازمة» يرجع إليها القارئ؟",
];

function getCairoPublishTimeLabel(): string {
  try {
    const now = new Date();
    const utc19 = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 19, 0, 0));
    const formatted = new Intl.DateTimeFormat("ar-EG", {
      timeZone: "Africa/Cairo",
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    }).format(utc19);
    return `الساعة ${formatted}`;
  } catch {
    return "الساعة ٩:٠٠ م";
  }
}

const SCHEDULE_CADENCE: {
  day: string;
  note: string;
  matchSlugs: string[];
  matchNames: string[];
  fallbackName: string;
  fallbackSlug: string;
  fallbackDesc: string;
  fallbackAccent: string;
  fallbackIcon: string;
}[] = [
  {
    day: "الإثنين",
    note: "بداية الأسبوع",
    matchSlugs: ["موازين", "mawazeen"],
    matchNames: ["موازين"],
    fallbackName: "موازين",
    fallbackSlug: "موازين",
    fallbackDesc: "نزِن القرارات والقيم والأفكار بعينٍ صافية وميزانٍ رصين.",
    fallbackAccent: "#5b6b8c",
    fallbackIcon: "⚖️",
  },
  {
    day: "الخميس",
    note: "ليلة الجمعة",
    matchSlugs: ["الإسلام-والحياة", "islam-and-life"],
    matchNames: ["الإسلام والحياة"],
    fallbackName: "الإسلام والحياة",
    fallbackSlug: "الإسلام-والحياة",
    fallbackDesc: "من هدي الإسلام نرى الحياة بميزانٍ من رحمةٍ وعدلٍ وقيم.",
    fallbackAccent: "#3d7a6a",
    fallbackIcon: "💡",
  },
];

export default async function AboutPage() {
  const publishTimeLabel = getCairoPublishTimeLabel();
  const dbSections = (await getActiveSections().catch(() => [])) ?? [];

  const SCHEDULE_SLOTS = SCHEDULE_CADENCE.map((slot) => {
    const matched = dbSections.find(
      (s) => slot.matchSlugs.includes(s.slug) || slot.matchNames.includes(s.name),
    );
    return {
      day: slot.day,
      note: slot.note,
      section: matched?.name ?? slot.fallbackName,
      href: `/section/${matched?.slug ?? slot.fallbackSlug}`,
      desc: matched?.description || slot.fallbackDesc,
      time: publishTimeLabel,
      zone: "بتوقيت القاهرة",
      accent: matched?.color || slot.fallbackAccent,
      icon: matched?.icon || slot.fallbackIcon,
    };
  });

  return (
    <>
      <SiteHeader />
      <main className="flex-1">
        <section className="mx-auto max-w-3xl px-4 pt-20 pb-6 text-center sm:px-6 sm:pt-24 sm:pb-8">
          <h1 className="font-body text-4xl font-bold leading-[1.6]" style={{ color: "var(--ink)" }}>
            عن المنصة
          </h1>
          <div className="mx-auto my-5 h-[3px] w-16 rounded-full" style={{ background: "linear-gradient(90deg, var(--accent), var(--accent-strong))" }} />
          <p className="font-body text-xl leading-10" style={{ color: "var(--ink-muted)" }}>
            مش كل كلام لازم يتقال.. بس فيه كلام له لازمة.
          </p>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-10 sm:px-6">
          <div className="font-body space-y-6 text-lg leading-10" style={{ color: "var(--ink)" }}>
            <p>
              وُلدت «كلام له لازمة» من قناعة بسيطة: أن فضاء المعرفة العربي يحتاج نقاءً أكثر مما يحتاج
              كثرة. نحيط أنفسنا بتيار لا يتوقف من المقالات السطحية، والعناوين المصدومة، والإعلانات
              التي تطارد القارئ من أول سطر إلى آخره. قررنا أن نبني العكس تمامًا: مكان هادئ، نظيف،
              محترم لذهن قارئه ووقته.
            </p>
            <p>
              هنا لا ننشر إلا ما مرّ عبر فحص أخلاقي وشرعي صارم قبل النشر، وتُقدَّم المقالات بنسختين:
              نسخة انسيابية للقراءة السريعة، ونسخة مشكولة بالكامل لطلاب اللغة ومحبي القراءة المتقنة،
              لأن العربية تستحق هذه العناية.
            </p>
            <p>
              كما يمكنك الاستماع إلى المقالات صوتيًا مع تتبع حي للكلمات، ومحاورة أفكار كل مقال بعمق
              عبر المحاور الفكري، والمشاركة في حوار منضبط يصون الكلمة الطيبة ويقدّر أثر القارئ.
            </p>
            <p>
              لا نطاردك بإشعارات، ولا نبيع بياناتك، ولا نعترض رؤيتك بإعلانات، ولا نصنع محتوى يستنزف
              تركيزك أو يُشغلك عمّا هو أولى. المقياس واحد: إن لم يكن لهذا الكلام لازمة، فهو ليس منّا.
            </p>
          </div>
        </section>

        <section className="mx-auto max-w-3xl px-4 pb-12 sm:px-6">
          <h2 className="font-ui mb-6 text-2xl font-bold" style={{ color: "var(--ink)" }}>
            معايير «كلام له لازمة» قبل النشر
          </h2>
          <ol className="space-y-3">
            {CHECKLIST.map((item, i) => (
              <li
                key={i}
                className="flex items-start gap-4 rounded-2xl border p-5 shadow-soft"
                style={{ background: "var(--surface)", borderColor: "var(--border)" }}
              >
                <span
                  className="font-ui mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold"
                  style={{ background: "var(--accent-soft)", color: "var(--accent-strong)" }}
                >
                  {new Intl.NumberFormat("ar-EG").format(i + 1)}
                </span>
                <p className="font-body leading-9" style={{ color: "var(--ink)" }}>
                  {item}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section id="publishing-schedule" className="mx-auto max-w-3xl scroll-mt-24 px-4 pb-16 sm:px-6 sm:pb-20">
          <div className="mb-6 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-ui text-2xl font-bold" style={{ color: "var(--ink)" }}>
              إيقاع النشر واحترام وقتك
            </h2>
            <span className="font-ui text-xs" style={{ color: "var(--ink-muted)" }}>
              آخر تحديث: ديسمبر ٢٠٢٦
            </span>
          </div>

          <div
            className="overflow-hidden rounded-2xl border shadow-soft"
            style={{ background: "var(--surface)", borderColor: "var(--border)" }}
          >
            {SCHEDULE_SLOTS.map((slot, index) => (
              <Link
                key={slot.href}
                href={slot.href}
                className={`group flex flex-col gap-3 p-5 transition-colors hover:bg-[var(--bg-soft)] sm:flex-row sm:items-center sm:justify-between sm:p-6 ${
                  index > 0 ? "border-t" : ""
                }`}
                style={{ borderColor: "var(--border)" }}
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg"
                    style={{ backgroundColor: `${slot.accent}18`, color: slot.accent }}
                    aria-hidden="true"
                  >
                    {slot.icon}
                  </span>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-ui text-lg font-bold" style={{ color: "var(--ink)" }}>
                        قسم «{slot.section}»
                      </h3>
                      <span
                        className="font-ui text-sm transition-transform duration-200 group-hover:-translate-x-1"
                        style={{ color: "var(--ink-muted)" }}
                        aria-hidden="true"
                      >
                        ←
                      </span>
                    </div>
                    <p className="font-body mt-1 text-sm leading-7" style={{ color: "var(--ink-muted)" }}>
                      {slot.desc}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-baseline gap-2 pr-[54px] text-xs sm:flex-col sm:items-end sm:gap-1 sm:pr-0 sm:text-left">
                  <span className="font-ui text-sm font-bold" style={{ color: "var(--ink)" }}>
                    {slot.day}
                    <span className="mx-1.5 font-normal" style={{ color: "var(--ink-muted)" }}>
                      ·
                    </span>
                    <span className="font-medium" style={{ color: "var(--ink-muted)" }}>
                      {slot.note}
                    </span>
                  </span>
                  <span className="font-ui text-xs" style={{ color: "var(--ink-muted)" }}>
                    {slot.time} {slot.zone}
                  </span>
                </div>
              </Link>
            ))}

            <div
              className="border-t px-5 py-4 sm:px-6 sm:py-5"
              style={{ background: "var(--bg-soft)", borderColor: "var(--border)" }}
            >
              <p className="font-body text-sm leading-8 sm:text-[15px]" style={{ color: "var(--ink-muted)" }}>
                مقالاتنا لا تفوت؛ اختيرت المواعيد بعيدًا عن أوقات الصلاة، وإن وصلك إشعارنا وأنت في
                صلاةٍ أو وردِ قرآنٍ أو مع أهلك أو في عملٍ أو دراسةٍ نافعة، فدَعْه لوقت فراغك،
                فالكلام النافع ينتظر، أما أوقات الطاعة والبرّ فلا تُؤجَّل.
              </p>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
