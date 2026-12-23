"use client";

import { useCallback, useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Plus, Pencil, Trash2, Users } from "lucide-react";
import type { Student } from "@/db/schema";
import { BELT_SYSTEM, CLASS_SHIFTS, getShiftInfo } from "@/lib/belts";
import { formatDateVN, formatVND } from "@/lib/format";
import { BeltBadge } from "@/components/belts/BeltBadge";
import { StudentFormModal } from "@/components/students/StudentFormModal";
import { useToast } from "@/components/ui/ToastProvider";

const STATUS_LABELS: Record<string, { label: string; cls: string }> = {
  active: { label: "Đang học", cls: "bg-emerald-50 text-emerald-700" },
  paused: { label: "Tạm nghỉ", cls: "bg-amber-50 text-amber-700" },
  inactive: { label: "Đã nghỉ", cls: "bg-slate-100 text-slate-600" },
};

function StudentsContent() {
  const searchParams = useSearchParams();
  const toast = useToast();

  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [beltRank, setBeltRank] = useState("");
  const [classShift, setClassShift] = useState("");
  const [status, setStatus] = useState("");

  const [modalOpen, setModalOpen] = useState(searchParams.get("new") === "1");
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const loadStudents = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams();
      if (search.trim()) qs.set("search", search.trim());
      if (beltRank) qs.set("belt_rank", beltRank);
      if (classShift) qs.set("class_shift", classShift);
      if (status) qs.set("status", status);

      const res = await fetch(`/api/students?${qs.toString()}`);
      const json = (await res.json()) as { students?: Student[]; error?: string };
      if (!res.ok) throw new Error(json.error);
      setStudents(json.students ?? []);
    } catch {
      toast.error("Không thể tải danh sách học viên.");
    } finally {
      setLoading(false);
    }
  }, [search, beltRank, classShift, status, toast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadStudents();
    }, 180);
    return () => clearTimeout(timer);
  }, [loadStudents]);

  async function handleDelete(student: Student) {
    if (
      !window.confirm(
        `Bạn có chắc muốn xóa học viên "${student.fullName}" (#${student.studentCode})? Toàn bộ lịch sử điểm danh và học phí của học viên này cũng sẽ bị xóa.`
      )
    ) {
      return;
    }
    setDeletingId(student.id);
    try {
      const res = await fetch(`/api/students/${student.id}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        const json = (await res.json()) as { error?: string };
        toast.error(json.error || "Xóa học viên thất bại.");
        return;
      }
      toast.success(`Đã xóa học viên ${student.fullName}`);
      void loadStudents();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="space-y-6">
      {/* Filter Toolbar */}
      <section
        className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap gap-3 items-center justify-between shadow-sm"
        data-endpoint="GET /api/students"
      >
        <div className="flex flex-wrap gap-3 flex-1">
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              data-filter="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm tên học viên, SĐT, mã HV..."
              className="w-full pl-9 pr-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <select
            data-filter="belt_rank"
            value={beltRank}
            onChange={(e) => setBeltRank(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="">Tất cả cấp đai</option>
            {BELT_SYSTEM.map((b) => (
              <option key={b.id} value={b.id}>
                {b.label}
              </option>
            ))}
          </select>

          <select
            data-filter="class_shift"
            value={classShift}
            onChange={(e) => setClassShift(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="">Tất cả ca tập</option>
            {CLASS_SHIFTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.shortLabel}
              </option>
            ))}
          </select>

          <select
            data-filter="status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
          >
            <option value="">Tất cả trạng thái</option>
            <option value="active">Đang học</option>
            <option value="paused">Tạm nghỉ</option>
            <option value="inactive">Đã nghỉ</option>
          </select>
        </div>

        <button
          data-action="open-add-student-modal"
          onClick={() => {
            setEditingStudent(null);
            setModalOpen(true);
          }}
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 transition cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Thêm học viên</span>
        </button>
      </section>

      {/* Students Table */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex items-center justify-between text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Users className="w-3.5 h-3.5" />
            Tổng cộng: <strong className="text-slate-800">{students.length}</strong> học viên
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã / Họ tên</th>
                <th className="px-4 py-3">Cấp đai</th>
                <th className="px-4 py-3">Ca tập</th>
                <th className="px-4 py-3">Liên hệ (HV / Phụ huynh)</th>
                <th className="px-4 py-3">Học phí/tháng</th>
                <th className="px-4 py-3">Buổi tập</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-slate-400"
                  >
                    Đang tải danh sách học viên...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    Không tìm thấy học viên nào phù hợp với bộ lọc.
                  </td>
                </tr>
              ) : (
                students.map((stu) => {
                  const st = STATUS_LABELS[stu.status] ?? STATUS_LABELS.active;
                  return (
                    <tr
                      key={stu.id}
                      data-student-id={stu.id}
                      className="hover:bg-slate-50/80 transition"
                    >
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {stu.fullName}
                        </p>
                        <p className="text-xs text-slate-400">
                          {stu.studentCode} • Nhập học{" "}
                          {formatDateVN(stu.joinedAt)}
                        </p>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <BeltBadge beltRank={stu.beltRank} />
                      </td>
                      <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                        {getShiftInfo(stu.classShift).shortLabel}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        {stu.phone && (
                          <p className="font-mono text-xs text-slate-800 font-medium">
                            HV: {stu.phone}
                          </p>
                        )}
                        {(stu.parentName || stu.parentPhone) && (
                          <p className="text-xs text-slate-500">
                            PH: {stu.parentName || "Phụ huynh"}
                            {stu.parentPhone ? ` • ${stu.parentPhone}` : ""}
                          </p>
                        )}
                        {!stu.phone && !stu.parentName && !stu.parentPhone && (
                          <span className="text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3 font-medium whitespace-nowrap">
                        {formatVND(stu.monthlyFee)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-emerald-700 whitespace-nowrap">
                        {stu.attendanceCount} buổi
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <span
                          className={`px-2 py-0.5 rounded-full text-xs font-medium ${st.cls}`}
                        >
                          {st.label}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            data-action="edit-student"
                            onClick={() => {
                              setEditingStudent(stu);
                              setModalOpen(true);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg text-blue-600 hover:bg-blue-50 font-medium cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Sửa
                          </button>
                          <button
                            data-action="delete-student"
                            disabled={deletingId === stu.id}
                            onClick={() => void handleDelete(stu)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs rounded-lg text-red-600 hover:bg-red-50 font-medium disabled:opacity-50 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Xóa
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      <StudentFormModal
        open={modalOpen}
        student={editingStudent}
        onClose={() => setModalOpen(false)}
        onSaved={() => void loadStudents()}
        onNotify={(type, msg) =>
          type === "success" ? toast.success(msg) : toast.error(msg)
        }
      />
    </div>
  );
}

export default function StudentsPage() {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-slate-400 text-sm">
          Đang tải...
        </div>
      }
    >
      <StudentsContent />
    </Suspense>
  );
}
