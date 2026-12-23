"use client";

import { use, useEffect, useState } from "react";
import {
  CheckCircle2,
  Clock,
  Calendar,
  ShieldCheck,
  AlertTriangle,
  UserCheck,
  Award,
  Lock,
} from "lucide-react";
import { formatDateVN } from "@/lib/format";

interface SessionInfo {
  id: string;
  clubName: string;
  clubAddress: string | null;
  sessionDate: string;
  shift: string;
  shiftLabel: string;
  expiresAt: string;
  onePerDevice: boolean;
  isExpired: boolean;
}

interface CheckedInStudent {
  studentCode: string;
  fullName: string;
  beltLabel: string;
  attendanceCount: number;
  minSessions?: number;
  checkedInAt: string;
}

interface CandidateMatch {
  studentCode: string;
  fullName: string;
  beltLabel: string;
}

function getOrCreateClientDeviceId(): string {
  try {
    const key = "dojomaster_client_device_id";
    let id = window.localStorage.getItem(key);
    if (!id) {
      id = `dev_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      window.localStorage.setItem(key, id);
    }
    return id;
  } catch {
    return "";
  }
}

function formatTimeVN(iso: string): string {
  try {
    const d = new Date(iso.includes("T") ? iso : `${iso.replace(" ", "T")}Z`);
    return d.toLocaleTimeString("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export default function PublicCheckinPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = use(params);
  const [loading, setLoading] = useState(true);
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [identifier, setIdentifier] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [candidates, setCandidates] = useState<CandidateMatch[]>([]);
  const [checkedIn, setCheckedIn] = useState<CheckedInStudent | null>(null);
  const [remainingText, setRemainingText] = useState("");

  useEffect(() => {
    const deviceId = getOrCreateClientDeviceId();
    const qs = deviceId ? `?device_id=${encodeURIComponent(deviceId)}` : "";

    fetch(`/api/public/checkin/${encodeURIComponent(token)}${qs}`)
      .then(async (res) => {
        const json = (await res.json()) as {
          session?: SessionInfo;
          alreadyCheckedIn?: boolean;
          checkedInStudent?: CheckedInStudent | null;
          error?: string;
        };
        if (!res.ok || !json.session) {
          setLoadError(json.error || "Mã QR điểm danh không hợp lệ.");
          return;
        }
        setSession(json.session);
        if (json.alreadyCheckedIn && json.checkedInStudent) {
          setCheckedIn(json.checkedInStudent);
        } else if (json.session.onePerDevice) {
          // Also check localStorage cache in case cookies were cleared
          try {
            const cached = window.localStorage.getItem(
              `dm_checked_${json.session.id}`
            );
            if (cached) {
              setCheckedIn(JSON.parse(cached) as CheckedInStudent);
            }
          } catch {
            // Ignore
          }
        }
      })
      .catch(() => {
        setLoadError("Không thể kết nối máy chủ điểm danh.");
      })
      .finally(() => setLoading(false));
  }, [token]);

  // Live countdown
  useEffect(() => {
    if (!session || session.isExpired) return;
    function tick() {
      if (!session) return;
      const diff = new Date(session.expiresAt).getTime() - Date.now();
      if (diff <= 0) {
        setRemainingText("Đã hết hạn");
        setSession((prev) => (prev ? { ...prev, isExpired: true } : prev));
        return;
      }
      const mins = Math.floor(diff / 60000);
      const secs = Math.floor((diff % 60000) / 1000);
      setRemainingText(`${mins} phút ${String(secs).padStart(2, "0")} giây`);
    }
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [session]);

  async function submitCheckin(targetIdentifier: string) {
    setFormError(null);
    setCandidates([]);
    setSubmitting(true);
    try {
      const deviceId = getOrCreateClientDeviceId();
      const res = await fetch(
        `/api/public/checkin/${encodeURIComponent(token)}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "same-origin",
          body: JSON.stringify({
            identifier: targetIdentifier,
            client_device_id: deviceId || undefined,
          }),
        }
      );
      const json = (await res.json()) as {
        success?: boolean;
        code?: string;
        error?: string;
        candidates?: CandidateMatch[];
        checkedInStudent?: CheckedInStudent;
      };

      if (!res.ok) {
        if (json.code === "MULTIPLE_MATCHES" && json.candidates) {
          setCandidates(json.candidates);
          setFormError(json.error || "Vui lòng chọn đúng học viên.");
          return;
        }
        if (
          (json.code === "DEVICE_ALREADY_USED" ||
            json.code === "STUDENT_ALREADY_CHECKED_IN") &&
          json.checkedInStudent
        ) {
          setCheckedIn(json.checkedInStudent);
          setFormError(json.error || null);
          return;
        }
        setFormError(json.error || "Điểm danh thất bại.");
        return;
      }

      if (json.checkedInStudent) {
        setCheckedIn(json.checkedInStudent);
        if (session?.onePerDevice) {
          try {
            window.localStorage.setItem(
              `dm_checked_${session.id}`,
              JSON.stringify(json.checkedInStudent)
            );
          } catch {
            // Ignore
          }
        }
      }
    } catch {
      setFormError("Lỗi kết nối mạng. Vui lòng thử lại.");
    } finally {
      setSubmitting(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!identifier.trim()) return;
    void submitCheckin(identifier.trim());
  }

  return (
    <div className="min-h-screen bg-slate-100 flex justify-center font-bio">
      <main className="w-full max-w-md min-h-screen bg-slate-50 shadow-2xl flex flex-col">
        {/* Hero Header */}
        <header
          style={{
            backgroundImage:
              "linear-gradient(135deg, #b91c1c 0%, #dc2626 52%, #991b1b 100%)",
          }}
          className="relative overflow-hidden rounded-b-[2rem] px-5 pt-7 pb-12 text-center text-white"
        >
          <div className="absolute inset-0 seigaiha-overlay pointer-events-none" />
          <div className="relative z-10">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-white text-red-700 font-extrabold text-3xl flex items-center justify-center shadow-lg">
              武
            </div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-red-100 mt-3">
              ĐIỂM DANH BẰNG MÃ QR
            </p>
            <h1 className="text-xl font-extrabold mt-1">
              {session?.clubName || "DojoMaster Check-in"}
            </h1>
            {session && !session.isExpired && remainingText && (
              <div className="mt-3 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/25 border border-white/20 text-xs font-semibold">
                <Clock className="w-3.5 h-3.5 text-amber-300" />
                <span>Hiệu lực còn: {remainingText}</span>
              </div>
            )}
          </div>
        </header>

        {/* Main Card */}
        <section className="relative z-10 -mt-7 px-4 pb-8 flex-1">
          {loading ? (
            <div className="bg-white rounded-2xl border border-slate-200 shadow-lg p-8 text-center text-sm text-slate-400">
              Đang kiểm tra mã QR điểm danh...
            </div>
          ) : loadError ? (
            <div className="bg-white rounded-2xl border border-red-200 shadow-lg p-6 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-full bg-red-50 text-red-600 flex items-center justify-center">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h2 className="font-bold text-slate-900 text-base">
                Mã QR không hợp lệ
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                {loadError}
              </p>
            </div>
          ) : session?.isExpired && !checkedIn ? (
            <div className="bg-white rounded-2xl border border-amber-200 shadow-lg p-6 text-center space-y-3">
              <div className="w-12 h-12 mx-auto rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
                <Clock className="w-6 h-6" />
              </div>
              <h2 className="font-bold text-slate-900 text-base">
                Phiên điểm danh QR đã kết thúc
              </h2>
              <p className="text-xs text-slate-500 leading-relaxed">
                Mã QR của buổi{" "}
                <strong>{formatDateVN(session.sessionDate)}</strong> (
                {session.shiftLabel}) đã hết hạn hoặc đã được HLV đóng. Vui lòng
                báo HLV điểm danh trực tiếp.
              </p>
            </div>
          ) : checkedIn ? (
            /* SUCCESS / ALREADY CHECKED-IN PASS */
            <div className="bg-white rounded-2xl border-2 border-emerald-500 shadow-xl overflow-hidden">
              <div className="bg-emerald-600 px-5 py-5 text-white text-center">
                <CheckCircle2 className="w-12 h-12 mx-auto mb-2" />
                <h2 className="text-lg font-extrabold">
                  ĐIỂM DANH THÀNH CÔNG!
                </h2>
                <p className="text-xs text-emerald-100 mt-0.5">
                  Buổi tập đã được ghi nhận tự động vào hệ thống
                </p>
              </div>

              <div className="p-5 space-y-4">
                {formError && (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-800 font-medium">
                    {formError}
                  </div>
                )}

                <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5 text-sm">
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Học viên:</span>
                    <span className="font-extrabold text-slate-900 text-right">
                      {checkedIn.fullName}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Mã học viên:</span>
                    <span className="font-mono font-bold text-slate-800">
                      {checkedIn.studentCode}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Cấp bậc đai:</span>
                    <span className="font-semibold text-slate-800 inline-flex items-center gap-1">
                      <Award className="w-3.5 h-3.5 text-amber-500" />
                      {checkedIn.beltLabel}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2">
                    <span className="text-slate-500">Ngày &amp; Ca tập:</span>
                    <span className="font-medium text-slate-800 text-right">
                      {session ? formatDateVN(session.sessionDate) : ""} •{" "}
                      {session?.shiftLabel}
                    </span>
                  </div>
                  <div className="flex justify-between gap-2 pt-2 border-t border-slate-200">
                    <span className="text-slate-500">Buổi tích lũy:</span>
                    <span className="font-extrabold text-emerald-700">
                      {checkedIn.attendanceCount} buổi
                    </span>
                  </div>
                  {checkedIn.checkedInAt && (
                    <div className="flex justify-between gap-2 text-xs">
                      <span className="text-slate-400">Giờ ghi nhận:</span>
                      <span className="text-slate-600 font-mono">
                        {formatTimeVN(checkedIn.checkedInAt)}
                      </span>
                    </div>
                  )}
                </div>

                {session?.onePerDevice && (
                  <div className="flex items-start gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[11px] text-emerald-800">
                    <Lock className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                    <span>
                      Thiết bị này đã hoàn tất điểm danh cho buổi hôm nay (mỗi
                      điện thoại chỉ quét điểm danh 1 lần duy nhất).
                    </span>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* CHECK-IN INPUT FORM */
            <div className="bg-white rounded-2xl border border-slate-200 shadow-xl p-5 space-y-4">
              {session && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                  <div className="flex items-center gap-2 text-slate-700 font-semibold">
                    <Calendar className="w-4 h-4 text-red-600 shrink-0" />
                    <span>Ngày tập: {formatDateVN(session.sessionDate)}</span>
                  </div>
                  <div className="flex items-center gap-2 text-slate-700 font-semibold">
                    <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>{session.shiftLabel}</span>
                  </div>
                </div>
              )}

              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                  {formError}
                </div>
              )}

              {candidates.length > 0 && (
                <div className="space-y-2">
                  {candidates.map((c) => (
                    <button
                      key={c.studentCode}
                      type="button"
                      disabled={submitting}
                      onClick={() => void submitCheckin(c.studentCode)}
                      className="w-full p-3 rounded-xl border border-slate-200 hover:border-red-500 hover:bg-red-50/50 flex items-center justify-between text-left transition cursor-pointer"
                    >
                      <div>
                        <p className="text-sm font-bold text-slate-900">
                          {c.fullName}
                        </p>
                        <p className="text-xs text-slate-500">
                          {c.studentCode} • {c.beltLabel}
                        </p>
                      </div>
                      <span className="text-xs font-bold text-red-600">
                        Chọn →
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Nhập Mã học viên hoặc Số điện thoại *
                  </label>
                  <input
                    type="text"
                    required
                    autoFocus
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="VD: HV001 hoặc 0918888999"
                    className="w-full px-4 py-3 text-base font-medium border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                  />
                  <p className="text-[11px] text-slate-400 mt-1.5">
                    Có thể nhập Mã HV (HV001), SĐT sinh viên/phụ huynh hoặc Họ tên đầy đủ.
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={submitting || !identifier.trim()}
                  className="w-full py-3.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 active:scale-[0.98] disabled:opacity-60 text-white text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-red-600/25 transition cursor-pointer"
                >
                  <UserCheck className="w-4 h-4" />
                  <span>
                    {submitting ? "Đang ghi nhận..." : "Xác nhận Điểm danh ngay"}
                  </span>
                </button>
              </form>

              {session?.onePerDevice && (
                <div className="flex items-start gap-2 pt-2 border-t border-slate-100 text-[11px] text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    Chế độ chống điểm danh hộ đang bật: mỗi điện thoại chỉ được
                    điểm danh <strong>1 lần duy nhất</strong> cho buổi tập này.
                  </span>
                </div>
              )}
            </div>
          )}
        </section>

        <footer className="py-4 text-center text-[11px] text-slate-400 border-t border-slate-200/70">
          DojoMaster QR Attendance • Cloudflare Edge
        </footer>
      </main>
    </div>
  );
}
