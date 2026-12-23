"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Copy,
  CheckCircle2,
  Receipt,
  Sparkles,
  Landmark,
  RotateCcw,
} from "lucide-react";
import {
  buildZaloReminderMessage,
  formatMonthVN,
  formatVND,
  getCurrentMonthYear,
} from "@/lib/format";
import { useToast } from "@/components/ui/ToastProvider";
import {
  ReceiptModal,
  type TuitionRow,
} from "@/components/tuition/ReceiptModal";

interface TuitionSummary {
  totalCount: number;
  paidCount: number;
  unpaidCount: number;
  totalExpected: number;
  totalCollected: number;
}

export default function TuitionPage() {
  const toast = useToast();
  const [monthYear, setMonthYear] = useState(getCurrentMonthYear());
  const [statusFilter, setStatusFilter] = useState("");
  const [clubName, setClubName] = useState("CLB Võ Thuật DojoMaster");
  const [bankInfo, setBankInfo] = useState(
    "MB Bank 0909123456 - CLB Vo Thuat DojoMaster"
  );
  const bankLoadedRef = useRef(false);
  const [payments, setPayments] = useState<TuitionRow[]>([]);
  const [summary, setSummary] = useState<TuitionSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);

  const [payingRow, setPayingRow] = useState<TuitionRow | null>(null);
  const [payMethod, setPayMethod] = useState<"transfer" | "cash">("transfer");
  const [payNote, setPayNote] = useState("");
  const [submittingPay, setSubmittingPay] = useState(false);

  const [receiptRow, setReceiptRow] = useState<TuitionRow | null>(null);

  const loadTuition = useCallback(async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ month_year: monthYear });
      if (statusFilter) qs.set("status", statusFilter);
      const res = await fetch(`/api/tuition?${qs.toString()}`);
      const json = (await res.json()) as {
        clubName?: string;
        bankInfo?: string;
        payments?: TuitionRow[];
        summary?: TuitionSummary;
        error?: string;
      };
      if (!res.ok) throw new Error(json.error);
      if (json.clubName) setClubName(json.clubName);
      if (!bankLoadedRef.current && json.bankInfo) {
        setBankInfo(json.bankInfo);
        bankLoadedRef.current = true;
      }
      setPayments(json.payments ?? []);
      setSummary(json.summary ?? null);
    } catch {
      toast.error("Không thể tải danh sách học phí.");
    } finally {
      setLoading(false);
    }
  }, [monthYear, statusFilter, toast]);

  useEffect(() => {
    void loadTuition();
  }, [loadTuition]);

  async function handleGenerateInvoices() {
    setGenerating(true);
    try {
      const res = await fetch("/api/tuition", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ month_year: monthYear }),
      });
      const json = (await res.json()) as {
        createdCount?: number;
        error?: string;
      };
      if (!res.ok) {
        toast.error(json.error || "Không thể khởi tạo kỳ thu.");
        return;
      }
      if ((json.createdCount ?? 0) === 0) {
        toast.info(
          `Tất cả học viên đang học đã có phiếu thu tháng ${formatMonthVN(monthYear)}.`
        );
      } else {
        toast.success(
          `Đã khởi tạo ${json.createdCount} phiếu thu cho tháng ${formatMonthVN(monthYear)}.`
        );
      }
      void loadTuition();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setGenerating(false);
    }
  }

  async function handleCopyZalo(row: TuitionRow) {
    const message = buildZaloReminderMessage({
      fullName: row.fullName,
      monthYear: row.monthYear,
      amount: row.amount,
      studentCode: row.studentCode,
      bankInfo,
    });
    try {
      await navigator.clipboard.writeText(message);
      toast.success(`Đã copy tin nhắn nhắc Zalo cho ${row.fullName}!`);
    } catch {
      toast.info(message);
    }
  }

  async function handleConfirmPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!payingRow) return;
    setSubmittingPay(true);
    try {
      const res = await fetch(`/api/tuition/${payingRow.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status: "paid",
          payment_method: payMethod,
          paid_amount: payingRow.amount,
          note: payNote || null,
        }),
      });
      const json = (await res.json()) as { error?: string };
      if (!res.ok) {
        toast.error(json.error || "Không thể xác nhận thu tiền.");
        return;
      }
      toast.success(
        `Đã xác nhận thu ${formatVND(payingRow.amount)} của ${payingRow.fullName}`
      );
      setPayingRow(null);
      setPayNote("");
      void loadTuition();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSubmittingPay(false);
    }
  }

  async function handleRevertUnpaid(row: TuitionRow) {
    if (!window.confirm(`Hủy xác nhận đã đóng của ${row.fullName}?`)) return;
    try {
      const res = await fetch(`/api/tuition/${row.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: "unpaid" }),
      });
      if (!res.ok) {
        toast.error("Không thể hoàn tác.");
        return;
      }
      toast.info(`Đã chuyển ${row.fullName} về trạng thái Chưa đóng.`);
      void loadTuition();
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    }
  }

  return (
    <div className="space-y-6">
      {/* Month Selector & Actions */}
      <section className="bg-white p-4 rounded-xl border border-slate-200 space-y-3 shadow-sm">
        <div className="flex flex-wrap gap-3 items-center justify-between">
          <div className="flex flex-wrap gap-3 items-center">
            <input
              type="month"
              data-filter="month_year"
              value={monthYear}
              onChange={(e) => setMonthYear(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
            />
            <select
              data-filter="status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="unpaid">Chưa đóng</option>
              <option value="paid">Đã đóng</option>
            </select>
          </div>

          <button
            data-action="generate-monthly-invoices"
            disabled={generating}
            onClick={() => void handleGenerateInvoices()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm bg-slate-900 text-white rounded-lg hover:bg-slate-800 font-semibold disabled:opacity-60 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            <span>
              {generating
                ? "Đang khởi tạo..."
                : `Khởi tạo kỳ thu tháng ${formatMonthVN(monthYear)}`}
            </span>
          </button>
        </div>

        {/* Bank account config for Zalo reminder */}
        <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
            <Landmark className="w-3.5 h-3.5 text-blue-600" />
            Thông tin STK (chèn vào tin nhắn nhắc Zalo):
          </span>
          <input
            type="text"
            value={bankInfo}
            onChange={(e) => setBankInfo(e.target.value)}
            className="flex-1 min-w-[240px] px-2.5 py-1.5 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-blue-500"
          />
        </div>
      </section>

      {/* Summary KPIs */}
      {summary && (
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <p className="text-xs text-slate-500">Tổng đã thu tháng {formatMonthVN(monthYear)}</p>
            <p className="text-xl font-bold text-emerald-700 mt-1">
              {formatVND(summary.totalCollected)}
            </p>
            <p className="text-xs text-slate-400 mt-0.5">
              Dự thu: {formatVND(summary.totalExpected)}
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <p className="text-xs text-slate-500">Số học viên đã đóng</p>
            <p className="text-xl font-bold text-slate-900 mt-1">
              {summary.paidCount} / {summary.totalCount}
            </p>
          </div>
          <div className="bg-white p-4 rounded-xl border border-slate-200">
            <p className="text-xs text-slate-500">Chưa đóng học phí</p>
            <p className="text-xl font-bold text-red-600 mt-1">
              {summary.unpaidCount} học viên
            </p>
          </div>
        </section>
      )}

      {/* Tuition Table */}
      <section className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-4 py-3">Học viên</th>
                <th className="px-4 py-3">Tháng</th>
                <th className="px-4 py-3">Số tiền</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3">Mã biên lai</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-slate-400"
                  >
                    Đang tải dữ liệu học phí...
                  </td>
                </tr>
              ) : payments.length === 0 ? (
                <tr>
                  <td
                    colSpan={6}
                    className="px-4 py-10 text-center text-slate-500"
                  >
                    Chưa có phiếu thu cho tháng {formatMonthVN(monthYear)}. Nhấn{" "}
                    <strong>&quot;Khởi tạo kỳ thu tháng này&quot;</strong> để tạo tự
                    động.
                  </td>
                </tr>
              ) : (
                payments.map((row) => (
                  <tr
                    key={row.id}
                    data-tuition-id={row.id}
                    className="hover:bg-slate-50/70 transition"
                  >
                    <td className="px-4 py-3">
                      <p className="font-semibold text-slate-900">
                        {row.fullName}
                      </p>
                      <p className="text-xs text-slate-400">
                        {row.studentCode}
                        {row.phone || row.parentPhone
                          ? ` • ${row.phone || row.parentPhone}`
                          : ""}
                      </p>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {formatMonthVN(row.monthYear)}
                    </td>
                    <td className="px-4 py-3 font-semibold whitespace-nowrap">
                      {formatVND(row.amount)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {row.status === "paid" ? (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                          Đã đóng (
                          {row.paymentMethod === "cash" ? "TM" : "CK"})
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700">
                          Chưa đóng
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {row.receiptCode || "—"}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {row.status !== "paid" ? (
                        <div className="inline-flex items-center gap-2">
                          <button
                            data-action="copy-zalo-reminder"
                            onClick={() => void handleCopyZalo(row)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-blue-200 bg-blue-50 text-blue-700 font-medium hover:bg-blue-100 cursor-pointer"
                          >
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy nhắc Zalo</span>
                          </button>
                          <button
                            data-action="mark-paid"
                            onClick={() => {
                              setPayingRow(row);
                              setPayMethod("transfer");
                              setPayNote("");
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg bg-emerald-600 text-white font-semibold hover:bg-emerald-700 cursor-pointer"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Xác nhận thu</span>
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-2">
                          <button
                            data-action="view-receipt"
                            onClick={() => setReceiptRow(row)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-300 text-slate-700 font-medium hover:bg-slate-50 cursor-pointer"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            <span>Xem biên lai</span>
                          </button>
                          <button
                            onClick={() => void handleRevertUnpaid(row)}
                            title="Hoàn tác về Chưa đóng"
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 cursor-pointer"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Confirm Payment Modal */}
      {payingRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <form
            onSubmit={handleConfirmPayment}
            className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md p-6 space-y-4"
          >
            <h3 className="text-base font-bold text-slate-900">
              Xác nhận thu học phí
            </h3>
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-1">
              <p className="font-bold text-slate-900">
                {payingRow.fullName} ({payingRow.studentCode})
              </p>
              <p className="text-xs text-slate-600">
                Tháng {formatMonthVN(payingRow.monthYear)} • Số tiền:{" "}
                <strong className="text-emerald-700">
                  {formatVND(payingRow.amount)}
                </strong>
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-2">
                Hình thức thanh toán
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPayMethod("transfer")}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                    payMethod === "transfer"
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white text-slate-700 border-slate-300"
                  }`}
                >
                  Chuyển khoản (CK)
                </button>
                <button
                  type="button"
                  onClick={() => setPayMethod("cash")}
                  className={`py-2.5 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                    payMethod === "cash"
                      ? "bg-emerald-600 text-white border-emerald-600"
                      : "bg-white text-slate-700 border-slate-300"
                  }`}
                >
                  Tiền mặt (TM)
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">
                Ghi chú (tùy chọn)
              </label>
              <input
                type="text"
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder="VD: Phụ huynh chuyển khoản Vietcombank"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>

            <div className="pt-2 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPayingRow(null)}
                className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={submittingPay}
                className="px-4 py-2 text-xs font-semibold bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
              >
                {submittingPay ? "Đang xử lý..." : "Xác nhận & Sinh biên lai"}
              </button>
            </div>
          </form>
        </div>
      )}

      <ReceiptModal
        payment={receiptRow}
        clubName={clubName}
        onClose={() => setReceiptRow(null)}
      />
    </div>
  );
}
