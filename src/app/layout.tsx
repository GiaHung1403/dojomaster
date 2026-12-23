import type { Metadata } from "next";
import "./globals.css";
import { ToastProvider } from "@/components/ui/ToastProvider";

export const metadata: Metadata = {
  title: "DojoMaster — Hệ thống Quản lý Võ đường & Trang Bio QR",
  description:
    "Quản lý học viên, điểm danh theo ca, học phí & biên lai, lộ trình thăng đai và trình tạo Trang Bio QR chuyên nghiệp cho võ đường.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="vi">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
