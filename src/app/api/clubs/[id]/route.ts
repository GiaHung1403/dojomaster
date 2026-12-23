import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { clubs } from "@/db/schema";
import { getServerSession } from "@/lib/auth";

const updateClubSchema = z.object({
  name: z.string().trim().min(2, "Tên CLB quá ngắn").optional(),
  address: z.string().trim().nullable().optional(),
  phone: z.string().trim().nullable().optional(),
  bank_info: z.string().trim().nullable().optional(),
  status: z.enum(["active", "inactive"]).optional(),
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

    const { id } = await context.params;
    const isSuper = session.role === "super_admin";
    const isOwnAdmin = session.role === "admin" && session.clubId === id;

    if (!isSuper && !isOwnAdmin) {
      return NextResponse.json(
        { error: "Bạn không có quyền chỉnh sửa câu lạc bộ này." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = updateClubSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const updateValues: Record<string, unknown> = {};
    if (data.name !== undefined) updateValues.name = data.name;
    if (data.address !== undefined)
      updateValues.address = data.address?.trim() || null;
    if (data.phone !== undefined)
      updateValues.phone = data.phone?.trim() || null;
    if (data.bank_info !== undefined)
      updateValues.bankInfo = data.bank_info?.trim() || null;
    if (data.status !== undefined && isSuper) {
      if (id === session.clubId && data.status === "inactive") {
        return NextResponse.json(
          { error: "Không thể tự khóa câu lạc bộ bạn đang đăng nhập." },
          { status: 400 }
        );
      }
      updateValues.status = data.status;
    }

    const db = await getDb();
    const [updated] = await db
      .update(clubs)
      .set(updateValues)
      .where(eq(clubs.id, id))
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Không tìm thấy câu lạc bộ." },
        { status: 404 }
      );
    }

    return NextResponse.json({ club: updated });
  } catch (error) {
    console.error("PATCH /api/clubs/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật câu lạc bộ." },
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
    if (session.role !== "super_admin") {
      return NextResponse.json(
        { error: "Chỉ Super Admin mới có quyền xóa câu lạc bộ." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    if (id === session.clubId) {
      return NextResponse.json(
        { error: "Không thể xóa câu lạc bộ mà bạn đang đăng nhập." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const [deleted] = await db
      .delete(clubs)
      .where(eq(clubs.id, id))
      .returning();

    if (!deleted) {
      return NextResponse.json(
        { error: "Không tìm thấy câu lạc bộ." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("DELETE /api/clubs/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể xóa câu lạc bộ." },
      { status: 500 }
    );
  }
}
