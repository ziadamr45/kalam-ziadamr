import { NextResponse } from "next/server";
import { getPublishedSlugByShortCode, safeDecodeSlug } from "@/lib/db-queries";

/**
 * المسار القصير للمقالات: /a/<code>
 * سلَج المقال عربي، فيُرمَّز في بعض التطبيقات (تليجرام مثلًا) إلى %D9%87…
 * هذا المسار يعطي رابطًا ASCII قصيرًا يقود إلى المقال نفسه بتحويل دائم 308.
 * العنوان الأساسي يبقى /article/<slug> كما هو — وهو الـcanonical في الميتاداتا
 * وفي خريطة الموقع، فلا أثر على السيو من هذا المسار.
 */
export const dynamic = "force-dynamic";

const NOT_FOUND_BODY = "لا يوجد مقال بهذا الرمز";

export async function GET(
  request: Request,
  ctx: { params: Promise<{ code: string }> },
) {
  const { code } = await ctx.params;
  const slug = await getPublishedSlugByShortCode(safeDecodeSlug(code ?? ""));

  if (!slug) {
    return new NextResponse(NOT_FOUND_BODY, {
      status: 404,
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  const target = new URL(`/article/${encodeURIComponent(slug)}`, request.url);
  /* نُبقي معاملات الرابط الأصلية (utm وغيره) كما هي بعد التحويل */
  target.search = new URL(request.url).search;
  return NextResponse.redirect(target, 308);
}
