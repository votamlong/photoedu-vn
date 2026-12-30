export const APP_COLORS = {
  photoshop: {
    name: 'Adobe Photoshop',
    short: 'Photoshop',
    primary: '#185ABD',
    accent: '#31A8FF',
    studioBg: '#001E36',
    light: '#EBF5FF',
    border: '#B3DAFF',
    dark: '#001428',
  },
  layers: {
    name: 'Layer & Mặt nạ',
    short: 'Layers & Mask',
    primary: '#7C3AED',
    light: '#F3EEFF',
    border: '#D8C7FF',
    dark: '#5B21B6',
  },
  retouch: {
    name: 'Chỉnh màu & Phục chế',
    short: 'Color & Retouch',
    primary: '#107C41',
    light: '#EAF6EF',
    border: '#AEDCC2',
    dark: '#0A542B',
  },
  poster: {
    name: 'Thiết kế Poster & Typography',
    short: 'Poster & Text',
    primary: '#C43E1C',
    light: '#FCEEE9',
    border: '#F3BFA9',
    dark: '#8F2B12',
  },
  system: {
    bg: '#F6F8FB',
    xp: '#FFAB19',
    pass: '#16A34A',
    fail: '#DC2626',
  },
};

export const GRADES = [6, 7, 8, 9];

export const LEVELS = [
  { id: 'co-ban', label: 'Cơ bản', badgeColor: '#16A34A' },
  { id: 'kha', label: 'Khá', badgeColor: '#185ABD' },
  { id: 'nang-cao', label: 'Nâng cao – Ôn thi ACP', badgeColor: '#C43E1C' },
];

export const PS_CATEGORIES = [
  { id: 'lam-quen', label: 'Làm quen & Cắt ảnh', color: '#185ABD' },
  { id: 'layer-mask', label: 'Layer & Mặt nạ', color: '#7C3AED' },
  { id: 'chinh-mau', label: 'Chỉnh màu & Phục chế', color: '#107C41' },
  { id: 'poster-typo', label: 'Chữ & Poster dự án', color: '#C43E1C' },
];

