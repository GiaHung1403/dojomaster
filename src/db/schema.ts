import { sql } from "drizzle-orm";
import {
  sqliteTable,
  text,
  integer,
  uniqueIndex,
  index,
} from "drizzle-orm/sqlite-core";

// 0. Câu lạc bộ / Võ đường (Multi-club Tenant)
export const clubs = sqliteTable("clubs", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  code: text("code").notNull().unique(),
  address: text("address"),
  phone: text("phone"),
  bankInfo: text("bank_info"),
  status: text("status").notNull().default("active"), // 'active' | 'inactive'
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

// 1. Tài khoản quản trị (Super Admin / Admin CLB / HLV)
export const users = sqliteTable(
  "users",
  {
    id: text("id").primaryKey(),
    clubId: text("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    email: text("email").notNull().unique(),
    fullName: text("full_name").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: text("role").notNull().default("admin"), // 'super_admin' | 'admin' | 'coach'
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [index("idx_users_club").on(table.clubId)]
);

// 2. Danh sách Học viên (cô lập theo club_id)
export const students = sqliteTable(
  "students",
  {
    id: text("id").primaryKey(),
    clubId: text("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    studentCode: text("student_code").notNull(),
    fullName: text("full_name").notNull(),
    dob: text("dob"), // YYYY-MM-DD
    phone: text("phone"), // SĐT học viên / sinh viên
    parentName: text("parent_name"), // Tùy chọn
    parentPhone: text("parent_phone"), // Tùy chọn
    beltRank: text("belt_rank").notNull().default("white"),
    beltLevelOrder: integer("belt_level_order").notNull().default(1),
    classShift: text("class_shift").notNull().default("ca_1"),
    monthlyFee: integer("monthly_fee").notNull().default(500000),
    attendanceCount: integer("attendance_count").notNull().default(0),
    status: text("status").notNull().default("active"), // 'active' | 'paused' | 'inactive'
    joinedAt: text("joined_at")
      .notNull()
      .default(sql`(date('now'))`),
    notes: text("notes"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
    updatedAt: text("updated_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_students_club").on(table.clubId),
    index("idx_students_status").on(table.status),
    index("idx_students_belt").on(table.beltRank),
    index("idx_students_shift").on(table.classShift),
    uniqueIndex("uniq_students_club_code").on(table.clubId, table.studentCode),
  ]
);

// 3. Điểm danh theo ca tập
export const attendance = sqliteTable(
  "attendance",
  {
    id: text("id").primaryKey(),
    studentId: text("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    sessionDate: text("session_date").notNull(), // YYYY-MM-DD
    shift: text("shift").notNull(),
    status: text("status").notNull().default("present"), // 'present' | 'absent' | 'excused'
    note: text("note"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_attendance_date_shift").on(table.sessionDate, table.shift),
    uniqueIndex("uniq_attendance_student_date_shift").on(
      table.studentId,
      table.sessionDate,
      table.shift
    ),
  ]
);

// 4. Quản lý Học phí theo tháng
export const tuitionPayments = sqliteTable(
  "tuition_payments",
  {
    id: text("id").primaryKey(),
    studentId: text("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    monthYear: text("month_year").notNull(), // YYYY-MM
    amount: integer("amount").notNull(),
    status: text("status").notNull().default("unpaid"), // 'paid' | 'unpaid' | 'partial'
    paidAmount: integer("paid_amount").notNull().default(0),
    paymentMethod: text("payment_method"), // 'cash' | 'transfer'
    receiptCode: text("receipt_code").unique(),
    paidAt: text("paid_at"),
    note: text("note"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_tuition_month_status").on(table.monthYear, table.status),
    uniqueIndex("uniq_tuition_student_month").on(
      table.studentId,
      table.monthYear
    ),
  ]
);

// 5. Lịch sử Thi lên đai
export const beltExams = sqliteTable(
  "belt_exams",
  {
    id: text("id").primaryKey(),
    studentId: text("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    fromBelt: text("from_belt").notNull(),
    toBelt: text("to_belt").notNull(),
    examDate: text("exam_date").notNull(), // YYYY-MM-DD
    result: text("result").notNull().default("passed"), // 'passed' | 'failed' | 'pending'
    attendanceAtExam: integer("attendance_at_exam").notNull().default(0),
    examinerNote: text("examiner_note"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [index("idx_belt_exams_student").on(table.studentId)]
);

// 6. Cấu hình Trang Bio công khai (1 CLB = 1 Bio Page)
export const bioPages = sqliteTable("bio_pages", {
  id: text("id").primaryKey(),
  clubId: text("club_id")
    .notNull()
    .unique()
    .references(() => clubs.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  avatarUrl: text("avatar_url"),
  coverUrl: text("cover_url"),
  themeId: text("theme_id").notNull().default("crimson"),
  phoneHotline: text("phone_hotline"),
  address: text("address"),
  scheduleSummary: text("schedule_summary"),
  isPublished: integer("is_published").notNull().default(1),
  updatedAt: text("updated_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

// 7. Danh sách Link tùy chỉnh trên Trang Bio
export const bioLinks = sqliteTable("bio_links", {
  id: text("id").primaryKey(),
  bioPageId: text("bio_page_id")
    .notNull()
    .references(() => bioPages.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  url: text("url").notNull(),
  icon: text("icon").notNull().default("link"),
  highlight: integer("highlight").notNull().default(0),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: integer("is_active").notNull().default(1),
});

// 8. Thư viện Hình ảnh trên Trang Bio
export const bioGallery = sqliteTable("bio_gallery", {
  id: text("id").primaryKey(),
  bioPageId: text("bio_page_id")
    .notNull()
    .references(() => bioPages.id, { onDelete: "cascade" }),
  imageUrl: text("image_url").notNull(),
  caption: text("caption"),
  sortOrder: integer("sort_order").notNull().default(0),
  createdAt: text("created_at")
    .notNull()
    .default(sql`(datetime('now'))`),
});

// 9. Phiên điểm danh bằng Mã QR
export const attendanceQrSessions = sqliteTable(
  "attendance_qr_sessions",
  {
    id: text("id").primaryKey(),
    clubId: text("club_id")
      .notNull()
      .references(() => clubs.id, { onDelete: "cascade" }),
    token: text("token").notNull().unique(),
    sessionDate: text("session_date").notNull(),
    shift: text("shift").notNull(),
    expiresAt: text("expires_at").notNull(),
    onePerDevice: integer("one_per_device").notNull().default(1),
    isActive: integer("is_active").notNull().default(1),
    createdBy: text("created_by"),
    createdAt: text("created_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    index("idx_qr_sessions_club_date").on(
      table.clubId,
      table.sessionDate,
      table.shift
    ),
  ]
);

// 10. Nhật ký thiết bị đã quét QR
export const attendanceQrDevices = sqliteTable(
  "attendance_qr_devices",
  {
    id: text("id").primaryKey(),
    qrSessionId: text("qr_session_id")
      .notNull()
      .references(() => attendanceQrSessions.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => students.id, { onDelete: "cascade" }),
    deviceId: text("device_id").notNull(),
    checkedInAt: text("checked_in_at")
      .notNull()
      .default(sql`(datetime('now'))`),
  },
  (table) => [
    uniqueIndex("uniq_qr_device_session").on(table.qrSessionId, table.deviceId),
    uniqueIndex("uniq_qr_student_session").on(
      table.qrSessionId,
      table.studentId
    ),
  ]
);

export type Club = typeof clubs.$inferSelect;
export type User = typeof users.$inferSelect;
export type Student = typeof students.$inferSelect;
export type NewStudent = typeof students.$inferInsert;
export type AttendanceRecord = typeof attendance.$inferSelect;
export type TuitionPayment = typeof tuitionPayments.$inferSelect;
export type BeltExam = typeof beltExams.$inferSelect;
export type BioPage = typeof bioPages.$inferSelect;
export type BioLink = typeof bioLinks.$inferSelect;
export type BioGalleryItem = typeof bioGallery.$inferSelect;
export type AttendanceQrSession = typeof attendanceQrSessions.$inferSelect;
export type AttendanceQrDevice = typeof attendanceQrDevices.$inferSelect;
