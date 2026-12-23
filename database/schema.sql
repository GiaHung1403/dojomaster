-- DojoMaster Multi-Club Database Schema for Cloudflare D1 (SQLite)
-- Chạy local: npx wrangler d1 execute dojomaster-db --local --file=./database/schema.sql
-- Chạy production: npx wrangler d1 execute dojomaster-db --remote --file=./database/schema.sql

PRAGMA foreign_keys = ON;

-- 0. Danh sách Câu lạc bộ / Võ đường (Multi-club Tenant)
CREATE TABLE IF NOT EXISTS clubs (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  code TEXT NOT NULL UNIQUE,           -- VD: DOJO01, BACHKHOA
  address TEXT,
  phone TEXT,
  bank_info TEXT,                      -- STK mặc định cho tin nhắn nhắc học phí Zalo
  status TEXT NOT NULL DEFAULT 'active', -- 'active' | 'inactive'
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 1. Tài khoản quản trị (Super Admin / Admin CLB / HLV)
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  club_id TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',  -- 'super_admin' | 'admin' | 'coach'
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (club_id) REFERENCES clubs(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_users_club ON users(club_id);

-- 2. Danh sách Học viên (cô lập theo club_id)
CREATE TABLE IF NOT EXISTS students (
  id TEXT PRIMARY KEY,
  club_id TEXT NOT NULL,
  student_code TEXT NOT NULL,          -- VD: HV001 (unique trong từng CLB)
  full_name TEXT NOT NULL,
  dob TEXT,                            -- YYYY-MM-DD
  phone TEXT,                          -- SĐT học viên / sinh viên
  parent_name TEXT,                    -- Tùy chọn (dành cho học sinh nhỏ)
  parent_phone TEXT,                   -- Tùy chọn (dành cho học sinh nhỏ)
  belt_rank TEXT NOT NULL DEFAULT 'white',
  belt_level_order INTEGER NOT NULL DEFAULT 1,
  class_shift TEXT NOT NULL DEFAULT 'ca_1',
  monthly_fee INTEGER NOT NULL DEFAULT 500000,
  attendance_count INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active', -- 'active' | 'paused' | 'inactive'
  joined_at TEXT NOT NULL DEFAULT (date('now')),
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (club_id) REFERENCES clubs(id) ON DELETE CASCADE,
  UNIQUE(club_id, student_code)
);

CREATE INDEX IF NOT EXISTS idx_students_club ON students(club_id);
CREATE INDEX IF NOT EXISTS idx_students_status ON students(status);
CREATE INDEX IF NOT EXISTS idx_students_belt ON students(belt_rank);
CREATE INDEX IF NOT EXISTS idx_students_shift ON students(class_shift);

-- 3. Điểm danh theo ca tập
CREATE TABLE IF NOT EXISTS attendance (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  session_date TEXT NOT NULL,          -- YYYY-MM-DD
  shift TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'present', -- 'present' | 'absent' | 'excused'
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  UNIQUE(student_id, session_date, shift)
);

CREATE INDEX IF NOT EXISTS idx_attendance_date_shift ON attendance(session_date, shift);

-- 4. Quản lý Học phí theo tháng
CREATE TABLE IF NOT EXISTS tuition_payments (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  month_year TEXT NOT NULL,            -- YYYY-MM
  amount INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'unpaid', -- 'paid' | 'unpaid' | 'partial'
  paid_amount INTEGER NOT NULL DEFAULT 0,
  payment_method TEXT,                 -- 'cash' | 'transfer'
  receipt_code TEXT UNIQUE,            -- VD: PT-202612-001
  paid_at TEXT,
  note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  UNIQUE(student_id, month_year)
);

CREATE INDEX IF NOT EXISTS idx_tuition_month_status ON tuition_payments(month_year, status);

-- 5. Lịch sử Thi lên đai
CREATE TABLE IF NOT EXISTS belt_exams (
  id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  from_belt TEXT NOT NULL,
  to_belt TEXT NOT NULL,
  exam_date TEXT NOT NULL,             -- YYYY-MM-DD
  result TEXT NOT NULL DEFAULT 'passed', -- 'passed' | 'failed' | 'pending'
  attendance_at_exam INTEGER NOT NULL DEFAULT 0,
  examiner_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_belt_exams_student ON belt_exams(student_id);

-- 6. Cấu hình Trang Bio công khai (mỗi CLB có 1 Trang Bio & Mã QR riêng)
CREATE TABLE IF NOT EXISTS bio_pages (
  id TEXT PRIMARY KEY,
  club_id TEXT NOT NULL UNIQUE,
  slug TEXT NOT NULL UNIQUE,
  title TEXT NOT NULL,
  subtitle TEXT,
  avatar_url TEXT,
  cover_url TEXT,
  theme_id TEXT NOT NULL DEFAULT 'crimson',
  phone_hotline TEXT,
  address TEXT,
  schedule_summary TEXT,
  is_published INTEGER NOT NULL DEFAULT 1,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (club_id) REFERENCES clubs(id) ON DELETE CASCADE
);

-- 7. Danh sách Link tùy chỉnh trên Trang Bio
CREATE TABLE IF NOT EXISTS bio_links (
  id TEXT PRIMARY KEY,
  bio_page_id TEXT NOT NULL,
  label TEXT NOT NULL,
  url TEXT NOT NULL,
  icon TEXT NOT NULL DEFAULT 'link',
  highlight INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  FOREIGN KEY (bio_page_id) REFERENCES bio_pages(id) ON DELETE CASCADE
);

-- 8. Thư viện Hình ảnh trên Trang Bio
CREATE TABLE IF NOT EXISTS bio_gallery (
  id TEXT PRIMARY KEY,
  bio_page_id TEXT NOT NULL,
  image_url TEXT NOT NULL,
  caption TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (bio_page_id) REFERENCES bio_pages(id) ON DELETE CASCADE
);

-- 9. Phiên điểm danh bằng Mã QR (theo CLB, ngày, ca tập)
CREATE TABLE IF NOT EXISTS attendance_qr_sessions (
  id TEXT PRIMARY KEY,
  club_id TEXT NOT NULL,
  token TEXT NOT NULL UNIQUE,
  session_date TEXT NOT NULL,            -- YYYY-MM-DD
  shift TEXT NOT NULL,                   -- ca_1, ca_2, ca_3, weekend, all
  expires_at TEXT NOT NULL,              -- ISO datetime
  one_per_device INTEGER NOT NULL DEFAULT 1, -- 1 = Mỗi điện thoại chỉ điểm danh 1 lần/phiên
  is_active INTEGER NOT NULL DEFAULT 1,
  created_by TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (club_id) REFERENCES clubs(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_qr_sessions_club_date ON attendance_qr_sessions(club_id, session_date, shift);

-- 10. Nhật ký thiết bị đã quét QR (chống 1 thiết bị quét điểm danh nhiều lần / điểm danh hộ)
CREATE TABLE IF NOT EXISTS attendance_qr_devices (
  id TEXT PRIMARY KEY,
  qr_session_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  device_id TEXT NOT NULL,
  checked_in_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (qr_session_id) REFERENCES attendance_qr_sessions(id) ON DELETE CASCADE,
  FOREIGN KEY (student_id) REFERENCES students(id) ON DELETE CASCADE,
  UNIQUE(qr_session_id, device_id),
  UNIQUE(qr_session_id, student_id)
);
