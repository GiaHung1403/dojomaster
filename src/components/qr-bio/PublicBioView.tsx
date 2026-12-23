"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  MapPin,
  Clock,
  ArrowRight,
  ChevronRight,
  Phone,
  Copy,
  Check,
  Sun,
  Moon,
  ExternalLink,
  Trophy,
  Users,
  Sparkles,
  MessageCircle,
  Globe,
  FileText,
  Play,
  Music2,
  Share2,
  X,
  ChevronLeft,
} from "lucide-react";
import { resolveBioTheme } from "@/lib/belts";

export interface PublicBioLinkItem {
  id: string;
  label: string;
  url: string;
  icon: string;
  highlight: boolean;
  isActive?: boolean;
}

export interface PublicBioGalleryItem {
  id: string;
  imageUrl: string;
  caption: string | null;
}

export interface PublicBioViewProps {
  title: string;
  subtitle: string | null;
  avatarUrl: string | null;
  themeId: string;
  phoneHotline: string | null;
  address: string | null;
  scheduleSummary: string | null;
  links: PublicBioLinkItem[];
  gallery: PublicBioGalleryItem[];
  /** When true, renders compactly inside the QR Bio Builder phone mockup */
  isPreview?: boolean;
  /** Controlled dark mode override for preview */
  previewDark?: boolean;
}

interface BentoSheetData {
  kind: "achievement" | "coaches" | "gallery";
  title: string;
  subtitle: string;
  badge: string;
  description: string;
  highlights?: string[];
  images: PublicBioGalleryItem[];
  initialIndex: number;
}

function extractPhoneNumber(url: string, label: string, fallback: string | null): string {
  if (url.toLowerCase().startsWith("tel:")) {
    return url.slice(4).trim();
  }
  const match = label.match(/(\+?\d[\d\s.-]{7,})/);
  if (match) return match[1].trim();
  return fallback?.trim() || "";
}

function getLinkVisual(icon: string, url: string) {
  const lowerUrl = url.toLowerCase();
  if (icon === "zalo" || lowerUrl.includes("zalo.me")) {
    return {
      kind: "zalo" as const,
      bg: "#0068FF",
      color: "#FFFFFF",
      sub: "Tham gia nhóm Zalo chính thức",
    };
  }
  if (icon === "phone" || lowerUrl.startsWith("tel:")) {
    return {
      kind: "phone" as const,
      bg: "#10B981",
      color: "#FFFFFF",
      sub: "Gọi hoặc sao chép nhanh SĐT",
    };
  }
  if (icon === "facebook" || lowerUrl.includes("facebook.com")) {
    return {
      kind: "facebook" as const,
      bg: "#1877F2",
      color: "#FFFFFF",
      sub: "Theo dõi tin tức & hình ảnh CLB",
    };
  }
  if (icon === "map" || lowerUrl.includes("maps.google")) {
    return {
      kind: "map" as const,
      bg: "#16A34A",
      color: "#FFFFFF",
      sub: "Xem chỉ đường trên Google Maps",
    };
  }
  if (icon === "youtube" || lowerUrl.includes("youtube.com")) {
    return {
      kind: "youtube" as const,
      bg: "#FF0000",
      color: "#FFFFFF",
      sub: "Video tập luyện & thi đấu",
    };
  }
  if (icon === "tiktok" || lowerUrl.includes("tiktok.com")) {
    return {
      kind: "tiktok" as const,
      bg: "#0F172A",
      color: "#FFFFFF",
      sub: "Clip ngắn nổi bật của CLB",
    };
  }
  if (icon === "form" || lowerUrl.includes("forms.gle")) {
    return {
      kind: "form" as const,
      bg: "#DC2626",
      color: "#FFFFFF",
      sub: "Điền thông tin đăng ký nhanh",
    };
  }
  return {
    kind: "link" as const,
    bg: "#475569",
    color: "#FFFFFF",
    sub: "Mở liên kết",
  };
}

