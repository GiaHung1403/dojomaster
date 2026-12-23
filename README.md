# DojoMaster — Hệ thống Quản lý Võ đường & Trang Bio QR

Ứng dụng web Full-stack quản lý võ đường xây dựng bằng **Next.js 15 (App Router, TypeScript)**, **Tailwind CSS v4**, **Drizzle ORM**, **Cloudflare D1**, **Cloudflare R2**, và **`@opennextjs/cloudflare`**.

## Tính năng chính

1. **Tổng quan Võ đường (`/`)**: KPI học viên đang tập, doanh thu học phí tháng, học viên chưa đóng học phí, tỷ lệ chuyên cần, danh sách học viên sắp/đủ điều kiện thi đai.
2. **Quản lý Học viên (`/students`)**: CRUD đầy đủ, tìm kiếm theo tên/SĐT/mã HV, lọc theo cấp đai / ca tập / trạng thái, validate form bằng `zod`.
3. **Điểm danh theo ca (`/attendance`)**: Điểm danh theo ngày & ca tập (`Có mặt` / `Có phép` / `Vắng`), nút "Có mặt tất cả", tự động cộng/trừ `attendance_count` để xét thi đai.
4. **Học phí & Biên lai (`/tuition`)**: Khởi tạo kỳ thu tháng mới cho toàn bộ học viên đang học, đánh dấu đã đóng (Tiền mặt / Chuyển khoản) tự sinh mã biên lai `PT-YYYYMM-XXX`, xuất & in Biên lai (`@media print`), copy tin nhắn nhắc Zalo chuẩn mẫu.
5. **Lộ trình Thăng đai (`/belts`)**: Thống kê 6 cấp bậc đai, tiến độ buổi tập, duyệt thăng đai đơn lẻ hoặc hàng loạt, lưu lịch sử `belt_exams`, tùy chọn reset số buổi tích lũy.
6. **Trình tạo Trang Bio & Mã QR (`/qr-bio`)**: Chỉnh sửa thông tin võ đường, chọn 4 theme màu, quản lý/sắp xếp link tùy chỉnh, upload avatar & thư viện ảnh lên **Cloudflare R2**, xem trước trực tiếp trên khung điện thoại, tải mã QR PNG (`1024×1024px`) / SVG và in Poster dán sân (`@media print`).
7. **Trang Bio Công Khai (`/bio/[slug]`)**: Giao diện Mobile-First (`max-w-[480px]`), SSR nhanh tại Edge, không yêu cầu đăng nhập, có lightbox xem ảnh.

## Yêu cầu môi trường

- **Node.js >= 20** (khuyến nghị `20.20.2` theo `.nvmrc`).

## Chạy Local Development

```bash
# 1. Cài đặt thư viện
npm install

# 2. Khởi tạo CSDL Cloudflare D1 local & seed dữ liệu mẫu
npm run db:setup:local

# 3. Chạy dev server
npm run dev
```

Mở trình duyệt tại:
- **Admin Dashboard**: `http://localhost:3000/login`
  - Tài khoản HLV mặc định: `admin@dojomaster.vn`
  - Mật khẩu: `Admin@123`
- **Trang Bio Công Khai mẫu**: `http://localhost:3000/bio/vo-duong`

## Triển khai lên Cloudflare (100% Free Tier)

1. Tạo D1 Database và R2 Bucket:
   ```bash
   npx wrangler d1 create dojomaster-db
   npx wrangler r2 bucket create dojomaster-media
   ```
2. Cập nhật `database_id` trong `wrangler.toml` và đặt biến bí mật `AUTH_SECRET`:
   ```bash
   npx wrangler secret put AUTH_SECRET
   ```
3. Migrate schema lên D1 production:
   ```bash
   npm run db:migrate:remote
   npm run db:seed:remote
   ```
4. Build & Deploy:
   ```bash
   npm run deploy
   ```