export const DRIVE_FOLDERS = [
  {
    id: '01-LAM-QUEN-PHOTOSHOP',
    order: 1,
    name: '01-LAM-QUEN-PHOTOSHOP',
    title: 'Làm quen Photoshop, Canvas & Phím tắt',
    description: 'Không gian làm việc Photoshop, thanh Toolbars, Crop/Resize, Zoom/Hand và bộ phím tắt V, M, C, B, T.',
    grades: [6],
    icon: 'Compass',
    color: '#185ABD',
  },
  {
    id: '02-VUNG-CHON-VA-CAT-GHEP',
    order: 2,
    name: '02-VUNG-CHON-VA-CAT-GHEP',
    title: 'Vùng chọn, Tách nền & Cắt ghép cơ bản',
    description: 'Vùng chọn Marquee, Lasso, Magic Wand, Select Subject và cắt cúp bố cục 1/3.',
    grades: [6, 7],
    icon: 'Scissors',
    color: '#0B74B8',
  },
  {
    id: '03-LAYER-VA-MAT-NA',
    order: 3,
    name: '03-LAYER-VA-MAT-NA',
    title: 'Quản lý Layer, Blending Mode & Layer Mask',
    description: 'Thứ tự lớp (Z-index), Opacity, chế độ hòa trộn Multiply/Screen/Overlay và mặt nạ không phá hủy ảnh.',
    grades: [7, 8],
    icon: 'Layers',
    color: '#7C3AED',
  },
  {
    id: '04-CHINH-MAU-VA-ANH-SANG',
    order: 4,
    name: '04-CHINH-MAU-VA-ANH-SANG',
    title: 'Chỉnh ánh sáng, Màu sắc & Bộ lọc Filter',
    description: 'Brightness/Contrast, Saturation, Blur hậu cảnh, ảnh Đen trắng & màu Cổ điển (Sepia).',
    grades: [7, 8],
    icon: 'Sliders',
    color: '#107C41',
  },
  {
    id: '05-PHUC-CHE-VA-RETOUCH',
    order: 5,
    name: '05-PHUC-CHE-VA-RETOUCH',
    title: 'Cọ vẽ Brush, Xóa chi tiết & Phục chế ảnh',
    description: 'Công cụ Brush, Spot Healing, Clone Stamp phục hồi ảnh cũ và trang trí nét vẽ nghệ thuật.',
    grades: [8, 9],
    icon: 'Paintbrush',
    color: '#0FBD8C',
  },
  {
    id: '06-CHU-TYPOGRAPHY-VA-HINH-KHOI',
    order: 6,
    name: '06-CHU-TYPOGRAPHY-VA-HINH-KHOI',
    title: 'Chữ nghệ thuật (Typography) & Hình khối',
    description: 'Type Tool (T), phối hợp phông/cỡ chữ, tương phản nền và Shape (Chữ nhật bo góc, Elip, Ngôi sao).',
    grades: [7, 8, 9],
    icon: 'Type',
    color: '#C43E1C',
  },
  {
    id: '07-DU-AN-THIET-KE-THUC-TE',
    order: 7,
    name: '07-DU-AN-THIET-KE-THUC-TE',
    title: 'Dự án Poster, Banner & Tập san Trường học',
    description: 'Dự án tổng hợp thiết kế thiệp 20/11, Banner CLB STEM, Poster An toàn Internet & Bìa Tập san.',
    grades: [8, 9],
    icon: 'Trophy',
    color: '#FFAB19',
  },
  {
    id: '08-TAI-LIEU-PDF-VA-ANH-MAU',
    order: 8,
    name: '08-TAI-LIEU-PDF-VA-ANH-MAU',
    title: 'Kho Tài liệu PDF & File dự án mẫu (.json/.svg/.png)',
    description: 'Tài liệu hướng dẫn tra cứu nhanh và kho dự án thực hành mẫu tự động quét từ thư mục materials/.',
    grades: [6, 7, 8, 9],
    icon: 'FolderOpen',
    color: '#475569',
  },
];

export const BADGE_CATALOG = {
  'first-step': {
    id: 'first-step',
    name: 'Nhà Thiết Kế Nhí',
    description: 'Hoàn thành bài học lý thuyết Photoshop đầu tiên',
    color: '#185ABD',
  },
  'layer-master': {
    id: 'layer-master',
    name: 'Bậc Thầy Layer',
    description: 'Đạt từ 8 điểm trở lên ở bài tập Layer & Mặt nạ',
    color: '#7C3AED',
  },
  'color-artist': {
    id: 'color-artist',
    name: 'Nghệ Sĩ Ánh Sáng',
    description: 'Đạt từ 8 điểm trở lên ở bài tập Chỉnh màu & Phục chế',
    color: '#107C41',
  },
  'poster-creator': {
    id: 'poster-creator',
    name: 'Nhà Thiết Kế Poster',
    description: 'Đạt từ 8 điểm trở lên ở dự án Poster & Typography',
    color: '#C43E1C',
  },
  'perfect-ten': {
    id: 'perfect-ten',
    name: 'Điểm 10 Tuyệt Đối',
    description: 'Đạt 10/10 điểm bài thực hành Photoshop tự chấm',
    color: '#16A34A',
  },
  'acp-ready': {
    id: 'acp-ready',
    name: 'Sẵn Sàng Thi ACP',
    description: 'Tích lũy từ 500 XP trở lên trên PhotoEdu VN',
    color: '#FFAB19',
  },
};

