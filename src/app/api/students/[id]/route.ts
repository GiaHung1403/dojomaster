import { NextResponse } from "next/server";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { students } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { getBeltInfo } from "@/lib/belts";

const optionalPhoneSchema = z
  .string()
  .trim()
  .nullable()
  .optional()
  .refine((val) => !val || val.replace(/\s+/g, "").length >= 8, {
    message: "Số điện thoại phải có ít nhất 8 chữ số",
  });

const updateStudentSchema = z.object({
  student_code: z.string().trim().min(2).max(20).optional(),
  full_name: z.string().trim().min(2, "Vui lòng nhập họ và tên").optional(),
  dob: z.string().trim().nullable().optional(),
  phone: optionalPhoneSchema,
  parent_name: z.string().trim().nullable().optional(),
  parent_phone: optionalPhoneSchema,
  belt_rank: z.string().trim().optional(),
  class_shift: z.string().trim().optional(),
  monthly_fee: z.coerce.number().int().min(0).optional(),
  attendance_count: z.coerce.number().int().min(0).optional(),
  status: z.enum(["active", "paused", "inactive"]).optional(),
  joined_at: z.string().trim().optional(),
  notes: z.string().trim().nullable().optional(),
});

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const { id } = await context.params;
    const db = await getDb();
    const [student] = await db
      .select()
      .from(students)
      .where(and(eq(students.id, id), eq(students.clubId, session.clubId)))
      .limit(1);

    if (!student) {
      return NextResponse.json(
        { error: "Không tìm thấy học viên." },
        { status: 404 }
      );
    }
    return NextResponse.json({ student });
  } catch (error) {
    console.error("GET /api/students/[id] error:", error);
    return NextResponse.json(
      { error: "Lỗi khi tải thông tin học viên." },
      { status: 500 }
    );
  }
}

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
    const body = await request.json();
    const parsed = updateStudentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const [existing] = await db
      .select()
      .from(students)
      .where(and(eq(students.id, id), eq(students.clubId, session.clubId)))
      .limit(1);

    if (!existing) {
      return NextResponse.json(
        { error: "Không tìm thấy học viên." },
        { status: 404 }
      );
    }

    const data = parsed.data;
    const nextPhone =
      data.phone !== undefined ? data.phone?.trim() || null : existing.phone;
    const nextParentPhone =
      data.parent_phone !== undefined
        ? data.parent_phone?.trim() || null
        : existing.parentPhone;

    if (!nextPhone && !nextParentPhone) {
      return NextResponse.json(
        {
          error:
            "Cần giữ lại ít nhất SĐT học viên/sinh viên hoặc SĐT phụ huynh.",
        },
        { status: 400 }
      );
    }

    const updateValues: Record<string, unknown> = {
      updatedAt: sql`datetime('now')`,
    };

    if (data.student_code !== undefined)
      updateValues.studentCode = data.student_code.toUpperCase();
    if (data.full_name !== undefined) updateValues.fullName = data.full_name;
    if (data.dob !== undefined) updateValues.dob = data.dob || null;
    if (data.phone !== undefined) updateValues.phone = nextPhone;
    if (data.parent_name !== undefined)
      updateValues.parentName = data.parent_name?.trim() || null;
    if (data.parent_phone !== undefined)
      updateValues.parentPhone = nextParentPhone;
    if (data.belt_rank !== undefined) {
      const belt = getBeltInfo(data.belt_rank);
      updateValues.beltRank = belt.id;
      updateValues.beltLevelOrder = belt.order;
    }
    if (data.class_shift !== undefined)
      updateValues.classShift = data.class_shift;
    if (data.monthly_fee !== undefined)
      updateValues.monthlyFee = data.monthly_fee;
    if (data.attendance_count !== undefined)
      updateValues.attendanceCount = data.attendance_count;
    if (data.status !== undefined) updateValues.status = data.status;
    if (data.joined_at !== undefined) updateValues.joinedAt = data.joined_at;
    if (data.notes !== undefined)
      updateValues.notes = data.notes?.trim() || null;

    const [updated] = await db
      .update(students)
      .set(updateValues)
      .where(and(eq(students.id, id), eq(students.clubId, session.clubId)))
      .returning();

    return NextResponse.json({ student: updated });
  } catch (error) {
    console.error("PATCH /api/students/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật thông tin học viên." },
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

    const { id } = await context.params;
    const db = await getDb();
    const [deleted] = await db
      .delete(students)
      .where(and(eq(students.id, id), eq(students.clubId, session.clubId)))
      .returning();

    if (!deleted) {
      return NextResponse.json(
        { error: "Không tìm thấy học viên." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true, id });
  } catch (error) {
    console.error("DELETE /api/students/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể xóa học viên." },
      { status: 500 }
    );
  }
}
