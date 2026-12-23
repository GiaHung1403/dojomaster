"use client";

import { Printer, X, CheckCircle2 } from "lucide-react";
import { formatDateVN, formatMonthVN, formatVND } from "@/lib/format";
import { getBeltInfo } from "@/lib/belts";

export interface TuitionRow {
  id: string;
  studentId: string;
  monthYear: string;
  amount: number;
  status: string;
  paidAmount: number;
  paymentMethod: string | null;
  receiptCode: string | null;
  paidAt: string | null;
  note: string | null;
  studentCode: string;
  fullName: string;
  phone: string | null;
  parentName: string | null;
  parentPhone: string | null;
  beltRank: string;
  classShift: string;
}

interface ReceiptModalProps {
  payment: TuitionRow | null;
  clubName?: string;
  onClose: () => void;
}

export function ReceiptModal({
  payment,
  clubName,
  onClose,
}: ReceiptModalProps) {
  if (!payment) return null;

  const methodText =
    payment.paymentMethod === "cash"
      ? "Tiền mặt tại sân tập"
      : "Chuyển khoản ngân hàng";

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between no-print">
          <h3 className="font-bold text-slate-900 text-sm">
            Biên lai Thu Học Phí
          </h3>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Receipt Card */}
        <div className="printable-area p-6 space-y-5 bg-white">
          <div className="text-center border-b border-dashed border-slate-300 pb-4">
            <div className="w-12 h-12 mx-auto rounded-xl bg-red-600 text-white font-bold text-2xl flex items-center justify-center">
              武
            </div>
            <h4 className="font-extrabold text-lg text-slate-900 mt-2 uppercase">
              {clubName || "CLB VÕ THUẬT DOJOMASTER"}
            </h4>
            <p className="text-xs text-slate-500 uppercase tracking-wider mt-0.5">
              BIÊN LAI XÁC NHẬN ĐÓNG HỌC PHÍ
            </p>
            <p className="text-xs font-mono text-slate-600 mt-1">
              Số phiếu: <strong>{payment.receiptCode || "—"}</strong>
            </p>
          </div>

          <div className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Học viên:</span>
              <span className="font-bold text-slate-900 text-right">
                {payment.fullName} ({payment.studentCode})
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Cấp bậc đai:</span>
              <span className="font-medium text-slate-800">
                {getBeltInfo(payment.beltRank).label}
              </span>
            </div>
            {payment.parentName && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Phụ huynh:</span>
                <span className="font-medium text-slate-800">
                  {payment.parentName}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Kỳ học phí:</span>
              <span className="font-semibold text-slate-900">
                Tháng {formatMonthVN(payment.monthYear)}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Hình thức thanh toán:</span>
              <span className="font-medium text-slate-800">{methodText}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span className="text-slate-500">Ngày xác nhận:</span>
              <span className="font-medium text-slate-800">
                {formatDateVN(payment.paidAt)}
              </span>
            </div>
            {payment.note && (
              <div className="flex justify-between gap-2">
                <span className="text-slate-500">Ghi chú:</span>
                <span className="text-slate-700 text-right">{payment.note}</span>
              </div>
            )}
          </div>

          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
            <div className="flex items-center gap-2 text-emerald-800 font-semibold text-xs">
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>ĐÃ THANH TOÁN ĐỦ</span>
            </div>
            <span className="text-xl font-extrabold text-emerald-700">
              {formatVND(payment.paidAmount || payment.amount)}
            </span>
          </div>

          <p className="text-[11px] text-center text-slate-400">
            Cảm ơn Quý phụ huynh &amp; Học viên đã đồng hành cùng DojoMaster!
          </p>
        </div>

        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2 no-print">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-700 border border-slate-300 rounded-lg hover:bg-white cursor-pointer"
          >
            Đóng
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" />
            <span>In / Lưu PDF Biên lai</span>
          </button>
        </div>
      </div>
    </div>
  );
}