export function calculateLevelFromXp(xp = 0) {
  const levels = [
    { level: 1, minXp: 0, title: 'Tân binh Thiết kế' },
    { level: 2, minXp: 150, title: 'Họa sĩ Layer' },
    { level: 3, minXp: 350, title: 'Chuyên gia Chỉnh ảnh' },
    { level: 4, minXp: 600, title: 'Nhà Thiết kế Trẻ' },
    { level: 5, minXp: 900, title: 'Kiện tướng Photoshop ACP' },
  ];
  let current = levels[0];
  for (const lvl of levels) {
    if (xp >= lvl.minXp) current = lvl;
  }
  const next = levels.find((l) => l.level === current.level + 1) || null;
  return {
    ...current,
    nextMinXp: next ? next.minXp : current.minXp,
    progressPct: next
      ? Math.min(100, Math.round(((xp - current.minXp) / (next.minXp - current.minXp)) * 100))
      : 100,
  };
}

export const ICDL_CHAPTERS = [
  { id: 'phan-1-khai-niem', order: 1, title: 'Phần 1: Các khái niệm đồ họa cơ bản (Tiết 1–7)', color: '#185ABD' },
  { id: 'phan-2-co-ban-vung-chon', order: 2, title: 'Phần 2: Tính năng cơ bản & Chọn vùng ảnh (Tiết 8–16)', color: '#0B74B8' },
  { id: 'phan-3-chinh-sua-lop-chu', order: 3, title: 'Phần 3: Chỉnh sửa ảnh, Layer & Văn bản (Tiết 17–25)', color: '#7C3AED' },
  { id: 'phan-4-hieu-ung-ve-to', order: 4, title: 'Phần 4: Hiệu ứng, Bộ lọc & Công cụ Vẽ/Tô màu (Tiết 26–32)', color: '#107C41' },
  { id: 'phan-5-in-an-cuoi-mon', order: 5, title: 'Phần 5: In ấn & Kiểm tra cuối môn (Tiết 33–35)', color: '#C43E1C' },
];

export const SCENE_PRESETS = {
  'school-campus': { id: 'school-campus', label: 'Sân trường THCS Chu Văn An', category: 'Cảnh quan' },
  'green-earth': { id: 'green-earth', label: 'Thiên nhiên Môi trường Xanh', category: 'Môi trường' },
  'teacher-day': { id: 'teacher-day', label: 'Hoa & Nắng sân trường 20/11', category: 'Sự kiện' },
  'sunset-sea': { id: 'sunset-sea', label: 'Hoàng hôn Biển đảo Việt Nam', category: 'Cảnh quan' },
  'cyber-shield': { id: 'cyber-shield', label: 'Không gian Mạng An toàn', category: 'Công nghệ' },
  'stem-lab': { id: 'stem-lab', label: 'Phòng thí nghiệm Robot STEM', category: 'Công nghệ' },
  'portrait-student': { id: 'portrait-student', label: 'Chân dung Học sinh Kỷ yếu', category: 'Chân dung' },
  'light-flare': { id: 'light-flare', label: 'Hào quang Ánh sáng Lens Flare', category: 'Hòa trộn' },
  'coloring-page': { id: 'coloring-page', label: 'Tranh nét vẽ Tô màu (Tiết 12 ICDL)', category: 'ICDL QT9' },
  'desk-study': { id: 'desk-study', label: 'Góc bàn học & Sách vở (Tiết 16 ICDL)', category: 'ICDL QT9' },
  'earth-trim': { id: 'earth-trim', label: 'Trái Đất viền thừa cần Trim (Tiết 19 BT1)', category: 'ICDL QT9' },
  'student-flip': { id: 'student-flip', label: 'Nhân vật Học sinh ghép đôi (Tiết 19 BT2)', category: 'ICDL QT9' },
  'boy-backpack': { id: 'boy-backpack', label: 'Bạn nam đeo Balo & Chong chóng (Tiết 23)', category: 'ICDL QT9' },
  'poster-a4': { id: 'poster-a4', label: 'Phông nền Poster A4 Trường học (Tiết 25)', category: 'ICDL QT9' },
  'old-photo-scan': { id: 'old-photo-scan', label: 'Ảnh chụp scan cũ cần phục hồi (Tiết 7 & 28)', category: 'ICDL QT9' },
};
