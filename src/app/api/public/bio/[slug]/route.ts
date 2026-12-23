import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { bioGallery, bioLinks, bioPages } from "@/db/schema";

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const db = await getDb();

    const [page] = await db
      .select()
      .from(bioPages)
      .where(and(eq(bioPages.slug, slug), eq(bioPages.isPublished, 1)))
      .limit(1);

    if (!page) {
      return NextResponse.json(
        { error: "Không tìm thấy trang Bio." },
        { status: 404 }
      );
    }

    const [links, gallery] = await Promise.all([
      db
        .select()
        .from(bioLinks)
        .where(
          and(eq(bioLinks.bioPageId, page.id), eq(bioLinks.isActive, 1))
        )
        .orderBy(asc(bioLinks.sortOrder)),
      db
        .select()
        .from(bioGallery)
        .where(eq(bioGallery.bioPageId, page.id))
        .orderBy(asc(bioGallery.sortOrder)),
    ]);

    return NextResponse.json({
      bio: {
        ...page,
        isPublished: true,
      },
      links: links.map((l) => ({
        ...l,
        highlight: l.highlight === 1,
        isActive: true,
      })),
      gallery,
    });
  } catch (error) {
    console.error("GET /api/public/bio/[slug] error:", error);
    return NextResponse.json(
      { error: "Không thể tải trang Bio." },
      { status: 500 }
    );
  }
}
