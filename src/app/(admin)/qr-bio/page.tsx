"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Save,
  Plus,
  Trash2,
  ArrowUp,
  ArrowDown,
  Download,
  Printer,
  Upload,
  ExternalLink,
  Copy,
  Sparkles,
  Image as ImageIcon,
  Palette,
  Check,
} from "lucide-react";
import { BIO_LINK_ICONS, BIO_THEMES, resolveBioTheme } from "@/lib/belts";
import { slugify } from "@/lib/format";
import { useToast } from "@/components/ui/ToastProvider";
import { PhonePreview } from "@/components/qr-bio/PhonePreview";
import { PosterModal } from "@/components/qr-bio/PosterModal";

interface BioLinkItem {
  id: string;
  label: string;
  url: string;
  icon: string;
  highlight: boolean;
  isActive: boolean;
}

interface BioGalleryItem {
  id: string;
  imageUrl: string;
  caption: string | null;
  sortOrder: number;
}

interface BioState {
  slug: string;
  title: string;
  subtitle: string;
  avatarUrl: string | null;
  themeId: string;
  phoneHotline: string;
  address: string;
  scheduleSummary: string;
  isPublished: boolean;
}

const HEX_RE = /^#[0-9a-fA-F]{6}$/;

export default function QrBioBuilderPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savedJustNow, setSavedJustNow] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [posterOpen, setPosterOpen] = useState(false);

  const [bio, setBio] = useState<BioState>({
    slug: "vo-duong",
    title: "CLB Võ Thuật DojoMaster",
    subtitle: "",
    avatarUrl: null,
    themeId: "crimson",
    phoneHotline: "",
    address: "",
    scheduleSummary: "",
    isPublished: true,
  });
  const [links, setLinks] = useState<BioLinkItem[]>([]);
  const [gallery, setGallery] = useState<BioGalleryItem[]>([]);
  const [qrPreviewUrl, setQrPreviewUrl] = useState("");
  const [origin, setOrigin] = useState("https://dojomaster.pages.dev");

  // Custom color inputs synced cleanly with bio.themeId
  const [customPrimary, setCustomPrimary] = useState("#dc2626");
  const [customSecondary, setCustomSecondary] = useState("#991b1b");

  useEffect(() => {
    if (typeof window !== "undefined") {
      setOrigin(window.location.origin);
    }
  }, []);

  // Load cleanly on mount (Strict Mode safe with AbortController; stable toast never re-triggers on save)
  useEffect(() => {
    const controller = new AbortController();
    let cancelled = false;

    (async () => {
      try {
        const res = await fetch("/api/bio", { signal: controller.signal });
        const json = (await res.json()) as {
          bio?: {
            slug: string;
            title: string;
            subtitle: string | null;
            avatarUrl: string | null;
            themeId: string;
            phoneHotline: string | null;
            address: string | null;
            scheduleSummary: string | null;
            isPublished: boolean;
          };
          links?: BioLinkItem[];
          gallery?: BioGalleryItem[];
          error?: string;
        };
        if (!res.ok || !json.bio) throw new Error(json.error);
        if (cancelled) return;

        const resolved = resolveBioTheme(json.bio.themeId);
        setCustomPrimary(resolved.primary);
        setCustomSecondary(resolved.secondary);

        setBio({
          slug: json.bio.slug,
          title: json.bio.title,
          subtitle: json.bio.subtitle ?? "",
          avatarUrl: json.bio.avatarUrl ?? null,
          themeId: json.bio.themeId || "crimson",
          phoneHotline: json.bio.phoneHotline ?? "",
          address: json.bio.address ?? "",
          scheduleSummary: json.bio.scheduleSummary ?? "",
          isPublished: json.bio.isPublished,
        });
        setLinks(json.links ?? []);
        setGallery(json.gallery ?? []);
      } catch (err) {
        if (
          !cancelled &&
          !(err instanceof DOMException && err.name === "AbortError")
        ) {
          toast.error("Không thể tải cấu hình Trang Bio.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [toast]);

  const cleanSlug = useMemo(
    () => slugify(bio.slug) || "vo-duong",
    [bio.slug]
  );

  const publicUrl = `${origin}/bio/${cleanSlug}`;

  // Debounced QR generation so typing never lags
  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      QRCode.toDataURL(publicUrl, {
        width: 512,
        margin: 2,
        color: {
          dark: "#0f172a",
          light: "#ffffff",
        },
      })
        .then((url) => {
          if (!cancelled) setQrPreviewUrl(url);
        })
        .catch(() => {});
    }, 150);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [publicUrl]);

  const resolvedTheme = useMemo(
    () => resolveBioTheme(bio.themeId),
    [bio.themeId]
  );

  function selectPresetTheme(presetId: string) {
    const resolved = resolveBioTheme(presetId);
    setCustomPrimary(resolved.primary);
    setCustomSecondary(resolved.secondary);
    setBio((prev) => ({ ...prev, themeId: presetId }));
  }

  function applyCustomColors(nextPrimary: string, nextSecondary: string) {
    setCustomPrimary(nextPrimary);
    setCustomSecondary(nextSecondary);
    if (HEX_RE.test(nextPrimary) && HEX_RE.test(nextSecondary)) {
      setBio((prev) => ({
        ...prev,
        themeId: `${nextPrimary.toLowerCase()},${nextSecondary.toLowerCase()}`,
      }));
    }
  }

  async function handleSaveBio() {
    if (!bio.title.trim()) {
      toast.error("Vui lòng nhập Tên Võ đường / CLB.");
      return;
    }
    const invalidLink = links.find((l) => !l.label.trim() || !l.url.trim());
    if (invalidLink) {
      toast.error("Vui lòng điền đầy đủ Tên và Đường dẫn cho mọi liên kết.");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/bio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          slug: cleanSlug,
          title: bio.title.trim(),
          subtitle: bio.subtitle.trim() || null,
          avatar_url: bio.avatarUrl,
          theme_id: bio.themeId,
          phone_hotline: bio.phoneHotline.trim() || null,
          address: bio.address.trim() || null,
          schedule_summary: bio.scheduleSummary.trim() || null,
          is_published: bio.isPublished,
          links: links.map((l) => ({
            id: l.id,
            label: l.label.trim(),
            url: l.url.trim(),
            icon: l.icon,
            highlight: l.highlight,
            is_active: l.isActive,
          })),
        }),
      });
      const json = (await res.json()) as {
        bio?: { slug: string };
        links?: BioLinkItem[];
        error?: string;
      };
      if (!res.ok) {
        toast.error(json.error || "Lưu Trang Bio thất bại.");
        return;
      }

      // Sync canonical slug & saved link IDs smoothly in place without reloading
      if (json.bio?.slug && json.bio.slug !== bio.slug) {
        setBio((prev) => ({ ...prev, slug: json.bio!.slug }));
      }
      if (json.links) {
        setLinks(json.links);
      }

      setSavedJustNow(true);
      setTimeout(() => setSavedJustNow(false), 2000);
      toast.success("Đã lưu thay đổi Trang Bio & Mã QR!");
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    } finally {
      setSaving(false);
    }
  }

  function addLink() {
    setLinks((prev) => [
      ...prev,
      {
        id: `new_${Date.now()}`,
        label: "Liên kết mới",
        url: "https://",
        icon: "link",
        highlight: false,
        isActive: true,
      },
    ]);
  }

  function updateLink(id: string, patch: Partial<BioLinkItem>) {
    setLinks((prev) =>
      prev.map((l) => (l.id === id ? { ...l, ...patch } : l))
    );
  }

  function removeLink(id: string) {
    setLinks((prev) => prev.filter((l) => l.id !== id));
  }

  function moveLink(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= links.length) return;
    setLinks((prev) => {
      const copy = [...prev];
      const [moved] = copy.splice(index, 1);
      copy.splice(target, 0, moved);
      return copy;
    });
  }

  async function handleUploadFiles(
    files: FileList | null,
    type: "gallery" | "avatar"
  ) {
    if (!files || files.length === 0) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("type", type);
      for (const file of Array.from(files)) {
        formData.append("files", file);
      }
      const res = await fetch("/api/bio/media", {
        method: "POST",
        body: formData,
      });
      const json = (await res.json()) as {
        avatarUrl?: string;
        items?: BioGalleryItem[];
        error?: string;
      };
      if (!res.ok) {
        toast.error(json.error || "Tải ảnh lên thất bại.");
        return;
      }
      if (type === "avatar" && json.avatarUrl) {
        setBio((prev) => ({ ...prev, avatarUrl: json.avatarUrl ?? null }));
        toast.success("Đã cập nhật ảnh đại diện võ đường!");
      } else if (json.items) {
        setGallery((prev) => [...prev, ...(json.items ?? [])]);
        toast.success(`Đã tải lên ${json.items.length} hình ảnh lên R2!`);
      }
    } catch {
      toast.error("Lỗi khi tải ảnh lên Cloudflare R2.");
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteGalleryItem(id: string) {
    try {
      const res = await fetch(`/api/bio/media?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Không thể xóa hình ảnh.");
        return;
      }
      setGallery((prev) => prev.filter((g) => g.id !== id));
      toast.success("Đã xóa hình ảnh khỏi thư viện.");
    } catch {
      toast.error("Lỗi kết nối máy chủ.");
    }
  }

  async function handleDownloadQrPng() {
    try {
      const hiResDataUrl = await QRCode.toDataURL(publicUrl, {
        width: 1024,
        margin: 2,
        color: { dark: "#0f172a", light: "#ffffff" },
      });
      const a = document.createElement("a");
      a.href = hiResDataUrl;
      a.download = `qr-${cleanSlug}-1024px.png`;
      a.click();
      toast.success("Đã tải ảnh QR độ phân giải cao (1024×1024px)!");
    } catch {
      toast.error("Không thể tạo ảnh PNG.");
    }
  }

  async function handleDownloadQrSvg() {
    try {
      const svgString = await QRCode.toString(publicUrl, {
        type: "svg",
        margin: 2,
        color: { dark: "#0f172a", light: "#ffffff" },
      });
      const blob = new Blob([svgString], { type: "image/svg+xml" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `qr-${cleanSlug}.svg`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Đã tải mã QR định dạng vector SVG!");
    } catch {
      toast.error("Không thể tạo tệp SVG.");
    }
  }

  async function handleCopyPublicUrl() {
    try {
      await navigator.clipboard.writeText(publicUrl);
      toast.success("Đã copy đường dẫn Trang Bio!");
    } catch {
      toast.info(publicUrl);
    }
  }

  const previewData = useMemo(
    () => ({
      title: bio.title,
      subtitle: bio.subtitle,
      avatarUrl: bio.avatarUrl,
      themeId: bio.themeId,
      phoneHotline: bio.phoneHotline,
      address: bio.address,
      scheduleSummary: bio.scheduleSummary,
      links,
      gallery,
    }),
    [bio, links, gallery]
  );

  if (loading) {
    return (
      <div className="p-10 text-center text-sm text-slate-400">
        Đang tải Trình tạo Trang Bio &amp; Mã QR...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Editor */}
        <div className="lg:col-span-7 space-y-6">
          {/* 1. Profile & Theme */}
          <section className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold text-slate-800">
                1. Thông tin Trang Bio &amp; Màu sắc giao diện
              </h3>
              <button
                data-action="save-bio"
                disabled={saving}
                onClick={() => void handleSaveBio()}
                className={`inline-flex items-center gap-1.5 px-4 py-2 text-white text-xs font-semibold rounded-lg transition disabled:opacity-60 cursor-pointer ${
                  savedJustNow
                    ? "bg-emerald-600 hover:bg-emerald-700"
                    : "bg-red-600 hover:bg-red-700"
                }`}
              >
                {savedJustNow ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Đã lưu!</span>
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" />
                    <span>{saving ? "Đang lưu..." : "Lưu thay đổi"}</span>
                  </>
                )}
              </button>
            </div>

            {/* Avatar Upload */}
            <div className="flex items-center gap-4 p-3 rounded-xl bg-slate-50 border border-slate-200">
              {bio.avatarUrl ? (
                <img
                  src={bio.avatarUrl}
                  alt="Avatar"
                  className="w-14 h-14 rounded-full object-cover border border-slate-300 bg-white"
                />
              ) : (
                <div
                  className="w-14 h-14 rounded-full text-white font-bold text-2xl flex items-center justify-center"
                  style={resolvedTheme.heroStyle}
                >
                  武
                </div>
              )}
              <div className="flex-1">
                <p className="text-xs font-semibold text-slate-700">
                  Logo / Ảnh đại diện Võ đường
                </p>
                <p className="text-[11px] text-slate-500">
                  Lưu trên Cloudflare R2 (PNG, JPG, WebP ≤ 5MB)
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-300 hover:bg-slate-100 text-xs font-semibold cursor-pointer">
                <Upload className="w-3.5 h-3.5" />
                <span>Đổi ảnh</span>
                <input
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadFiles(e.target.files, "avatar");
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Đường dẫn (Slug)
                </label>
                <div className="flex items-center">
                  <span className="px-2.5 py-2 text-xs bg-slate-100 border border-r-0 border-slate-300 rounded-l-lg text-slate-500 font-mono">
                    /bio/
                  </span>
                  <input
                    name="slug"
                    value={bio.slug}
                    onChange={(e) => setBio({ ...bio, slug: e.target.value })}
                    className="w-full px-3 py-2 border border-slate-300 rounded-r-lg font-mono text-xs focus:outline-none focus:ring-2 focus:ring-red-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Tên Võ đường / CLB *
                </label>
                <input
                  name="title"
                  value={bio.title}
                  onChange={(e) => setBio({ ...bio, title: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Mô tả ngắn / Khẩu hiệu
                </label>
                <textarea
                  name="subtitle"
                  rows={2}
                  value={bio.subtitle}
                  onChange={(e) => setBio({ ...bio, subtitle: e.target.value })}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Địa chỉ sân tập
                </label>
                <input
                  value={bio.address}
                  onChange={(e) => setBio({ ...bio, address: e.target.value })}
                  placeholder="VD: Phòng tập Lầu 2 Nhà văn hóa Lao động Quận 11 (622 Lạc Long Quân...)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Khung giờ tập tóm tắt
                </label>
                <input
                  value={bio.scheduleSummary}
                  onChange={(e) =>
                    setBio({ ...bio, scheduleSummary: e.target.value })
                  }
                  placeholder="VD: 18:30 - 20:30 (T2 - T7)"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">
                  Hotline HLV
                </label>
                <input
                  value={bio.phoneHotline}
                  onChange={(e) =>
                    setBio({ ...bio, phoneHotline: e.target.value })
                  }
                  placeholder="0918 888 999"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg"
                />
              </div>

              <div className="md:col-span-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bio.isPublished}
                    onChange={(e) =>
                      setBio({ ...bio, isPublished: e.target.checked })
                    }
                    className="rounded accent-red-600"
                  />
                  <span>Công khai trang Bio (cho phép quét QR truy cập)</span>
                </label>
              </div>
            </div>

            {/* Flexible Color Picker + Presets */}
            <div className="pt-3 border-t border-slate-100 space-y-3">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Palette className="w-4 h-4 text-red-600" />
                  <span>Tùy chỉnh màu sắc chủ đạo (Preset hoặc Tự phối màu)</span>
                </label>
                <span
                  className="h-5 w-20 rounded-full border border-slate-300 shadow-inner"
                  style={resolvedTheme.heroStyle}
                  title="Xem trước dải màu"
                />
              </div>

              {/* Preset Quick Swatches */}
              <div className="flex flex-wrap gap-2" data-field="theme_id">
                {BIO_THEMES.map((t) => {
                  const selected = bio.themeId === t.id;
                  return (
                    <button
                      key={t.id}
                      type="button"
                      data-theme={t.id}
                      onClick={() => selectPresetTheme(t.id)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        t.swatchClass
                      } ${
                        selected
                          ? "ring-2 ring-offset-2 ring-slate-900"
                          : "opacity-85 hover:opacity-100"
                      }`}
                    >
                      {t.name}
                    </button>
                  );
                })}
              </div>

              {/* Custom 2-Stop Gradient Color Picker */}
              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                    Màu chủ đạo 1 (Bắt đầu)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={HEX_RE.test(customPrimary) ? customPrimary : "#dc2626"}
                      onChange={(e) =>
                        applyCustomColors(e.target.value, customSecondary)
                      }
                      className="w-10 h-9 rounded-lg border border-slate-300 bg-white p-0.5 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      value={customPrimary}
                      onChange={(e) =>
                        applyCustomColors(e.target.value, customSecondary)
                      }
                      placeholder="#dc2626"
                      maxLength={7}
                      className="w-full px-2.5 py-1.5 text-xs font-mono uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1.5">
                    Màu chuyển sắc 2 (Kết thúc)
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={
                        HEX_RE.test(customSecondary)
                          ? customSecondary
                          : "#991b1b"
                      }
                      onChange={(e) =>
                        applyCustomColors(customPrimary, e.target.value)
                      }
                      className="w-10 h-9 rounded-lg border border-slate-300 bg-white p-0.5 cursor-pointer shrink-0"
                    />
                    <input
                      type="text"
                      value={customSecondary}
                      onChange={(e) =>
                        applyCustomColors(customPrimary, e.target.value)
                      }
                      placeholder="#991b1b"
                      maxLength={7}
                      className="w-full px-2.5 py-1.5 text-xs font-mono uppercase bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* 2. Custom Links Manager */}
          <section
            className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3"
            data-component="BioLinksEditor"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800">
                2. Danh sách Link tùy chỉnh ({links.length})
              </h3>
              <button
                type="button"
                data-action="add-bio-link"
                onClick={addLink}
                className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm link mới</span>
              </button>
            </div>

            <div className="space-y-3 text-sm">
              {links.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-4">
                  Chưa có liên kết nào. Nhấn &quot;+ Thêm link mới&quot; để tạo.
                </p>
              ) : (
                links.map((link, idx) => (
                  <div
                    key={link.id}
                    className="p-3.5 border border-slate-200 rounded-xl space-y-2.5 bg-slate-50/50"
                  >
                    <div className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                      <select
                        value={link.icon}
                        onChange={(e) =>
                          updateLink(link.id, { icon: e.target.value })
                        }
                        className="sm:col-span-3 px-2 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        {BIO_LINK_ICONS.map((ic) => (
                          <option key={ic.id} value={ic.id}>
                            {ic.emoji} {ic.label}
                          </option>
                        ))}
                      </select>

                      <input
                        value={link.label}
                        onChange={(e) =>
                          updateLink(link.id, { label: e.target.value })
                        }
                        placeholder="Tên hiển thị..."
                        className="sm:col-span-4 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-medium"
                      />

                      <input
                        value={link.url}
                        onChange={(e) =>
                          updateLink(link.id, { url: e.target.value })
                        }
                        placeholder="https://... hoặc tel:0918..."
                        className="sm:col-span-5 px-2.5 py-1.5 text-xs border border-slate-300 rounded-lg bg-white font-mono"
                      />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <div className="flex items-center gap-3">
                        <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={link.highlight}
                            onChange={(e) =>
                              updateLink(link.id, {
                                highlight: e.target.checked,
                              })
                            }
                            className="accent-red-600"
                          />
                          <Sparkles className="w-3 h-3 text-amber-500" />
                          <span>Nút nổi bật (CTA Shimmer)</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-slate-600 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={link.isActive}
                            onChange={(e) =>
                              updateLink(link.id, {
                                isActive: e.target.checked,
                              })
                            }
                            className="accent-emerald-600"
                          />
                          <span>Hiển thị</span>
                        </label>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveLink(idx, -1)}
                          disabled={idx === 0}
                          className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                          title="Di chuyển lên"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveLink(idx, 1)}
                          disabled={idx === links.length - 1}
                          className="p-1 rounded hover:bg-slate-200 text-slate-500 disabled:opacity-30 cursor-pointer"
                          title="Di chuyển xuống"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeLink(link.id)}
                          className="p-1 rounded hover:bg-red-50 text-red-600 cursor-pointer ml-1"
                          title="Xóa liên kết"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </section>

          {/* 3. Image Gallery (Cloudflare R2 Upload) */}
          <section
            className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-3"
            data-component="BioGalleryUploader"
            data-endpoint="POST /api/bio/media"
          >
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-800 flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-slate-500" />
                  <span>3. Thư viện Hình ảnh (Cloudflare R2)</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Ảnh lớp học, kỳ thi đai, giải đấu hiển thị trong Bento Grid &amp; Modal
                </p>
              </div>
              <label
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer ${
                  uploading ? "opacity-60 pointer-events-none" : ""
                }`}
              >
                <Upload className="w-3.5 h-3.5" />
                <span>{uploading ? "Đang tải lên..." : "Tải ảnh lên"}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  className="hidden"
                  onChange={(e) => {
                    void handleUploadFiles(e.target.files, "gallery");
                    e.target.value = "";
                  }}
                />
              </label>
            </div>

            {gallery.length === 0 ? (
              <div className="py-8 rounded-xl border border-dashed border-slate-300 text-center text-xs text-slate-400">
                Chưa có hình ảnh nào. Hãy tải ảnh hoạt động của CLB lên!
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {gallery.map((item) => (
                  <div
                    key={item.id}
                    className="group relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200"
                  >
                    <img
                      src={item.imageUrl}
                      alt={item.caption || "Ảnh CLB"}
                      className="w-full h-full object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => void handleDeleteGalleryItem(item.id)}
                      className="absolute top-1.5 right-1.5 p-1.5 rounded-lg bg-slate-950/75 text-white opacity-90 sm:opacity-0 group-hover:opacity-100 hover:bg-red-600 transition cursor-pointer"
                      title="Xóa ảnh"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                    {item.caption && (
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-2 py-1.5 text-[11px] text-white truncate">
                        {item.caption}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right: QR Export Card + Live Phone Preview */}
        <div className="lg:col-span-5 space-y-5 lg:sticky lg:top-20">
          <div
            className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm text-center space-y-3"
            data-component="QrCodeExportCard"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 text-sm">
                Mã QR Trang Bio
              </h3>
              <Link
                href={`/bio/${cleanSlug}`}
                target="_blank"
                className="inline-flex items-center gap-1 text-xs font-semibold text-red-600 hover:underline"
              >
                <span>Mở trang công khai</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="w-44 h-44 mx-auto bg-white border-2 border-slate-900 rounded-xl p-2 flex items-center justify-center">
              {qrPreviewUrl ? (
                <img
                  src={qrPreviewUrl}
                  alt="QR Code Trang Bio"
                  className="w-full h-full"
                />
              ) : (
                <span className="text-xs text-slate-400">Đang tạo QR...</span>
              )}
            </div>

            <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 font-mono bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200">
              <span className="truncate">{publicUrl}</span>
              <button
                type="button"
                onClick={() => void handleCopyPublicUrl()}
                className="text-slate-600 hover:text-slate-900 shrink-0 cursor-pointer"
                title="Copy URL"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>

            <div className="flex flex-wrap gap-2 justify-center">
              <button
                type="button"
                data-action="download-qr-png"
                onClick={() => void handleDownloadQrPng()}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Tải QR (PNG 1024px)</span>
              </button>
              <button
                type="button"
                onClick={() => void handleDownloadQrSvg()}
                className="inline-flex items-center gap-1.5 px-3 py-2 border border-slate-300 text-slate-700 text-xs font-semibold rounded-lg hover:bg-slate-50 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>SVG</span>
              </button>
              <button
                type="button"
                data-action="open-print-poster"
                onClick={() => setPosterOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-red-600 text-white text-xs font-semibold rounded-lg hover:bg-red-700 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In Poster dán sân</span>
              </button>
            </div>
          </div>

          {/* Live Phone Preview */}
          <PhonePreview data={previewData} />
        </div>
      </div>

      <PosterModal
        open={posterOpen}
        onClose={() => setPosterOpen(false)}
        title={bio.title}
        subtitle={bio.subtitle}
        address={bio.address}
        scheduleSummary={bio.scheduleSummary}
        phoneHotline={bio.phoneHotline}
        themeId={bio.themeId}
        publicUrl={publicUrl}
        qrDataUrl={qrPreviewUrl}
        onDownloadPng={() => void handleDownloadQrPng()}
      />
    </div>
  );
}
