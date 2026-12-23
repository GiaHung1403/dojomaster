import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { bioPages, clubs, students, users } from "@/db/schema";
import { getServerSession, hashPassword } from "@/lib/auth";
import { slugify } from "@/lib/format";

const createClubSchema = z.object({
  name: z.string().trim().min(2, "Vui lòng nhập tên câu lạc bộ"),
  code: z
    .string()
    .trim()
    .min(2, "Mã CLB phải có ít nhất 2 ký tự")
    .max(20, "Mã CLB tối đa 20 ký tự"),
  address: z.string().trim().optional().nullable(),
  phone: z.string().trim().optional().nullable(),
  bank_info: z.string().trim().optional().nullable(),
  bio_slug: z.string().trim().optional().nullable(),
  // Optional: create initial club admin account together
  admin_email: z
    .string()
    .trim()
    .email("Email tài khoản Admin không hợp lệ")
    .optional()
    .or(z.literal("")),
  admin_full_name: z.string().trim().optional().or(z.literal("")),
  admin_password: z.string().optional().or(z.literal("")),
});

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const db = await getDb();
    const clubRows =
      session.role === "super_admin"
        ? await db.select().from(clubs).orderBy(desc(clubs.createdAt))
        : await db
            .select()
            .from(clubs)
            .where(eq(clubs.id, session.clubId));

    const [allStudents, allUsers, allBios] = await Promise.all([
      session.role === "super_admin"
        ? db.select({ clubId: students.clubId }).from(students)
        : db
            .select({ clubId: students.clubId })
            .from(students)
            .where(eq(students.clubId, session.clubId)),
      session.role === "super_admin"
        ? db.select({ clubId: users.clubId }).from(users)
        : db
            .select({ clubId: users.clubId })
            .from(users)
            .where(eq(users.clubId, session.clubId)),
      session.role === "super_admin"
        ? db.select({ clubId: bioPages.clubId, slug: bioPages.slug }).from(bioPages)
        : db
            .select({ clubId: bioPages.clubId, slug: bioPages.slug })
            .from(bioPages)
            .where(eq(bioPages.clubId, session.clubId)),
    ]);

    const bioMap = new Map(allBios.map((b) => [b.clubId, b.slug]));

    const enriched = clubRows.map((c) => ({
      ...c,
      studentCount: allStudents.filter((s) => s.clubId === c.id).length,
      userCount: allUsers.filter((u) => u.clubId === c.id).length,
      bioSlug: bioMap.get(c.id) ?? null,
    }));

    return NextResponse.json({ clubs: enriched });
  } catch (error) {
    console.error("GET /api/clubs error:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách câu lạc bộ." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }
    if (session.role !== "super_admin") {
      return NextResponse.json(
        { error: "Chỉ Quản trị Hệ thống (Super Admin) mới có quyền tạo CLB mới." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = createClubSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const createAdmin = Boolean(data.admin_email?.trim());
    if (createAdmin) {
      if (!data.admin_full_name?.trim()) {
        return NextResponse.json(
          { error: "Vui lòng nhập họ tên cho tài khoản Admin CLB mới." },
          { status: 400 }
        );
      }
      if (!data.admin_password || data.admin_password.length < 6) {
        return NextResponse.json(
          { error: "Mật khẩu tài khoản Admin phải có ít nhất 6 ký tự." },
          { status: 400 }
        );
      }
    }

    const db = await getDb();
    const clubId = `club_${crypto.randomUUID().slice(0, 8)}`;
    const cleanCode = data.code
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "");
    if (cleanCode.length < 2) {
      return NextResponse.json(
        { error: "Mã CLB chỉ gồm chữ cái không dấu và số (tối thiểu 2 ký tự)." },
        { status: 400 }
      );
    }

    const baseSlug =
      slugify(data.bio_slug || data.name || cleanCode) || cleanCode.toLowerCase();

    const existingSlug = await db
      .select({ id: bioPages.id })
      .from(bioPages)
      .where(eq(bioPages.slug, baseSlug))
      .limit(1);
    const bioSlug =
      existingSlug.length > 0
        ? `${baseSlug}-${crypto.randomUUID().slice(0, 4)}`
        : baseSlug;

    if (createAdmin && data.admin_email) {
      const existingEmail = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.email, data.admin_email.toLowerCase()))
        .limit(1);
      if (existingEmail.length > 0) {
        return NextResponse.json(
          { error: "Email tài khoản Admin này đã tồn tại trên hệ thống." },
          { status: 400 }
        );
      }
    }

    const [createdClub] = await db
      .insert(clubs)
      .values({
        id: clubId,
        name: data.name,
        code: cleanCode,
        address: data.address?.trim() || null,
        phone: data.phone?.trim() || null,
        bankInfo: data.bank_info?.trim() || null,
        status: "active",
      })
      .returning();

    // Auto-create default Bio Page for this club
    await db.insert(bioPages).values({
      id: `bio_${crypto.randomUUID().slice(0, 8)}`,
      clubId: createdClub.id,
      slug: bioSlug,
      title: createdClub.name,
      subtitle: "Đào tạo võ thuật, rèn luyện thể chất & kỷ luật",
      themeId: "crimson",
      phoneHotline: createdClub.phone,
      address: createdClub.address,
      scheduleSummary: "17:30 - 20:30",
      isPublished: 1,
    });

    let createdAdmin = null;
    if (createAdmin && data.admin_email && data.admin_password && data.admin_full_name) {
      const passwordHash = await hashPassword(data.admin_password);
      const [u] = await db
        .insert(users)
        .values({
          id: `usr_${crypto.randomUUID().slice(0, 8)}`,
          clubId: createdClub.id,
          email: data.admin_email.toLowerCase(),
          fullName: data.admin_full_name.trim(),
          passwordHash,
          role: "admin",
        })
        .returning({
          id: users.id,
          email: users.email,
          fullName: users.fullName,
          role: users.role,
        });
      createdAdmin = u;
    }

    return NextResponse.json(
      {
        club: {
          ...createdClub,
          bioSlug,
          studentCount: 0,
          userCount: createdAdmin ? 1 : 0,
        },
        admin: createdAdmin,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/clubs error:", error);
    const msg =
      error instanceof Error && error.message.includes("UNIQUE")
        ? "Mã CLB hoặc đường dẫn Bio đã tồn tại."
        : "Không thể tạo câu lạc bộ mới.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
