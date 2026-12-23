import { NextResponse } from "next/server";
import { asc, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { bioGallery, bioLinks, bioPages, clubs } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { isValidBioThemeId } from "@/lib/belts";
import { slugify } from "@/lib/format";

const linkItemSchema = z.object({
  id: z.string().optional(),
  label: z.string().trim().min(1, "Tên liên kết không được để trống"),
  url: z.string().trim().min(1, "Đường dẫn liên kết không được để trống"),
  icon: z.string().trim().default("link"),
  highlight: z.boolean().default(false),
  is_active: z.boolean().default(true),
});

const updateBioSchema = z.object({
  slug: z.string().trim().min(2, "Slug phải có ít nhất 2 ký tự"),
  title: z.string().trim().min(2, "Vui lòng nhập tên võ đường / CLB"),
  subtitle: z.string().trim().nullable().optional(),
  avatar_url: z.string().trim().nullable().optional(),
  theme_id: z
    .string()
    .trim()
    .default("crimson")
    .refine((val) => isValidBioThemeId(val), {
      message: "Mã màu giao diện không hợp lệ (hỗ trợ tên theme hoặc mã hex #RRGGBB).",
    }),
  phone_hotline: z.string().trim().nullable().optional(),
  address: z.string().trim().nullable().optional(),
  schedule_summary: z.string().trim().nullable().optional(),
  is_published: z.boolean().default(true),
  links: z.array(linkItemSchema).optional(),
});

async function getOrCreateClubBio(clubId: string) {
  const db = await getDb();
  const pages = await db
    .select()
    .from(bioPages)
    .where(eq(bioPages.clubId, clubId))
    .limit(1);
  if (pages.length > 0) return pages[0];

  const [club] = await db
    .select()
    .from(clubs)
    .where(eq(clubs.id, clubId))
    .limit(1);

  const baseSlug = slugify(club?.name || club?.code || clubId) || `clb-${clubId}`;
  const uniqueSlug = `${baseSlug}-${crypto.randomUUID().slice(0, 4)}`;

  const [created] = await db
    .insert(bioPages)
    .values({
      id: `bio_${crypto.randomUUID().slice(0, 8)}`,
      clubId,
      slug: uniqueSlug,
      title: club?.name || "CLB Võ Thuật DojoMaster",
      subtitle: "Đào tạo võ thuật, rèn luyện thể chất & kỷ luật",
      themeId: "crimson",
      phoneHotline: club?.phone || null,
      address: club?.address || null,
      scheduleSummary: "17:30 - 20:30",
      isPublished: 1,
    })
    .returning();
  return created;
}

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const db = await getDb();
    const page = await getOrCreateClubBio(session.clubId);

    const [links, gallery] = await Promise.all([
      db
        .select()
        .from(bioLinks)
        .where(eq(bioLinks.bioPageId, page.id))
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
        isPublished: page.isPublished === 1,
      },
      links: links.map((l) => ({
        ...l,
        highlight: l.highlight === 1,
        isActive: l.isActive === 1,
      })),
      gallery,
    });
  } catch (error) {
    console.error("GET /api/bio error:", error);
    return NextResponse.json(
      { error: "Không thể tải cấu hình Trang Bio." },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = updateBioSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const page = await getOrCreateClubBio(session.clubId);
    const data = parsed.data;
    const cleanSlug = slugify(data.slug) || page.slug;

    const [updatedPage] = await db
      .update(bioPages)
      .set({
        slug: cleanSlug,
        title: data.title,
        subtitle: data.subtitle ?? null,
        avatarUrl:
          data.avatar_url !== undefined
            ? data.avatar_url || null
            : page.avatarUrl,
        themeId: data.theme_id,
        phoneHotline: data.phone_hotline ?? null,
        address: data.address ?? null,
        scheduleSummary: data.schedule_summary ?? null,
        isPublished: data.is_published ? 1 : 0,
        updatedAt: sql`datetime('now')`,
      })
      .where(eq(bioPages.id, page.id))
      .returning();

    if (data.links !== undefined) {
      await db.delete(bioLinks).where(eq(bioLinks.bioPageId, page.id));
      for (let i = 0; i < data.links.length; i++) {
        const item = data.links[i];
        await db.insert(bioLinks).values({
          id: item.id?.startsWith("lnk_")
            ? item.id
            : `lnk_${crypto.randomUUID().slice(0, 8)}`,
          bioPageId: page.id,
          label: item.label,
          url: item.url,
          icon: item.icon || "link",
          highlight: item.highlight ? 1 : 0,
          sortOrder: i,
          isActive: item.is_active ? 1 : 0,
        });
      }
    }

    const [links, gallery] = await Promise.all([
      db
        .select()
        .from(bioLinks)
        .where(eq(bioLinks.bioPageId, page.id))
        .orderBy(asc(bioLinks.sortOrder)),
      db
        .select()
        .from(bioGallery)
        .where(eq(bioGallery.bioPageId, page.id))
        .orderBy(asc(bioGallery.sortOrder)),
    ]);

    return NextResponse.json({
      bio: {
        ...updatedPage,
        isPublished: updatedPage.isPublished === 1,
      },
      links: links.map((l) => ({
        ...l,
        highlight: l.highlight === 1,
        isActive: l.isActive === 1,
      })),
      gallery,
    });
  } catch (error) {
    console.error("PUT /api/bio error:", error);
    const msg =
      error instanceof Error && error.message.includes("UNIQUE")
        ? "Đường dẫn (slug) này đã được CLB khác sử dụng. Vui lòng chọn slug khác."
        : "Không thể lưu Trang Bio.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
