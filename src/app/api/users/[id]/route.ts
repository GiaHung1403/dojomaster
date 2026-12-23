import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { users } from "@/db/schema";
import { getServerSession, hashPassword } from "@/lib/auth";

const updateUserSchema = z.object({
  full_name: z.string().trim().min(2, "Họ tên quá ngắn").optional(),
  role: z.enum(["super_admin", "admin", "coach"]).optional(),
  club_id: z.string().trim().optional(),
  new_password: z
    .string()
    .min(6, "Mật khẩu mới phải có ít nhất 6 ký tự")
    .optional()
    .or(z.literal("")),
});

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }
    if (session.role !== "super_admin" && session.role !== "admin") {
      return NextResponse.json(
        { error: "Bạn không có quyền cập nhật tài khoản." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const db = await getDb();
    const [target] = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!target) {
      return NextResponse.json(
        { error: "Không tìm thấy tài khoản." },
        { status: 404 }
      );
    }

    const isSuper = session.role === "super_admin";
    if (!isSuper) {
      if (target.clubId !== session.clubId || target.role === "super_admin") {
        return NextResponse.json(
          { error: "Bạn không có quyền chỉnh sửa tài khoản này." },
          { status: 403 }
        );
      }
    }

    const body = await request.json();
    const parsed = updateUserSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updateValues: Record<string, unknown> = {};
    if (data.full_name !== undefined) updateValues.fullName = data.full_name;
    if (data.role !== undefined) {
      if (!isSuper && data.role === "super_admin") {
        return NextResponse.json(
          { error: "Không thể nâng quyền lên Super Admin." },
          { status: 403 }
        );
      }
      updateValues.role = data.role;
    }
    if (data.club_id !== undefined && isSuper) {
      updateValues.clubId = data.club_id;
    }
    if (data.new_password && data.new_password.length >= 6) {
      updateValues.passwordHash = await hashPassword(data.new_password);
    }

    const [updated] = await db
      .update(users)
      .set(updateValues)
      .where(eq(users.id, id))
      .returning({
        id: users.id,
        clubId: users.clubId,
        email: users.email,
        fullName: users.fullName,
        role: users.role,
        createdAt: users.createdAt,
      });

    return NextResponse.json({ user: updated });
  } catch (error) {
    console.error("PATCH /api/users/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật tài khoản." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }
    if (session.role !== "super_admin" && session.role !== "admin") {
      return NextResponse.json(
        { error: "Bạn không có quyền xóa tài khoản." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    if (id === session.userId) {
      return NextResponse.json(
        { error: "Không thể tự xóa tài khoản bạn đang đăng nhập." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const [target] = await db
      .select()
      .from(users)
      .where(eq(users.id, id))
      .limit(1);

    if (!target) {
      return NextResponse.json(
        { error: "Không tìm thấy tài khoản." },
        { status: 404 }
      );
    }

    if (
      session.role !== "super_admin" &&
      (target.clubId !== session.clubId || target.role === "super_admin")
    ) {
      return NextResponse.json(
        { error: "Bạn không có quyền xóa tài khoản này." },
        { status: 403 }
      );
    }

    await db.delete(users).where(eq(users.id, id));
    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("DELETE /api/users/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể xóa tài khoản." },
      { status: 500 }
    );
  }
}
