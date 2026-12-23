import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { students } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { getBeltInfo } from "@/lib/belts";
import { getTodayISO } from "@/lib/format";

const optionalPhoneSchema = z
  .string()
  .trim()
  .optional()
  .nullable()
  .refine((val) => !val || val.replace(/\s+/g, "").length >= 8, {
    message: "Số điện thoại phải có ít nhất 8 chữ số",
  });

const createStudentSchema = z
  .object({
    student_code: z.string().trim().max(20).optional().or(z.literal("")),
    full_name: z.string().trim().min(2, "Vui lòng nhập họ và tên học viên"),
    dob: z.string().trim().optional().nullable(),
    phone: optionalPhoneSchema,
    parent_name: z.string().trim().optional().nullable(),
    parent_phone: optionalPhoneSchema,
    belt_rank: z.string().trim().default("white"),
    class_shift: z.string().trim().default("ca_1"),
    monthly_fee: z.coerce
      .number()
      .int()
      .min(0, "Học phí phải lớn hơn hoặc bằng 0")
      .default(500000),
    attendance_count: z.coerce.number().int().min(0).default(0),
    status: z.enum(["active", "paused", "inactive"]).default("active"),
    joined_at: z.string().trim().optional(),
    notes: z.string().trim().optional().nullable(),
  })
  .refine(
    (data) => Boolean(data.phone?.trim() || data.parent_phone?.trim()),
    {
      message:
        "Vui lòng nhập SĐT học viên/sinh viên hoặc SĐT phụ huynh (ít nhất 1 số liên hệ).",
    }
  );

export async function GET(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search")?.trim().toLowerCase() || "";
    const beltRank = searchParams.get("belt_rank")?.trim() || "";
    const classShift = searchParams.get("class_shift")?.trim() || "";
    const status = searchParams.get("status")?.trim() || "";

    const db = await getDb();
    const conditions = [eq(students.clubId, session.clubId)];
    if (beltRank) conditions.push(eq(students.beltRank, beltRank));
    if (classShift) conditions.push(eq(students.classShift, classShift));
    if (status) conditions.push(eq(students.status, status));

    const rows = await db
      .select()
      .from(students)
      .where(and(...conditions))
      .orderBy(desc(students.createdAt));

    const filtered = search
      ? rows.filter((s) => {
          const haystack = [
            s.fullName,
            s.studentCode,
            s.phone ?? "",
            s.parentName ?? "",
            s.parentPhone ?? "",
          ]
            .join(" ")
            .toLowerCase();
          return haystack.includes(search);
        })
      : rows;

    return NextResponse.json({ students: filtered });
  } catch (error) {
    console.error("GET /api/students error:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách học viên." },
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

    const body = await request.json();
    const parsed = createStudentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const data = parsed.data;

    let studentCode = data.student_code?.trim().toUpperCase();
    if (!studentCode) {
      const existing = await db
        .select({ code: students.studentCode })
        .from(students)
        .where(eq(students.clubId, session.clubId));
      let maxNum = 0;
      for (const row of existing) {
        const match = /^HV(\d+)$/i.exec(row.code);
        if (match) {
          maxNum = Math.max(maxNum, parseInt(match[1], 10));
        }
      }
      studentCode = `HV${String(maxNum + 1).padStart(3, "0")}`;
    }

    const belt = getBeltInfo(data.belt_rank);
    const id = `stu_${crypto.randomUUID().slice(0, 8)}`;

    const [created] = await db
      .insert(students)
      .values({
        id,
        clubId: session.clubId,
        studentCode,
        fullName: data.full_name,
        dob: data.dob || null,
        phone: data.phone?.trim() || null,
        parentName: data.parent_name?.trim() || null,
        parentPhone: data.parent_phone?.trim() || null,
        beltRank: belt.id,
        beltLevelOrder: belt.order,
        classShift: data.class_shift,
        monthlyFee: data.monthly_fee,
        attendanceCount: data.attendance_count,
        status: data.status,
        joinedAt: data.joined_at || getTodayISO(),
        notes: data.notes?.trim() || null,
      })
      .returning();

    return NextResponse.json({ student: created }, { status: 201 });
  } catch (error) {
    console.error("POST /api/students error:", error);
    const msg =
      error instanceof Error && error.message.includes("UNIQUE")
        ? "Mã học viên đã tồn tại trong CLB này. Vui lòng chọn mã khác."
        : "Không thể thêm học viên mới.";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
