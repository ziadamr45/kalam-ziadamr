import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { getPersonalizedArticles } from "@/lib/db-queries";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await auth().catch(() => null);
  const userId = session?.user?.id ?? null;
  if (!userId) {
    return NextResponse.json({ articles: [] }, { status: 401 });
  }

  const personalized = await getPersonalizedArticles(userId);
  const articles = personalized.map((a) => ({
    id: a.id,
    slug: a.slug,
    title: a.title,
    summary: a.summary,
    readingTimeSec: a.readingTimeSec,
    reason: a.reason,
    section: a.section ? { name: a.section.name, slug: a.section.slug } : null,
  }));

  return NextResponse.json(
    { articles },
    { headers: { "Cache-Control": "no-store, private" } },
  );
}
