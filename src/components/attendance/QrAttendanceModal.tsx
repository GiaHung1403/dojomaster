"use client";

import { useCallback, useEffect, useState } from "react";
import QRCode from "qrcode";
import {
  QrCode,
  X,
  RefreshCw,
  Copy,
  ExternalLink,
  ShieldCheck,
  Clock,
  PowerOff,
  CheckCircle2,
  Users,
} from "lucide-react";
import { CLASS_SHIFTS } from "@/lib/belts";
import { formatDateVN } from "@/lib/format";
import { BeltBadge } from "@/components/belts/BeltBadge";
import { useToast } from "@/components/ui/ToastProvider";

interface QrSessionData {
  id: string;
  token: string;
  sessionDate: string;
  shift: string;
  expiresAt: string;
  onePerDevice: boolean;
  isActive: boolean;
}

interface QrCheckinItem {
  id: string;
  studentId: string;
  studentCode: string;
  fullName: string;
  beltRank: string;
  checkedInAt: string;
}

interface QrAttendanceModalProps {
  open: boolean;
  sessionDate: string;
  shift: string;
  onClose: () => void;
  onNewCheckin: () => void;
}

function formatTimeVN(iso: string): string {
  try {
    const d = new Date(iso.includes("T") ? iso : `${iso.replace(" ", "T")}Z`);
    return d.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "";
  }
}

