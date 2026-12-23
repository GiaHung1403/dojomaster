"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  ClipboardCheck,
  Wallet,
  Award,
  QrCode,
  Building2,
  ShieldCheck,
  ExternalLink,
  Menu,
  X,
  LogOut,
} from "lucide-react";

interface AdminShellProps {
  children: React.ReactNode;
  user: {
    fullName: string;
    email: string;
    role: string;
    clubId: string;
    clubName: string;
  };
  bioSlug?: string;
}

const ROLE_LABELS: Record<string, string> = {
  super_admin: "Super Admin",
  admin: "Admin CLB",
  coach: "HLV",
};

export function AdminShell({
  children,
  user,
  bioSlug = "vo-duong",
}: AdminShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const isSuper = user.role === "super_admin";

  const navItems = isSuper
    ? [
        {
          href: "/accounts",
          key: "accounts",
          label: "Quản lý CLB & Tài khoản",
          pageTitle: "Quản trị Hệ thống Câu lạc bộ",
          icon: Building2,
        },
      ]
    : [
        {
          href: "/",
          key: "dashboard",
          label: "Tổng quan",
          pageTitle: "Tổng quan Võ đường",
          icon: LayoutDashboard,
        },
        {
          href: "/students",
          key: "students",
          label: "Học viên",
          pageTitle: "Quản lý Học viên",
          icon: Users,
        },
        {
          href: "/attendance",
          key: "attendance",
          label: "Điểm danh",
          pageTitle: "Điểm danh theo ca",
          icon: ClipboardCheck,
        },
        {
          href: "/tuition",
          key: "tuition",
          label: "Học phí & Biên lai",
          pageTitle: "Học phí & Biên lai",
          icon: Wallet,
        },
        {
          href: "/belts",
          key: "belts",
          label: "Lộ trình Thăng đai",
          pageTitle: "Lộ trình Thăng đai",
          icon: Award,
        },
        {
          href: "/qr-bio",
          key: "qr-bio",
          label: "Trang Bio & Mã QR",
          pageTitle: "Trình tạo Trang Bio & Mã QR",
          icon: QrCode,
        },
        {
          href: "/accounts",
          key: "accounts",
          label:
            user.role === "admin" ? "Tài khoản & CLB" : "Tài khoản của tôi",
          pageTitle:
            user.role === "admin"
              ? "Tài khoản HLV & Cài đặt CLB"
              : "Tài khoản & Mật khẩu",
          icon: Building2,
        },
      ];

  const activeItem =
    navItems.find((item) =>
      item.href === "/" ? pathname === "/" : pathname.startsWith(item.href)
    ) ?? navItems[0];

  const initials =
    user.fullName
      .split(" ")
      .filter(Boolean)
      .slice(-2)
      .map((w) => w[0]?.toUpperCase())
      .join("") || "HLV";

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } finally {
      setLoggingOut(false);
    }
  }

  const sidebarContent = (
    <>
      <div className="p-5 border-b border-slate-800 space-y-3">
        <div className="flex items-center justify-between">
          <Link
            href={isSuper ? "/accounts" : "/"}
            className="flex items-center gap-2.5 min-w-0"
          >
            <div className="w-9 h-9 rounded-lg bg-red-600 flex items-center justify-center font-bold text-lg text-white shadow-sm shrink-0">
              武
            </div>
            <div className="min-w-0">
              <h1 className="font-bold text-base leading-tight text-white">
                DojoMaster
              </h1>
              <p className="text-[11px] text-slate-400 truncate">
                {ROLE_LABELS[user.role] ?? user.role}
              </p>
            </div>
          </Link>
          <button
            onClick={() => setMobileOpen(false)}
            className="md:hidden text-slate-400 hover:text-white p-1"
            aria-label="Đóng menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-3 py-2 rounded-lg bg-slate-800/90 border border-slate-700/80">
          <p className="text-[10px] uppercase tracking-wider text-slate-400">
            {isSuper ? "Phạm vi quản trị" : "Câu lạc bộ hiện tại"}
          </p>
          <p
            className="text-xs font-semibold text-white truncate mt-0.5"
            title={isSuper ? "Quản trị Hệ thống CLB" : user.clubName}
          >
            {isSuper ? "Quản trị Hệ thống CLB" : user.clubName}
          </p>
        </div>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems.map((item) => {
          const isActive =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.key}
              href={item.href}
              data-nav={item.key}
              onClick={() => setMobileOpen(false)}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm transition ${
                isActive
                  ? "bg-red-600 text-white font-semibold shadow-sm"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800 space-y-2 text-xs text-slate-400">
        {!isSuper && (
          <Link
            href={`/bio/${bioSlug}`}
            target="_blank"
            className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 transition font-medium"
          >
            <span>Xem Trang Bio Công Khai</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </Link>
        )}
        <button
          onClick={handleLogout}
          disabled={loggingOut}
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-slate-400 hover:bg-slate-800 hover:text-red-300 transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>{loggingOut ? "Đang thoát..." : "Đăng xuất"}</span>
        </button>
      </div>
    </>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      {/* Desktop Sidebar */}
      <aside className="w-64 bg-slate-900 text-white hidden md:flex flex-col shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="relative w-64 max-w-[80vw] bg-slate-900 text-white flex flex-col h-full z-10 shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileOpen(true)}
              className="md:hidden p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
              aria-label="Mở menu điều hướng"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold text-slate-800 truncate">
                {activeItem.pageTitle}
              </h2>
              <p className="text-[11px] text-slate-400 truncate md:hidden">
                {isSuper ? "Super Admin" : user.clubName}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="hidden sm:inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200 font-medium max-w-[240px] truncate">
              {isSuper ? (
                <>
                  <ShieldCheck className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  <span>Super Admin Hệ thống</span>
                </>
              ) : (
                <>
                  <Building2 className="w-3.5 h-3.5 text-red-600 shrink-0" />
                  <span className="truncate">{user.clubName}</span>
                </>
              )}
            </span>
            <div className="flex items-center gap-2">
              <div
                className="w-8 h-8 rounded-full bg-slate-200 flex items-center justify-center text-xs font-bold text-slate-700"
                title={user.fullName}
              >
                {initials}
              </div>
              <span className="hidden lg:inline text-xs font-semibold text-slate-700">
                {user.fullName}
              </span>
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 max-w-7xl w-full mx-auto space-y-6 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
