import { EXERCISES } from '../shared/exercisesData.js';
import fs from 'node:fs';
import path from 'node:path';

// Create rich Vietnamese HTML reference guides + sample .pedu.json Photoshop project templates in 8 folders
const root = 'D:\\photoshop\\materials';
const htmlDocs = [
  ['01-LAM-QUEN-PHOTOSHOP', 'Cam-nang-Phim-tat-Photoshop-Co-ban.html', 'Cẩm nang Phím tắt Photoshop Cơ bản (Lớp 6)', 'V: Move Tool | M: Marquee | C: Crop | B: Brush | T: Type | U: Shape | Ctrl+Z: Undo | Ctrl+J: Nhân đôi Layer'],
  ['02-VUNG-CHON-VA-CAT-GHEP', 'Huong-dan-Vung-chon-va-Cat-cup-1-3.html', 'Quy tắc Bố cục 1/3 & Vùng chọn', 'Khoanh vùng Marquee (M), Crop cắt rìa thừa, tạo huy hiệu từ Ellipse & Pill Shape kết hợp Brush.'],
  ['03-LAYER-VA-MAT-NA', 'Ly-thuyet-Layer-Mask-va-Blending-Mode.html', 'Layer Mask & Blending Mode (Multiply / Screen / Overlay)', 'Màu Đen trên Layer Mask giúp ẩn vùng ảnh; Screen loại bỏ nền tối hào quang; Multiply lọc nền trắng.'],
  ['04-CHINH-MAU-VA-ANH-SANG', 'Bang-Adjustments-va-Bo-loc-Blur.html', 'Chỉnh ánh sáng, Tương phản & Xóa phông Blur', 'Kết hợp Brightness/Contrast cho ảnh đủ sáng, Saturation tăng rực rỡ, Blur >= 6px cho lớp nền sau.'],
  ['05-PHUC-CHE-VA-RETOUCH', 'Ky-thuat-Phuc-che-Anh-Ky-yeu.html', 'Kỹ thuật Phục chế ảnh & Retouch', 'Dùng Brush/Retouch dặm sửa điểm lỗi, kết hợp Sepia tạo màu kỷ yếu ấm áp cổ điển.'],
  ['06-CHU-TYPOGRAPHY-VA-HINH-KHOI', 'Nguyen-tac-Typography-va-Banner-1200x450.html', 'Thiết kế Chữ Typography & Banner Chuẩn Web', 'Phân cấp chữ Headline >= 40px, phụ đề rõ ràng, tương phản tốt trên Shape nền bán trong suốt.'],
  ['07-DU-AN-THIET-KE-THUC-TE', 'Quy-trinh-Thiet-ke-Poster-Chuan-ACP.html', 'Quy trình Thiết kế Poster & Tập san ACP', 'Kết cấu 5+ Layer chuẩn: Ảnh nền → Hiệu ứng Screen → Ảnh lồng Mask → Khung Shape → Chữ tiêu đề.'],
];

for (const [folder, fname, title, desc] of htmlDocs) {
  const dir = path.join(root, folder);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(
    path.join(dir, fname),
    `<!DOCTYPE html><html lang="vi"><head><meta charset="utf-8"><title>${title}</title><style>body{font-family:system-ui,sans-serif;max-width:760px;margin:40px auto;padding:24px;line-height:1.7;background:#f8fafc;color:#0f172a}h1{color:#185abd}</style></head><body><h1>${title}</h1><p>${desc}</p><p><em>Tài liệu học tập chính thức trên hệ thống PhotoEdu VN.</em></p></body></html>`,
    'utf8'
  );
}

// Put sample starter & solution .json project files in folder 08
const dir8 = path.join(root, '08-TAI-LIEU-PDF-VA-ANH-MAU');
fs.mkdirSync(dir8, { recursive: true });
fs.writeFileSync(
  path.join(dir8, 'Mau-Thiep-20-11-PhotoEdu.json'),
  JSON.stringify(EXERCISES[2].solutionState, null, 2),
  'utf8'
);
fs.writeFileSync(
  path.join(dir8, 'Mau-Poster-An-Toan-Internet.json'),
  JSON.stringify(EXERCISES[7].solutionState, null, 2),
  'utf8'
);
console.log('Seeded 9 material files across 8 folders.');
