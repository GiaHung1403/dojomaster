import { NextResponse } from "next/server";
import { and, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { beltExams, students } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { getNextBelt } from "@/lib/belts";
import { getTodayISO } from "@/lib/format";

const promoteSchema = z
  .object({
    student_id: z.string().min(1).optional(),
    student_ids: z.array(z.string().min(1)).optional(),
    exam_date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .optional(),
    result: z.enum(["passed", "failed", "pending"]).default("passed"),
    reset_attendance: z.boolean().default(true),
    examiner_note: z.string().max(300).optional().nullable(),
  })
  .refine(
    (d) => Boolean(d.student_id) || (d.student_ids && d.student_ids.length > 0),
    { message: "Vui lòng chọn ít nhất một học viên để xét duyệt." }
  );

export async function POST(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = promoteSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const ids = Array.from(
      new Set([
        ...(data.student_id ? [data.student_id] : []),
        ...(data.student_ids ?? []),
      ])
    );

    const db = await getDb();
    const targetStudents = await db
      .select()
      .from(students)
      .where(
        and(eq(students.clubId, session.clubId), inArray(students.id, ids))
      );

    if (targetStudents.length === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy học viên cần xét duyệt trong CLB này." },
        { status: 404 }
      );
    }

    const examDate = data.exam_date || getTodayISO();
    const promoted: Array<{
      studentId: string;
      fullName: string;
      fromBelt: string;
      toBelt: string;
    }> = [];

    for (const stu of targetStudents) {
      const nextBelt = getNextBelt(stu.beltRank);
      if (!nextBelt) continue;

      await db.insert(beltExams).values({
        id: `exm_${crypto.randomUUID().slice(0, 8)}`,
        studentId: stu.id,
        fromBelt: stu.beltRank,
        toBelt: nextBelt.id,
        examDate,
        result: data.result,
        attendanceAtExam: stu.attendanceCount,
        examinerNote: data.examiner_note || null,
      });

      if (data.result === "passed") {
        await db
          .update(students)
          .set({
            beltRank: nextBelt.id,
            beltLevelOrder: nextBelt.order,
            attendanceCount: data.reset_attendance ? 0 : stu.attendanceCount,
            updatedAt: sql`datetime('now')`,
          })
          .where(
            and(eq(students.id, stu.id), eq(students.clubId, session.clubId))
          );
      }

      promoted.push({
        studentId: stu.id,
        fullName: stu.fullName,
        fromBelt: stu.beltRank,
        toBelt: nextBelt.id,
      });
    }

    if (promoted.length === 0) {
      return NextResponse.json(
        { error: "Các học viên đã chọn đang ở cấp đai cao nhất." },
        { status: 400 }
      );
    }

    return NextResponse.json({
      success: true,
      promotedCount: promoted.length,
      promoted,
    });
  } catch (error) {
    console.error("POST /api/belts/promote error:", error);
    return NextResponse.json(
      { error: "Không thể duyệt thăng đai. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
