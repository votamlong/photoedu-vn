import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Sparkles,
  RotateCcw,
  Lightbulb,
  Send,
  Play,
  Upload,
  Trophy,
  Download,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { PS_CATEGORIES } from '@shared/constants.js';
import PhotoshopStudio from '../components/PhotoshopStudio.jsx';

export default function StudioWorkspacePage() {
  const { exerciseId } = useParams();
  const { user, setUser } = useAuth();
  const uploadRef = useRef(null);

  const [exercise, setExercise] = useState(null);
  const [docState, setDocState] = useState(null);
  const [showHints, setShowHints] = useState(false);
  const [checkedTasks, setCheckedTasks] = useState({});
  const [report, setReport] = useState(null);
  const [xpEarned, setXpEarned] = useState(0);
  const [grading, setGrading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setReport(null);
    setXpEarned(0);
    setErrorMsg('');
    setCheckedTasks({});
    api.getExercises().then((res) => {
      const found = (res.exercises || []).find((e) => e.id === exerciseId);
      if (found) {
        setExercise(found);
        setDocState(JSON.parse(JSON.stringify(found.starterState)));
      }
    });
  }, [exerciseId]);

  async function runGrade(dryRun = false) {
    if (!exercise || !docState) return;
    setGrading(true);
    setErrorMsg('');
    try {
      const res = await api.gradeStudio(exercise.id, { state: docState, dryRun, mode: 'studio' });
      setReport(res.report);
      setXpEarned(res.xpEarned || 0);
      if (res.user) setUser(res.user);
    } catch (e) {
      setErrorMsg(e.message);
    } finally {
      setGrading(false);
    }
  }

  async function handleUploadFile(e) {
    const file = e.target.files?.[0];
    if (!file || !exercise) return;
    setGrading(true);
    setErrorMsg('');
    try {
      const res = await api.gradeUpload(exercise.id, file);
      setReport(res.report);
      if (res.parsedState) setDocState(res.parsedState);
      setXpEarned(res.xpEarned || 0);
      if (res.user) setUser(res.user);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setGrading(false);
      e.target.value = '';
    }
  }

  if (!exercise || !docState) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12 text-center text-slate-500">
        Đang tải không gian thực hành Photoshop Studio...
      </div>
    );
  }

  const catObj = PS_CATEGORIES.find((c) => c.id === exercise.category);
  const doneTaskCount = Object.values(checkedTasks).filter(Boolean).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 space-y-4">
      {/* Top Assignment & Grading Bar (Skillsbox / ACP style top panel) */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/thuc-hanh"
              className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2 text-xs">
                <span
                  className="rounded-md px-2 py-0.5 font-bold text-white"
                  style={{ backgroundColor: catObj?.color || '#185ABD' }}
                >
                  {catObj?.label} • Lớp {exercise.grade}
                </span>
                <span className="font-bold text-amber-600 flex items-center gap-1">
                  <Trophy className="h-3.5 w-3.5 text-[#FFAB19]" /> +{exercise.xpReward} XP
                </span>
                <span className="text-slate-500">
                  Tiến độ tự đánh dấu: <strong>{doneTaskCount}/{exercise.tasks.length}</strong>
                </span>
              </div>
              <h1 className="font-display text-lg md:text-xl font-bold text-slate-900 mt-0.5">
                {exercise.title}
              </h1>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHints((v) => !v)}
              className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 flex items-center gap-1"
            >
              <Lightbulb className="h-3.5 w-3.5" /> Gợi ý ({exercise.hints.length})
            </button>
            <button
              type="button"
              onClick={() => {
                setDocState(JSON.parse(JSON.stringify(exercise.solutionState)));
                setReport(null);
              }}
              className="rounded-xl border border-purple-300 bg-purple-50 px-3 py-2 text-xs font-bold text-purple-800 hover:bg-purple-100 flex items-center gap-1"
            >
              <Sparkles className="h-3.5 w-3.5" /> Nạp bài mẫu 10/10
            </button>
            <button
              type="button"
              onClick={() => {
                setDocState(JSON.parse(JSON.stringify(exercise.starterState)));
                setReport(null);
              }}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Làm lại
            </button>
            <button
              type="button"
              onClick={() => uploadRef.current?.click()}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1"
            >
              <Upload className="h-3.5 w-3.5" /> Chấm tệp .pedu.json
            </button>
            <input ref={uploadRef} type="file" accept=".json,.pedu.json" onChange={handleUploadFile} className="hidden" />
            <button
              type="button"
              onClick={() => api.downloadProjectJson(exercise, 'starter')}
              className="rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1"
            >
              <Download className="h-3.5 w-3.5" /> Tải đề
            </button>
            <button
              type="button"
              disabled={grading}
              onClick={() => runGrade(true)}
              className="rounded-xl bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-slate-700 flex items-center gap-1"
            >
              <Play className="h-3.5 w-3.5" /> Kiểm tra thử
            </button>
            <button
              type="button"
              disabled={grading}
              onClick={() => runGrade(false)}
              className="rounded-xl bg-[#16A34A] px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 shadow-sm flex items-center gap-1.5"
            >
              <Send className="h-3.5 w-3.5" /> {grading ? 'Đang chấm...' : 'Nộp bài & Chấm điểm'}
            </button>
          </div>
        </div>

        {/* Checklist Requirements */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
          {exercise.tasks.map((t, i) => (
            <label
              key={i}
              className={`flex items-start gap-2 rounded-xl border p-2.5 text-xs cursor-pointer transition ${
                checkedTasks[i] ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-[#F6F8FB] text-slate-700'
              }`}
            >
              <input
                type="checkbox"
                checked={Boolean(checkedTasks[i])}
                onChange={(e) => setCheckedTasks((prev) => ({ ...prev, [i]: e.target.checked }))}
                className="mt-0.5"
              />
              <span>
                <strong>Yêu cầu {i + 1}:</strong> {t}
              </span>
            </label>
          ))}
        </div>

        {showHints && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
            <div className="font-bold">Gợi ý từng bước:</div>
            <ul className="list-disc pl-5 space-y-0.5">
              {exercise.hints.map((h, i) => (
                <li key={i}>{h}</li>
              ))}
            </ul>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">{errorMsg}</div>
        )}
      </div>

      {/* Auto-Grader 2-Layer Report */}
      {report && (
        <div
          className={`rounded-2xl border p-5 shadow-sm space-y-4 ${
            report.passed ? 'border-emerald-300 bg-emerald-50/70' : 'border-red-300 bg-red-50/70'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <span
                  className={`font-display text-2xl font-bold ${
                    report.passed ? 'text-[#16A34A]' : 'text-[#DC2626]'
                  }`}
                >
                  {report.totalScore}/10 điểm
                </span>
                <span
                  className={`rounded-full px-3 py-0.5 text-xs font-bold text-white ${
                    report.passed ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                  }`}
                >
                  {report.passed ? 'ĐẠT CHUẨN' : 'CHƯA ĐẠT'}
                </span>
                {xpEarned > 0 && (
                  <span className="rounded-full bg-[#FFAB19] px-3 py-0.5 text-xs font-bold text-slate-900">
                    +{xpEarned} XP
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-700 mt-1">{report.summary}</p>
              {!user && (
                <p className="text-xs text-slate-500 mt-0.5">
                  Lưu ý: Bạn đang chấm thử ở chế độ khách. Đăng nhập để lưu điểm vào hồ sơ &amp; bảng điểm giáo viên.
                </p>
              )}
            </div>
            <div className="flex gap-3 text-xs">
              <div className="rounded-xl bg-white px-3 py-2 border border-slate-200">
                <div className="text-slate-500">Lớp 1: Kỹ thuật &amp; Cấu trúc (30%)</div>
                <div className="font-bold text-slate-900">{report.layer1Score} / {report.layer1Max} điểm</div>
              </div>
              <div className="rounded-xl bg-white px-3 py-2 border border-slate-200">
                <div className="text-slate-500">Lớp 2: Bố cục &amp; Kết quả (70%)</div>
                <div className="font-bold text-slate-900">{report.layer2Score} / {report.layer2Max} điểm</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {report.criteria.map((c) => (
              <div
                key={c.id}
                className={`rounded-xl border p-3 text-xs flex items-start gap-2.5 bg-white ${
                  c.passed ? 'border-emerald-200' : 'border-red-200'
                }`}
              >
                {c.passed ? (
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="h-4 w-4 text-[#DC2626] shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-bold text-slate-900">
                    [Lớp {c.layer}] {c.title}
                  </div>
                  <div className={c.passed ? 'text-emerald-700 mt-0.5' : 'text-red-700 mt-0.5'}>{c.hint}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Photoshop Interactive Canvas Studio */}
      <PhotoshopStudio value={docState} onChange={setDocState} exercise={exercise} />
    </div>
  );
}
