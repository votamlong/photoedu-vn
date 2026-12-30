# PhotoEdu VN — Học Lý Thuyết A–Z & Thực Hành Adobe Photoshop Tương Tác (THCS Lớp 6–9)

Nền tảng EdTech 100% tiếng Việt giúp học sinh THCS (Lớp 6, 7, 8, 9) học lý thuyết Adobe Photoshop từ cơ bản đến nâng cao (ôn thi IC3 & Adobe Certified Professional - ACP), thực hành thiết kế theo Layer trực tiếp trên trình duyệt và tự động chấm điểm theo thang 10.

## Tài khoản kiểm thử mặc định
- **Giáo viên quản trị:** `giaovien` / `123456`
- **Học sinh mẫu (Lớp 7):** `hocsinh` / `123456`
- **Học sinh các khối khác:** `hocsinh6`, `hocsinh8`, `hocsinh9` / mật khẩu `123456`

## Chạy cục bộ trên Windows (1 chạm)
- Nhấp đúp tệp `start.bat` (hoặc chạy `npm run dev` để bật Backend tại `http://localhost:3001` và Frontend tại `http://localhost:5173`).
- Chạy kiểm thử toàn hệ thống: `npm test`
- Đóng gói bản web tĩnh & Cloudflare Worker: `npm run build`

## Cấu trúc thư mục
- `shared/`: Dữ liệu 12 bài lý thuyết, 10 bài thực hành, 8 thư mục học liệu, bộ dựng ảnh Canvas 2D (`canvasRenderer.js`), máy chấm 2 lớp (`autoGrader.js`), phân tích học sinh (`studentAnalytics.js`) và trợ lý AI Gemini (`geminiAi.js`).
- `server/`: Backend Express + SQLite (`node:sqlite`), Multer, JWT + bcryptjs, xuất CSV UTF-8 BOM.
- `client/`: Giao diện React 18 + Vite + Tailwind CSS + Photoshop Canvas Studio.
- `worker/`: Cloudflare Worker API hỗ trợ song song GitHub JSON DB (`votamlong/photoedu-db`), Cloudflare D1, và chế độ tĩnh fallback.
- `materials/`: 8 thư mục học liệu đồng bộ Google Drive (`01-LAM-QUEN-PHOTOSHOP` → `08-TAI-LIEU-PDF-VA-ANH-MAU`).
