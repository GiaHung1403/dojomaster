-- DojoMaster Multi-Club Seed Data for Cloudflare D1 (SQLite)
-- Chạy local: npx wrangler d1 execute dojomaster-db --local --file=./database/seed.sql

PRAGMA foreign_keys = ON;

-- 0. 2 Câu lạc bộ mẫu (tách biệt dữ liệu hoàn toàn)
INSERT OR IGNORE INTO clubs (id, name, code, address, phone, bank_info, status) VALUES
  ('club_01', 'CLB Võ Thuật DojoMaster', 'DOJO01', 'Nhà Thiếu Nhi Quận 3, TP. Hồ Chí Minh', '0909 123 456', 'MB Bank 0909123456 - CLB Vo Thuat DojoMaster', 'active'),
  ('club_02', 'CLB Võ Thuật Sinh Viên Bách Khoa', 'BKDOJO', 'Nhà thi đấu ĐH Bách Khoa, Quận 10, TP.HCM', '0918 888 999', 'Vietcombank 0123456789 - CLB Vo Thuat BK', 'active');

-- 1. Tài khoản Quản trị mẫu (Mật khẩu mặc định: Admin@123)
-- - admin@dojomaster.vn : Super Admin (chỉ quản lý danh sách CLB & cấp tài khoản Admin)
-- - clb1@dojomaster.vn  : Admin riêng của CLB 1 (Võ Thuật DojoMaster)
-- - clb2@dojomaster.vn  : Admin riêng của CLB 2 (Sinh Viên Bách Khoa)
INSERT OR IGNORE INTO users (id, club_id, email, full_name, password_hash, role) VALUES
  ('usr_admin_01', 'club_01', 'admin@dojomaster.vn', 'Quản trị Hệ thống', 'pbkdf2_sha256$100000$112233445566778899aabbccddeeff10$9805879a113e528c5962e863014c919c4f034504c31a879680e228ef5e569f05', 'super_admin'),
  ('usr_admin_clb1', 'club_01', 'clb1@dojomaster.vn', 'HLV Nguyễn Thành Long', 'pbkdf2_sha256$100000$112233445566778899aabbccddeeff10$9805879a113e528c5962e863014c919c4f034504c31a879680e228ef5e569f05', 'admin'),
  ('usr_admin_02', 'club_02', 'clb2@dojomaster.vn', 'HLV Trần Minh Quang', 'pbkdf2_sha256$100000$112233445566778899aabbccddeeff10$9805879a113e528c5962e863014c919c4f034504c31a879680e228ef5e569f05', 'admin');

-- 2. Học viên CLB 1 (Thiếu nhi + Thanh thiếu niên + Sinh viên)
INSERT OR IGNORE INTO students (id, club_id, student_code, full_name, dob, phone, parent_name, parent_phone, belt_rank, belt_level_order, class_shift, monthly_fee, attendance_count, status, joined_at, notes) VALUES
  ('stu_001', 'club_01', 'HV001', 'Nguyễn Minh Khôi', '2015-04-12', NULL, 'Chị Lan', '0909123456', 'yellow', 2, 'ca_1', 500000, 26, 'active', '2025-05-12', 'Chăm chỉ, kỹ thuật đá tốt'),
  ('stu_002', 'club_01', 'HV002', 'Lê Hoàng Nam', '2014-08-20', NULL, 'Anh Tuấn', '0912345678', 'green', 3, 'ca_1', 500000, 31, 'active', '2025-02-10', 'Đủ điều kiện thi lên Đai Xanh Dương'),
  ('stu_003', 'club_01', 'HV003', 'Trần Gia Bảo', '2006-11-05', '0938111222', NULL, NULL, 'blue', 4, 'ca_2', 550000, 34, 'active', '2024-09-01', 'Sinh viên năm 2, sắp đủ điều kiện thi Đai Đỏ'),
  ('stu_004', 'club_01', 'HV004', 'Phạm Ngọc Hân', '2016-01-18', NULL, 'Chị Mai', '0977445566', 'white', 1, 'ca_1', 500000, 24, 'active', '2026-08-15', 'Tiếp thu nhanh, ngoan'),
  ('stu_005', 'club_01', 'HV005', 'Võ Đức Anh', '2005-06-30', '0903556677', NULL, NULL, 'red', 5, 'ca_2', 600000, 49, 'active', '2023-11-20', 'Sinh viên ĐH KHTN, chuẩn bị thi Đai Đen 1 Đẳng'),
  ('stu_006', 'club_01', 'HV006', 'Đặng Thảo Nhi', '2015-09-14', NULL, 'Chị Thảo', '0988776655', 'yellow', 2, 'ca_3', 500000, 22, 'active', '2026-01-10', 'Còn 2 buổi đủ điều kiện thi đai'),
  ('stu_007', 'club_01', 'HV007', 'Bùi Quốc Hưng', '2004-03-22', '0919223344', NULL, NULL, 'black_1', 6, 'ca_2', 650000, 40, 'active', '2022-06-05', 'Sinh viên, đội tuyển quyền biểu diễn CLB'),
  ('stu_008', 'club_01', 'HV008', 'Huỳnh Gia Huy', '2017-07-08', NULL, 'Chị Vy', '0908112299', 'white', 1, 'weekend', 450000, 14, 'active', '2026-10-03', 'Học lớp cuối tuần'),
  ('stu_009', 'club_01', 'HV009', 'Đỗ Minh Thư', '2014-12-01', NULL, 'Anh Minh', '0945667788', 'green', 3, 'ca_3', 500000, 18, 'active', '2025-07-19', 'Tập đều đặn'),
  ('stu_010', 'club_01', 'HV010', 'Ngô Thanh Phong', '2007-05-25', '0966334455', NULL, NULL, 'white', 1, 'ca_1', 500000, 8, 'active', '2026-12-01', 'Sinh viên năm nhất mới nhập học');

