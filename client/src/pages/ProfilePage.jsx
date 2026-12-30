import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Award, Trophy, CheckCircle2, XCircle, Clock, BookOpen, Brush } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { BADGE_CATALOG, PS_CATEGORIES } from '@shared/constants.js';
import { LESSONS } from '@shared/lessonsData.js';

export default function ProfilePage() {
  const { user } = useAuth();
  const [submissions, setSubmissions] = useState([]);

  useEffect(() => {
    if (user) {
      api.getMySubmissions().then((res) => setSubmissions(res.submissions || [])).catch(() => {});
    }
  }, [user]);

  if (!user) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center space-y-4">
        <h1 className="font-display text-2xl font-bold text-slate-900">Hồ sơ học tập &amp; Huy hiệu Photoshop</h1>
        <p className="text-sm text-slate-600">Hãy đăng nhập để theo dõi điểm XP, cấp bậc và lịch sử chấm bài tự động của bạn.</p>
        <Link to="/dang-nhap" className="inline-block rounded-xl bg-[#185ABD] px-6 py-2.5 text-sm font-bold text-white">
          Đăng nhập ngay
        </Link>
      </div>
    );
  }

  const earnedMap = new Map((user.badges || []).map((b) => [b.badge_id, b.earned_at]));

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      {/* Header card */}
      <div className="rounded-3xl bg-gradient-to-r from-[#001E36] to-[#185ABD] p-6 md:p-8 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="text-xs font-semibold text-[#31A8FF]">
            {user.role === 'teacher' ? 'Tài khoản Giáo viên' : `Học sinh Khối ${user.grade} • Lớp ${user.className}`}
          </div>
          <h1 className="font-display text-2xl md:text-3xl font-bold">{user.fullName}</h1>
          <div className="text-xs text-blue-100">@{user.username}</div>
        </div>
        <div className="flex flex-wrap gap-3">
          <div className="rounded-2xl bg-white/10 border border-white/20 px-4 py-3 text-center">
            <div className="text-xs text-blue-100">Tổng điểm XP</div>
            <div className="font-display text-2xl font-bold text-[#FFAB19]">{user.xp} XP</div>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/20 px-4 py-3 text-center">
            <div className="text-xs text-blue-100">Cấp bậc hiện tại</div>
            <div className="font-display text-lg font-bold text-[#31A8FF]">
              Lv.{user.levelInfo?.level} • {user.levelInfo?.title}
            </div>
          </div>
          <div className="rounded-2xl bg-white/10 border border-white/20 px-4 py-3 text-center">
            <div className="text-xs text-blue-100">Bài lý thuyết</div>
            <div className="font-display text-2xl font-bold">{user.completedLessons?.length || 0}/{LESSONS.length}</div>
          </div>
        </div>
      </div>

      {/* Badges */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
          <Award className="h-5 w-5 text-[#FFAB19]" /> Bộ sưu tập Huy hiệu Photoshop
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Object.values(BADGE_CATALOG).map((b) => {
            const unlocked = earnedMap.has(b.id);
            return (
              <div
                key={b.id}
                className={`rounded-2xl border p-4 flex items-start gap-3 ${
                  unlocked ? 'border-amber-300 bg-amber-50/70' : 'border-slate-200 bg-slate-50 opacity-60'
                }`}
              >
                <div
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white font-bold"
                  style={{ backgroundColor: unlocked ? b.color : '#94A3B8' }}
                >
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <div className="font-bold text-sm text-slate-900">{b.name}</div>
                  <div className="text-xs text-slate-600 mt-0.5">{b.description}</div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Submissions history */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
          <Brush className="h-5 w-5 text-[#185ABD]" /> Lịch sử Nộp bài &amp; Tự động chấm điểm
        </h2>
        {submissions.length === 0 ? (
          <div className="text-center py-8 text-sm text-slate-500 space-y-2">
            <p>Chưa có bài nộp thực hành nào.</p>
            <Link to="/thuc-hanh" className="inline-flex items-center gap-1 text-[#185ABD] font-bold hover:underline">
              <BookOpen className="h-4 w-4" /> Bắt đầu làm bài thực hành đầu tiên
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-3">Bài tập Photoshop</th>
                  <th className="p-3">Nhóm kỹ năng</th>
                  <th className="p-3">Hình thức</th>
                  <th className="p-3">Lớp 1 (30%)</th>
                  <th className="p-3">Lớp 2 (70%)</th>
                  <th className="p-3">Tổng điểm</th>
                  <th className="p-3">Trạng thái</th>
                  <th className="p-3">Thời gian</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {submissions.map((s) => {
                  const cat = PS_CATEGORIES.find((c) => c.id === s.category);
                  return (
                    <tr key={s.id} className="hover:bg-slate-50">
                      <td className="p-3 font-semibold text-slate-900">
                        <Link to={`/studio/${s.exercise_id}`} className="hover:text-[#185ABD]">
                          {s.exercise_title || s.exercise_id}
                        </Link>
                      </td>
                      <td className="p-3">{cat?.label || s.category}</td>
                      <td className="p-3">{s.mode === 'upload' ? `Upload (${s.file_name || '.pedu.json'})` : 'Web Studio'}</td>
                      <td className="p-3">{s.layer1_score}/3</td>
                      <td className="p-3">{s.layer2_score}/7</td>
                      <td className="p-3 font-bold text-slate-900">{s.score}/10</td>
                      <td className="p-3">
                        {s.passed ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 font-bold text-emerald-700">
                            <CheckCircle2 className="h-3 w-3" /> Đạt
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-red-100 px-2 py-0.5 font-bold text-red-700">
                            <XCircle className="h-3 w-3" /> Chưa đạt
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-slate-500 flex items-center gap-1">
                        <Clock className="h-3 w-3" /> {new Date(s.created_at).toLocaleString('vi-VN')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