export function QrAttendanceModal({
  open,
  sessionDate,
  shift,
  onClose,
  onNewCheckin,
}: QrAttendanceModalProps) {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [durationMinutes, setDurationMinutes] = useState(30);
  const [onePerDevice, setOnePerDevice] = useState(true);
  const [qrSession, setQrSession] = useState<QrSessionData | null>(null);
  const [checkins, setCheckins] = useState<QrCheckinItem[]>([]);
  const [qrDataUrl, setQrDataUrl] = useState("");
  const [remainingText, setRemainingText] = useState("");
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  const fetchSession = useCallback(
    async (silent = false) => {
      if (!silent) setLoading(true);
      try {
        const qs = new URLSearchParams({
          session_date: sessionDate,
          shift,
        });
        const res = await fetch(`/api/attendance/qr?${qs.toString()}`);
        const json = (await res.json()) as {
          qrSession?: QrSessionData | null;
          checkins?: QrCheckinItem[];
        };
        if (!res.ok) return;
        setQrSession(json.qrSession ?? null);
        setCheckins((prev) => {
          const next = json.checkins ?? [];
          if (silent && next.length > prev.length) {
            onNewCheckin();
          }
          return next;
        });
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [sessionDate, shift, onNewCheckin]
  );

  useEffect(() => {
    if (!open) return;
    void fetchSession(false);
  }, [open, fetchSession]);

  // Auto-refresh live checkins every 4 seconds while modal is open and active
  useEffect(() => {
    if (!open || !qrSession) return;
    const timer = setInterval(() => {
      void fetchSession(true);
    }, 4000);
    return () => clearInterval(timer);
  }, [open, qrSession, fetchSession]);

  const checkinUrl = qrSession ? `${origin}/checkin/${qrSession.token}` : "";

  useEffect(() => {
    if (!checkinUrl) {
      setQrDataUrl("");
      return;
    }
    let cancelled = false;
    QRCode.toDataURL(checkinUrl, {
      width: 640,
      margin: 2,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((url) => {
        if (!cancelled) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [checkinUrl]);

  // Countdown timer
  useEffect(() => {
    if (!qrSession) {
      setRemainingText("");
      return;
    }
    function tick() {
      if (!qrSession) return;
      const diff = new Date(qrSession.expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setRemainingText("Đã hết hạn");
        setQrSession(null);
        return;
      }
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setRemainingText(`${mins}:${String(secs).padStart(2, "0")}`);
    }
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [qrSession]);

  if (!open) return null;

  const shiftLabel =
    shift === "all"
      ? "Tất cả ca tập"
      : CLASS_SHIFTS.find((s) => s.id === shift)?.label || shift;

  async function handleCreateSession() {
    setCreating(true);
    try {
      const res = await fetch("/api/attendance/qr", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          session_date: sessionDate,
          shift,
          duration_minutes: durationMinutes,
          one_per_device: onePerDevice,
        }),
      });
      const json = (await res.json()) as {
        qrSession?: QrSessionData;
        error?: string;
      };
      if (!res.ok || !json.qrSession) {
        toast.error(json.error || "Không thể tạo mã QR điểm danh.");
        return;
      }
      setQrSession(json.qrSession);
      setCheckins([]);
      toast.success("Đã tạo mã QR điểm danh! Học viên có thể quét ngay.");
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setCreating(false);
    }
  }

  async function handleToggleOnePerDevice() {
    if (!qrSession) return;
    const nextVal = !qrSession.onePerDevice;
    const res = await fetch("/api/attendance/qr", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        id: qrSession.id,
        one_per_device: nextVal,
      }),
    });
    if (res.ok) {
      setQrSession({ ...qrSession, onePerDevice: nextVal });
      toast.info(
        nextVal
          ? "Đã BẬT khóa 1 thiết bị = 1 lần điểm danh."
          : "Đã TẮT khóa thiết bị (cho phép nhiều học viên dùng chung 1 máy)."
      );
    }
  }

  async function handleCloseSession() {
    if (!qrSession) return;
    const res = await fetch("/api/attendance/qr", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: qrSession.id, is_active: false }),
    });
    if (res.ok) {
      setQrSession(null);
      toast.success("Đã đóng phiên QR điểm danh. Mã cũ không thể quét nữa.");
    }
  }

  async function handleCopyUrl() {
    if (!checkinUrl) return;
    try {
      await navigator.clipboard.writeText(checkinUrl);
      toast.success("Đã copy đường dẫn điểm danh!");
    } catch {
      toast.info(checkinUrl);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-3xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
              <QrCode className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Điểm danh bằng Mã QR
              </h3>
              <p className="text-xs text-slate-500">
                Ngày {formatDateVN(sessionDate)} • {shiftLabel}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto">
          {loading ? (
            <div className="py-12 text-center text-sm text-slate-400">
              Đang kiểm tra phiên QR hiện tại...
            </div>
          ) : !qrSession ? (
            /* CREATE NEW QR SESSION */
            <div className="max-w-md mx-auto space-y-5 py-4">
              <div className="text-center space-y-1">
                <h4 className="font-bold text-slate-900">
                  Mở phiên điểm danh QR cho ca tập này
                </h4>
                <p className="text-xs text-slate-500">
                  Học viên quét mã QR, nhập Mã HV hoặc SĐT để tự điểm danh. Hệ
                  thống tự động chống điểm danh 2 lần.
                </p>
              </div>

              <div className="space-y-4 text-sm">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Thời gian hiệu lực của mã QR
                  </label>
                  <select
                    value={durationMinutes}
                    onChange={(e) =>
                      setDurationMinutes(Number(e.target.value))
                    }
                    className="w-full px-3 py-2.5 border border-slate-300 rounded-xl bg-white"
                  >
                    <option value={15}>15 phút (khuyên dùng đầu buổi tập)</option>
                    <option value={30}>30 phút</option>
                    <option value={60}>60 phút</option>
                    <option value={120}>2 giờ</option>
                    <option value={720}>Cả ngày (12 giờ)</option>
                  </select>
                </div>

                <label className="flex items-start gap-3 p-3.5 rounded-xl bg-emerald-50/80 border border-emerald-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={onePerDevice}
                    onChange={(e) => setOnePerDevice(e.target.checked)}
                    className="mt-0.5 accent-emerald-600"
                  />
                  <div className="text-xs">
                    <p className="font-bold text-emerald-900">
                      Khóa 1 thiết bị = 1 lần điểm danh duy nhất
                    </p>
                    <p className="text-emerald-700 mt-0.5">
                      Chống 1 điện thoại quét điểm danh hộ nhiều bạn hoặc quét
                      lại nhiều lần. (Bỏ chọn nếu đặt 1 máy chung tại bàn cho cả
                      lớp nhập)
                    </p>
                  </div>
                </label>

                <button
                  type="button"
                  disabled={creating}
                  onClick={() => void handleCreateSession()}
                  className="w-full py-3 px-4 rounded-xl bg-red-600 hover:bg-red-700 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-red-600/20 disabled:opacity-60 cursor-pointer"
                >
                  <QrCode className="w-4 h-4" />
                  <span>
                    {creating ? "Đang tạo mã QR..." : "Tạo & Hiển thị Mã QR"}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            /* ACTIVE QR SESSION + LIVE FEED */
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
              {/* Left: QR Code Display */}
              <div className="md:col-span-6 text-center space-y-3">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Đang mở • Còn {remainingText}</span>
                </div>

                <div className="w-60 h-60 mx-auto p-3 rounded-2xl border-4 border-slate-900 bg-white shadow-md flex items-center justify-center">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt="QR Điểm danh"
                      className="w-full h-full"
                    />
                  ) : (
                    <span className="text-xs text-slate-400">
                      Đang tạo mã QR...
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5 text-[11px] font-mono text-slate-600">
                  <span className="truncate flex-1 text-left">
                    {checkinUrl}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleCopyUrl()}
                    className="p-1 text-slate-500 hover:text-slate-900 cursor-pointer"
                    title="Copy link"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <a
                    href={checkinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="p-1 text-red-600 hover:text-red-700"
                    title="Mở thử trang điểm danh"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => void handleToggleOnePerDevice()}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold transition cursor-pointer ${
                    qrSession.onePerDevice
                      ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                      : "bg-slate-50 border-slate-200 text-slate-600"
                  }`}
                >
                  <span className="inline-flex items-center gap-1.5">
                    <ShieldCheck className="w-4 h-4" />
                    <span>Khóa 1 thiết bị / 1 lần</span>
                  </span>
                  <span className="font-bold">
                    {qrSession.onePerDevice ? "ĐANG BẬT" : "ĐANG TẮT"}
                  </span>
                </button>

                <div className="flex gap-2 justify-center pt-1">
                  <button
                    type="button"
                    disabled={creating}
                    onClick={() => void handleCreateSession()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Đổi mã QR mới</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleCloseSession()}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-50 border border-red-200 text-xs font-semibold text-red-700 hover:bg-red-100 cursor-pointer"
                  >
                    <PowerOff className="w-3.5 h-3.5" />
                    <span>Đóng mã QR</span>
                  </button>
                </div>
              </div>

              {/* Right: Live Check-in Feed */}
              <div className="md:col-span-6 bg-slate-50 rounded-2xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                    <Users className="w-4 h-4 text-emerald-600" />
                    <span>Đã quét QR ({checkins.length})</span>
                  </h4>
                  <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Tự cập nhật
                  </span>
                </div>

                {checkins.length === 0 ? (
                  <div className="py-12 text-center text-xs text-slate-400">
                    Đang chờ học viên quét mã QR...
                  </div>
                ) : (
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-200/70">
                    {checkins.map((c) => (
                      <div
                        key={c.id}
                        className="py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                            <p className="text-xs font-bold text-slate-900 truncate">
                              {c.fullName}
                            </p>
                          </div>
                          <div className="flex items-center gap-1.5 mt-0.5 pl-5">
                            <span className="text-[11px] font-mono text-slate-500">
                              {c.studentCode}
                            </span>
                            <BeltBadge beltRank={c.beltRank} />
                          </div>
                        </div>
                        <span className="text-[11px] font-mono text-slate-400 shrink-0">
                          {formatTimeVN(c.checkedInAt)}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
