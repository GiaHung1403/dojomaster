import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/db";
import { clubs, students, tuitionPayments } from "@/db/schema";
import { getServerSession } from "@/lib/auth";

const patchTuitionSchema = z.object({
  status: z.enum(["paid", "unpaid", "partial"]),
  payment_method: z.enum(["cash", "transfer"]).nullable().optional(),
  paid_amount: z.coerce.number().int().min(0).optional(),
  note: z.string().max(300).nullable().optional(),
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
    const body = await request.json();
    const parsed = patchTuitionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ" },
        { status: 400 }
      );
    }

    const db = await getDb();
    const [existingRow] = await db
      .select({
        payment: tuitionPayments,
        clubId: students.clubId,
      })
      .from(tuitionPayments)
      .innerJoin(students, eq(tuitionPayments.studentId, students.id))
      .where(
        and(eq(tuitionPayments.id, id), eq(students.clubId, session.clubId))
      )
      .limit(1);

    if (!existingRow) {
      return NextResponse.json(
        { error: "Không tìm thấy phiếu học phí." },
        { status: 404 }
      );
    }

    const existing = existingRow.payment;
    const data = parsed.data;
    let receiptCode = existing.receiptCode;
    let paidAt = existing.paidAt;
    let paidAmount = existing.paidAmount;
    let paymentMethod = existing.paymentMethod;

    if (data.status === "paid") {
      paidAmount = data.paid_amount ?? existing.amount;
      paymentMethod = data.payment_method ?? "transfer";
      paidAt = new Date().toISOString().replace("T", " ").slice(0, 19);

      if (!receiptCode) {
        const [club] = await db
          .select({ code: clubs.code })
          .from(clubs)
          .where(eq(clubs.id, session.clubId))
          .limit(1);

        const compactMonth = existing.monthYear.replace("-", "");
        const clubCode = (club?.code || "CLB").toUpperCase();
        const prefix = `PT-${clubCode}-${compactMonth}-`;

        const monthRows = await db
          .select({ code: tuitionPayments.receiptCode })
          .from(tuitionPayments)
          .innerJoin(students, eq(tuitionPayments.studentId, students.id))
          .where(
            and(
              eq(students.clubId, session.clubId),
              eq(tuitionPayments.monthYear, existing.monthYear)
            )
          );

        let maxSeq = 0;
        for (const r of monthRows) {
          if (r.code) {
            const m = /(\d+)$/.exec(r.code);
            if (m) {
              const seq = parseInt(m[1], 10);
              if (Number.isFinite(seq)) maxSeq = Math.max(maxSeq, seq);
            }
          }
        }
        receiptCode = `${prefix}${String(maxSeq + 1).padStart(3, "0")}`;
      }
    } else if (data.status === "unpaid") {
      paidAmount = 0;
      paymentMethod = null;
      paidAt = null;
      receiptCode = null;
    } else {
      paidAmount = data.paid_amount ?? existing.paidAmount;
      paymentMethod = data.payment_method ?? existing.paymentMethod ?? "cash";
    }

    const [updated] = await db
      .update(tuitionPayments)
      .set({
        status: data.status,
        paidAmount,
        paymentMethod,
        receiptCode,
        paidAt,
        note: data.note !== undefined ? data.note : existing.note,
      })
      .where(eq(tuitionPayments.id, id))
      .returning();

    return NextResponse.json({ payment: updated });
  } catch (error) {
    console.error("PATCH /api/tuition/[id] error:", error);
    return NextResponse.json(
      { error: "Không thể cập nhật trạng thái học phí." },
      { status: 500 }
    );
  }
}
