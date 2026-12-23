import { NextResponse } from "next/server";
import { and, asc, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { attendance, students } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { getTodayISO } from "@/lib/format";

const saveAttendanceSchema = z.object({
  session_date: z
    .string()
    .regex(
      /^\d{4}-\d{2}-\d{2}$/,
      "Ngày điểm danh phải theo định dạng YYYY-MM-DD"
    ),
  shift: z.string().min(1, "Vui lòng chọn ca tập"),
  records: z
    .array(
      z.object({
        student_id: z.string().min(1),
        status: z.enum(["present", "absent", "excused"]),
        note: z.string().max(255).optional().nullable(),
      })
    )
    .min(1, "Không có dữ liệu học viên để lưu"),
});

export async function GET(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const sessionDate = searchParams.get("session_date") || getTodayISO();
    const shift = searchParams.get("shift") || "ca_1";

    const db = await getDb();

    const conditions = [
      eq(students.clubId, session.clubId),
      eq(students.status, "active"),
    ];
    if (shift !== "all") {
      conditions.push(eq(students.classShift, shift));
    }

    const studentRows = await db
      .select()
      .from(students)
      .where(and(...conditions))
      .orderBy(asc(students.studentCode));

    const studentIds = studentRows.map((s) => s.id);
    const existingRecords =
      studentIds.length > 0
        ? await db
            .select()
            .from(attendance)
            .where(
              and(
                inArray(attendance.studentId, studentIds),
                eq(attendance.sessionDate, sessionDate),
                eq(attendance.shift, shift)
              )
            )
        : [];

    const recordMap = new Map(existingRecords.map((r) => [r.studentId, r]));

    const items = studentRows.map((s) => {
      const rec = recordMap.get(s.id);
      return {
        studentId: s.id,
        studentCode: s.studentCode,
        fullName: s.fullName,
        beltRank: s.beltRank,
        classShift: s.classShift,
        attendanceCount: s.attendanceCount,
        status: (rec?.status as "present" | "absent" | "excused") ?? null,
        note: rec?.note ?? "",
        saved: Boolean(rec),
      };
    });

    return NextResponse.json({
      sessionDate,
      shift,
      items,
      alreadySaved: existingRecords.length > 0,
    });
  } catch (error) {
    console.error("GET /api/attendance error:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách điểm danh." },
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
    const parsed = saveAttendanceSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const { session_date, shift, records } = parsed.data;
    const db = await getDb();

    // Verify all student IDs belong to this club
    const clubStudents = await db
      .select({ id: students.id })
      .from(students)
      .where(eq(students.clubId, session.clubId));
    const allowedIds = new Set(clubStudents.map((s) => s.id));
    const validRecords = records.filter((r) => allowedIds.has(r.student_id));

    if (validRecords.length === 0) {
      return NextResponse.json(
        { error: "Không tìm thấy học viên hợp lệ trong CLB này." },
        { status: 400 }
      );
    }

    const existingRows = await db
      .select()
      .from(attendance)
      .where(
        and(
          inArray(
            attendance.studentId,
            validRecords.map((r) => r.student_id)
          ),
          eq(attendance.sessionDate, session_date),
          eq(attendance.shift, shift)
        )
      );
    const existingMap = new Map(existingRows.map((r) => [r.studentId, r]));

    let updatedCount = 0;

    for (const rec of validRecords) {
      const prev = existingMap.get(rec.student_id);
      const prevWasPresent = prev?.status === "present";
      const nextIsPresent = rec.status === "present";

      let delta = 0;
      if (!prevWasPresent && nextIsPresent) delta = 1;
      else if (prevWasPresent && !nextIsPresent) delta = -1;

      if (prev) {
        await db
          .update(attendance)
          .set({
            status: rec.status,
            note: rec.note || null,
          })
          .where(eq(attendance.id, prev.id));
      } else {
        await db.insert(attendance).values({
          id: `att_${crypto.randomUUID().slice(0, 8)}`,
          studentId: rec.student_id,
          sessionDate: session_date,
          shift,
          status: rec.status,
          note: rec.note || null,
        });
      }

      if (delta !== 0) {
        await db
          .update(students)
          .set({
            attendanceCount: sql`MAX(0, ${students.attendanceCount} + ${delta})`,
            updatedAt: sql`datetime('now')`,
          })
          .where(
            and(
              eq(students.id, rec.student_id),
              eq(students.clubId, session.clubId)
            )
          );
      }

      updatedCount++;
    }

    return NextResponse.json({
      success: true,
      savedCount: updatedCount,
      sessionDate: session_date,
      shift,
    });
  } catch (error) {
    console.error("POST /api/attendance error:", error);
    return NextResponse.json(
      { error: "Không thể lưu điểm danh. Vui lòng thử lại." },
      { status: 500 }
    );
  }
}
