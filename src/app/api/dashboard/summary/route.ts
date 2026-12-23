import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { students, tuitionPayments, attendance, bioPages } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { getBeltInfo, getNextBelt } from "@/lib/belts";
import { getCurrentMonthYear } from "@/lib/format";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const db = await getDb();
    const clubId = session.clubId;
    const currentMonth = getCurrentMonthYear();

    const [clubStudents, monthTuition, clubAttendance, clubBio] =
      await Promise.all([
        db.select().from(students).where(eq(students.clubId, clubId)),
        db
          .select({
            id: tuitionPayments.id,
            amount: tuitionPayments.amount,
            paidAmount: tuitionPayments.paidAmount,
            status: tuitionPayments.status,
          })
          .from(tuitionPayments)
          .innerJoin(students, eq(tuitionPayments.studentId, students.id))
          .where(
            and(
              eq(students.clubId, clubId),
              eq(tuitionPayments.monthYear, currentMonth)
            )
          ),
        db
          .select({ status: attendance.status })
          .from(attendance)
          .innerJoin(students, eq(attendance.studentId, students.id))
          .where(eq(students.clubId, clubId)),
        db
          .select({ slug: bioPages.slug })
          .from(bioPages)
          .where(eq(bioPages.clubId, clubId))
          .limit(1),
      ]);

    const activeStudents = clubStudents.filter((s) => s.status === "active");
    const newThisMonth = activeStudents.filter((s) =>
      s.joinedAt?.startsWith(currentMonth)
    ).length;

    const paidTuition = monthTuition.filter((t) => t.status === "paid");
    const unpaidTuition = monthTuition.filter((t) => t.status !== "paid");
    const monthlyRevenue = paidTuition.reduce(
      (sum, t) => sum + (t.paidAmount || t.amount),
      0
    );

    const totalAttendanceRecords = clubAttendance.length;
    const presentCount = clubAttendance.filter(
      (a) => a.status === "present"
    ).length;
    const attendanceRate =
      totalAttendanceRecords > 0
        ? Math.round((presentCount / totalAttendanceRecords) * 100)
        : 100;

    const beltCandidates = activeStudents
      .map((s) => {
        const currentBelt = getBeltInfo(s.beltRank);
        const nextBelt = getNextBelt(s.beltRank);
        if (!nextBelt) return null;
        const remaining = Math.max(0, currentBelt.minSessions - s.attendanceCount);
        const eligible = s.attendanceCount >= currentBelt.minSessions;
        const ratio = Math.min(1, s.attendanceCount / currentBelt.minSessions);
        return {
          id: s.id,
          studentCode: s.studentCode,
          fullName: s.fullName,
          currentBelt: currentBelt.label,
          currentBeltId: currentBelt.id,
          nextBelt: nextBelt.label,
          nextBeltId: nextBelt.id,
          attendanceCount: s.attendanceCount,
          minSessions: currentBelt.minSessions,
          remaining,
          eligible,
          ratio,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)
      .sort((a, b) => {
        if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
        return b.ratio - a.ratio;
      });

    const eligibleCount = beltCandidates.filter((c) => c.eligible).length;

    return NextResponse.json({
      clubId,
      clubName: session.clubName,
      monthYear: currentMonth,
      kpis: {
        totalActiveStudents: activeStudents.length,
        newThisMonth,
        monthlyRevenue,
        paidCount: paidTuition.length,
        totalInvoicedCount: monthTuition.length,
        unpaidCount: unpaidTuition.length,
        eligibleForExam: eligibleCount,
        attendanceRate,
      },
      upcomingBeltCandidates: beltCandidates.slice(0, 6),
      bioSlug: clubBio[0]?.slug ?? "vo-duong",
    });
  } catch (error) {
    console.error("Dashboard summary error:", error);
    return NextResponse.json(
      { error: "Không thể tải dữ liệu tổng quan." },
      { status: 500 }
    );
  }
}
