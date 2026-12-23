"use client";

import { Printer, X, Download } from "lucide-react";
import { resolveBioTheme } from "@/lib/belts";

interface PosterModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle: string;
  address: string;
  scheduleSummary: string;
  phoneHotline: string;
  themeId: string;
  publicUrl: string;
  qrDataUrl: string;
  onDownloadPng: () => void;
}

export function PosterModal({
  open,
  onClose,
  title,
  subtitle,
  address,
  scheduleSummary,
  phoneHotline,
  themeId,
  publicUrl,
  qrDataUrl,
  onDownloadPng,
}: PosterModalProps) {
  if (!open) return null;
  const theme = resolveBioTheme(themeId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs">
      <div className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between no-print">
          <h3 className="font-bold text-slate-900 text-sm">
            Xem trước Poster QR dán sân tập (A4 / A5)
          </h3>
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-6 bg-slate-100">
          <div className="printable-area bg-white rounded-2xl border-2 border-slate-900 overflow-hidden shadow-lg max-w-md mx-auto text-center">
            <div
              style={theme.heroStyle}
              className={`relative overflow-hidden px-6 py-7 ${
                theme.isLight ? "text-slate-900" : "text-white"
              }`}
            >
              <div
                className={`absolute inset-0 pointer-events-none ${
                  theme.isLight ? "seigaiha-overlay-dark" : "seigaiha-overlay"
                }`}
              />
              <div className="relative z-10">
                <div
                  className="w-16 h-16 mx-auto rounded-2xl bg-white font-extrabold text-3xl flex items-center justify-center shadow"
                  style={{ color: theme.accent }}
                >
                  武
                </div>
                <h2 className="text-2xl font-extrabold mt-3 tracking-tight">
                  {title || "CLB Võ Thuật DojoMaster"}
                </h2>
                {subtitle && (
                  <p
                    className={`text-xs mt-1.5 ${
                      theme.isLight ? "text-slate-700" : "text-white/85"
                    }`}
                  >
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <div className="p-7 space-y-4">
              <p className="text-sm font-extrabold uppercase tracking-wider text-slate-900">
                QUÉT MÃ QR ĐỂ XEM LỊCH TẬP &amp; ĐĂNG KÝ
              </p>

              <div className="inline-block p-4 rounded-2xl border-4 border-slate-900 bg-white">
                {qrDataUrl ? (
                  <img
                    src={qrDataUrl}
                    alt="QR Code"
                    className="w-56 h-56 mx-auto"
                  />
                ) : (
                  <div className="w-56 h-56 flex items-center justify-center text-xs text-slate-400">
                    Đang tạo mã QR...
                  </div>
                )}
              </div>

              <p className="text-xs font-mono text-slate-500 break-all">
                {publicUrl}
              </p>

              <div className="pt-3 border-t border-slate-200 text-xs text-slate-600 space-y-1">
                {address && <p>📍 {address}</p>}
                {scheduleSummary && <p>⏰ Lịch tập: {scheduleSummary}</p>}
                {phoneHotline && (
                  <p className="font-bold text-slate-900 text-sm pt-1">
                    📞 Hotline HLV: {phoneHotline}
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-white border-t border-slate-200 flex items-center justify-between gap-2 no-print">
          <button
            onClick={onDownloadPng}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Tải ảnh QR (1024px)</span>
          </button>
          <div className="flex gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 border border-slate-300 rounded-lg hover:bg-slate-50 cursor-pointer"
            >
              Đóng
            </button>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-red-600 text-white rounded-lg hover:bg-red-700 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In Poster ngay</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
