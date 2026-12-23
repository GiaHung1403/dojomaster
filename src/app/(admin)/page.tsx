"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  Wallet,
  AlertTriangle,
  Award,
  ArrowRight,
  ClipboardCheck,
  UserPlus,
  QrCode,
  TrendingUp,
} from "lucide-react";
import { formatMonthVN, formatVND } from "@/lib/format";

interface DashboardSummary {
  monthYear: string;
  kpis: {
    totalActiveStudents: number;
    newThisMonth: number;
    monthlyRevenue: number;
    paidCount: number;
    totalInvoicedCount: number;
    unpaidCount: number;
    eligibleForExam: number;
    attendanceRate: number;
  };
  upcomingBeltCandidates: Array<{
    id: string;
    studentCode: string;
    fullName: string;
    currentBelt: string;
    nextBelt: string;
    attendanceCount: number;
    minSessions: number;
    remaining: number;
    eligible: boolean;
  }>;
  bioSlug: string;
}

export default function DashboardPage() {
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/dashboard/summary")
      .then((res) => res.json() as Promise<DashboardSummary>)
      .then((json) => setData(json))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-28 bg-white rounded-xl border border-slate-200"
            />
          ))}
        </div>
        <div className="h-64 bg-white rounded-xl border border-slate-200" />
      </div>
    );
  }

  const kpis = data?.kpis;
  const monthLabel = data?.monthYear
    ? `T${data.monthYear.split("-")[1]}`
    : "Tháng này";

  return (
    <div className="space-y-6">
      {/* KPI Cards */}
      <section
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        data-component="KpiGrid"
      >
        <div
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm"
          data-metric="total_active_students"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 uppercase">
              Học viên đang tập
            </p>
            <Users className="w-4 h-4 text-slate-400" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {kpis?.totalActiveStudents ?? 0}
          </p>
          <p className="text-xs text-emerald-600 mt-1">
            +{kpis?.newThisMonth ?? 0} học viên mới trong{" "}
            {data?.monthYear ? formatMonthVN(data.monthYear) : "tháng này"}
          </p>
        </div>

        <div
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm"
          data-metric="monthly_revenue"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 uppercase">
              Học phí đã thu ({monthLabel})
            </p>
            <Wallet className="w-4 h-4 text-emerald-500" />
          </div>
          <p className="text-2xl font-bold text-slate-900 mt-1">
            {formatVND(kpis?.monthlyRevenue ?? 0)}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            {kpis?.paidCount ?? 0} / {kpis?.totalInvoicedCount ?? 0} học viên đã
            đóng
          </p>
        </div>

        <div
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm"
          data-metric="unpaid_count"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 uppercase">
              Chưa đóng học phí
            </p>
            <AlertTriangle className="w-4 h-4 text-red-500" />
          </div>
          <p className="text-2xl font-bold text-red-600 mt-1">
            {kpis?.unpaidCount ?? 0}
          </p>
          <p className="text-xs text-red-500 mt-1">
            {(kpis?.unpaidCount ?? 0) > 0
              ? "Cần gửi tin nhắn nhắc Zalo"
              : "Tất cả đã hoàn thành học phí"}
          </p>
        </div>

        <div
          className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm"
          data-metric="eligible_for_exam"
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500 uppercase">
              Đủ điều kiện thi đai
            </p>
            <Award className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-2xl font-bold text-amber-600 mt-1">
            {kpis?.eligibleForExam ?? 0}
          </p>
          <p className="text-xs text-slate-500 mt-1 flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-600" />
            <span>Tỷ lệ chuyên cần: {kpis?.attendanceRate ?? 100}%</span>
          </p>
        </div>
      </section>

      {/* Quick Actions & Upcoming Belt Exams */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-slate-800">
              Học viên sắp đủ điều kiện thi đai
            </h3>
            <Link
              href="/belts"
              className="text-xs font-semibold text-red-600 hover:underline inline-flex items-center gap-1"
            >
              <span>Xem tất cả</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {!data?.upcomingBeltCandidates?.length ? (
            <p className="text-sm text-slate-500 py-6 text-center">
              Chưa có học viên nào trong lộ trình xét thi đai.
            </p>
          ) : (
            <div className="divide-y divide-slate-100 text-sm">
              {data.upcomingBeltCandidates.map((candidate) => (
                <div
                  key={candidate.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {candidate.fullName}{" "}
                      <span className="text-xs text-slate-400 font-normal">
                        (#{candidate.studentCode})
                      </span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {candidate.currentBelt} → {candidate.nextBelt} •{" "}
                      {candidate.attendanceCount}/{candidate.minSessions} buổi
                    </p>
                  </div>
                  {candidate.eligible ? (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700">
                      Đủ điều kiện
                    </span>
                  ) : (
                    <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700">
                      Còn {candidate.remaining} buổi
                    </span>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-3 h-fit">
          <h3 className="font-bold text-slate-800">Thao tác nhanh</h3>
          <Link
            href="/attendance"
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition"
          >
            <ClipboardCheck className="w-4 h-4" />
            <span>Điểm danh ca hôm nay</span>
          </Link>
          <Link
            href="/students?new=1"
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-slate-100 text-slate-800 text-sm font-semibold hover:bg-slate-200 transition"
          >
            <UserPlus className="w-4 h-4" />
            <span>Thêm học viên mới</span>
          </Link>
          <Link
            href="/tuition"
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg bg-slate-100 text-slate-800 text-sm font-semibold hover:bg-slate-200 transition"
          >
            <Wallet className="w-4 h-4" />
            <span>Thu học phí &amp; Nhắc Zalo</span>
          </Link>
          <Link
            href="/qr-bio"
            className="flex items-center justify-center gap-2 w-full py-2.5 px-4 rounded-lg border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50 transition"
          >
            <QrCode className="w-4 h-4" />
            <span>Chỉnh sửa Trang Bio &amp; QR</span>
          </Link>
        </div>
      </section>
    </div>
  );
}
