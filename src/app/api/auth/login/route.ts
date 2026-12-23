import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { clubs, users } from "@/db/schema";
import {
  createSessionToken,
  sessionCookieOptions,
  type UserRole,
  verifyPassword,
} from "@/lib/auth";

const loginSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const email = parsed.data.email.toLowerCase();

    const [row] = await db
      .select({
        id: users.id,
        clubId: users.clubId,
        email: users.email,
        fullName: users.fullName,
        passwordHash: users.passwordHash,
        role: users.role,
        clubName: clubs.name,
        clubStatus: clubs.status,
      })
      .from(users)
      .innerJoin(clubs, eq(users.clubId, clubs.id))
      .where(eq(users.email, email))
      .limit(1);

    if (!row) {
      return NextResponse.json(
        { error: "Email hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    if (row.clubStatus !== "active") {
      return NextResponse.json(
        { error: "Câu lạc bộ này hiện đang tạm khóa. Vui lòng liên hệ quản trị hệ thống." },
        { status: 403 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, row.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Email hoặc mật khẩu không chính xác." },
        { status: 401 }
      );
    }

    const token = await createSessionToken({
      userId: row.id,
      clubId: row.clubId,
      clubName: row.clubName,
      email: row.email,
      fullName: row.fullName,
      role: row.role as UserRole,
    });

    const response = NextResponse.json({
      user: {
        id: row.id,
        clubId: row.clubId,
        clubName: row.clubName,
        email: row.email,
        fullName: row.fullName,
        role: row.role,
      },
    });

    const isHttps = new URL(request.url).protocol === "https:";
    response.cookies.set({
      ...sessionCookieOptions(isHttps),
      value: token,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      { error: "Đã có lỗi xảy ra khi đăng nhập. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
