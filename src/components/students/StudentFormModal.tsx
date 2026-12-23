"use client";

import { useEffect, useState } from "react";
import { X } from "lucide-react";
import { z } from "zod";
import { BELT_SYSTEM, CLASS_SHIFTS } from "@/lib/belts";
import { getTodayISO } from "@/lib/format";
import type { Student } from "@/db/schema";

const optionalPhone = z
  .string()
  .trim()
  .optional()
  .refine((val) => !val || val.replace(/\s+/g, "").length >= 8, {
    message: "Số điện thoại phải có ít nhất 8 chữ số",
  });

const studentFormSchema = z
  .object({
    student_code: z.string().trim().max(20).optional(),
    full_name: z.string().trim().min(2, "Họ và tên phải có ít nhất 2 ký tự"),
    dob: z.string().trim().optional(),
    phone: optionalPhone,
    parent_name: z.string().trim().optional(),
    parent_phone: optionalPhone,
    belt_rank: z.string().min(1),
    class_shift: z.string().min(1),
    monthly_fee: z.coerce
      .number()
      .int()
      .min(0, "Học phí tháng phải lớn hơn hoặc bằng 0"),
    attendance_count: z.coerce.number().int().min(0),
    status: z.enum(["active", "paused", "inactive"]),
    joined_at: z.string().trim().optional(),
    notes: z.string().trim().optional(),
  })
  .refine(
    (data) => Boolean(data.phone?.trim() || data.parent_phone?.trim()),
    {
      message:
        "Vui lòng nhập SĐT học viên/sinh viên hoặc SĐT phụ huynh (ít nhất 1 số liên hệ).",
    }
  );

interface StudentFormModalProps {
  open: boolean;
  student: Student | null;
  onClose: () => void;
  onSaved: () => void;
  onNotify: (type: "success" | "error", msg: string) => void;
}

