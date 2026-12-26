import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recordServerError } from "@/lib/error-alert";

/* حد معدل بسيط في الذاكرة: 20 تصويتًا/دقيقة لكل زائر */
const rateBuckets = new Map<string, number[]>();

function allow(fp: string): boolean {
  const now = Date.now();
  const window = 60_000;
  const arr = (rateBuckets.get(fp) ?? []).filter((t) => now - t < window);
  if (arr.length >= 20) {
    rateBuckets.set(fp, arr);
    return false;
  }
  arr.push(now);
  rateBuckets.set(fp, arr);
  return true;
}

/* قراءة خفيفة لحالة التصويت — تستخدمها صفحة المقال الثابتة (ISR) لجلب
   تصويت الزائر الحالي وتحديث الأرقام بعد تركيب الصفحة في المتصفح */
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const articleId = searchParams.get("articleId");
    const fp = searchParams.get("fp");
    if (!articleId) {
      return NextResponse.json({ error: "معرف المقال مطلوب" }, { status: 400 });
    }

    const session = await auth();
    const userId = session?.user?.id || null;

    const [grouped, mine] = await Promise.all([
      prisma.interaction.groupBy({
        by: ["value"],
        where: { articleId },
        _count: { value: true },
      }),
      userId || fp
        ? prisma.interaction.findUnique({
            where: userId
              ? { articleId_userId: { articleId, userId } }
              : { articleId_visitorFp: { articleId, visitorFp: fp as string } },
            select: { value: true },
          })
        : Promise.resolve(null),
    ]);

    const likes = grouped.find((g) => g.value === 1)?._count.value ?? 0;
    const dislikes = grouped.find((g) => g.value === -1)?._count.value ?? 0;

    return NextResponse.json({ likes, dislikes, myVote: mine?.value ?? null });
  } catch (err) {
    await recordServerError({ err, app: "PUBLIC", path: "/api/interactions", method: request.method, requestId: request.headers.get("x-kalam-rid"), url: `${process.env.NEXT_PUBLIC_ADMIN_URL ?? ""}/system?tab=errors` });
    return NextResponse.json({ error: "خطأ داخلي" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    /* بوابة المصادقة الإلزامية: التصويت على المقال للأعضاء المسجلين حصرًا
       (مطابقة شروط الاستخدام — الزائر يقرأ فقط ولا يولّد أثرًا).
       الفحص أولًا قبل قراءة أي مدخلات — لا يقبل المسار أي طلب مجهول. */
    const session = await auth();
    const userId = session?.user?.id || null;
    if (!userId) {
      return NextResponse.json(
        { error: "التصويت متاح فقط للأعضاء المسجلين.", code: "LOGIN_REQUIRED" },
        { status: 401 },
      );
    }

    const body = (await request.json()) as {
      articleId?: string;
      value?: number;
      fp?: string;
    };

    const { articleId, value } = body;
    if (!articleId || (value !== 1 && value !== -1)) {
      return NextResponse.json({ error: "بيانات غير صالحة" }, { status: 400 });
    }

    if (!allow(userId)) {
      return NextResponse.json({ error: "طلبات كثيرة جدًا، مهّل قليلًا" }, { status: 429 });
    }

    /* تفرد التصويت: بهوية العضو المسجل حصرًا */
    const where = { articleId_userId: { articleId, userId } } as const;

    const existing = await prisma.interaction.findUnique({ where });

    let myVote: number | null;

    if (existing && existing.value === value) {
      /* نقرة ثانية على نفس التصويت = إلغاء (idempotent ضد النقرات المتسابقة) */
      await prisma.interaction.deleteMany({ where: { id: existing.id } });
      myVote = null;
    } else {
      try {
        await prisma.interaction.upsert({
          where,
          create: { articleId, value, userId, visitorFp: null },
          update: { value },
        });
      } catch (e: unknown) {
        /* سباق تزامن: P2002 (صف اتعمل في اللحظة نفسها) أو P2025 (صف اختفى بين
           القراءة والكتابة) — الاتنين بيترجعوا لحالة سليمة بدل 500 للعميل. */
        const code = (e as { code?: string })?.code;
        if (code === "P2002" || code === "P2025") {
          try {
            await prisma.interaction.upsert({
              where,
              create: { articleId, value, userId, visitorFp: null },
              update: { value },
            });
          } catch (retryErr) {
            const retryCode = (retryErr as { code?: string })?.code;
            if (retryCode !== "P2002" && retryCode !== "P2025") throw retryErr;
            /* سباق نادر جدًا: الصف بيتغيّر تحت إيدينا — نعتبره بلا تصويت بدل 500 */
            myVote = null;
          }
        } else {
          throw e;
        }
      }
      myVote = value;
    }

    const grouped = await prisma.interaction.groupBy({
      by: ["value"],
      where: { articleId },
      _count: { value: true },
    });

    const likes = grouped.find((g) => g.value === 1)?._count.value ?? 0;
    const dislikes = grouped.find((g) => g.value === -1)?._count.value ?? 0;

    return NextResponse.json({ likes, dislikes, myVote });
  } catch (err) {
    await recordServerError({ err, app: "PUBLIC", path: "/api/interactions", method: request.method, requestId: request.headers.get("x-kalam-rid"), url: `${process.env.NEXT_PUBLIC_ADMIN_URL ?? ""}/system?tab=errors` });
    return NextResponse.json({ error: "خطأ داخلي" }, { status: 500 });
  }
}
