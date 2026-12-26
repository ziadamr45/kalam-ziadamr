import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/error-alert";
import { secretMatches } from "@/lib/secure-compare";

/**
 * إعادة التحقق الفوري (On-Demand ISR)
 * تستدعيه لوحة التحكم لحظة النشر لتظهر المقالات فورًا دون انتظار 5 دقائق
 * + إبطال وسوم الكاش (site-config) لحظة تعديل التكوين السيادي
 */
export async function POST(request: Request) {
  /* مقارنة ثابتة الزمن — سد هجمات التوقيت على سر إعادة التحقق */
  if (!secretMatches(request.headers.get("x-revalidate-secret"), process.env.REVALIDATE_SECRET)) {
    return NextResponse.json({ error: "غير مصرح" }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      paths?: string[];
      slug?: string;
      shortCode?: string;
      layout?: boolean;
      tag?: string;
      tags?: string[];
    };

    /* إبطال وسوم الكاش — تكوين المنصة السيادي أو الأقسام الحية أو غيرها */
    if (body.tag) {
      revalidateTag(body.tag);
    }
    /* وسوم متعددة — تُمرر من لوحة التحكم في عملية واحدة */
    if (Array.isArray(body.tags) && body.tags.length > 0) {
      for (const t of body.tags) revalidateTag(String(t));
    }

    const paths = body.paths?.length ? body.paths : [];

    for (const path of paths) {
      /* layout: إعادة تحقق على مستوى التخطيط المشترك — تُحدّث القائمة
         الجانبية (الأقسام الحية) في كل الصفحات فورًا، تُستخدم عند
         إضافة/تعديل/حذف قسم من لوحة التحكم */
      revalidatePath(path, body.layout ? "layout" : undefined);
    }

    /* إعادة تحقق صريحة على مستوى صفحة المقال الديناميكي (السلَج + المسار القصير) لحظة النشر */
    let shortCode = body.shortCode?.trim() || null;
    if (body.slug) {
      revalidatePath(`/article/${body.slug}`, "page");
      if (!shortCode) {
        const found = await prisma.article
          .findFirst({ where: { slug: body.slug }, select: { shortCode: true } })
          .catch(() => null);
        shortCode = found?.shortCode ?? null;
      }
    }
    if (shortCode) {
      revalidatePath(`/a/${shortCode}`, "page");
    }

    return NextResponse.json({ ok: true, revalidated: paths, shortCode });
  } catch (err) {
    await recordServerError({ err, app: "PUBLIC", path: "/api/revalidate", method: request.method, requestId: request.headers.get("x-kalam-rid"), url: `${process.env.NEXT_PUBLIC_ADMIN_URL ?? ""}/system?tab=errors` });
    return NextResponse.json({ error: "فشل إعادة التحقق" }, { status: 500 });
  }
}
