"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Lock,
  Mail,
  ArrowRight,
  ShieldCheck,
  ExternalLink,
  Eye,
  EyeOff,
} from "lucide-react";

function LoginForm() {
  const searchParams = useSearchParams();
  const nextPath = searchParams.get("next") || "/";

  const [email, setEmail] = useState("admin@dojomaster.vn");
  const [password, setPassword] = useState("Admin@123");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ email, password }),
      });
      const data = (await res.json()) as {
        error?: string;
        user?: { role?: string };
      };
      if (!res.ok) {
        setError(data.error || "Đăng nhập thất bại.");
        setLoading(false);
        return;
      }
      const target =
        data.user?.role === "super_admin"
          ? "/accounts"
          : nextPath.startsWith("/")
            ? nextPath
            : "/";
      window.location.assign(target);
    } catch {
      setError("Không thể kết nối máy chủ. Vui lòng thử lại.");
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(220,38,38,0.22),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(15,23,42,0.9),transparent_50%)] pointer-events-none" />

      <div className="w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-red-600 text-white font-extrabold text-3xl flex items-center justify-center shadow-lg shadow-red-600/30">
            武
          </div>
          <h1 className="text-2xl font-extrabold text-white mt-4">DojoMaster</h1>
          <p className="text-sm text-slate-400 mt-1">
            Hệ thống Quản lý Võ đường &amp; Trang Bio QR
          </p>
        </div>

        <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 p-6 sm:p-8">
          <div className="mb-6">
            <h2 className="text-lg font-bold text-slate-900">
              Đăng nhập Quản trị HLV
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Quản lý học viên, điểm danh, học phí, thăng đai &amp; trang Bio QR
            </p>
          </div>

          {error && (
            <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email đăng nhập
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@dojomaster.vn"
                  className="w-full pl-10 pr-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Mật khẩu
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? "text" : "password"}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-10 pr-10 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-red-500 focus:border-red-500"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-0.5 cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-2.5 px-4 rounded-xl bg-red-600 hover:bg-red-700 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 transition cursor-pointer"
            >
              {loading ? (
                <span>Đang xác thực...</span>
              ) : (
                <>
                  <span>Đăng nhập vào Dashboard</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1.5">
            <div className="flex items-center gap-1.5 font-semibold text-slate-800">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>Tài khoản mẫu (MK chung: Admin@123)</span>
            </div>
            <p>
              • Super Admin (chỉ quản lý CLB &amp; Admin):{" "}
              <button
                type="button"
                onClick={() => {
                  setEmail("admin@dojomaster.vn");
                  setPassword("Admin@123");
                }}
                className="font-mono text-red-700 hover:underline cursor-pointer"
              >
                admin@dojomaster.vn
              </button>
            </p>
            <p>
              • Admin CLB 1 (Võ Thuật DojoMaster):{" "}
              <button
                type="button"
                onClick={() => {
                  setEmail("clb1@dojomaster.vn");
                  setPassword("Admin@123");
                }}
                className="font-mono text-emerald-700 hover:underline cursor-pointer"
              >
                clb1@dojomaster.vn
              </button>
            </p>
            <p>
              • Admin CLB 2 (Sinh Viên Bách Khoa):{" "}
              <button
                type="button"
                onClick={() => {
                  setEmail("clb2@dojomaster.vn");
                  setPassword("Admin@123");
                }}
                className="font-mono text-blue-700 hover:underline cursor-pointer"
              >
                clb2@dojomaster.vn
              </button>
            </p>
          </div>
        </div>

        <div className="mt-6 text-center">
          <Link
            href="/bio/vo-duong"
            className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white transition"
          >
            <span>Xem thử Trang Bio Công Khai (/bio/vo-duong)</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-slate-950 flex items-center justify-center text-slate-400 text-sm">
          Đang tải...
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
