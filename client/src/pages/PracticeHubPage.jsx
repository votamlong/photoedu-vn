import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Brush, Clock, Trophy, Download, Play, Filter } from 'lucide-react';
import { api } from '../services/api.js';
import { GRADES, LEVELS, PS_CATEGORIES } from '@shared/constants.js';
import { isTeacherAiExercise } from '../utils/exerciseLinks.js';

export default function PracticeHubPage() {
  const [searchParams] = useSearchParams();
  const [exercises, setExercises] = useState([]);
  const [grade, setGrade] = useState(searchParams.get('grade') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [level, setLevel] = useState('');
  const [ppctOnly, setPpctOnly] = useState(false);
  const [aiOnly, setAiOnly] = useState(false);

  useEffect(() => {
    api.getExercises({ grade, category, level }).then((res) => {
      let list = [...(res.exercises || [])];
      if (ppctOnly) list = list.filter((e) => Boolean(e.tiet));
      if (aiOnly) list = list.filter((e) => isTeacherAiExercise(e));
      list.sort((a, b) => {
        const aAi = isTeacherAiExercise(a) ? 1 : 0;
        const bAi = isTeacherAiExercise(b) ? 1 : 0;
        if (aAi !== bAi) return bAi - aAi;
        return 0;
      });
      setExercises(list);
    });
  }, [grade, category, level, ppctOnly, aiOnly]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="rounded-3xl bg-gradient-to-r from-[#001E36] to-[#185ABD] p-6 md:p-8 text-white shadow-md">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl md:text-3xl font-bold flex items-center gap-2">
              <Brush className="h-7 w-7 text-[#31A8FF]" /> Kho Bài tập Thực hành Photoshop (Tự động chấm điểm)
            </h1>
            <p className="text-sm text-blue-100 mt-1">
              Làm bài trực tiếp trên PhotoEdu Studio hoặc tải về tệp `.pedu.json` để nộp và chấm bài 2 lớp theo thang điểm 10.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 text-slate-900">
            <Filter className="h-4 w-4 text-[#31A8FF] hidden sm:block" />
            <select value={grade} onChange={(e) => setGrade(e.target.value)} className="rounded-xl bg-white px-3 py-2 text-sm font-medium">
              <option value="">Tất cả khối</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>Khối {g}</option>
              ))}
            </select>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl bg-white px-3 py-2 text-sm font-medium">
              <option value="">Tất cả kỹ năng</option>
              {PS_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>{c.label}</option>
              ))}
            </select>
            <select value={level} onChange={(e) => setLevel(e.target.value)} className="rounded-xl bg-white px-3 py-2 text-sm font-medium">
              <option value="">Tất cả cấp độ</option>
              {LEVELS.map((l) => (
                <option key={l.id} value={l.id}>{l.label}</option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setPpctOnly((v) => !v)}
              className={`rounded-xl px-3 py-2 text-sm font-bold transition ${
                ppctOnly ? 'bg-[#FFAB19] text-slate-900' : 'bg-white/15 text-white border border-white/25 hover:bg-white/25'
              }`}
            >
              {ppctOnly ? '✓ Đang lọc PPCT ICDL 9' : 'Chỉ Bài TH PPCT ICDL 9'}
            </button>
            <button
              type="button"
              onClick={() => setAiOnly((v) => !v)}
              className={`rounded-xl px-3 py-2 text-sm font-bold transition ${
                aiOnly ? 'bg-purple-500 text-white' : 'bg-white/15 text-white border border-white/25 hover:bg-white/25'
              }`}
            >
              {aiOnly ? '✓ Đang lọc Bài GV / AI' : '🤖 Bài GV / AI giao'}
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {exercises.map((ex) => {
          const catObj = PS_CATEGORIES.find((c) => c.id === ex.category);
          const lvlObj = LEVELS.find((l) => l.id === ex.level);
          return (
            <div
              key={ex.id}
              className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition"
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <span
                    className="rounded-lg px-2.5 py-0.5 text-[11px] font-bold text-white"
                    style={{ backgroundColor: catObj?.color || '#185ABD' }}
                  >
                    {catObj?.label}
                  </span>
                  <div className="flex items-center gap-1.5 text-[11px] font-bold">
                    {isTeacherAiExercise(ex) && (
                      <span className="rounded-md bg-purple-100 px-2 py-0.5 text-purple-800">🤖 GV / AI giao</span>
                    )}
                    {ex.ppctLabel && (
                      <span className="rounded-md bg-[#001E36] px-2 py-0.5 text-[#31A8FF]">{ex.ppctLabel}</span>
                    )}
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-700">Lớp {ex.grade}</span>
                    <span
                      className="rounded-md px-2 py-0.5 text-white"
                      style={{ backgroundColor: lvlObj?.badgeColor || '#185ABD' }}
                    >
                      {lvlObj?.label}
                    </span>
                  </div>
                </div>

                <h3 className="font-display text-lg font-bold text-slate-900">{ex.title}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{ex.description}</p>

                <div className="mt-3 flex items-center gap-4 text-xs text-slate-500">
                  <span className="flex items-center gap-1 font-semibold text-amber-600">
                    <Trophy className="h-3.5 w-3.5 text-[#FFAB19]" /> +{ex.xpReward} XP
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> {ex.durationMinutes} phút
                  </span>
                  <span>{ex.tasks?.length || 0} yêu cầu</span>
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center gap-2">
                <Link
                  to={`/studio/${ex.id}`}
                  className="flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[#185ABD] py-2.5 px-3 text-xs font-bold text-white hover:bg-[#13489B]"
                >
                  <Play className="h-3.5 w-3.5" /> Web Studio
                </Link>
                <Link
                  to={`/studio/${ex.id}?desktop=1&exam=1`}
                  className="flex items-center justify-center gap-1 rounded-xl bg-[#001E36] py-2.5 px-3 text-xs font-bold text-[#31A8FF] hover:bg-slate-900"
                >
                  Thi ICDL/ACP (Photoshop thật)
                </Link>
                <button
                  type="button"
                  onClick={() => api.downloadPsdStarter(ex, 'starter')}
                  title="Tải tệp đề gốc Adobe Photoshop (.psd)"
                  className="rounded-xl border border-slate-300 px-3 py-2.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <Download className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