export function StudentFormModal({
  open,
  student,
  onClose,
  onSaved,
  onNotify,
}: StudentFormModalProps) {
  const [form, setForm] = useState({
    student_code: "",
    full_name: "",
    dob: "",
    phone: "",
    parent_name: "",
    parent_phone: "",
    belt_rank: "white",
    class_shift: "ca_1",
    monthly_fee: "500000",
    attendance_count: "0",
    status: "active" as "active" | "paused" | "inactive",
    joined_at: getTodayISO(),
    notes: "",
  });
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (student) {
      setForm({
        student_code: student.studentCode,
        full_name: student.fullName,
        dob: student.dob ?? "",
        phone: student.phone ?? "",
        parent_name: student.parentName ?? "",
        parent_phone: student.parentPhone ?? "",
        belt_rank: student.beltRank,
        class_shift: student.classShift,
        monthly_fee: String(student.monthlyFee),
        attendance_count: String(student.attendanceCount),
        status:
          (student.status as "active" | "paused" | "inactive") || "active",
        joined_at: student.joinedAt || getTodayISO(),
        notes: student.notes ?? "",
      });
    } else {
      setForm({
        student_code: "",
        full_name: "",
        dob: "",
        phone: "",
        parent_name: "",
        parent_phone: "",
        belt_rank: "white",
        class_shift: "ca_1",
        monthly_fee: "500000",
        attendance_count: "0",
        status: "active",
        joined_at: getTodayISO(),
        notes: "",
      });
    }
    setFieldError(null);
  }, [student, open]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setFieldError(null);

    const parsed = studentFormSchema.safeParse(form);
    if (!parsed.success) {
      setFieldError(parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ");
      return;
    }

    setSubmitting(true);
    try {
      const url = student ? `/api/students/${student.id}` : "/api/students";
      const method = student ? "PATCH" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed.data),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        setFieldError(json.error || "Không thể lưu thông tin học viên.");
        setSubmitting(false);
        return;
      }
      onNotify(
        "success",
        student
          ? `Đã cập nhật học viên ${parsed.data.full_name}`
          : `Đã thêm học viên ${parsed.data.full_name}`
      );
      onSaved();
      onClose();
    } catch {
      setFieldError("Lỗi kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">
            {student ? "Cập nhật thông tin Học viên" : "Thêm Học viên mới"}
          </h3>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {fieldError && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {fieldError}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Họ và tên *
              </label>
              <input
                name="full_name"
                required
                value={form.full_name}
                onChange={(e) =>
                  setForm({ ...form, full_name: e.target.value })
                }
                placeholder="VD: Nguyễn Minh Khôi"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Mã học viên (tự sinh nếu để trống)
              </label>
              <input
                name="student_code"
                value={form.student_code}
                onChange={(e) =>
                  setForm({ ...form, student_code: e.target.value })
                }
                placeholder="VD: HV011"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg font-mono text-xs uppercase focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                SĐT học viên / sinh viên
              </label>
              <input
                name="phone"
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="VD: 0938 111 222 (dùng cho sinh viên / người lớn)"
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Ngày sinh
              </label>
              <input
                type="date"
                name="dob"
                value={form.dob}
                onChange={(e) => setForm({ ...form, dob: e.target.value })}
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            {/* Optional Parent Section */}
            <div className="md:col-span-2 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
              <div>
                <p className="text-xs font-semibold text-slate-700">
                  Thông tin Phụ huynh (tùy chọn — bỏ trống nếu là sinh viên / người lớn)
                </p>
                <p className="text-[11px] text-slate-500">
                  Hệ thống chỉ yêu cầu ít nhất 1 số liên hệ: SĐT học viên hoặc SĐT phụ huynh.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    Tên phụ huynh
                  </label>
                  <input
                    name="parent_name"
                    value={form.parent_name}
                    onChange={(e) =>
                      setForm({ ...form, parent_name: e.target.value })
                    }
                    placeholder="VD: Chị Lan (không bắt buộc)"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">
                    SĐT phụ huynh
                  </label>
                  <input
                    name="parent_phone"
                    value={form.parent_phone}
                    onChange={(e) =>
                      setForm({ ...form, parent_phone: e.target.value })
                    }
                    placeholder="VD: 0909 123 456 (không bắt buộc)"
                    className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Cấp bậc đai *
              </label>
              <select
                name="belt_rank"
                value={form.belt_rank}
                onChange={(e) =>
                  setForm({ ...form, belt_rank: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                {BELT_SYSTEM.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Ca tập *
              </label>
              <select
                name="class_shift"
                value={form.class_shift}
                onChange={(e) =>
                  setForm({ ...form, class_shift: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                {CLASS_SHIFTS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Học phí tháng (VNĐ) *
              </label>
              <input
                type="number"
                name="monthly_fee"
                step={10000}
                min={0}
                required
                value={form.monthly_fee}
                onChange={(e) =>
                  setForm({ ...form, monthly_fee: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Ngày nhập học
              </label>
              <input
                type="date"
                name="joined_at"
                value={form.joined_at}
                onChange={(e) =>
                  setForm({ ...form, joined_at: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Số buổi tích lũy
              </label>
              <input
                type="number"
                min={0}
                value={form.attendance_count}
                onChange={(e) =>
                  setForm({ ...form, attendance_count: e.target.value })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Trạng thái
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({
                    ...form,
                    status: e.target.value as
                      | "active"
                      | "paused"
                      | "inactive",
                  })
                }
                className="w-full px-3 py-2 border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
              >
                <option value="active">Đang học</option>
                <option value="paused">Tạm nghỉ</option>
                <option value="inactive">Đã nghỉ</option>
              </select>
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Ghi chú của HLV
              </label>
              <textarea
                rows={2}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                placeholder="Ghi chú trường/khoa (nếu là sinh viên), thể lực, kỹ thuật..."
                className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-60 cursor-pointer"
            >
              {submitting
                ? "Đang lưu..."
                : student
                  ? "Lưu thay đổi"
                  : "Thêm học viên"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
