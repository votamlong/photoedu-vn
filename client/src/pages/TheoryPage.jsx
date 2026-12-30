import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  Keyboard,
  ArrowRight,
  Sparkles,
  HelpCircle,
  Trophy,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { GRADES, LEVELS, PS_CATEGORIES, ICDL_CHAPTERS } from '@shared/constants.js';

export default function TheoryPage() {
  const [searchParams] = useSearchParams();
  const { user, setUser } = useAuth();
  const [lessons, setLessons] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [grade, setGrade] = useState(searchParams.get('grade') || '');
  const [chapterId, setChapterId] = useState(searchParams.get('chapter') || '');
  const [category, setCategory] = useState(searchParams.get('category') || '');
  const [level, setLevel] = useState('');

  const [answers, setAnswers] = useState({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [completeMsg, setCompleteMsg] = useState('');

  useEffect(() => {
    api.getLessons({ grade, category, level, chapterId }).then((res) => {
      setLessons(res.lessons || []);
      if (res.lessons?.length && !res.lessons.some((l) => l.id === selectedId)) {
        setSelectedId(res.lessons[0].id);
        setAnswers({});
        setQuizSubmitted(false);
        setCompleteMsg('');
      }
    });
  }, [grade, category, level, chapterId]);

  const activeLesson = lessons.find((l) => l.id === selectedId) || lessons[0] || null;
  const completedIds = new Set((user?.completedLessons || []).map((l) => l.lesson_id));

  async function handleCompleteLesson() {
    if (!activeLesson) return;
    setQuizSubmitted(true);
    const total = activeLesson.quiz?.length || 0;
    const score = (activeLesson.quiz || []).filter((q, idx) => answers[idx] === q.answerIndex).length;
    if (!user) {
      setCompleteMsg(`Bạn trả lời đúng ${score}/${total} câu! Đăng nhập để lưu tiến độ & nhận +30 XP nhé.`);
      return;
    }
    try {
      const res = await api.completeLesson(activeLesson.id, { quizScore: score, quizTotal: total });
      if (res.user) setUser(res.user);
      setCompleteMsg(
        res.xpEarned > 0
          ? `Hoàn thành bài học (+${res.xpEarned} XP)! Điểm trắc nghiệm: ${score}/${total}.`
          : `Đã cập nhật điểm trắc nghiệm: ${score}/${total}.`
      );
    } catch (e) {
      setCompleteMsg(e.message);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-[#185ABD]" /> Học Lý thuyết Photoshop A–Z (Đủ 35 Tiết PPCT ICDL)
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Theo Phân phối chương trình ICDL Digital Student Lớp 9 (Image Editing): 5 Phần • 35 Tiết • Hướng dẫn Photoshop CS6 từng bước &amp; Trắc nghiệm
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <select value={chapterId} onChange={(e) => setChapterId(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm max-w-[240px]">
            <option value="">Tất cả 5 Phần PPCT (35 Tiết)</option>
            {ICDL_CHAPTERS.map((ch) => (
              <option key={ch.id} value={ch.id}>{ch.title}</option>
            ))}
          </select>
          <select value={grade} onChange={(e) => setGrade(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
            <option value="">Tất cả khối</option>
            {GRADES.map((g) => (
              <option key={g} value={g}>Khối {g}</option>
            ))}
          </select>
          <select value={category} onChange={(e) => setCategory(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
            <option value="">Tất cả kỹ năng</option>
            {PS_CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
          <select value={level} onChange={(e) => setLevel(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
            <option value="">Tất cả cấp độ</option>
            {LEVELS.map((l) => (
              <option key={l.id} value={l.id}>{l.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Sidebar Lesson List */}
        <div className="lg:col-span-4 space-y-2.5 max-h-[820px] overflow-y-auto pr-1">
          {lessons.map((l, idx) => {
            const isSel = activeLesson?.id === l.id;
            const isDone = completedIds.has(l.id);
            const catObj = PS_CATEGORIES.find((c) => c.id === l.category);
            return (
              <button
                key={l.id}
                onClick={() => {
                  setSelectedId(l.id);
                  setAnswers({});
                  setQuizSubmitted(false);
                  setCompleteMsg('');
                }}
                className={`w-full text-left rounded-2xl border p-3.5 transition ${
                  isSel ? 'border-[#185ABD] bg-blue-50/70 shadow-sm' : 'border-slate-200 bg-white hover:bg-slate-50'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span
                    className="rounded-lg px-2 py-0.5 text-[11px] font-bold text-white"
                    style={{ backgroundColor: catObj?.color || '#185ABD' }}
                  >
                    {l.tiet ? `Tiết ${l.tiet}` : `Bài ${idx + 1}`} • {catObj?.label}
                  </span>
                  {isDone && (
                    <span className="flex items-center gap-1 text-[11px] font-bold text-[#16A34A]">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Đã học
                    </span>
                  )}
                </div>
                <div className="font-display font-bold text-sm text-slate-900">{l.title}</div>
                <div className="text-xs text-slate-500 mt-1 line-clamp-2">{l.summary}</div>
              </button>
            );
          })}
        </div>

        {/* Right Lesson Detail */}
        <div className="lg:col-span-8">
          {activeLesson ? (
            <div className="rounded-3xl border border-slate-200 bg-white p-6 md:p-8 shadow-sm space-y-6">
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-2">
                  <span className="rounded-full bg-[#001E36] px-3 py-1 text-xs font-bold text-[#31A8FF]">
                    Khối {activeLesson.grade}
                  </span>
                  <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                    {activeLesson.folderId}
                  </span>
                </div>
                <h2 className="font-display text-2xl font-bold text-slate-900">{activeLesson.title}</h2>
                <p className="text-sm text-slate-600 mt-1">{activeLesson.summary}</p>
              </div>

              {/* Objectives */}
              <div className="rounded-2xl bg-blue-50/60 border border-blue-100 p-4">
                <h3 className="font-display text-sm font-bold text-[#185ABD] mb-2 flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4" /> Mục tiêu bài học
                </h3>
                <ul className="space-y-1.5 text-sm text-slate-700">
                  {(activeLesson.objectives || []).map((obj, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{obj}</span>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Ribbon / Tools Visual & Shortcuts */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-2xl border border-slate-200 p-4 space-y-2">
                  <h3 className="font-display text-sm font-bold text-slate-900">Công cụ &amp; Bảng lệnh trọng tâm</h3>
                  <div className="flex flex-wrap gap-1.5">
                    {(activeLesson.ribbonHighlights || []).map((r, i) => (
                      <span key={i} className="rounded-lg bg-[#001E36] px-2.5 py-1 text-xs font-semibold text-[#31A8FF]">
                        {r}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="rounded-2xl border border-slate-200 p-4 space-y-2">
                  <h3 className="font-display text-sm font-bold text-slate-900 flex items-center gap-1.5">
                    <Keyboard className="h-4 w-4 text-[#7C3AED]" /> Phím tắt cần nhớ
                  </h3>
                  <div className="space-y-1.5">
                    {(activeLesson.shortcuts || []).map((s, i) => (
                      <div key={i} className="flex items-center justify-between text-xs border-b border-slate-100 pb-1 last:border-0">
                        <kbd className="rounded bg-slate-100 border border-slate-300 px-2 py-0.5 font-mono font-bold text-slate-800">
                          {s.keys}
                        </kbd>
                        <span className="text-slate-600 text-right">{s.action}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Step by step */}
              <div className="space-y-2.5">
                <h3 className="font-display text-base font-bold text-slate-900">Hướng dẫn Thực hành Từng bước</h3>
                <ol className="space-y-2">
                  {(activeLesson.steps || []).map((step, i) => (
                    <li key={i} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-[#F6F8FB] p-3 text-sm">
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#185ABD] text-xs font-bold text-white">
                        {i + 1}
                      </span>
                      <span className="text-slate-700">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Mini Quiz */}
              <div className="rounded-2xl border border-purple-200 bg-purple-50/40 p-5 space-y-4">
                <h3 className="font-display text-base font-bold text-purple-900 flex items-center gap-2">
                  <HelpCircle className="h-5 w-5 text-[#7C3AED]" /> Trắc nghiệm nhanh cuối bài
                </h3>
                {(activeLesson.quiz || []).map((q, qIdx) => (
                  <div key={qIdx} className="space-y-2 rounded-xl bg-white p-4 border border-purple-100">
                    <div className="text-sm font-bold text-slate-800">
                      Câu {qIdx + 1}: {q.question}
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, oIdx) => {
                        const chosen = answers[qIdx] === oIdx;
                        const isCorrect = oIdx === q.answerIndex;
                        let cls = 'border-slate-200 bg-slate-50 text-slate-700';
                        if (quizSubmitted) {
                          if (isCorrect) cls = 'border-emerald-500 bg-emerald-50 text-emerald-800 font-semibold';
                          else if (chosen) cls = 'border-red-400 bg-red-50 text-red-700';
                        } else if (chosen) {
                          cls = 'border-[#185ABD] bg-blue-50 text-[#185ABD] font-semibold';
                        }
                        return (
                          <button
                            key={oIdx}
                            type="button"
                            onClick={() => setAnswers((prev) => ({ ...prev, [qIdx]: oIdx }))}
                            className={`rounded-xl border px-3 py-2 text-left text-xs transition ${cls}`}
                          >
                            {opt}
                          </button>
                        );
                      })}
                    </div>
                    {quizSubmitted && (
                      <div className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2">
                        <strong>Giải thích:</strong> {q.explanation}
                      </div>
                    )}
                  </div>
                ))}

                {completeMsg && (
                  <div className="rounded-xl bg-emerald-100 px-4 py-2.5 text-sm font-semibold text-emerald-800 flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-[#FFAB19]" /> {completeMsg}
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                  <button
                    type="button"
                    onClick={handleCompleteLesson}
                    className="rounded-xl bg-[#16A34A] px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    Chấm trắc nghiệm &amp; Hoàn thành (+30 XP)
                  </button>
                  {activeLesson.practiceExerciseId && (
                    <Link
                      to={`/studio/${activeLesson.practiceExerciseId}`}
                      className="flex items-center gap-2 rounded-xl bg-[#185ABD] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#13489B]"
                    >
                      Chuyển sang Thực hành Photoshop <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">
              Không tìm thấy bài học phù hợp bộ lọc.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