function renderLinkIcon(kind: ReturnType<typeof getLinkVisual>["kind"]) {
  switch (kind) {
    case "zalo":
      return <MessageCircle className="w-4 h-4" />;
    case "phone":
      return <Phone className="w-4 h-4" />;
    case "facebook":
      return <Share2 className="w-4 h-4" />;
    case "map":
      return <MapPin className="w-4 h-4" />;
    case "youtube":
      return <Play className="w-4 h-4" />;
    case "tiktok":
      return <Music2 className="w-4 h-4" />;
    case "form":
      return <FileText className="w-4 h-4" />;
    default:
      return <Globe className="w-4 h-4" />;
  }
}

export const PublicBioView = React.memo(function PublicBioView({
  title,
  subtitle,
  avatarUrl,
  themeId,
  phoneHotline,
  address,
  scheduleSummary,
  links,
  gallery,
  isPreview = false,
  previewDark,
}: PublicBioViewProps) {
  const [darkMode, setDarkMode] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [sheet, setSheet] = useState<BentoSheetData | null>(null);
  const [sheetImgIdx, setSheetImgIdx] = useState(0);

  useEffect(() => {
    if (isPreview) return;
    try {
      const saved = window.localStorage.getItem("dojomaster_bio_theme_mode");
      if (saved === "dark") setDarkMode(true);
    } catch {
      // Ignore storage access errors
    }
  }, [isPreview]);

  const isDark = isPreview ? Boolean(previewDark) : darkMode;

  function toggleDarkMode() {
    if (isPreview) return;
    setDarkMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem("dojomaster_bio_theme_mode", next ? "dark" : "light");
      } catch {
        // Ignore
      }
      return next;
    });
  }

  const theme = useMemo(() => resolveBioTheme(themeId), [themeId]);
  const visibleLinks = useMemo(() => links.filter((l) => l.isActive !== false), [links]);

  // Find explicit map link or construct Google Maps search link from address
  const mapHref = useMemo(() => {
    const mapLink = visibleLinks.find((l) => l.icon === "map" || l.url.toLowerCase().includes("maps.google"));
    if (mapLink) return mapLink.url;
    if (address) {
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
    }
    return null;
  }, [visibleLinks, address]);

  const achievementImages = useMemo(() => {
    const matched = gallery.filter((g) => /giải|huy chương|thi|tournament|exam/i.test(`${g.caption || ""} ${g.imageUrl}`));
    return matched.length > 0 ? matched : gallery;
  }, [gallery]);

  const coachImages = useMemo(() => {
    const matched = gallery.filter((g) => /hlv|huấn luyện|coach|tập|training/i.test(`${g.caption || ""} ${g.imageUrl}`));
    return matched.length > 0 ? matched : gallery;
  }, [gallery]);

  async function handleCopyPhone(e: React.MouseEvent, linkId: string, phoneNumber: string) {
    e.preventDefault();
    e.stopPropagation();
    if (!phoneNumber) return;
    try {
      await navigator.clipboard.writeText(phoneNumber.replace(/\s+/g, ""));
      setCopiedId(linkId);
      setTimeout(() => {
        setCopiedId((curr) => (curr === linkId ? null : curr));
      }, 2200);
    } catch {
      // Fallback
    }
  }

  function openAchievementSheet() {
    if (isPreview) return;
    setSheetImgIdx(0);
    setSheet({
      kind: "achievement",
      badge: "Thành tích nổi bật",
      title: "Giải Võ Thuật Trẻ TP.HCM",
      subtitle: "12 Huy chương Vàng • 8 Huy chương Bạc",
      description:
        "Đội tuyển CLB thường xuyên tham dự các giải đấu phong trào, giải trẻ và giải sinh viên cấp Thành phố, chú trọng kỹ thuật chuẩn mực, tinh thần thượng võ và an toàn thi đấu.",
      highlights: [
        "12 Huy chương Vàng nội dung Quyền & Đối kháng",
        "8 Huy chương Bạc toàn đoàn sinh viên & thanh thiếu niên",
        "Kỳ thi thăng đai chính quy định kỳ hàng quý",
      ],
      images: achievementImages,
      initialIndex: 0,
    });
  }

  function openCoachesSheet() {
    if (isPreview) return;
    setSheetImgIdx(0);
    setSheet({
      kind: "coaches",
      badge: "Đội ngũ giảng dạy",
      title: "Đội Ngũ Huấn Luyện Viên",
      subtitle: "Tận tâm • Giàu kinh nghiệm • Chuẩn sư phạm",
      description:
        "Các Huấn luyện viên có đẳng cấp quốc gia, nhiều năm kinh nghiệm huấn luyện sinh viên và thanh thiếu niên, theo sát từng học viên từ nền tảng cơ bản đến nâng cao.",
      highlights: [
        "Giáo trình bài bản từ Đai Trắng đến Đai Đen",
        "Kèm kỹ thuật trực tiếp, tối ưu cho người mới bắt đầu",
        "Môi trường kỷ luật, thân thiện & gắn kết sinh viên",
      ],
      images: coachImages,
      initialIndex: 0,
    });
  }

  function openGallerySheet(index: number) {
    if (isPreview || gallery.length === 0) return;
    setSheetImgIdx(index);
    setSheet({
      kind: "gallery",
      badge: "Thư viện hình ảnh CLB",
      title: gallery[index]?.caption || "Hình ảnh hoạt động CLB",
      subtitle: `Ảnh ${index + 1} / ${gallery.length}`,
      description: "Khoảnh khắc tập luyện, kỳ thi thăng đai và giao lưu võ thuật tại sân tập.",
      images: gallery,
      initialIndex: index,
    });
  }

  const cardSurface = isDark ? "bg-[#1E293B] border-slate-700/80 text-slate-100" : "bg-white border-slate-200/90 text-slate-900";
  const mutedText = isDark ? "text-slate-400" : "text-slate-500";
  const dividerColor = isDark ? "border-slate-700/80" : "border-slate-100";

  const outerBg = isPreview
    ? isDark
      ? "bg-[#0F172A] text-slate-100"
      : "bg-[#F8FAFC] text-slate-900"
    : isDark
      ? "min-h-screen bg-[#020617] text-slate-100 flex justify-center"
      : "min-h-screen bg-slate-200/70 text-slate-900 flex justify-center";

  const mainShell = isPreview
    ? `w-full font-bio flex flex-col ${isDark ? "bg-[#0F172A]" : "bg-[#F8FAFC]"}`
    : `w-full max-w-md min-h-screen font-bio flex flex-col shadow-2xl transition-colors duration-300 ${
        isDark ? "bg-[#0F172A] shadow-black/60" : "bg-[#F8FAFC] shadow-slate-900/15"
      }`;

  const chips = ["Tự vệ thực chiến", "Nâng cao thể lực", "Kết nối sinh viên"];

  return (
    <div className={outerBg}>
      <main className={mainShell} data-page="PublicBioPage">
        {/* A. HERO HEADER */}
        <header
          style={theme.heroStyle}
          className={`relative overflow-hidden rounded-b-[2rem] ${
            isPreview ? "px-4 pt-4 pb-11" : "px-5 pt-5 pb-14"
          } text-center transition-all duration-300 ${theme.isLight ? "text-slate-900" : "text-white"}`}
        >
          {/* Japanese Seigaiha SVG wave background */}
          <div className={`absolute inset-0 pointer-events-none ${theme.isLight ? "seigaiha-overlay-dark" : "seigaiha-overlay"}`} />
          <div className="absolute -top-20 -right-16 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
          <div className="absolute -bottom-16 -left-12 w-40 h-40 rounded-full bg-black/15 blur-2xl pointer-events-none" />

          <div className="relative z-10">
            {/* Top Bar: Status Badge + Dark/Light Mode Toggle */}
            <div className="flex items-center justify-between gap-2 mb-4">
              <div
                className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-[11px] font-semibold backdrop-blur-md border ${
                  theme.isLight ? "bg-white/80 border-slate-300 text-slate-800" : "bg-black/25 border-white/20 text-white"
                }`}
              >
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                </span>
                <span>Đang chiêu sinh</span>
              </div>

              {!isPreview && (
                <button
                  type="button"
                  onClick={toggleDarkMode}
                  aria-label={isDark ? "Chuyển sang giao diện sáng" : "Chuyển sang Võ đường đêm"}
                  title={isDark ? "Chế độ sáng" : "Võ đường đêm (Dark Mode)"}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-[11px] font-semibold backdrop-blur-md border transition active:scale-95 cursor-pointer ${
                    theme.isLight
                      ? "bg-white/85 border-slate-300 text-slate-800 hover:bg-white"
                      : "bg-black/25 border-white/20 text-white hover:bg-black/35"
                  }`}
                >
                  {isDark ? (
                    <>
                      <Sun className="w-3.5 h-3.5 text-amber-300" />
                      <span>Sáng</span>
                    </>
                  ) : (
                    <>
                      <Moon className="w-3.5 h-3.5" />
                      <span>Đêm</span>
                    </>
                  )}
                </button>
              )}
            </div>

            {/* Logo */}
            <div className="relative inline-block">
              {avatarUrl ? (
                <img
                  src={avatarUrl}
                  alt={title}
                  data-field="avatar_url"
                  className={`${isPreview ? "w-16 h-16" : "w-24 h-24"} mx-auto rounded-full object-cover bg-white shadow-xl ring-4 ${
                    theme.isLight ? "ring-slate-900/10" : "ring-white/35"
                  }`}
                />
              ) : (
                <div
                  className={`${
                    isPreview ? "w-16 h-16 text-2xl" : "w-24 h-24 text-4xl"
                  } mx-auto rounded-full bg-white font-extrabold flex items-center justify-center shadow-xl ring-4 ${
                    theme.isLight ? "ring-slate-900/10" : "ring-white/35"
                  }`}
                  style={{ color: theme.accent }}
                  data-field="avatar_url"
                >
                  武
                </div>
              )}
            </div>

            {/* Title & Subtitle */}
            <h1
              className={`${isPreview ? "text-base mt-2.5" : "text-[22px] sm:text-2xl mt-3.5"} font-extrabold tracking-tight leading-snug`}
              data-field="title"
            >
              {title || "CLB Võ Thuật"}
            </h1>

            {subtitle && (
              <p
                className={`${isPreview ? "text-[11px] mt-1" : "text-xs sm:text-sm mt-1.5"} leading-relaxed max-w-sm mx-auto ${
                  theme.isLight ? "text-slate-700" : "text-white/85"
                }`}
                data-field="subtitle"
              >
                {subtitle}
              </p>
            )}

            {/* 3 Glassmorphism Highlight Chips */}
            <div className={`mt-4 flex flex-wrap items-center justify-center ${isPreview ? "gap-1" : "gap-1.5"}`}>
              {chips.map((chip) => (
                <span
                  key={chip}
                  className={`inline-flex items-center px-2.5 py-1 rounded-full font-semibold backdrop-blur-sm border ${
                    isPreview ? "text-[9px]" : "text-[11px]"
                  } ${theme.isLight ? "bg-white/75 border-slate-300 text-slate-800" : "bg-white/15 border-white/20 text-white"}`}
                >
                  {chip}
                </span>
              ))}
            </div>
          </div>
        </header>

        {/* B. FLOATING INFO CARD (-mt-8) */}
        {(address || scheduleSummary) && (
          <section className={`relative z-20 ${isPreview ? "-mt-6 mx-3" : "-mt-8 mx-4"}`}>
            <div
              className={`rounded-2xl border shadow-lg transition-colors duration-300 ${
                isDark ? "bg-[#1E293B] border-slate-700/90 shadow-black/40" : "bg-white border-slate-200/80 shadow-slate-900/8"
              }`}
            >
              {address && (
                <div className={`flex items-start justify-between gap-2.5 ${isPreview ? "p-3" : "p-3.5 sm:p-4"}`}>
                  <div className="flex items-center justify-center gap-2.5 min-w-0">
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${isDark ? "bg-red-500/15" : "bg-red-50"}`}
                      style={{ color: theme.accent }}
                    >
                      <MapPin className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedText}`}>Địa điểm tập luyện</p>
                      <p
                        className={`${isPreview ? "text-[11px]" : "text-xs sm:text-[13px]"} font-medium leading-snug mt-0.5 ${
                          isDark ? "text-slate-100" : "text-slate-800"
                        }`}
                      >
                        {address}
                      </p>
                    </div>
                    {mapHref && (
                      <a
                        href={isPreview ? undefined : mapHref}
                        target={isPreview ? undefined : "_blank"}
                        rel={isPreview ? undefined : "noopener noreferrer"}
                        onClick={isPreview ? (e) => e.preventDefault() : undefined}
                        className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition active:scale-95 ${
                          isDark
                            ? "bg-slate-800 border-slate-600 text-slate-100 hover:bg-slate-700"
                            : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        <span>Bản đồ</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </div>
              )}

              {address && scheduleSummary && <div className={`border-t ${dividerColor} mx-3.5`} />}

              {scheduleSummary && (
                <div className={`flex items-center gap-2.5 ${isPreview ? "p-3" : "p-3.5 sm:p-4"}`}>
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                      isDark ? "bg-amber-500/15 text-amber-400" : "bg-amber-50 text-amber-600"
                    }`}
                  >
                    <Clock className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className={`text-[10px] font-bold uppercase tracking-wider ${mutedText}`}>Lịch tập hàng tuần</p>
                    <p className={`${isPreview ? "text-xs" : "text-sm"} font-bold mt-0.5 ${isDark ? "text-white" : "text-slate-900"}`}>
                      {scheduleSummary}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </section>
        )}

        {/* C. ACTION LINKS */}
        <section className={`${isPreview ? "px-3 pt-4 pb-3 space-y-2" : "px-4 pt-5 pb-4 space-y-3"}`} data-component="PublicBioLinks">
          {visibleLinks.length === 0 ? (
            <p className={`text-xs text-center py-4 ${mutedText}`}>Chưa có liên kết nào được bật.</p>
          ) : (
            visibleLinks.map((link) => {
              const isExternal = link.url.startsWith("http://") || link.url.startsWith("https://");
              const visual = getLinkVisual(link.icon, link.url);

              // PRIMARY CTA BUTTON (with shimmer sweep!)
              if (link.highlight) {
                return (
                  <a
                    key={link.id}
                    href={isPreview ? undefined : link.url}
                    target={!isPreview && isExternal ? "_blank" : undefined}
                    rel={!isPreview && isExternal ? "noopener noreferrer" : undefined}
                    onClick={isPreview ? (e) => e.preventDefault() : undefined}
                    style={theme.ctaStyle}
                    className={`group relative overflow-hidden flex items-center justify-between w-full ${
                      isPreview ? "py-3 px-3.5 rounded-xl" : "py-4 px-4 rounded-2xl"
                    } font-bold transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98]`}
                  >
                    {/* Shimmer light sweep */}
                    <span
                      aria-hidden="true"
                      className="bio-shimmer-sweep pointer-events-none absolute inset-y-0 left-0 w-1/3 bg-gradient-to-r from-transparent via-white/30 to-transparent"
                    />
                    <span className="relative z-10 flex items-center gap-3 min-w-0">
                      <span className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center shrink-0">
                        <Sparkles className="w-4 h-4 text-white" />
                      </span>
                      <span className="text-left min-w-0">
                        <span className={`block truncate ${isPreview ? "text-xs" : "text-sm"}`}>{link.label}</span>
                        {!isPreview && <span className="block text-[11px] font-medium text-white/80">Đăng ký tham gia &amp; tập thử cùng CLB</span>}
                      </span>
                    </span>
                    <ArrowRight className="relative z-10 w-5 h-5 shrink-0 transition-transform duration-200 group-hover:translate-x-1" />
                  </a>
                );
              }

              // HOTLINE / PHONE CARD (with integrated Copy button)
              if (visual.kind === "phone") {
                const phoneNumber = extractPhoneNumber(link.url, link.label, phoneHotline);
                const isCopied = copiedId === link.id;
                return (
                  <div
                    key={link.id}
                    className={`flex items-center justify-between gap-2 w-full ${
                      isPreview ? "p-2.5 rounded-xl" : "p-3 rounded-2xl"
                    } border shadow-xs transition-all duration-200 hover:-translate-y-0.5 ${cardSurface}`}
                  >
                    <a
                      href={isPreview ? undefined : link.url}
                      onClick={isPreview ? (e) => e.preventDefault() : undefined}
                      className="flex items-center gap-3 min-w-0 flex-1 active:scale-[0.98] transition"
                    >
                      <span
                        className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs"
                        style={{
                          backgroundColor: visual.bg,
                          color: visual.color,
                        }}
                      >
                        <Phone className="w-4 h-4" />
                      </span>
                      <span className="min-w-0">
                        <span className={`block font-bold truncate ${isPreview ? "text-xs" : "text-sm"}`}>{link.label}</span>
                        {!isPreview && <span className={`block text-[11px] ${mutedText}`}>Nhấn để gọi trực tiếp HLV</span>}
                      </span>
                    </a>

                    {phoneNumber && (
                      <button
                        type="button"
                        onClick={(e) => void handleCopyPhone(e, link.id, phoneNumber)}
                        className={`shrink-0 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition active:scale-95 cursor-pointer ${
                          isCopied
                            ? "bg-emerald-500 border-emerald-500 text-white"
                            : isDark
                              ? "bg-slate-800 border-slate-600 text-slate-200 hover:bg-slate-700"
                              : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>Đã copy!</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                );
              }

              // STANDARD CARD BUTTON (Zalo #0068FF, Facebook, Maps, etc.)
              return (
                <a
                  key={link.id}
                  href={isPreview ? undefined : link.url}
                  target={!isPreview && isExternal ? "_blank" : undefined}
                  rel={!isPreview && isExternal ? "noopener noreferrer" : undefined}
                  onClick={isPreview ? (e) => e.preventDefault() : undefined}
                  className={`group flex items-center justify-between gap-2 w-full ${
                    isPreview ? "p-2.5 rounded-xl" : "p-3 rounded-2xl"
                  } border shadow-xs transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] ${cardSurface}`}
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <span
                      className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 shadow-xs font-extrabold text-xs"
                      style={{
                        backgroundColor: visual.bg,
                        color: visual.color,
                      }}
                    >
                      {visual.kind === "zalo" ? <span className="tracking-tighter text-[11px]">Zalo</span> : renderLinkIcon(visual.kind)}
                    </span>
                    <span className="min-w-0 text-left">
                      <span className={`block font-bold truncate ${isPreview ? "text-xs" : "text-sm"}`}>{link.label}</span>
                      {!isPreview && <span className={`block text-[11px] truncate ${mutedText}`}>{visual.sub}</span>}
                    </span>
                  </span>
                  <ChevronRight className={`w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 ${mutedText}`} />
                </a>
              );
            })
          )}
        </section>

        {/* D. BENTO GRID — HÌNH ẢNH HOẠT ĐỘNG */}
        <section className={`${isPreview ? "px-3 pb-4 pt-1" : "px-4 pb-8 pt-2"} space-y-3`} data-component="PublicBioGallery">
          <div className="flex items-center justify-between">
            <h2 className={`text-[11px] font-extrabold uppercase tracking-[0.16em] ${mutedText}`}>HÌNH ẢNH HOẠT ĐỘNG</h2>
            {!isPreview && gallery.length > 0 && <span className={`text-[11px] font-medium ${mutedText}`}>Nhấn thẻ để xem chi tiết</span>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Bento Card 1: Thành tích (Emerald/Teal) */}
            <button
              type="button"
              onClick={openAchievementSheet}
              className={`group relative overflow-hidden rounded-2xl text-left ${
                isPreview ? "p-3 min-h-[120px]" : "p-4 min-h-[158px]"
              } bg-gradient-to-br from-emerald-600 via-teal-600 to-emerald-800 text-white shadow-md shadow-emerald-900/20 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer`}
            >
              <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-white/10 pointer-events-none" />
              <div className="flex items-center justify-between">
                <div className="w-9 h-9 rounded-full bg-amber-400 text-amber-950 font-black text-base flex items-center justify-center shadow-md ring-2 ring-amber-200/70">
                  1
                </div>
                <Trophy className="w-4 h-4 text-amber-200/90" />
              </div>

              <div className="relative z-10 mt-3">
                <p className={`font-extrabold leading-tight uppercase ${isPreview ? "text-[10px]" : "text-xs"}`}>GIẢI VÕ THUẬT TRẺ TP.HCM</p>
                <p className={`text-emerald-100 mt-1 leading-snug ${isPreview ? "text-[9px]" : "text-[11px]"}`}>
                  12 Huy chương Vàng • 8 Huy chương Bạc
                </p>
              </div>
            </button>

            {/* Bento Card 2: Đội ngũ HLV (Slate/Navy) */}
            <button
              type="button"
              onClick={openCoachesSheet}
              className={`group relative overflow-hidden rounded-2xl text-left ${
                isPreview ? "p-3 min-h-[120px]" : "p-4 min-h-[158px]"
              } bg-gradient-to-br from-slate-800 via-slate-900 to-indigo-950 text-white shadow-md shadow-slate-900/25 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer`}
            >
              <div className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full bg-red-500/15 pointer-events-none" />
              <div className="flex items-center justify-between">
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-600 text-white font-extrabold text-[11px] shadow-md">
                  <Users className="w-3 h-3" />
                  <span>HLV</span>
                </div>
                <span className="w-2 h-2 rounded-full bg-red-500" />
              </div>

              <div className="relative z-10 mt-3">
                <p className={`font-extrabold leading-tight uppercase ${isPreview ? "text-[10px]" : "text-xs"}`}>ĐỘI NGŨ HUẤN LUYỆN VIÊN</p>
                <p className={`text-slate-300 mt-1 leading-snug ${isPreview ? "text-[9px]" : "text-[11px]"}`}>
                  Tận tâm • Giàu kinh nghiệm • Chuẩn sư phạm
                </p>
              </div>
            </button>

            {/* Real Gallery Photos from R2 / DB */}
            {gallery.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                onClick={() => openGallerySheet(idx)}
                className={`group relative rounded-2xl overflow-hidden aspect-[4/3] border transition-all duration-200 hover:-translate-y-0.5 active:scale-[0.98] cursor-pointer text-left ${
                  isDark ? "bg-slate-800 border-slate-700" : "bg-slate-100 border-slate-200"
                }`}
              >
                <img
                  src={item.imageUrl}
                  alt={item.caption || "Hình ảnh hoạt động CLB"}
                  loading="lazy"
                  className="w-full h-full object-cover group-hover:scale-105 transition duration-300"
                />
                {item.caption && (
                  <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/35 to-transparent px-2.5 py-2 text-[11px] font-semibold text-white truncate">
                    {item.caption}
                  </span>
                )}
              </button>
            ))}
          </div>
        </section>

        {/* FOOTER */}
        <footer className={`mt-auto py-4 px-4 text-center text-[11px] border-t ${dividerColor} ${mutedText}`}>
          Powered by <strong className={isDark ? "text-slate-200" : "text-slate-700"}>DojoMaster</strong> • Cloudflare Edge
        </footer>
      </main>

      {/* BOTTOM SHEET / MODAL FOR BENTO & GALLERY */}
      {sheet && !isPreview && (
        <div
          onClick={() => setSheet(null)}
          className="fixed inset-0 z-50 bg-slate-950/75 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-md rounded-t-3xl sm:rounded-3xl border overflow-hidden shadow-2xl max-h-[88vh] flex flex-col ${
              isDark ? "bg-[#1E293B] border-slate-700 text-slate-100" : "bg-white border-slate-200 text-slate-900"
            }`}
          >
            {/* Drag handle for mobile bottom sheet feel */}
            <div className="pt-2.5 pb-1 flex justify-center sm:hidden">
              <span className="w-10 h-1 rounded-full bg-slate-400/40" />
            </div>

            <div className="px-5 py-3 flex items-start justify-between gap-3 border-b border-slate-200/15">
              <div>
                <span
                  className="inline-block text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full mb-1"
                  style={{
                    backgroundColor: `${theme.accent}20`,
                    color: isDark ? "#FCA5A5" : theme.accent,
                  }}
                >
                  {sheet.badge}
                </span>
                <h3 className="text-base font-extrabold leading-snug">
                  {sheet.kind === "gallery" ? sheet.images[sheetImgIdx]?.caption || sheet.title : sheet.title}
                </h3>
                <p className={`text-xs mt-0.5 ${mutedText}`}>
                  {sheet.kind === "gallery" ? `Ảnh ${sheetImgIdx + 1} / ${sheet.images.length}` : sheet.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSheet(null)}
                aria-label="Đóng"
                className={`p-1.5 rounded-full cursor-pointer ${
                  isDark ? "bg-slate-800 text-slate-300 hover:bg-slate-700" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-4">
              {sheet.images.length > 0 && (
                <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-700/40">
                  <img
                    src={sheet.images[sheetImgIdx]?.imageUrl}
                    alt={sheet.images[sheetImgIdx]?.caption || sheet.title}
                    className="w-full max-h-64 object-cover"
                  />
                  {sheet.images.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => setSheetImgIdx((i) => (i === 0 ? sheet.images.length - 1 : i - 1))}
                        aria-label="Ảnh trước"
                        className="absolute left-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setSheetImgIdx((i) => (i + 1) % sheet.images.length)}
                        aria-label="Ảnh tiếp theo"
                        className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded-full bg-black/60 text-white hover:bg-black/80 cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </>
                  )}
                </div>
              )}

              <p className={`text-xs sm:text-sm leading-relaxed ${isDark ? "text-slate-300" : "text-slate-600"}`}>{sheet.description}</p>

              {sheet.highlights && sheet.highlights.length > 0 && (
                <ul className="space-y-2 text-xs">
                  {sheet.highlights.map((item) => (
                    <li key={item} className={`flex items-start gap-2 p-2.5 rounded-xl ${isDark ? "bg-slate-800/80" : "bg-slate-50"}`}>
                      <Check className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              )}

              {sheet.images.length > 1 && (
                <div className="flex gap-2 overflow-x-auto pb-1">
                  {sheet.images.map((img, i) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setSheetImgIdx(i)}
                      className={`w-14 h-11 rounded-lg overflow-hidden shrink-0 border-2 cursor-pointer transition ${
                        i === sheetImgIdx ? "border-red-500 scale-105" : "border-transparent opacity-65 hover:opacity-100"
                      }`}
                    >
                      <img src={img.imageUrl} alt={img.caption || "Thumbnail"} className="w-full h-full object-cover" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
