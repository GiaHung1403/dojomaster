export interface BeltDefinition {
  id: string;
  label: string;
  order: number;
  minSessions: number;
  bg: string;
  text: string;
  border: string;
  barClass: string;
}

export const BELT_SYSTEM: BeltDefinition[] = [
  {
    id: "white",
    label: "Đai Trắng",
    order: 1,
    minSessions: 24,
    bg: "#f8fafc",
    text: "#334155",
    border: "#cbd5e1",
    barClass: "bg-slate-200 border border-slate-400",
  },
  {
    id: "yellow",
    label: "Đai Vàng",
    order: 2,
    minSessions: 24,
    bg: "#fef9c3",
    text: "#854d0e",
    border: "#facc15",
    barClass: "bg-yellow-400",
  },
  {
    id: "green",
    label: "Đai Xanh Lá",
    order: 3,
    minSessions: 30,
    bg: "#dcfce7",
    text: "#166534",
    border: "#4ade80",
    barClass: "bg-green-500",
  },
  {
    id: "blue",
    label: "Đai Xanh Dương",
    order: 4,
    minSessions: 36,
    bg: "#dbeafe",
    text: "#1e40af",
    border: "#60a5fa",
    barClass: "bg-blue-600",
  },
  {
    id: "red",
    label: "Đai Đỏ",
    order: 5,
    minSessions: 48,
    bg: "#fee2e2",
    text: "#991b1b",
    border: "#f87171",
    barClass: "bg-red-600",
  },
  {
    id: "black_1",
    label: "Đai Đen 1 Đẳng",
    order: 6,
    minSessions: 96,
    bg: "#0f172a",
    text: "#f8fafc",
    border: "#334155",
    barClass: "bg-slate-700 border border-amber-400",
  },
];

export interface ClassShiftDefinition {
  id: string;
  label: string;
  shortLabel: string;
}

export const CLASS_SHIFTS: ClassShiftDefinition[] = [
  {
    id: "ca_1",
    label: "Ca 1 (17:30 - 19:00 | T2-T4-T6)",
    shortLabel: "Ca 1 (17:30)",
  },
  {
    id: "ca_2",
    label: "Ca 2 (19:00 - 20:30 | T2-T4-T6)",
    shortLabel: "Ca 2 (19:00)",
  },
  {
    id: "ca_3",
    label: "Ca 3 (18:00 - 19:30 | T3-T5-T7)",
    shortLabel: "Ca 3 (18:00)",
  },
  {
    id: "weekend",
    label: "Lớp Cuối tuần (08:00 - 10:00 | T7-CN)",
    shortLabel: "Cuối tuần (08:00)",
  },
];

export interface BioThemeDefinition {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  gradient: string;
  accent: string;
  isLight?: boolean;
  ctaClass: string;
  pillClass: string;
  subtitleClass: string;
  swatchClass: string;
}

