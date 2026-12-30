import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  Users,
  Trophy,
  CheckCircle2,
  AlertCircle,
  Wand2,
  Loader2,
  Link2,
  Copy,
  Check,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { api } from '../services/api.js';
import { DRIVE_FOLDERS, PS_CATEGORIES, LEVELS } from '@shared/constants.js';
import { GEMINI_MODELS } from '@shared/geminiAi.js';
import { renderPhotoshopDocument } from '@shared/canvasRenderer.js';
import { buildExerciseLinks, copyTextToClipboard, isTeacherAiExercise } from '../utils/exerciseLinks.js';

export default function TeacherAiPanel({ exercises = [], onPublished, onDeleted }) {
  const [subTab, setSubTab] = useState('generate');
  const [apiKey, setApiKey] = useState(() => localStorage.getItem('photoedu_gemini_key') || '');
  const [model, setModel] = useState('gemini-4-hydrogen');

  // Generate exercise state
  const [category, setCategory] = useState('poster-typo');
  const [grade, setGrade] = useState(8);
  const [level, setLevel] = useState('kha');
  const [folderId, setFolderId] = useState('06-TYPOGRAPHY-VA-POSTER');
  const [topic, setTopic] = useState('Poster Tuần lễ Đọc sách & Sáng tạo số');
  const [focusSkills, setFocusSkills] = useState('Tạo Shape nền Overlay, chỉnh sáng ảnh nền và đặt Typography nổi bật');
  const [genLoading, setGenLoading] = useState(false);
  const [genResult, setGenResult] = useState(null);
  const [genError, setGenError] = useState('');
  const [pubMsg, setPubMsg] = useState('');
  const [publishedExercise, setPublishedExercise] = useState(null);
  const [copiedKey, setCopiedKey] = useState('');

  // Team selection advisory state
  const [filterGrade, setFilterGrade] = useState('');
  const [targetExam, setTargetExam] = useState('Đội tuyển Thiết kế Đồ họa / Chứng chỉ Photoshop ACP');
  const [anaLoading, setAnaLoading] = useState(false);
  const [anaData, setAnaData] = useState(null);
  const [anaError, setAnaError] = useState('');

  const starterCanvasRef = useRef(null);
  const solutionCanvasRef = useRef(null);

  useEffect(() => {
    localStorage.setItem('photoedu_gemini_key', apiKey);
  }, [apiKey]);

  useEffect(() => {
    if (genResult?.exercise) {
      if (starterCanvasRef.current) renderPhotoshopDocument(starterCanvasRef.current, genResult.exercise.starterState);
      if (solutionCanvasRef.current) renderPhotoshopDocument(solutionCanvasRef.current, genResult.exercise.solutionState);
    }
  }, [genResult]);

  async function handleGenerate(e) {
    e.preventDefault();
    setGenError('');
    setPubMsg('');
    setPublishedExercise(null);
    setGenLoading(true);
    try {
      const res = await api.aiGenerateExercise({
        apiKey,
        model,
        category,
        grade: Number(grade),
        level,
        folderId,
        topic,
        focusSkills,
      });
      setGenResult(res);
    } catch (err) {
      setGenError(err.message);
    } finally {
      setGenLoading(false);
    }
  }

  async function handlePublish() {
    if (!genResult?.exercise) return;
    setPubMsg('');
    setGenError('');
    try {
      const { exercise } = await api.createExercise(genResult.exercise);
      setPublishedExercise(exercise);
      setPubMsg(`Đã xuất bản bài "${exercise.title}" vào Kho Thực hành!`);
      onPublished?.(exercise);
    } catch (err) {
      setGenError(err.message);
    }
  }

  async function handleCopyLink(text, key) {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2200);
    }
  }

  const aiCreatedExercises = useMemo(() => {
    return (exercises || [])
      .filter((ex) => isTeacherAiExercise(ex))
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }, [exercises]);

  async function handleAnalyze() {
    setAnaError('');
    setAnaLoading(true);
    try {
      const res = await api.aiAnalyzeStudents({
        apiKey,
        model,
        grade: filterGrade,
        targetExam,
      });
      setAnaData(res);
    } catch (err) {
      setAnaError(err.message);
    } finally {
      setAnaLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Gemini API Key Bar */}
      <div className="rounded-2xl border border-blue-200 bg-gradient-to-r from-[#001E36] to-[#185ABD] p-5 text-white shadow-sm">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-lg font-bold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-[#FFAB19]" /> Trợ lý AI Gemini cho Giáo viên Photoshop
            </h3>
            <p className="text-xs text-blue-100 mt-1">
              Gọi trực tiếp Gemini API từ trình duyệt để soạn đề + lời giải + máy chấm tự động và tuyển chọn học sinh thi thiết kế đồ họa / ACP.
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 min-w-[340px]">
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Dán Gemini API Key (AIza...) vào đây"
              className="flex-1 rounded-xl border border-blue-300/40 bg-white/10 px-3 py-2 text-xs text-white placeholder:text-blue-200 focus:outline-none focus:bg-white/20"
            />
            <select
              value={model}
              onChange={(e) => setModel(e.target.value)}
              className="rounded-xl border border-blue-300/40 bg-[#001E36] px-3 py-2 text-xs text-white"
            >
              {GEMINI_MODELS.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Sub Tabs */}
      <div className="flex gap-2">
        <button
          onClick={() => setSubTab('generate')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
            subTab === 'generate' ? 'bg-[#185ABD] text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          <Wand2 className="h-4 w-4" /> AI Soạn Bài tập &amp; Rubric Chấm tự động
        </button>
        <button
          onClick={() => setSubTab('select')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold ${
            subTab === 'select' ? 'bg-[#7C3AED] text-white shadow-sm' : 'bg-white border border-slate-200 text-slate-700'
          }`}
        >
          <Users className="h-4 w-4" /> AI Phân tích &amp; Tuyển chọn Đội tuyển Đồ họa / ACP
        </button>
      </div>

      {subTab === 'generate' ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleGenerate} className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
            <h4 className="font-display font-bold text-slate-900">Thông số đề bài Photoshop</h4>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Chủ đề kỹ năng</label>
                <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                  {PS_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Khối lớp</label>
                <select value={grade} onChange={(e) => setGrade(Number(e.target.value))} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                  {[6, 7, 8, 9].map((g) => (
                    <option key={g} value={g}>Khối {g}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Mức độ</label>
                <select value={level} onChange={(e) => setLevel(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                  {LEVELS.map((l) => (
                    <option key={l.id} value={l.id}>{l.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-600 mb-1">Thư mục học liệu</label>
                <select value={folderId} onChange={(e) => setFolderId(e.target.value)} className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm">
                  {DRIVE_FOLDERS.map((f) => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Chủ đề thiết kế</label>
              <input
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                placeholder="VD: Banner Giải Bóng đá Trường THCS..."
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Kỹ năng Photoshop trọng tâm</label>
              <textarea
                rows={3}
                value={focusSkills}
                onChange={(e) => setFocusSkills(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            {genError && (
              <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" /> <span>{genError}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={genLoading}
              className="w-full rounded-xl bg-[#185ABD] py-2.5 text-sm font-bold text-white hover:bg-[#13489B] disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {genLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
              {genLoading ? 'AI đang thiết kế bài tập...' : 'AI Gemini Tạo Đề + Lời giải + Máy chấm'}
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            {!genResult ? (
              <div className="flex h-full min-h-[320px] flex-col items-center justify-center text-center text-slate-400">
                <Wand2 className="h-10 w-10 mb-2 text-slate-300" />
                <p className="text-sm font-semibold text-slate-500">Chưa có bản nháp từ AI</p>
                <p className="text-xs max-w-md mt-1">
                  Nhập Gemini API Key và bấm nút Tạo Đề bên trái. Hệ thống sẽ tự sinh file Starter, file Lời giải, kiểm chứng đạt 10/10 trên Auto-Grader 2 lớp rồi mới cho phép xuất bản.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span className="inline-block rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                      Kiểm chứng Máy chấm: {genResult.verification.solutionScore}/10 điểm ({genResult.verification.solutionPassed ? 'Đạt chuẩn' : 'Cần chỉnh'})
                    </span>
                    <h4 className="font-display text-lg font-bold text-slate-900 mt-1">{genResult.exercise.title}</h4>
                    <p className="text-xs text-slate-600 mt-1">{genResult.exercise.description}</p>
                  </div>
                  <button
                    onClick={handlePublish}
                    className="shrink-0 rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
                  >
                    + Xuất bản vào Kho Bài tập
                  </button>
                </div>

                {pubMsg && (
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-xs space-y-2.5">
                    <div className="flex items-center gap-2 font-bold text-emerald-800">
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" /> {pubMsg}
                    </div>
                    {publishedExercise && (() => {
                      const links = buildExerciseLinks(publishedExercise.id);
                      return (
                        <div className="space-y-2 rounded-xl bg-white border border-emerald-200 p-3">
                          <div className="text-[11px] font-bold text-slate-700 flex items-center gap-1.5">
                            <Link2 className="h-3.5 w-3.5 text-[#185ABD]" />
                            Link giao bài trực tiếp cho học sinh (Mã: <code>{publishedExercise.id}</code>):
                          </div>
                          <div className="flex flex-wrap items-center gap-2">
                            <input
                              readOnly
                              value={links.studioUrl}
                              onClick={(e) => e.target.select()}
                              className="flex-1 min-w-[220px] rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11px] font-mono text-slate-800"
                            />
                            <button
                              type="button"
                              onClick={() => handleCopyLink(links.studioUrl, `pub-studio-${publishedExercise.id}`)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#185ABD] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-[#13489B]"
                            >
                              {copiedKey === `pub-studio-${publishedExercise.id}` ? (
                                <><Check className="h-3.5 w-3.5" /> Đã chép Link</>
                              ) : (
                                <><Copy className="h-3.5 w-3.5" /> Sao chép Link</>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleCopyLink(links.examUrl, `pub-exam-${publishedExercise.id}`)}
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
                            >
                              {copiedKey === `pub-exam-${publishedExercise.id}` ? '✓ Đã chép Link Thi' : 'Link Thi Photoshop thật'}
                            </button>
                            <Link
                              to={links.studioRoute}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                            >
                              <ExternalLink className="h-3.5 w-3.5" /> Mở Studio ngay
                            </Link>
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-xl border border-slate-200 p-2 bg-slate-50">
                    <div className="text-[11px] font-bold text-slate-600 mb-1">Ảnh gốc ban đầu (Starter)</div>
                    <canvas ref={starterCanvasRef} className="w-full rounded-lg border border-slate-200 bg-white" />
                  </div>
                  <div className="rounded-xl border border-slate-200 p-2 bg-slate-50">
                    <div className="text-[11px] font-bold text-emerald-700 mb-1">Ảnh kết quả mẫu (10/10)</div>
                    <canvas ref={solutionCanvasRef} className="w-full rounded-lg border border-slate-200 bg-white" />
                  </div>
                </div>

                <div>
                  <div className="text-xs font-bold text-slate-700 mb-1">Danh sách nhiệm vụ:</div>
                  <ul className="list-disc pl-5 text-xs text-slate-600 space-y-1">
                    {genResult.exercise.tasks.map((t, i) => (
                      <li key={i}>{t}</li>
                    ))}
                  </ul>
                </div>
              </div>
            )}
          </div>

          {/* Saved AI & Teacher-created Exercises Link Manager */}
          <div className="lg:col-span-12 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-display font-bold text-slate-900 flex items-center gap-2">
                  <Link2 className="h-4 w-4 text-[#185ABD]" />
                  Danh sách Bài tập AI &amp; Giáo viên đã xuất bản ({aiCreatedExercises.length})
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Kiểm soát toàn bộ link bài đã tạo từ AI để gửi cho học sinh qua Zalo, Google Classroom hoặc mở kiểm tra trực tiếp.
                </p>
              </div>
            </div>

            {aiCreatedExercises.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
                Chưa có bài tập AI / tùy chỉnh nào được xuất bản. Khi bạn bấm <strong>+ Xuất bản vào Kho Bài tập</strong>, link bài học sẽ tự lưu tại đây.
              </div>
            ) : (
              <div className="space-y-2.5">
                {aiCreatedExercises.map((ex) => {
                  const links = buildExerciseLinks(ex.id);
                  return (
                    <div
                      key={ex.id}
                      className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                          <span className="rounded-md bg-purple-100 text-purple-800 px-2 py-0.5 font-bold">
                            {String(ex.id).startsWith('ex-ai-') ? '🤖 Bài AI Gemini' : '✏️ Bài GV tạo'}
                          </span>
                          <span className="rounded-md bg-white border border-slate-200 px-2 py-0.5 font-semibold text-slate-700">
                            Khối {ex.grade} • {ex.category} • +{ex.xpReward} XP
                          </span>
                          <code className="text-[10px] text-slate-500">ID: {ex.id}</code>
                        </div>
                        <div className="font-bold text-sm text-slate-900 truncate">{ex.title}</div>
                        <input
                          readOnly
                          value={links.studioUrl}
                          onClick={(e) => e.target.select()}
                          className="w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-mono text-slate-700"
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleCopyLink(links.studioUrl, `ai-studio-${ex.id}`)}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#185ABD] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#13489B]"
                        >
                          {copiedKey === `ai-studio-${ex.id}` ? (
                            <><Check className="h-3.5 w-3.5" /> Đã chép Link</>
                          ) : (
                            <><Copy className="h-3.5 w-3.5" /> Copy Link</>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleCopyLink(links.examUrl, `ai-exam-${ex.id}`)}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                        >
                          {copiedKey === `ai-exam-${ex.id}` ? '✓ Đã chép Thi' : 'Link Thi'}
                        </button>
                        <Link
                          to={links.studioRoute}
                          className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Mở bài
                        </Link>
                        <button
                          type="button"
                          onClick={async () => {
                            if (window.confirm(`Xóa bài "${ex.title}" khỏi hệ thống?`)) {
                              await api.deleteExercise(ex.id);
                              await onDeleted?.();
                            }
                          }}
                          title="Xóa bài tập"
                          className="rounded-lg border border-red-200 bg-white p-1.5 text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 shadow-sm">
          <div className="flex flex-wrap items-end gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-600 mb-1">Lọc Khối lớp</label>
              <select value={filterGrade} onChange={(e) => setFilterGrade(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
                <option value="">Tất cả khối (6–9)</option>
                {[6, 7, 8, 9].map((g) => (
                  <option key={g} value={g}>Khối {g}</option>
                ))}
              </select>
            </div>
            <div className="flex-1 min-w-[240px]">
              <label className="block text-xs font-semibold text-slate-600 mb-1">Mục tiêu bồi dưỡng / Thi</label>
              <input
                value={targetExam}
                onChange={(e) => setTargetExam(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <button
              onClick={handleAnalyze}
              disabled={anaLoading}
              className="rounded-xl bg-[#7C3AED] px-5 py-2 text-sm font-bold text-white hover:bg-purple-700 disabled:opacity-60 flex items-center gap-2"
            >
              {anaLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Trophy className="h-4 w-4" />}
              {anaLoading ? 'AI đang phân tích...' : 'Phân tích & Đề xuất Đội tuyển'}
            </button>
          </div>

          {anaError && (
            <div className="flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-700">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" /> {anaError}
            </div>
          )}

          {anaData && (
            <div className="space-y-4">
              <div className="rounded-xl bg-purple-50 border border-purple-200 p-4 text-sm text-slate-800">
                <div className="font-bold text-purple-900 mb-1">Nhận xét tổng quan từ Cố vấn AI:</div>
                <p>{anaData.analysis?.summaryOverview}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4">
                  <h5 className="font-bold text-emerald-800 text-sm mb-2">Đội tuyển Chính thức đề xuất</h5>
                  <div className="space-y-2">
                    {(anaData.analysis?.officialTeam || []).map((m, i) => (
                      <div key={i} className="rounded-lg bg-white p-3 border border-emerald-100 text-xs">
                        <div className="font-bold text-slate-900">{m.fullName} (@{m.username})</div>
                        <div className="text-emerald-700 mt-0.5">{m.reason}</div>
                        <div className="text-slate-500 mt-0.5">Điểm mạnh: {m.strengths}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-4">
                  <h5 className="font-bold text-blue-900 text-sm mb-2">Nhóm Dự bị &amp; Gợi ý bồi dưỡng</h5>
                  <div className="space-y-2 mb-3">
                    {(anaData.analysis?.reserveTeam || []).map((m, i) => (
                      <div key={i} className="rounded-lg bg-white p-3 border border-blue-100 text-xs">
                        <div className="font-bold text-slate-900">{m.fullName} (@{m.username})</div>
                        <div className="text-slate-600 mt-0.5">{m.reason}</div>
                        {m.potential && <div className="text-blue-700 mt-0.5">Tiềm năng: {m.potential}</div>}
                      </div>
                    ))}
                  </div>
                  <div className="text-xs font-bold text-slate-700 mb-1">Chủ đề bài tập AI đề xuất giao thêm:</div>
                  <ul className="list-disc pl-4 text-xs text-slate-600 space-y-1">
                    {(anaData.analysis?.recommendedExercisesToAssign || []).map((p, i) => (
                      <li key={i}>
                        <strong>{p.topic}</strong> ({p.category} • {p.level}): {p.why}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
