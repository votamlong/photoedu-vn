import React from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Brush,
  FolderOpen,
  Award,
  Layers,
  Sliders,
  Type,
  Compass,
  CheckCircle2,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { PS_CATEGORIES, DRIVE_FOLDERS, GRADES } from '@shared/constants.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function HomePage() {
  const { user } = useAuth();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 space-y-10">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#001E36] via-[#0B2D52] to-[#185ABD] p-8 md:p-10 text-white shadow-xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-[#31A8FF]/40 px-3.5 py-1 text-xs font-semibold text-[#7DD3FC]">
              <Sparkles className="h-3.5 w-3.5 text-[#FFAB19]" />
              Dành cho học sinh Tin học THCS (Lớp 6–9) &amp; Ôn thi IC3, Adobe Photoshop ACP
            </div>
            <h1 className="font-display text-3xl md:text-5xl font-bold leading-tight">
              Làm chủ <span className="text-[#31A8FF]">Adobe Photoshop</span> từ A–Z với Studio Chấm bài Tự động
            </h1>
            <p className="text-sm md:text-base text-blue-100 leading-relaxed max-w-2xl">
              Bám sát trọn vẹn <strong>35 Tiết Phân phối chương trình ICDL Digital Student Lớp 9 (Image Editing)</strong> &amp; học liệu Photoshop CS6: học lý thuyết từng tiết, thực hành bài số 2–7 &amp; kiểm tra cuối môn ngay trên Web Studio hoặc mở trực tiếp Adobe Photoshop thật có chấm điểm 2 lớp!
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <Link
                to="/thuc-hanh"
                className="flex items-center gap-2 rounded-2xl bg-[#31A8FF] px-6 py-3 text-sm font-bold text-[#001E36] shadow-md hover:bg-[#60BDFC] transition"
              >
                <Brush className="h-4 w-4" /> Vào Sân chơi Photoshop Ngay <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                to="/ly-thuyet"
                className="flex items-center gap-2 rounded-2xl bg-white/10 border border-white/25 px-6 py-3 text-sm font-bold text-white hover:bg-white/20 transition"
              >
                <BookOpen className="h-4 w-4" /> Học Lý thuyết A–Z
              </Link>
              {!user && (
                <Link
                  to="/dang-nhap"
                  className="flex items-center gap-2 rounded-2xl bg-[#FFAB19] px-5 py-3 text-sm font-bold text-slate-900 hover:bg-amber-400 transition"
                >
                  Đăng nhập / Tạo tài khoản
                </Link>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            {[
              { title: '35 Tiết Lý thuyết', sub: 'Chuẩn PPCT ICDL Image Editing', icon: BookOpen, color: 'text-[#31A8FF]' },
              { title: '19 Dự án Thực hành', sub: 'Đủ Bài TH 2–7 & Kiểm tra Tiết 35', icon: Layers, color: 'text-[#FFAB19]' },
              { title: 'Gọi Photoshop Thật', sub: 'Mở CS6/CC + Thanh đề Skillsbox', icon: Brush, color: 'text-emerald-300' },
              { title: 'AI Gemini Cho GV', sub: 'Soạn đề & Tuyển đội tuyển ACP', icon: Award, color: 'text-purple-300' },
            ].map((card, i) => {
              const Icon = card.icon;
              return (
                <div key={i} className="rounded-2xl border border-white/15 bg-white/10 backdrop-blur p-4 space-y-2">
                  <Icon className={`h-6 w-6 ${card.color}`} />
                  <div className="font-display font-bold text-base">{card.title}</div>
                  <div className="text-xs text-blue-100">{card.sub}</div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* 4 Skill Pillars */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">4 Nhóm Kỹ năng Photoshop Cốt lõi</h2>
            <p className="text-sm text-slate-500">Bám sát chương trình Tin học THCS &amp; chuẩn chứng chỉ thiết kế đồ họa quốc tế</p>
          </div>
          <Link to="/thuc-hanh" className="text-sm font-semibold text-[#185ABD] hover:underline flex items-center gap-1">
            Xem tất cả bài tập <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PS_CATEGORIES.map((cat, idx) => {
            const icons = [Compass, Layers, Sliders, Type];
            const Icon = icons[idx] || Brush;
            return (
              <Link
                key={cat.id}
                to={`/thuc-hanh?category=${cat.id}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md hover:border-slate-300 transition"
              >
                <div
                  className="flex h-11 w-11 items-center justify-center rounded-xl text-white mb-3"
                  style={{ backgroundColor: cat.color }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="font-display text-base font-bold text-slate-900 group-hover:text-[#185ABD]">{cat.label}</h3>
                <p className="text-xs text-slate-500 mt-1">
                  {idx === 0 && 'Giao diện, kích thước Canvas, Crop cắt cúp và vùng chọn cơ bản.'}
                  {idx === 1 && 'Quản lý Layer Z-order, Opacity, Blend Mode và Layer Mask không phá hủy ảnh.'}
                  {idx === 2 && 'Cân bằng ánh sáng, chỉnh màu, hiệu ứng Blur hậu cảnh & tô cọ sáng Brush.'}
                  {idx === 3 && 'Thiết kế Poster truyền thông, Banner trường học & Typography chuẩn ACP.'}
                </p>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Grade 6-9 Path */}
      <section className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm space-y-5">
        <h2 className="font-display text-2xl font-bold text-slate-900">Lộ trình Học tập Theo Khối lớp (6 – 9)</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {GRADES.map((g) => (
            <div key={g} className="rounded-2xl border border-slate-200 bg-[#F6F8FB] p-4 flex flex-col justify-between">
              <div>
                <div className="inline-block rounded-xl bg-[#001E36] px-3 py-1 text-xs font-bold text-[#31A8FF] mb-2">
                  Tin học Lớp {g}
                </div>
                <h3 className="font-display text-base font-bold text-slate-900">
                  {g === 6 && 'Khởi đầu & Cắt ghép cơ bản'}
                  {g === 7 && 'Layer Mask & Ánh sáng'}
                  {g === 8 && 'Chỉnh màu & Truyền thông'}
                  {g === 9 && 'Dự án Tổng hợp & Ôn thi ACP'}
                </h3>
                <ul className="mt-2 space-y-1 text-xs text-slate-600">
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> 3 bài Lý thuyết &amp; Trắc nghiệm
                  </li>
                  <li className="flex items-center gap-1.5">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#16A34A]" /> Bài thực hành Studio chấm tự động
                  </li>
                </ul>
              </div>
              <div className="mt-4 flex gap-2">
                <Link
                  to={`/ly-thuyet?grade=${g}`}
                  className="flex-1 rounded-xl border border-slate-300 bg-white py-2 text-center text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Lý thuyết K{g}
                </Link>
                <Link
                  to={`/thuc-hanh?grade=${g}`}
                  className="flex-1 rounded-xl bg-[#185ABD] py-2 text-center text-xs font-semibold text-white hover:bg-[#13489B]"
                >
                  Thực hành K{g}
                </Link>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 8 Drive Folders Preview */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">8 Thư mục Học liệu Đồng bộ Google Drive</h2>
            <p className="text-sm text-slate-500">Tự động quét PDF hướng dẫn, ảnh mẫu &amp; tệp thực hành `.pedu.json`</p>
          </div>
          <Link to="/hoc-lieu" className="text-sm font-semibold text-[#185ABD] hover:underline flex items-center gap-1">
            Mở Kho học liệu <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {DRIVE_FOLDERS.map((f) => (
            <Link
              key={f.id}
              to="/hoc-lieu"
              className="rounded-2xl border border-slate-200 bg-white p-4 hover:border-[#31A8FF] transition shadow-sm"
            >
              <div className="flex items-center justify-between mb-1.5">
                <span className="rounded-lg px-2 py-0.5 text-[11px] font-bold text-white" style={{ backgroundColor: f.color }}>
                  0{f.order}
                </span>
                <span className="text-[11px] text-slate-400">Khối {f.grades.join(', ')}</span>
              </div>
              <div className="text-xs font-mono font-bold text-slate-700 truncate">{f.name}</div>
              <div className="text-sm font-bold text-slate-900 mt-1">{f.title}</div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
