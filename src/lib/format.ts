import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { ZALO_REMINDER_TEMPLATE } from "./belts";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const vndFormatter = new Intl.NumberFormat("vi-VN");

export function formatVND(amount: number): string {
  return `${vndFormatter.format(amount)}đ`;
}

export function formatNumberVN(amount: number): string {
  return vndFormatter.format(amount);
}

/**
 * Convert ISO YYYY-MM-DD (or datetime string) -> DD/MM/YYYY
 */
export function formatDateVN(isoDate?: string | null): string {
  if (!isoDate) return "—";
  const datePart = isoDate.slice(0, 10);
  const parts = datePart.split("-");
  if (parts.length !== 3) return isoDate;
  return `${parts[2]}/${parts[1]}/${parts[0]}`;
}

/**
 * Convert YYYY-MM -> MM/YYYY
 */
export function formatMonthVN(monthYear: string): string {
  const parts = monthYear.split("-");
  if (parts.length !== 2) return monthYear;
  return `${parts[1]}/${parts[0]}`;
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthYear(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

export function buildZaloReminderMessage(params: {
  fullName: string;
  monthYear: string;
  amount: number;
  studentCode: string;
  bankInfo?: string;
}): string {
  const bankInfo =
    params.bankInfo?.trim() || "MB Bank 0909123456 - CLB Vo Thuat DojoMaster";
  return ZALO_REMINDER_TEMPLATE.replace(/\{\{full_name\}\}/g, params.fullName)
    .replace(/\{\{month_year\}\}/g, formatMonthVN(params.monthYear))
    .replace(/\{\{amount\}\}/g, formatNumberVN(params.amount))
    .replace(/\{\{student_code\}\}/g, params.studentCode)
    .replace(/\{\{bank_info\}\}/g, bankInfo);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