-- Học viên CLB 2 (CLB Sinh Viên — toàn bộ dùng SĐT sinh viên, không cần phụ huynh)
INSERT OR IGNORE INTO students (id, club_id, student_code, full_name, dob, phone, parent_name, parent_phone, belt_rank, belt_level_order, class_shift, monthly_fee, attendance_count, status, joined_at, notes) VALUES
  ('stu_bk_001', 'club_02', 'HV001', 'Phan Tuấn Kiệt', '2005-03-14', '0901777888', NULL, NULL, 'green', 3, 'ca_2', 350000, 32, 'active', '2025-09-05', 'Khoa KHMT - ĐH Bách Khoa'),
  ('stu_bk_002', 'club_02', 'HV002', 'Nguyễn Thị Khánh Linh', '2006-07-22', '0932666555', NULL, NULL, 'yellow', 2, 'ca_2', 350000, 25, 'active', '2026-01-12', 'Khoa Cơ khí - ĐH Bách Khoa'),
  ('stu_bk_003', 'club_02', 'HV003', 'Lâm Hoàng Phúc', '2007-10-09', '0978444333', NULL, NULL, 'white', 1, 'ca_3', 350000, 12, 'active', '2026-11-01', 'Sinh viên K25');

-- 3. Học phí tháng 2026-12 (CLB 1 + CLB 2)
INSERT OR IGNORE INTO tuition_payments (id, student_id, month_year, amount, status, paid_amount, payment_method, receipt_code, paid_at, note) VALUES
  ('tui_001', 'stu_001', '2026-12', 500000, 'unpaid', 0, NULL, NULL, NULL, NULL),
  ('tui_002', 'stu_002', '2026-12', 500000, 'paid', 500000, 'transfer', 'PT-202612-001', '2026-12-02 18:10:00', 'Phụ huynh chuyển khoản MB Bank'),
  ('tui_003', 'stu_003', '2026-12', 550000, 'paid', 550000, 'cash', 'PT-202612-002', '2026-12-03 19:05:00', 'Đóng tiền mặt tại sân'),
  ('tui_004', 'stu_004', '2026-12', 500000, 'unpaid', 0, NULL, NULL, NULL, NULL),
  ('tui_005', 'stu_005', '2026-12', 600000, 'paid', 600000, 'transfer', 'PT-202612-003', '2026-12-04 10:20:00', 'Chuyển khoản Vietcombank'),
  ('tui_006', 'stu_006', '2026-12', 500000, 'paid', 500000, 'transfer', 'PT-202612-004', '2026-12-05 17:40:00', NULL),
  ('tui_007', 'stu_007', '2026-12', 650000, 'paid', 650000, 'cash', 'PT-202612-005', '2026-12-05 19:15:00', NULL),
  ('tui_008', 'stu_008', '2026-12', 450000, 'unpaid', 0, NULL, NULL, NULL, NULL),
  ('tui_009', 'stu_009', '2026-12', 500000, 'paid', 500000, 'transfer', 'PT-202612-006', '2026-12-06 09:00:00', NULL),
  ('tui_010', 'stu_010', '2026-12', 500000, 'paid', 500000, 'cash', 'PT-202612-007', '2026-12-01 17:20:00', 'Đóng khi nhập học'),
  ('tui_bk_001', 'stu_bk_001', '2026-12', 350000, 'paid', 350000, 'transfer', 'PT-BK-202612-001', '2026-12-03 20:10:00', 'Chuyển khoản VCB'),
  ('tui_bk_002', 'stu_bk_002', '2026-12', 350000, 'unpaid', 0, NULL, NULL, NULL, NULL),
  ('tui_bk_003', 'stu_bk_003', '2026-12', 350000, 'unpaid', 0, NULL, NULL, NULL, NULL);

-- 4. Điểm danh mẫu
INSERT OR IGNORE INTO attendance (id, student_id, session_date, shift, status, note) VALUES
  ('att_001', 'stu_001', '2026-12-07', 'ca_1', 'present', NULL),
  ('att_002', 'stu_002', '2026-12-07', 'ca_1', 'present', NULL),
  ('att_003', 'stu_004', '2026-12-07', 'ca_1', 'present', NULL),
  ('att_004', 'stu_010', '2026-12-07', 'ca_1', 'excused', 'Xin nghỉ thi giữa kỳ');

