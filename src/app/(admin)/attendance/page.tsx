"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCheck, Save, Calendar, Users, QrCode } from "lucide-react";
import { CLASS_SHIFTS, getBeltInfo } from "@/lib/belts";
import { formatDateVN, getTodayISO } from "@/lib/format";
import { BeltBadge } from "@/components/belts/BeltBadge";
import { QrAttendanceModal } from "@/components/attendance/QrAttendanceModal";
import { useToast } from "@/components/ui/ToastProvider";

type AttendanceStatus = "present" | "excused" | "absent";

interface AttendanceItem {
  studentId: string;
  studentCode: string;
  fullName: string;
  beltRank: string;
  classShift: string;
  attendanceCount: number;
  status: AttendanceStatus | null;
  note: string;
  saved: boolean;
}

export default function AttendancePage() {
  const toast = useToast();
  const [sessionDate, setSessionDate] = useState(getTodayISO());
  const [shift, setShift] = useState("ca_1");
  const [items, setItems] = useState<AttendanceItem[]>([]);
  const [alreadySaved, setAlreadySaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  const loadAttendance = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({
        session_date: sessionDate,
        shift,
      });
      const res = await fetch(`/api/attendance?${qs.toString()}`);
      const json = (await res.json()) as {
        items?: AttendanceItem[];
        alreadySaved?: boolean;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error);
      setItems(
        (json.items ?? []).map((it) => ({
          ...it,
          status: it.status ?? "present",
        }))
      );
      setAlreadySaved(Boolean(json.alreadySaved));
    } catch {
      toast.error("Không thể tải danh sách điểm danh.");
    } finally {
      setLoading(false);
    }
  }, [sessionDate, shift, toast]);

  useEffect(() => {
    void loadAttendance();
  }, [loadAttendance]);

  function setStatus(studentId: string, nextStatus: AttendanceStatus) {
    setItems((prev) =>
      prev.map((it) =>
        it.studentId === studentId ? { ...it, status: nextStatus } : it
      )
    );
  }

  function setNote(studentId: string, note: string) {
    setItems((prev) =>
      prev.map((it) => (it.studentId === studentId ? { ...it, note } : it))
    );
  }

  function markAllPresent() {
    setItems((prev) => prev.map((it) => ({ ...it, status: "present" })));
    toast.info("Đã đánh dấu Có mặt cho tất cả học viên trong ca.");
  }

  async function handleSave() {
    if (items.length === 0) {
      toast.error("Không có học viên nào trong ca tập này.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_date: sessionDate,
          shift,
          records: items.map((it) => ({
            student_id: it.studentId,
            status: it.status ?? "present",
            note: it.note || null,
          })),
        }),
      });
      const json = (await res.json()) as { savedCount?: number; error?: string };
      if (!res.ok) {
        toast.error(json.error || "Lưu điểm danh thất bại.");
        return;
      }
      toast.success(
        `Đã lưu điểm danh ngày ${formatDateVN(sessionDate)} (${json.savedCount} học viên). Số buổi tập đã tự động cập nhật!`
      );
      void loadAttendance();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSaving(false);
    }
  }

  const presentCount = items.filter((i) => i.status === "present").length;
  const excusedCount = items.filter((i) => i.status === "excused").length;
  const absentCount = items.filter((i) => i.status === "absent").length;

  return (
    <div className="space-y-6">
      {/* Date & Shift Selector */}
      <section className="bg-white p-4 rounded-xl border border-slate-200 flex flex-wrap gap-3 items-center justify-between shadow-sm">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4 text-slate-400" />
            <input
              type="date"
              data-field="session_date"
              value={sessionDate}
              onChange={(e) => setSessionDate(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
          <select
            data-field="shift"
            value={shift}
            onChange={(e) => setShift(e.target.value)}
            className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-red-500"
          >
            {CLASS_SHIFTS.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
            <option value="all">Tất cả ca tập</option>
          </select>

          {alreadySaved && (
            <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Đã lưu điểm danh ca này
            </span>
          )}
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            data-action="open-qr-attendance"
            onClick={() => setQrModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm bg-slate-900 text-white rounded-lg hover:bg-slate-800 font-semibold cursor-pointer"
          >
            <QrCode className="w-4 h-4" />
            <span>Mở mã QR Điểm danh</span>
          </button>
          <button
            data-action="mark-all-present"
            onClick={markAllPresent}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-slate-300 rounded-lg hover:bg-slate-50 font-medium cursor-pointer"
          >
            <CheckCheck className="w-4 h-4 text-emerald-600" />
            <span>Có mặt tất cả</span>
          </button>
          <button
            data-action="save-attendance"
            disabled={saving || items.length === 0}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700 font-semibold disabled:opacity-50 cursor-pointer"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? "Đang lưu..." : "Lưu điểm danh"}</span>
          </button>
        </div>
      </section>

      {/* Summary Strip */}
      <div className="grid grid-cols-3 gap-3 text-center">
        <div className="bg-white rounded-xl border border-emerald-200 p-3">
          <p className="text-xs text-slate-500">Có mặt</p>
          <p className="text-xl font-bold text-emerald-600">{presentCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-amber-200 p-3">
          <p className="text-xs text-slate-500">Có phép</p>
          <p className="text-xl font-bold text-amber-600">{excusedCount}</p>
        </div>
        <div className="bg-white rounded-xl border border-red-200 p-3">
          <p className="text-xs text-slate-500">Vắng mặt</p>
          <p className="text-xl font-bold text-red-600">{absentCount}</p>
        </div>
      </div>

      {/* Attendance List */}
      <section className="bg-white rounded-xl border border-slate-200 divide-y divide-slate-100 shadow-sm overflow-hidden">
        <div className="px-4 py-3 bg-slate-50 text-xs text-slate-500 flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 font-medium">
            <Users className="w-3.5 h-3.5" />
            Danh sách học viên ngày {formatDateVN(sessionDate)} ({items.length}{" "}
            học viên)
          </span>
          <span>Trạng thái &quot;Có mặt&quot; sẽ tự động +1 buổi tích lũy</span>
        </div>

        {loading ? (
          <div className="p-10 text-center text-sm text-slate-400">
            Đang tải danh sách điểm danh...
          </div>
        ) : items.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Không có học viên đang hoạt động trong ca tập này.
          </div>
        ) : (
          items.map((item) => {
            const belt = getBeltInfo(item.beltRank);
            return (
              <div
                key={item.studentId}
                data-student-id={item.studentId}
                className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-slate-900">
                      {item.fullName}{" "}
                      <span className="text-xs text-slate-400 font-normal">
                        (#{item.studentCode})
                      </span>
                    </p>
                    <BeltBadge beltRank={item.beltRank} />
                  </div>
                  <p className="text-xs text-slate-500">
                    Tích lũy hiện tại:{" "}
                    <strong className="text-slate-800">
                      {item.attendanceCount} / {belt.minSessions} buổi
                    </strong>
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                  <input
                    type="text"
                    value={item.note}
                    onChange={(e) => setNote(item.studentId, e.target.value)}
                    placeholder="Ghi chú (nếu có)..."
                    className="px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg sm:w-44 focus:outline-none focus:ring-1 focus:ring-red-500"
                  />
                  <div className="flex gap-1.5" data-field="status">
                    <button
                      type="button"
                      data-value="present"
                      onClick={() => setStatus(item.studentId, "present")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        item.status === "present"
                          ? "bg-emerald-600 text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-emerald-50 hover:text-emerald-700"
                      }`}
                    >
                      Có mặt
                    </button>
                    <button
                      type="button"
                      data-value="excused"
                      onClick={() => setStatus(item.studentId, "excused")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        item.status === "excused"
                          ? "bg-amber-500 text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-amber-50 hover:text-amber-700"
                      }`}
                    >
                      Có phép
                    </button>
                    <button
                      type="button"
                      data-value="absent"
                      onClick={() => setStatus(item.studentId, "absent")}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        item.status === "absent"
                          ? "bg-red-600 text-white shadow-xs"
                          : "bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-700"
                      }`}
                    >
                      Vắng
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </section>

      <QrAttendanceModal
        open={qrModalOpen}
        sessionDate={sessionDate}
        shift={shift}
        onClose={() => setQrModalOpen(false)}
        onNewCheckin={() => void loadAttendance()}
      />
    </div>
  );
}
