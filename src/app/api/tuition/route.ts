import { NextResponse } from "next/server";
import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { clubs, students, tuitionPayments } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { getCurrentMonthYear } from "@/lib/format";

const generateTuitionSchema = z.object({
  month_year: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Tháng thu phải theo định dạng YYYY-MM"),
});

export async function GET(request: Request) {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const monthYear = searchParams.get("month_year") || getCurrentMonthYear();
    const statusFilter = searchParams.get("status")?.trim() || "";

    const db = await getDb();

    const conditions = [
      eq(students.clubId, session.clubId),
      eq(tuitionPayments.monthYear, monthYear),
    ];
    if (statusFilter) {
      conditions.push(eq(tuitionPayments.status, statusFilter));
    }

    const [rows, allInMonth, clubRows] = await Promise.all([
      db
        .select({
          id: tuitionPayments.id,
          studentId: tuitionPayments.studentId,
          monthYear: tuitionPayments.monthYear,
          amount: tuitionPayments.amount,
          status: tuitionPayments.status,
          paidAmount: tuitionPayments.paidAmount,
          paymentMethod: tuitionPayments.paymentMethod,
          receiptCode: tuitionPayments.receiptCode,
          paidAt: tuitionPayments.paidAt,
          note: tuitionPayments.note,
          studentCode: students.studentCode,
          fullName: students.fullName,
          phone: students.phone,
          parentName: students.parentName,
          parentPhone: students.parentPhone,
          beltRank: students.beltRank,
          classShift: students.classShift,
        })
        .from(tuitionPayments)
        .innerJoin(students, eq(tuitionPayments.studentId, students.id))
        .where(and(...conditions))
        .orderBy(asc(students.studentCode)),
      db
        .select({
          amount: tuitionPayments.amount,
          paidAmount: tuitionPayments.paidAmount,
          status: tuitionPayments.status,
        })
        .from(tuitionPayments)
        .innerJoin(students, eq(tuitionPayments.studentId, students.id))
        .where(
          and(
            eq(students.clubId, session.clubId),
            eq(tuitionPayments.monthYear, monthYear)
          )
        ),
      db
        .select({ name: clubs.name, bankInfo: clubs.bankInfo })
        .from(clubs)
        .where(eq(clubs.id, session.clubId))
        .limit(1),
    ]);

    const totalExpected = allInMonth.reduce((sum, r) => sum + r.amount, 0);
    const totalCollected = allInMonth
      .filter((r) => r.status === "paid")
      .reduce((sum, r) => sum + (r.paidAmount || r.amount), 0);
    const paidCount = allInMonth.filter((r) => r.status === "paid").length;
    const unpaidCount = allInMonth.filter((r) => r.status !== "paid").length;

    return NextResponse.json({
      monthYear,
      clubName: clubRows[0]?.name ?? session.clubName,
      bankInfo: clubRows[0]?.bankInfo ?? "",
      payments: rows,
      summary: {
        totalCount: allInMonth.length,
        paidCount,
        unpaidCount,
        totalExpected,
        totalCollected,
      },
    });
  } catch (error) {
    console.error("GET /api/tuition error:", error);
    return NextResponse.json(
      { error: "Không thể tải danh sách học phí." },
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
    const parsed = generateTuitionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const { month_year } = parsed.data;
    const db = await getDb();

    const [activeStudents, existing] = await Promise.all([
      db
        .select()
        .from(students)
        .where(
          and(eq(students.clubId, session.clubId), eq(students.status, "active"))
        ),
      db
        .select({ studentId: tuitionPayments.studentId })
        .from(tuitionPayments)
        .innerJoin(students, eq(tuitionPayments.studentId, students.id))
        .where(
          and(
            eq(students.clubId, session.clubId),
            eq(tuitionPayments.monthYear, month_year)
          )
        ),
    ]);

    const existingSet = new Set(existing.map((e) => e.studentId));
    const toInsert = activeStudents.filter((s) => !existingSet.has(s.id));

    for (const s of toInsert) {
      await db.insert(tuitionPayments).values({
        id: `tui_${crypto.randomUUID().slice(0, 8)}`,
        studentId: s.id,
        monthYear: month_year,
        amount: s.monthlyFee,
        status: "unpaid",
        paidAmount: 0,
      });
    }

    return NextResponse.json({
      success: true,
      createdCount: toInsert.length,
      monthYear: month_year,
    });
  } catch (error) {
    console.error("POST /api/tuition error:", error);
    return NextResponse.json(
      { error: "Không thể khởi tạo kỳ thu học phí." },
      { status: 500 }
    );
  }
}
