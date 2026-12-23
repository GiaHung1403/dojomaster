import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { and, eq, sql } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  attendance,
  attendanceQrDevices,
  attendanceQrSessions,
  clubs,
  students,
} from "@/db/schema";
import { getBeltInfo, getShiftInfo } from "@/lib/belts";

const DEVICE_COOKIE_NAME = "dm_qr_device";

const checkinBodySchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(2, "Vui lòng nhập Mã học viên (VD: HV001) hoặc Số điện thoại đã đăng ký"),
  client_device_id: z.string().trim().max(80).optional(),
});

function normalizeDigits(val?: string | null): string {
  return (val || "").replace(/\D+/g, "");
}

function normalizeName(val?: string | null): string {
  return (val || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/\s+/g, " ");
}

async function getSessionWithClub(token: string) {
  const db = await getDb();
  const [row] = await db
    .select({
      session: attendanceQrSessions,
      clubName: clubs.name,
      clubAddress: clubs.address,
    })
    .from(attendanceQrSessions)
    .innerJoin(clubs, eq(attendanceQrSessions.clubId, clubs.id))
    .where(eq(attendanceQrSessions.token, token))
    .limit(1);

  return row ?? null;
}

export async function GET(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const row = await getSessionWithClub(token);
    if (!row) {
      return NextResponse.json(
        { error: "Mã QR điểm danh không tồn tại hoặc đã bị hủy." },
        { status: 404 }
      );
    }

    const qr = row.session;
    const isExpired =
      qr.isActive !== 1 || new Date(qr.expiresAt).getTime() <= Date.now();

    const cookieStore = await cookies();
    const { searchParams } = new URL(request.url);
    const cookieDeviceId = cookieStore.get(DEVICE_COOKIE_NAME)?.value;
    const queryDeviceId = searchParams.get("device_id")?.trim() || null;
    const deviceId = cookieDeviceId || queryDeviceId;

    let alreadyCheckedIn = false;
    let checkedInStudent: {
      studentCode: string;
      fullName: string;
      beltLabel: string;
      attendanceCount: number;
      checkedInAt: string;
    } | null = null;

    if (deviceId && qr.onePerDevice === 1) {
      const db = await getDb();
      const [existingDevice] = await db
        .select({
          checkedInAt: attendanceQrDevices.checkedInAt,
          studentCode: students.studentCode,
          fullName: students.fullName,
          beltRank: students.beltRank,
          attendanceCount: students.attendanceCount,
        })
        .from(attendanceQrDevices)
        .innerJoin(students, eq(attendanceQrDevices.studentId, students.id))
        .where(
          and(
            eq(attendanceQrDevices.qrSessionId, qr.id),
            eq(attendanceQrDevices.deviceId, deviceId)
          )
        )
        .limit(1);

      if (existingDevice) {
        alreadyCheckedIn = true;
        checkedInStudent = {
          studentCode: existingDevice.studentCode,
          fullName: existingDevice.fullName,
          beltLabel: getBeltInfo(existingDevice.beltRank).label,
          attendanceCount: existingDevice.attendanceCount,
          checkedInAt: existingDevice.checkedInAt,
        };
      }
    }

    return NextResponse.json({
      session: {
        id: qr.id,
        clubName: row.clubName,
        clubAddress: row.clubAddress,
        sessionDate: qr.sessionDate,
        shift: qr.shift,
        shiftLabel:
          qr.shift === "all"
            ? "Tất cả ca tập"
            : getShiftInfo(qr.shift).label,
        expiresAt: qr.expiresAt,
        onePerDevice: qr.onePerDevice === 1,
        isExpired,
      },
      alreadyCheckedIn,
      checkedInStudent,
    });
  } catch (error) {
    console.error("GET /api/public/checkin/[token] error:", error);
    return NextResponse.json(
      { error: "Không thể tải thông tin phiên điểm danh." },
      { status: 500 }
    );
  }
}

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await context.params;
    const row = await getSessionWithClub(token);
    if (!row) {
      return NextResponse.json(
        { error: "Mã QR điểm danh không hợp lệ." },
        { status: 404 }
      );
    }

    const qr = row.session;
    if (qr.isActive !== 1 || new Date(qr.expiresAt).getTime() <= Date.now()) {
      return NextResponse.json(
        {
          error:
            "Mã QR điểm danh này đã hết hạn hoặc đã được HLV đóng. Vui lòng liên hệ HLV tại sân.",
        },
        { status: 410 }
      );
    }

    const body = await request.json();
    const parsed = checkinBodySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const cookieStore = await cookies();
    let deviceId =
      cookieStore.get(DEVICE_COOKIE_NAME)?.value ||
      parsed.data.client_device_id?.trim() ||
      `dev_${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;

    // 1. Enforce 1 check-in per device (chống quét 2 lần / điểm danh hộ)
    if (qr.onePerDevice === 1) {
      const [existingDevice] = await db
        .select({
          checkedInAt: attendanceQrDevices.checkedInAt,
          studentCode: students.studentCode,
          fullName: students.fullName,
          beltRank: students.beltRank,
          attendanceCount: students.attendanceCount,
        })
        .from(attendanceQrDevices)
        .innerJoin(students, eq(attendanceQrDevices.studentId, students.id))
        .where(
          and(
            eq(attendanceQrDevices.qrSessionId, qr.id),
            eq(attendanceQrDevices.deviceId, deviceId)
          )
        )
        .limit(1);

      if (existingDevice) {
        return NextResponse.json(
          {
            code: "DEVICE_ALREADY_USED",
            error: `Thiết bị này đã quét điểm danh cho ${existingDevice.fullName} (${existingDevice.studentCode}) rồi. Mỗi thiết bị chỉ được điểm danh 1 lần duy nhất!`,
            checkedInStudent: {
              studentCode: existingDevice.studentCode,
              fullName: existingDevice.fullName,
              beltLabel: getBeltInfo(existingDevice.beltRank).label,
              attendanceCount: existingDevice.attendanceCount,
              checkedInAt: existingDevice.checkedInAt,
            },
          },
          { status: 409 }
        );
      }
    }

    // 2. Look up active student in this club by studentCode, phone, parentPhone, or exact name
    const rawId = parsed.data.identifier.trim();
    const upperCode = rawId.toUpperCase().replace(/^#/, "");
    const inputDigits = normalizeDigits(rawId);
    const inputName = normalizeName(rawId);

    const clubStudents = await db
      .select()
      .from(students)
      .where(
        and(eq(students.clubId, qr.clubId), eq(students.status, "active"))
      );

    // Exact student code match first
    let matches = clubStudents.filter(
      (s) => s.studentCode.toUpperCase() === upperCode
    );

    // Phone / Parent Phone match
    if (matches.length === 0 && inputDigits.length >= 8) {
      matches = clubStudents.filter((s) => {
        const stuDigits = normalizeDigits(s.phone);
        const parDigits = normalizeDigits(s.parentPhone);
        return (
          (stuDigits && stuDigits === inputDigits) ||
          (parDigits && parDigits === inputDigits)
        );
      });
    }

    // Full name match (accent-insensitive)
    if (matches.length === 0 && inputName.length >= 3) {
      matches = clubStudents.filter(
        (s) => normalizeName(s.fullName) === inputName
      );
    }

    if (matches.length === 0) {
      return NextResponse.json(
        {
          error:
            "Không tìm thấy học viên đang hoạt động khớp với Mã HV / SĐT / Họ tên này trong CLB. Vui lòng kiểm tra lại!",
        },
        { status: 404 }
      );
    }

    if (matches.length > 1) {
      return NextResponse.json(
        {
          code: "MULTIPLE_MATCHES",
          error:
            "Có nhiều học viên trùng số điện thoại/họ tên. Vui lòng chọn đúng tên học viên bên dưới:",
          candidates: matches.map((m) => ({
            studentCode: m.studentCode,
            fullName: m.fullName,
            beltLabel: getBeltInfo(m.beltRank).label,
          })),
        },
        { status: 409 }
      );
    }

    const stu = matches[0];
    const targetShift = qr.shift === "all" ? stu.classShift : qr.shift;

    // 3. Enforce 1 check-in per student per (sessionDate, shift)
    const [existingAtt] = await db
      .select()
      .from(attendance)
      .where(
        and(
          eq(attendance.studentId, stu.id),
          eq(attendance.sessionDate, qr.sessionDate),
          eq(attendance.shift, targetShift)
        )
      )
      .limit(1);

    if (existingAtt && existingAtt.status === "present") {
      return NextResponse.json(
        {
          code: "STUDENT_ALREADY_CHECKED_IN",
          error: `Học viên ${stu.fullName} (${stu.studentCode}) đã điểm danh ca này rồi! Mỗi học viên chỉ được điểm danh 1 lần duy nhất.`,
          checkedInStudent: {
            studentCode: stu.studentCode,
            fullName: stu.fullName,
            beltLabel: getBeltInfo(stu.beltRank).label,
            attendanceCount: stu.attendanceCount,
            checkedInAt: existingAtt.createdAt,
          },
        },
        { status: 409 }
      );
    }

    // 4. Save attendance + increment attendance_count (+1)
    if (existingAtt) {
      await db
        .update(attendance)
        .set({
          status: "present",
          note: "Điểm danh QR",
        })
        .where(eq(attendance.id, existingAtt.id));
    } else {
      await db.insert(attendance).values({
        id: `att_${crypto.randomUUID().slice(0, 8)}`,
        studentId: stu.id,
        sessionDate: qr.sessionDate,
        shift: targetShift,
        status: "present",
        note: "Điểm danh QR",
      });
    }

    const [updatedStudent] = await db
      .update(students)
      .set({
        attendanceCount: sql`${students.attendanceCount} + 1`,
        updatedAt: sql`datetime('now')`,
      })
      .where(eq(students.id, stu.id))
      .returning();

    // 5. Log device check-in (unique constraint enforces 1-per-device & 1-per-student per QR session)
    const nowIso = new Date().toISOString();
    const recordDeviceId =
      qr.onePerDevice === 1
        ? deviceId
        : `${deviceId}_${crypto.randomUUID().slice(0, 6)}`;

    await db.insert(attendanceQrDevices).values({
      id: `qrd_${crypto.randomUUID().slice(0, 8)}`,
      qrSessionId: qr.id,
      studentId: stu.id,
      deviceId: recordDeviceId,
      checkedInAt: nowIso,
    });

    const response = NextResponse.json({
      success: true,
      checkedInStudent: {
        studentCode: updatedStudent.studentCode,
        fullName: updatedStudent.fullName,
        beltLabel: getBeltInfo(updatedStudent.beltRank).label,
        attendanceCount: updatedStudent.attendanceCount,
        minSessions: getBeltInfo(updatedStudent.beltRank).minSessions,
        checkedInAt: nowIso,
      },
    });

    const isHttps = new URL(request.url).protocol === "https:";
    response.cookies.set({
      name: DEVICE_COOKIE_NAME,
      value: deviceId,
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 30, // 30 days persistent device ID
    });

    return response;
  } catch (error) {
    console.error("POST /api/public/checkin/[token] error:", error);
    const isUniqueErr =
      error instanceof Error && error.message.includes("UNIQUE");
    return NextResponse.json(
      {
        error: isUniqueErr
          ? "Bạn hoặc thiết bị này đã điểm danh cho buổi tập hôm nay rồi."
          : "Không thể hoàn tất điểm danh. Vui lòng thử lại hoặc báo HLV.",
      },
      { status: isUniqueErr ? 409 : 500 }
    );
  }
}
