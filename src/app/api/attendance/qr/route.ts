import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import {
  attendanceQrDevices,
  attendanceQrSessions,
  students,
} from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { getTodayISO } from "@/lib/format";

const createQrSchema = z.object({
  session_date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Ngày điểm danh không hợp lệ"),
  shift: z.string().min(1, "Vui lòng chọn ca tập"),
  duration_minutes: z.coerce.number().int().min(5).max(1440).default(30),
  one_per_device: z.boolean().default(true),
});

const patchQrSchema = z.object({
  id: z.string().min(1),
  is_active: z.boolean().optional(),
  one_per_device: z.boolean().optional(),
});

function generateToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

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
    const [activeSession] = await db
      .select()
      .from(attendanceQrSessions)
      .where(
        and(
          eq(attendanceQrSessions.clubId, session.clubId),
          eq(attendanceQrSessions.sessionDate, sessionDate),
          eq(attendanceQrSessions.shift, shift),
          eq(attendanceQrSessions.isActive, 1)
        )
      )
      .orderBy(desc(attendanceQrSessions.createdAt))
      .limit(1);

    if (!activeSession) {
      return NextResponse.json({ qrSession: null, checkins: [] });
    }

    const isExpired = new Date(activeSession.expiresAt).getTime() <= Date.now();
    if (isExpired) {
      await db
        .update(attendanceQrSessions)
        .set({ isActive: 0 })
        .where(eq(attendanceQrSessions.id, activeSession.id));
      return NextResponse.json({ qrSession: null, checkins: [] });
    }

    const checkins = await db
      .select({
        id: attendanceQrDevices.id,
        studentId: attendanceQrDevices.studentId,
        studentCode: students.studentCode,
        fullName: students.fullName,
        beltRank: students.beltRank,
        checkedInAt: attendanceQrDevices.checkedInAt,
      })
      .from(attendanceQrDevices)
      .innerJoin(students, eq(attendanceQrDevices.studentId, students.id))
      .where(eq(attendanceQrDevices.qrSessionId, activeSession.id))
      .orderBy(desc(attendanceQrDevices.checkedInAt));

    return NextResponse.json({
      qrSession: {
        ...activeSession,
        onePerDevice: activeSession.onePerDevice === 1,
        isActive: activeSession.isActive === 1,
      },
      checkins,
    });
  } catch (error) {
    console.error("GET /api/attendance/qr error:", error);
    return NextResponse.json(
      { error: "Không thể tải phiên điểm danh QR." },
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
    const parsed = createQrSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const { session_date, shift, duration_minutes, one_per_device } =
      parsed.data;
    const db = await getDb();

    // Deactivate previous active QR sessions for this club + date + shift
    await db
      .update(attendanceQrSessions)
      .set({ isActive: 0 })
      .where(
        and(
          eq(attendanceQrSessions.clubId, session.clubId),
          eq(attendanceQrSessions.sessionDate, session_date),
          eq(attendanceQrSessions.shift, shift),
          eq(attendanceQrSessions.isActive, 1)
        )
      );

    const expiresAt = new Date(
      Date.now() + duration_minutes * 60 * 1000
    ).toISOString();

    const [created] = await db
      .insert(attendanceQrSessions)
      .values({
        id: `qrs_${crypto.randomUUID().slice(0, 8)}`,
        clubId: session.clubId,
        token: generateToken(),
        sessionDate: session_date,
        shift,
        expiresAt,
        onePerDevice: one_per_device ? 1 : 0,
        isActive: 1,
        createdBy: session.userId,
      })
      .returning();

    return NextResponse.json(
      {
        qrSession: {
          ...created,
          onePerDevice: created.onePerDevice === 1,
          isActive: created.isActive === 1,
        },
        checkins: [],
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/attendance/qr error:", error);
    return NextResponse.json(
      { error: "Không thể tạo phiên điểm danh QR." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = patchQrSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Dữ liệu không hợp lệ." },
        { status: 400 }
      );
    }

    const db = await getDb();
    const updateValues: Record<string, unknown> = {};
    if (parsed.data.is_active !== undefined) {
      updateValues.isActive = parsed.data.is_active ? 1 : 0;
    }
    if (parsed.data.one_per_device !== undefined) {
      updateValues.onePerDevice = parsed.data.one_per_device ? 1 : 0;
    }

    const [updated] = await db
      .update(attendanceQrSessions)
      .set(updateValues)
      .where(
        and(
          eq(attendanceQrSessions.id, parsed.data.id),
          eq(attendanceQrSessions.clubId, session.clubId)
        )
      )
      .returning();

    if (!updated) {
      return NextResponse.json(
        { error: "Không tìm thấy phiên QR." },
        { status: 404 }
      );
    }

    return NextResponse.json({
      qrSession: {
        ...updated,
        onePerDevice: updated.onePerDevice === 1,
        isActive: updated.isActive === 1,
      },
    });
  } catch (error) {
    console.error("PATCH /api/attendance/qr error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật phiên QR." },
      { status: 500 }
    );
  }
}