export const BIO_THEMES: BioThemeDefinition[] = [
  {
    id: "crimson",
    name: "Đỏ Võ Đạo",
    primary: "#dc2626",
    secondary: "#991b1b",
    gradient: "from-red-700 via-red-600 to-red-800",
    accent: "#dc2626",
    ctaClass: "bg-red-600 hover:bg-red-700 text-white shadow-red-600/25",
    pillClass: "bg-black/20 text-white",
    subtitleClass: "text-red-100",
    swatchClass: "bg-red-600 text-white",
  },
  {
    id: "navy",
    name: "Xanh Bách Khoa",
    primary: "#1d4ed8",
    secondary: "#0f172a",
    gradient: "from-blue-800 via-blue-700 to-slate-900",
    accent: "#1d4ed8",
    ctaClass: "bg-blue-600 hover:bg-blue-700 text-white shadow-blue-600/25",
    pillClass: "bg-white/15 text-blue-50",
    subtitleClass: "text-blue-100",
    swatchClass: "bg-blue-700 text-white",
  },
  {
    id: "emerald",
    name: "Xanh Năng Động",
    primary: "#059669",
    secondary: "#065f46",
    gradient: "from-emerald-700 via-teal-600 to-emerald-800",
    accent: "#059669",
    ctaClass:
      "bg-emerald-600 hover:bg-emerald-700 text-white shadow-emerald-600/25",
    pillClass: "bg-black/20 text-emerald-50",
    subtitleClass: "text-emerald-100",
    swatchClass: "bg-emerald-600 text-white",
  },
  {
    id: "orange",
    name: "Cam Nhiệt Huyết",
    primary: "#ea580c",
    secondary: "#b91c1c",
    gradient: "from-orange-600 via-red-600 to-rose-700",
    accent: "#ea580c",
    ctaClass: "bg-orange-600 hover:bg-orange-700 text-white shadow-orange-600/25",
    pillClass: "bg-black/20 text-orange-50",
    subtitleClass: "text-orange-100",
    swatchClass: "bg-orange-600 text-white",
  },
  {
    id: "purple",
    name: "Tím Hoàng Gia",
    primary: "#7c3aed",
    secondary: "#312e81",
    gradient: "from-violet-700 via-purple-700 to-indigo-900",
    accent: "#7c3aed",
    ctaClass: "bg-violet-600 hover:bg-violet-700 text-white shadow-violet-600/25",
    pillClass: "bg-black/20 text-purple-50",
    subtitleClass: "text-purple-100",
    swatchClass: "bg-violet-600 text-white",
  },
  {
    id: "gold",
    name: "Vàng Kim Đen",
    primary: "#d97706",
    secondary: "#1e293b",
    gradient: "from-amber-600 via-amber-700 to-slate-900",
    accent: "#d97706",
    ctaClass: "bg-amber-600 hover:bg-amber-700 text-white shadow-amber-600/25",
    pillClass: "bg-black/25 text-amber-50",
    subtitleClass: "text-amber-100",
    swatchClass: "bg-amber-600 text-white",
  },
  {
    id: "minimal",
    name: "Tối Giản Sáng",
    primary: "#e2e8f0",
    secondary: "#cbd5e1",
    gradient: "from-slate-100 to-slate-200",
    accent: "#0f172a",
    isLight: true,
    ctaClass: "bg-slate-900 hover:bg-slate-800 text-white shadow-slate-900/20",
    pillClass: "bg-white border border-slate-300 text-slate-700",
    subtitleClass: "text-slate-600",
    swatchClass: "bg-slate-100 text-slate-800 border border-slate-300",
  },
];

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "");
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${clamp(r)}${clamp(g)}${clamp(b)}`;
}

function adjustHexBrightness(hex: string, factor: number): string {
  const [r, g, b] = parseHexRgb(hex);
  return rgbToHex(r * factor, g * factor, b * factor);
}

function isLightHex(hex: string): boolean {
  const [r, g, b] = parseHexRgb(hex);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.72;
}

export interface ResolvedBioTheme {
  id: string;
  primary: string;
  secondary: string;
  heroMid: string;
  accent: string;
  isLight: boolean;
  heroStyle: { backgroundImage: string };
  ctaStyle: { backgroundImage: string; boxShadow: string; color: string };
  shadowRgba: string;
}

/**
 * Supports preset theme IDs ("crimson", "navy", ...) AND custom colors:
 * - Single hex: "#dc2626"
 * - Dual gradient hex: "#b91c1c,#991b1b"
 */
export function resolveBioTheme(themeId?: string | null): ResolvedBioTheme {
  const raw = (themeId || "crimson").trim();

  // Check preset first
  const preset = BIO_THEMES.find((t) => t.id === raw);
  if (preset) {
    const primary = preset.primary;
    const secondary = preset.secondary;
    const isLight = Boolean(preset.isLight);
    const [r, g, b] = parseHexRgb(preset.accent);
    const shadowRgba = `rgba(${r}, ${g}, ${b}, 0.35)`;

    const heroMid =
      preset.id === "crimson"
        ? "#dc2626"
        : isLight
          ? "#f1f5f9"
          : adjustHexBrightness(primary, 0.92);
    const heroStart = preset.id === "crimson" ? "#b91c1c" : primary;
    const heroEnd = preset.id === "crimson" ? "#991b1b" : secondary;

    return {
      id: preset.id,
      primary,
      secondary,
      heroMid,
      accent: preset.accent,
      isLight,
      heroStyle: {
        backgroundImage: `linear-gradient(135deg, ${heroStart} 0%, ${heroMid} 50%, ${heroEnd} 100%)`,
      },
      ctaStyle: {
        backgroundImage: isLight
          ? "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)"
          : `linear-gradient(135deg, ${primary} 0%, ${secondary} 100%)`,
        boxShadow: `0 10px 24px -6px ${shadowRgba}`,
        color: "#ffffff",
      },
      shadowRgba,
    };
  }

  // Parse custom hex or dual-stop hex ("#rrggbb" or "#rrggbb,#rrggbb")
  const parts = raw.split(",").map((s) => s.trim());
  const firstHex = HEX_COLOR_RE.test(parts[0] || "") ? parts[0] : "#dc2626";
  const secondHex = HEX_COLOR_RE.test(parts[1] || "")
    ? parts[1]
    : adjustHexBrightness(firstHex, 0.68);

  const isLight = isLightHex(firstHex) && isLightHex(secondHex);
  const accent = isLight ? "#0f172a" : firstHex;
  const [r, g, b] = parseHexRgb(accent);
  const shadowRgba = `rgba(${r}, ${g}, ${b}, 0.35)`;
  const heroMid = adjustHexBrightness(firstHex, 0.92);

  return {
    id: raw,
    primary: firstHex,
    secondary: secondHex,
    heroMid,
    accent,
    isLight,
    heroStyle: {
      backgroundImage: `linear-gradient(135deg, ${firstHex} 0%, ${heroMid} 52%, ${secondHex} 100%)`,
    },
    ctaStyle: {
      backgroundImage: isLight
        ? "linear-gradient(135deg, #0f172a 0%, #1e293b 100%)"
        : `linear-gradient(135deg, ${firstHex} 0%, ${secondHex} 100%)`,
      boxShadow: `0 10px 24px -6px ${shadowRgba}`,
      color: "#ffffff",
    },
    shadowRgba,
  };
}

export function isValidBioThemeId(val: string): boolean {
  if (BIO_THEMES.some((t) => t.id === val)) return true;
  const parts = val.split(",").map((s) => s.trim());
  if (parts.length === 1) return HEX_COLOR_RE.test(parts[0]);
  if (parts.length === 2)
    return HEX_COLOR_RE.test(parts[0]) && HEX_COLOR_RE.test(parts[1]);
  return false;
}

export const BIO_LINK_ICONS = [
  { id: "form", label: "Đăng ký / Form", emoji: "🥋" },
  { id: "facebook", label: "Facebook", emoji: "📘" },
  { id: "zalo", label: "Zalo", emoji: "💬" },
  { id: "map", label: "Google Maps", emoji: "📍" },
  { id: "phone", label: "Hotline / SĐT", emoji: "📞" },
  { id: "youtube", label: "YouTube", emoji: "▶️" },
  { id: "tiktok", label: "TikTok", emoji: "🎵" },
  { id: "link", label: "Liên kết khác", emoji: "🔗" },
] as const;

export const ZALO_REMINDER_TEMPLATE =
  "Chào phụ huynh/học viên {{full_name}}, CLB xin gửi thông báo học phí tháng {{month_year}} là {{amount}}đ. Quý phụ huynh vui lòng chuyển khoản theo STK: {{bank_info}} với nội dung: HP {{month_year}} {{student_code}}. Xin cảm ơn!";

export function getBeltInfo(beltId: string): BeltDefinition {
  return BELT_SYSTEM.find((b) => b.id === beltId) ?? BELT_SYSTEM[0];
}

export function getNextBelt(beltId: string): BeltDefinition | null {
  const current = getBeltInfo(beltId);
  return BELT_SYSTEM.find((b) => b.order === current.order + 1) ?? null;
}

export function getShiftInfo(shiftId: string): ClassShiftDefinition {
  return (
    CLASS_SHIFTS.find((s) => s.id === shiftId) ?? {
      id: shiftId,
      label: shiftId,
      shortLabel: shiftId,
    }
  );
}

export function getBioTheme(themeId: string): BioThemeDefinition {
  return BIO_THEMES.find((t) => t.id === themeId) ?? BIO_THEMES[0];
}

export function getBioIconEmoji(iconId: string): string {
  return BIO_LINK_ICONS.find((i) => i.id === iconId)?.emoji ?? "🔗";
}
