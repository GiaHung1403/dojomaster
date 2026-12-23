"use client";

import { useCallback, useEffect, useState } from "react";
import { Award, ArrowUpCircle, CheckSquare, Square, History } from "lucide-react";
import { type BeltDefinition, getBeltInfo } from "@/lib/belts";
import { formatDateVN, getTodayISO } from "@/lib/format";
import { BeltBadge } from "@/components/belts/BeltBadge";
import { useToast } from "@/components/ui/ToastProvider";

interface BeltCountItem extends BeltDefinition {
  count: number;
}

interface Candidate {
  id: string;
  studentCode: string;
  fullName: string;
  classShift: string;
  currentBelt: BeltDefinition;
  nextBelt: BeltDefinition | null;
  attendanceCount: number;
  minSessions: number;
  eligible: boolean;
  progress: number;
}

interface ExamHistoryItem {
  id: string;
  studentCode: string;
  fullName: string;
  fromBelt: string;
  toBelt: string;
  examDate: string;
  result: string;
  attendanceAtExam: number;
  examinerNote: string | null;
}

export default function BeltsPage() {
  const toast = useToast();
  const [beltCounts, setBeltCounts] = useState<BeltCountItem[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [history, setHistory] = useState<ExamHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [modalTargets, setModalTargets] = useState<Candidate[]>([]);
  const [examDate, setExamDate] = useState(getTodayISO());
  const [resetAttendance, setResetAttendance] = useState(true);
  const [examinerNote, setExaminerNote] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/belts");
      const json = (await res.json()) as {
        beltCounts?: BeltCountItem[];
        candidates?: Candidate[];
        history?: ExamHistoryItem[];
        error?: string;
      };
      if (!res.ok) throw new Error(json.error);
      setBeltCounts(json.beltCounts ?? []);
      setCandidates(json.candidates ?? []);
      setHistory(json.history ?? []);
      setSelectedIds([]);
    } catch {
      toast.error("Không thể tải dữ liệu lộ trình thăng đai.");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function toggleSelect(id: string) {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  }

  function openPromoteModal(targets: Candidate[]) {
    setModalTargets(targets);
    setExamDate(getTodayISO());
    setResetAttendance(true);
    setExaminerNote("");
  }

  async function handleConfirmPromote(e: React.FormEvent) {
    e.preventDefault();
    if (modalTargets.length === 0) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/belts/promote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          student_ids: modalTargets.map((t) => t.id),
          exam_date: examDate,
          reset_attendance: resetAttendance,
          examiner_note: examinerNote || null,
          result: "passed",
        }),
      });
      const json = (await res.json()) as {
        promotedCount?: number;
        error?: string;
      };
      if (!res.ok) {
        toast.error(json.error || "Không thể duyệt thăng đai.");
        return;
      }
      toast.success(
        `Đã duyệt thăng đai thành công cho ${json.promotedCount} học viên!`
      );
      setModalTargets([]);
      void loadData();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSubmitting(false);
    }
  }

  const eligibleCandidates = candidates.filter((c) => c.eligible);
  const selectedCandidates = candidates.filter(
    (c) => selectedIds.includes(c.id) && c.nextBelt !== null
  );

  return (
    <div className="space-y-6">
      {/* Belt Pipeline Overview */}
      <section
        className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3"
        data-component="BeltSummaryStrip"
      >
        {beltCounts.map((belt) => {
          const isBlack = belt.id === "black_1";
          return (
            <div
              key={belt.id}
              className={`p-3.5 rounded-xl border text-center shadow-xs ${
                isBlack
                  ? "bg-slate-900 text-white border-slate-800"
                  : "bg-white text-slate-900"
              }`}
              style={!isBlack ? { borderColor: belt.border } : undefined}
            >
              <span
                className={`inline-block w-10 h-2 rounded ${belt.barClass}`}
              />
              <p className="text-xs font-semibold mt-1.5">{belt.label}</p>
              <p className="text-xl font-extrabold mt-0.5">{belt.count}</p>
              <p
                className={`text-[11px] ${
                  isBlack ? "text-slate-400" : "text-slate-400"
                }`}
              >
                YC: {belt.minSessions} buổi
              </p>
            </div>
          );
        })}
      </section>

      {/* Promotion Eligibility List */}
      <section className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h3 className="font-bold text-slate-800 flex items-center gap-2">
              <Award className="w-4 h-4 text-red-600" />
              <span>Danh sách xét duyệt Thăng đai</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Hiện có{" "}
              <strong className="text-emerald-700">
                {eligibleCandidates.length}
              </strong>{" "}
              học viên đã đủ số buổi tập tiêu chuẩn.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {eligibleCandidates.length > 0 && (
              <button
                onClick={() => openPromoteModal(eligibleCandidates)}
                className="px-3.5 py-2 rounded-lg border border-red-200 bg-red-50 text-red-700 text-xs font-semibold hover:bg-red-100 cursor-pointer"
              >
                Duyệt tất cả đủ điều kiện ({eligibleCandidates.length})
              </button>
            )}
            {selectedCandidates.length > 0 && (
              <button
                onClick={() => openPromoteModal(selectedCandidates)}
                className="px-3.5 py-2 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-700 cursor-pointer"
              >
                Duyệt đã chọn ({selectedCandidates.length})
              </button>
            )}
          </div>
        </div>

        {loading ? (
          <div className="py-10 text-center text-sm text-slate-400">
            Đang tải dữ liệu thăng đai...
          </div>
        ) : candidates.length === 0 ? (
          <div className="py-10 text-center text-sm text-slate-500">
            Chưa có học viên nào đang hoạt động.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 text-sm">
            {candidates.map((c) => {
              const isSelected = selectedIds.includes(c.id);
              return (
                <div
                  key={c.id}
                  className="py-3.5 flex flex-wrap items-center justify-between gap-4"
                >
                  <div className="flex items-start gap-3 flex-1 min-w-[240px]">
                    {c.nextBelt ? (
                      <button
                        type="button"
                        onClick={() => toggleSelect(c.id)}
                        className="mt-1 text-slate-400 hover:text-red-600 cursor-pointer"
                        aria-label={`Chọn ${c.fullName}`}
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-red-600" />
                        ) : (
                          <Square className="w-4 h-4" />
                        )}
                      </button>
                    ) : (
                      <span className="w-4 h-4 mt-1 inline-block" />
                    )}

                    <div className="flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-semibold text-slate-900">
                          {c.fullName}{" "}
                          <span className="text-xs text-slate-400 font-normal">
                            (#{c.studentCode})
                          </span>
                        </p>
                        {c.eligible ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-100 text-emerald-700">
                            Đủ điều kiện
                          </span>
                        ) : !c.nextBelt ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-900 text-amber-300">
                            Cấp đai cao nhất
                          </span>
                        ) : null}
                      </div>

                      <p className="text-xs text-slate-500 mt-1">
                        Hiện tại:{" "}
                        <strong className="text-slate-800">
                          {c.currentBelt.label}
                        </strong>{" "}
                        {c.nextBelt ? (
                          <>
                            → Tiếp theo:{" "}
                            <strong className="text-emerald-700">
                              {c.nextBelt.label}
                            </strong>
                          </>
                        ) : null}{" "}
                        • Đã tập:{" "}
                        <strong className="text-slate-800">
                          {c.attendanceCount} / {c.minSessions} buổi
                        </strong>
                      </p>

                      {/* Progress bar */}
                      <div className="w-full max-w-xs h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1.5">
                        <div
                          className={`h-full rounded-full ${
                            c.eligible ? "bg-emerald-500" : "bg-amber-400"
                          }`}
                          style={{ width: `${c.progress}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {c.nextBelt && (
                    <button
                      data-action="promote-student"
                      data-student-id={c.id}
                      onClick={() => openPromoteModal([c])}
                      className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        c.eligible
                          ? "bg-red-600 text-white hover:bg-red-700"
                          : "border border-slate-300 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      <ArrowUpCircle className="w-3.5 h-3.5" />
                      <span>Duyệt lên {c.nextBelt.label}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Promotion History */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
          <History className="w-4 h-4 text-slate-500" />
          <h3 className="font-bold text-slate-800 text-sm">
            Lịch sử kỳ thi &amp; Thăng đai gần đây
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Ngày thi</th>
                <th className="px-4 py-3">Học viên</th>
                <th className="px-4 py-3">Thăng cấp đai</th>
                <th className="px-4 py-3">Số buổi lúc thi</th>
                <th className="px-4 py-3">Nhận xét HLV</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {history.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-8 text-center text-slate-400 text-xs"
                  >
                    Chưa có lịch sử kỳ thi đai.
                  </td>
                </tr>
              ) : (
                history.map((item) => (
                  <tr key={item.id}>
                    <td className="px-4 py-3 text-slate-600 whitespace-nowrap">
                      {formatDateVN(item.examDate)}
                    </td>
                    <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                      {item.fullName}{" "}
                      <span className="text-xs text-slate-400 font-normal">
                        ({item.studentCode})
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <BeltBadge beltRank={item.fromBelt} />
                        <span className="text-slate-400">→</span>
                        <BeltBadge beltRank={item.toBelt} />
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-600">
                      {item.attendanceAtExam} buổi
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">
                      {item.examinerNote || "—"}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Promote Confirmation Modal */}
      {modalTargets.length > 0 && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmPromote}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900">
              Xác nhận Duyệt Thăng đai ({modalTargets.length} học viên)
            </h3>

            <div className="max-h-40 overflow-y-auto divide-y divide-slate-100 border border-slate-200 rounded-xl p-3 text-xs">
              {modalTargets.map((t) => (
                <div
                  key={t.id}
                  className="py-1.5 flex items-center justify-between gap-2"
                >
                  <span className="font-semibold text-slate-800">
                    {t.fullName}
                  </span>
                  <span className="text-slate-500">
                    {t.currentBelt.label} →{" "}
                    <strong className="text-emerald-700">
                      {t.nextBelt ? getBeltInfo(t.nextBelt.id).label : ""}
                    </strong>
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Ngày thi đai
                </label>
                <input
                  type="date"
                  required
                  value={examDate}
                  onChange={(e) => setExamDate(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Nhận xét của Ban giám khảo / HLV
                </label>
                <textarea
                  rows={2}
                  value={examinerNote}
                  onChange={(e) => setExaminerNote(e.target.value)}
                  placeholder="VD: Hoàn thành tốt bài quyền và đối kháng..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={resetAttendance}
                  onChange={(e) => setResetAttendance(e.target.checked)}
                  className="rounded border-slate-300 accent-red-600"
                />
                <span>
                  Đặt lại số buổi tích lũy về 0 cho chu kỳ đai mới (khuyến nghị)
                </span>
              </label>
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setModalTargets([])}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {submitting ? "Đang duyệt..." : "Xác nhận Thăng đai"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
