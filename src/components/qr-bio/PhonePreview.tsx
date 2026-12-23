"use client";

import React, { useState } from "react";
import { Sun, Moon } from "lucide-react";
import { PublicBioView } from "@/components/qr-bio/PublicBioView";

export interface PreviewBioData {
  title: string;
  subtitle: string;
  avatarUrl: string | null;
  themeId: string;
  phoneHotline: string;
  address: string;
  scheduleSummary: string;
  links: Array<{
    id: string;
    label: string;
    url: string;
    icon: string;
    highlight: boolean;
    isActive: boolean;
  }>;
  gallery: Array<{
    id: string;
    imageUrl: string;
    caption: string | null;
  }>;
}

export const PhonePreview = React.memo(function PhonePreview({
  data,
}: {
  data: PreviewBioData;
}) {
  const [previewDark, setPreviewDark] = useState(false);

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-center gap-2">
        <span className="text-xs font-semibold text-slate-500">
          Xem trước trên Điện thoại:
        </span>
        <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5 text-[11px] font-semibold">
          <button
            type="button"
            onClick={() => setPreviewDark(false)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition cursor-pointer ${
              !previewDark
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Sun className="w-3 h-3 text-amber-500" />
            <span>Sáng</span>
          </button>
          <button
            type="button"
            onClick={() => setPreviewDark(true)}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded-md transition cursor-pointer ${
              previewDark
                ? "bg-slate-900 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Moon className="w-3 h-3 text-sky-300" />
            <span>Đêm</span>
          </button>
        </div>
      </div>

      <div className="mx-auto w-[332px] rounded-[2.6rem] border-[9px] border-slate-900 bg-slate-900 overflow-hidden shadow-2xl">
        <div className="max-h-[600px] overflow-y-auto rounded-[2rem]">
          <PublicBioView
            title={data.title}
            subtitle={data.subtitle}
            avatarUrl={data.avatarUrl}
            themeId={data.themeId}
            phoneHotline={data.phoneHotline}
            address={data.address}
            scheduleSummary={data.scheduleSummary}
            links={data.links}
            gallery={data.gallery}
            isPreview
            previewDark={previewDark}
          />
        </div>
      </div>
    </div>
  );
});