-- 5. Lịch sử thi đai mẫu
INSERT OR IGNORE INTO belt_exams (id, student_id, from_belt, to_belt, exam_date, result, attendance_at_exam, examiner_note) VALUES
  ('exm_001', 'stu_001', 'white', 'yellow', '2026-06-15', 'passed', 25, 'Hoàn thành tốt bài quyền số 1'),
  ('exm_002', 'stu_002', 'yellow', 'green', '2026-05-20', 'passed', 28, 'Thể lực và kỹ thuật đối kháng tốt'),
  ('exm_003', 'stu_005', 'blue', 'red', '2026-03-10', 'passed', 38, 'Xuất sắc kỳ thi quý 1');

-- 6. Trang Bio công khai cho từng CLB
INSERT OR IGNORE INTO bio_pages (id, club_id, slug, title, subtitle, avatar_url, cover_url, theme_id, phone_hotline, address, schedule_summary, is_published) VALUES
  ('bio_main_01', 'club_01', 'vo-duong', 'CLB Võ Thuật DojoMaster', 'Đào tạo Võ thuật Thiếu nhi, Thanh thiếu niên & Sinh viên • Rèn luyện thể chất & kỷ luật', NULL, NULL, 'crimson', '0909 123 456', 'Nhà Thiếu Nhi Quận 3, TP. Hồ Chí Minh', '17:30 - 20:30 (T2 - CN)', 1),
  ('bio_main_02', 'club_02', 'clb-bach-khoa', 'CLB Võ Thuật Sinh Viên Bách Khoa', 'Rèn luyện tự vệ, thể lực & giao lưu sinh viên ĐH Bách Khoa TP.HCM', NULL, NULL, 'navy', '0918 888 999', 'Nhà thi đấu ĐH Bách Khoa, Q.10, TP.HCM', '18:30 - 20:30 (T2 - T7)', 1);

-- 7. Danh sách Link mẫu trên Trang Bio
INSERT OR IGNORE INTO bio_links (id, bio_page_id, label, url, icon, highlight, sort_order, is_active) VALUES
  ('lnk_001', 'bio_main_01', 'Đăng ký học thử miễn phí 2 buổi', 'https://forms.gle/dojomaster-dang-ky', 'form', 1, 0, 1),
  ('lnk_002', 'bio_main_01', 'Fanpage Facebook Chính Thức', 'https://facebook.com/dojomaster', 'facebook', 0, 1, 1),
  ('lnk_003', 'bio_main_01', 'Nhóm Zalo Học Viên & Phụ Huynh', 'https://zalo.me/g/dojomaster', 'zalo', 0, 2, 1),
  ('lnk_004', 'bio_main_01', 'Chỉ đường đến Sân Tập (Google Maps)', 'https://maps.google.com/?q=Nha+Thieu+Nhi+Quan+3+TPHCM', 'map', 0, 3, 1),
  ('lnk_005', 'bio_main_01', 'Hotline HLV: 0909 123 456', 'tel:0909123456', 'phone', 0, 4, 1),
  ('lnk_bk_01', 'bio_main_02', 'Form đăng ký thành viên CLB Sinh Viên', 'https://forms.gle/bk-dojo-register', 'form', 1, 0, 1),
  ('lnk_bk_02', 'bio_main_02', 'Group Zalo Sinh Viên Bách Khoa', 'https://zalo.me/g/bk-dojo', 'zalo', 0, 1, 1),
  ('lnk_bk_03', 'bio_main_02', 'Hotline Chủ nhiệm CLB: 0918 888 999', 'tel:0918888999', 'phone', 0, 2, 1);

-- 8. Thư viện ảnh mẫu trên Trang Bio
INSERT OR IGNORE INTO bio_gallery (id, bio_page_id, image_url, caption, sort_order) VALUES
  ('gal_001', 'bio_main_01', '/images/dojo-training.svg', 'Buổi tập quyền lớp Thiếu nhi Ca 1', 0),
  ('gal_002', 'bio_main_01', '/images/belt-exam.svg', 'Kỳ thi thăng đai Quý 4/2026', 1),
  ('gal_003', 'bio_main_01', '/images/tournament.svg', 'Đội tuyển CLB tại Giải trẻ TP.HCM', 2),
  ('gal_004', 'bio_main_01', '/images/coaches.svg', 'Đội ngũ Huấn luyện viên DojoMaster', 3),
  ('gal_bk_01', 'bio_main_02', '/images/tournament.svg', 'Giải Võ thuật Sinh viên TP.HCM 2026', 0),
  ('gal_bk_02', 'bio_main_02', '/images/coaches.svg', 'Ban chủ nhiệm & HLV CLB Bách Khoa', 1);
