import { NextResponse } from "next/server";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { clubs, users } from "@/db/schema";
import { getServerSession, hashPassword } from "@/lib/auth";

const createUserSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ"),
  full_name: z.string().trim().min(2, "Vui lòng nhập họ và tên"),
  password: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự"),
  role: z.enum(["super_admin", "admin", "coach"]).default("admin"),
  club_id: z.string().trim().optional(),
});

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }
    if (session.role !== "super_admin" && session.role !== "admin") {
      return NextResponse.json(
        { error: "Bạn không có quyền xem danh sách tài khoản." },
        { status: 403 }
      );
    }

    const db = await getDb();
    const baseQuery = db
      .select({
        id: users.id,
        clubId: users.clubId,
        clubName: clubs.name,
        clubCode: clubs.code,
        email: users.email,
        fullName: users.fullName,
        role: users.role,
        createdAt: users.createdAt,
      })
      .from(users)
      .innerJoin(clubs, eq(users.clubId, clubs.id));

    const rows =
      session.role === "super_admin"
        ? await baseQuery.orderBy(desc(users.createdAt))
        : await baseQuery
            .where(eq(users.clubId, session.clubId))
            .orderBy(desc(users.createdAt));

    return NextResponse.json({ users: rows });
  } catch (error) {
    console.error("GET /api/users error:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách tài khoản." },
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
    if (session.role !== "super_admin" && session.role !== "admin") {
      return NextResponse.json(
        { error: "Bạn không có quyền tạo tài khoản mới." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = createUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const isSuper = session.role === "super_admin";

    const targetClubId = isSuper && data.club_id ? data.club_id : session.clubId;
    const targetRole = isSuper
      ? data.role
      : data.role === "super_admin"
        ? "admin"
        : data.role;

    const db = await getDb();

    const [clubExists] = await db
      .select({ id: clubs.id, name: clubs.name })
      .from(clubs)
      .where(eq(clubs.id, targetClubId))
      .limit(1);

    if (!clubExists) {
      return NextResponse.json(
        { error: "Câu lạc bộ được chọn không tồn tại." },
        { status: 400 }
      );
    }

    const passwordHash = await hashPassword(data.password);
    const [created] = await db
      .insert(users)
      .values({
        id: `usr_${crypto.randomUUID().slice(0, 8)}`,
        clubId: targetClubId,
        email: data.email.toLowerCase(),
        fullName: data.full_name,
        passwordHash,
        role: targetRole,
      })
      .returning({
        id: users.id,
        clubId: users.clubId,
        email: users.email,
        fullName: users.fullName,
        role: users.role,
        createdAt: users.createdAt,
      });

    return NextResponse.json(
      {
        user: {
          ...created,
          clubName: clubExists.name,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/users error:", error);
    const msg =
      error instanceof Error && error.message.includes("UNIQUE")
        ? "Email này đã được sử dụng cho một tài khoản khác."
        : "Không thể tạo tài khoản mới.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
