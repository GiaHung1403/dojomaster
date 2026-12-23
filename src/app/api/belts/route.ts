import { NextResponse } from "next/server";
import { and, desc, eq } from "drizzle-orm";
import { getDb } from "@/db";
import { beltExams, students } from "@/db/schema";
import { getServerSession } from "@/lib/auth";
import { BELT_SYSTEM, getBeltInfo, getNextBelt } from "@/lib/belts";

export async function GET() {
  try {
    const session = await getServerSession();
    if (!session) {
      return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
    }

    const db = await getDb();

    const [allActive, recentExams] = await Promise.all([
      db
        .select()
        .from(students)
        .where(
          and(eq(students.clubId, session.clubId), eq(students.status, "active"))
        ),
      db
        .select({
          id: beltExams.id,
          studentId: beltExams.studentId,
          studentCode: students.studentCode,
          fullName: students.fullName,
          fromBelt: beltExams.fromBelt,
          toBelt: beltExams.toBelt,
          examDate: beltExams.examDate,
          result: beltExams.result,
          attendanceAtExam: beltExams.attendanceAtExam,
          examinerNote: beltExams.examinerNote,
          createdAt: beltExams.createdAt,
        })
        .from(beltExams)
        .innerJoin(students, eq(beltExams.studentId, students.id))
        .where(eq(students.clubId, session.clubId))
        .orderBy(desc(beltExams.examDate), desc(beltExams.createdAt))
        .limit(30),
    ]);

    const beltCounts = BELT_SYSTEM.map((belt) => ({
      ...belt,
      count: allActive.filter((s) => s.beltRank === belt.id).length,
    }));

    const candidates = allActive
      .map((s) => {
        const currentBelt = getBeltInfo(s.beltRank);
        const nextBelt = getNextBelt(s.beltRank);
        const eligible =
          nextBelt !== null && s.attendanceCount >= currentBelt.minSessions;
        const progress = Math.min(
          100,
          Math.round((s.attendanceCount / currentBelt.minSessions) * 100)
        );
        return {
          id: s.id,
          studentCode: s.studentCode,
          fullName: s.fullName,
          classShift: s.classShift,
          currentBelt,
          nextBelt,
          attendanceCount: s.attendanceCount,
          minSessions: currentBelt.minSessions,
          eligible,
          progress,
        };
      })
      .sort((a, b) => {
        if (a.eligible !== b.eligible) return a.eligible ? -1 : 1;
        return b.progress - a.progress;
      });

    return NextResponse.json({
      beltCounts,
      candidates,
      history: recentExams,
    });
  } catch (error) {
    console.error("GET /api/belts error:", error);
    return NextResponse.json(
      { error: "Không thể tải dữ liệu lộ trình thăng đai." },
      { status: 500 }
    );
  }
}
