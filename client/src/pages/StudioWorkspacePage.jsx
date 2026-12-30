import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Sparkles,
  RotateCcw,
  Lightbulb,
  Send,
  FlaskConical,
  UploadCloud,
  Trophy,
  Download,
  MonitorCheck,
  ExternalLink,
  RefreshCw,
  Laptop,
  Timer,
  Flag,
  ChevronLeft,
  ChevronRight,
  X,
} from 'lucide-react';
import { api } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { PS_CATEGORIES } from '@shared/constants.js';
import PhotoshopStudio from '../components/PhotoshopStudio.jsx';

export default function StudioWorkspacePage() {
  const { exerciseId } = useParams();
  const [searchParams] = useSearchParams();
  const { user, setUser } = useAuth();
  const uploadRef = useRef(null);

  const [exercise, setExercise] = useState(null);
  const [docState, setDocState] = useState(null);
  const [showHints, setShowHints] = useState(false);
  const [checkedTasks, setCheckedTasks] = useState({});
  const [flaggedTasks, setFlaggedTasks] = useState({});
  const [activeTaskIdx, setActiveTaskIdx] = useState(0);
  const [report, setReport] = useState(null);
  const [showReport, setShowReport] = useState(true);
  const [xpEarned, setXpEarned] = useState(0);
  const [grading, setGrading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Skillsbox ICDL / ACP Dual Mode ('studio' | 'icdl-desktop')
  const [practiceMode, setPracticeMode] = useState(
    searchParams.get('desktop') === '1' ? 'icdl-desktop' : 'studio'
  );
  const [isExamMode, setIsExamMode] = useState(searchParams.get('exam') === '1');
  const [secondsLeft, setSecondsLeft] = useState(1200);

  // Desktop Agent State
  const [agentStatus, setAgentStatus] = useState(null);
  const [desktopSession, setDesktopSession] = useState(null);
  const [pollInfo, setPollInfo] = useState(null);
  const [lastHudSyncTs, setLastHudSyncTs] = useState(0);

  useEffect(() => {
    api.getDesktopAgentStatus().then(setAgentStatus);
  }, []);

  useEffect(() => {
    setReport(null);
    setShowReport(true);
    setXpEarned(0);
    setErrorMsg('');
    setCheckedTasks({});
    setFlaggedTasks({});
    setActiveTaskIdx(0);
    setDesktopSession(null);
    setPollInfo(null);
    api.getExercises().then((res) => {
      const found = (res.exercises || []).find((e) => e.id === exerciseId) || res.exercises?.[0];
      if (found) {
        setExercise(found);
        setDocState(JSON.parse(JSON.stringify(found.starterState)));
        setSecondsLeft((found.durationMinutes || 20) * 60);
      }
    });
  }, [exerciseId]);

  useEffect(() => {
    if (!isExamMode || secondsLeft <= 0) return;
    const t = setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => clearInterval(t);
  }, [isExamMode, secondsLeft]);

  // Poll desktop .psd modification time & HUD submit relay
  useEffect(() => {
    if (practiceMode !== 'icdl-desktop' || !exercise || !agentStatus?.available) return;
    let cancelled = false;
    const poll = async () => {
      try {
        const info = await api.pollDesktopExamFile(exercise.id);
        if (cancelled) return;
        setPollInfo(info);
        if (info.hudCollectRequested) {
          handleCollectAndGradeDesktop(Boolean(info.hudDryRun));
        } else if (info.latestResult && info.latestResult.updatedAt > lastHudSyncTs) {
          setLastHudSyncTs(info.latestResult.updatedAt);
          setReport(info.latestResult.report);
          setShowReport(true);
          if (info.latestResult.parsedState) setDocState(info.latestResult.parsedState);
          if (info.latestResult.user) setUser(info.latestResult.user);
          if (!info.latestResult.dryRun) {
            setXpEarned(info.latestResult.xpEarned || 0);
          }
        }
      } catch {
        // ignore poll error
      }
    };
    poll();
    const id = setInterval(poll, 2000);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [practiceMode, exercise, agentStatus?.available, lastHudSyncTs]);

  async function runGrade(dryRun = false) {
    if (!exercise || !docState) return;
    setGrading(true);
    setErrorMsg('');
    try {
      const res = await api.gradeStudio(exercise.id, { state: docState, dryRun, mode: 'studio' });
      setReport(res.report);
      setShowReport(true);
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
      setShowReport(true);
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

  async function handleRecheckAgent() {
    const st = await api.getDesktopAgentStatus();
    setAgentStatus(st);
  }

  async function handleLaunchDesktopPhotoshop(reset = false) {
    if (!exercise) return;
    setGrading(true);
    setErrorMsg('');
    try {
      const info = await api.launchDesktopPhotoshop(exercise.id, {
        reset,
        launchHud: true,
        exercise,
      });
      setDesktopSession(info);
      setIsExamMode(true);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setGrading(false);
    }
  }

  async function handleOpenHudOnly() {
    if (!exercise) return;
    try {
      await api.launchDesktopHudOnly(exercise.id);
    } catch (err) {
      setErrorMsg(err.message);
    }
  }

  async function handleCollectAndGradeDesktop(dryRun = false) {
    if (!exercise) return;
    setGrading(true);
    setErrorMsg('');
    try {
      const res = await api.collectAndGradeDesktopExam(exercise.id, { dryRun });
      setReport(res.report);
      setShowReport(true);
      if (res.parsedState) setDocState(res.parsedState);
      if (!dryRun) setXpEarned(res.xpEarned || 0);
      if (res.user) setUser(res.user);
    } catch (err) {
      setErrorMsg(err.message);
    } finally {
      setGrading(false);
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
  const tasks = exercise.tasks || [];
  const doneTaskCount = tasks.filter((_, i) => checkedTasks[i]).length;
  const installedPsName = agentStatus?.names?.photoshop || 'Adobe Photoshop';
  const hasDesktopSavedUpdate =
    Boolean(desktopSession && pollInfo?.exists && pollInfo.lastModifiedMs > desktopSession.lastModifiedMs + 500);

  const formatClock = (sec) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-4 space-y-4">
      {/* =================================================================
          PHẦN TRÊN: THANH ĐỀ THI SKILLSBOX ICDL/ACP (ĐỀ BÀI & ĐIỀU KHIỂN)
         ================================================================= */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
        {/* Row 1: Title, Mode Switcher, Timer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
          <div className="flex items-center gap-3">
            <Link
              to="/thuc-hanh"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-100"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="rounded-md bg-[#001E36] px-2 py-0.5 font-bold text-[#31A8FF]">
                  PhotoEdu | Skillsbox ACP
                </span>
                <span
                  className="rounded-md px-2 py-0.5 font-bold text-white"
                  style={{ backgroundColor: catObj?.color || '#185ABD' }}
                >
                  {catObj?.label} • Lớp {exercise.grade}
                </span>
                <span className="font-bold text-amber-600 flex items-center gap-1">
                  <Trophy className="h-3.5 w-3.5 text-[#FFAB19]" /> +{exercise.xpReward} XP
                </span>
                {isExamMode && (
                  <span className="inline-flex items-center gap-1 rounded-md bg-red-100 px-2 py-0.5 font-mono font-bold text-red-700">
                    <Timer className="h-3.5 w-3.5" /> {formatClock(secondsLeft)}
                  </span>
                )}
              </div>
              <h1 className="font-display text-base md:text-lg font-bold text-slate-900 mt-0.5">
                {exercise.title}
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Switch between Web Studio vs ICDL/ACP Desktop Photoshop */}
            <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1">
              <button
                type="button"
                onClick={() => setPracticeMode('studio')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  practiceMode === 'studio' ? 'bg-[#185ABD] text-white' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <Laptop className="h-3.5 w-3.5" /> Web Studio (Ở dưới)
              </button>
              <button
                type="button"
                onClick={() => setPracticeMode('icdl-desktop')}
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-bold transition ${
                  practiceMode === 'icdl-desktop' ? 'bg-[#001E36] text-[#31A8FF]' : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <MonitorCheck className="h-3.5 w-3.5" /> Thi ICDL / ACP (Mở Photoshop máy tính)
              </button>
            </div>

            {practiceMode === 'studio' && (
              <>
                <button
                  type="button"
                  onClick={() => {
                    setDocState(JSON.parse(JSON.stringify(exercise.starterState)));
                    setReport(null);
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100 flex items-center gap-1"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Làm lại
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDocState(JSON.parse(JSON.stringify(exercise.solutionState)));
                    setReport(null);
                  }}
                  className="rounded-xl border border-purple-200 bg-purple-50 px-2.5 py-1.5 text-xs font-bold text-purple-700 hover:bg-purple-100 flex items-center gap-1"
                >
                  <Sparkles className="h-3.5 w-3.5" /> Nạp mẫu 10/10
                </button>
              </>
            )}
          </div>
        </div>

        {/* Row 2: Active Question Prompt & Quick .psd/.pedu.json Upload */}
        <div className="px-4 py-3 flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2 text-xs font-bold text-slate-500">
              <span>Câu {activeTaskIdx + 1} / {tasks.length}</span>
              <span>•</span>
              <span className="text-[#16A34A]">Tiến độ tự đánh dấu: {doneTaskCount}/{tasks.length}</span>
              <div className="h-2 w-28 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-[#16A34A] transition-all"
                  style={{ width: `${tasks.length ? (doneTaskCount / tasks.length) * 100 : 0}%` }}
                />
              </div>
            </div>
            <p className="mt-1.5 text-sm font-semibold leading-relaxed text-slate-900">
              {tasks[activeTaskIdx] || exercise.description}
            </p>
            {showHints && (
              <div className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                <strong>Gợi ý:</strong> {(exercise.hints || []).join(' • ')}
              </div>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => api.downloadPsdStarter(exercise, 'starter')}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
            >
              <Download className="h-3.5 w-3.5" /> Tải đề .psd
            </button>
            <button
              type="button"
              onClick={() => uploadRef.current?.click()}
              className="inline-flex items-center gap-1 rounded-xl border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-[#185ABD] hover:bg-blue-100"
            >
              <UploadCloud className="h-3.5 w-3.5" /> Nộp file .psd / .pedu.json
            </button>
            <input ref={uploadRef} type="file" accept=".psd,.json,.pedu.json" onChange={handleUploadFile} className="hidden" />
          </div>
        </div>

        {/* Row 3: Skillsbox Question Navigation + Grade Buttons */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-4 py-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveTaskIdx((i) => Math.max(0, i - 1))}
              disabled={activeTaskIdx === 0}
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            {tasks.map((_, idx) => {
              const isCur = idx === activeTaskIdx;
              const isDone = Boolean(checkedTasks[idx]);
              const isFlag = Boolean(flaggedTasks[idx]);
              let cls = 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100';
              if (isCur) cls = 'border-[#0B74B8] bg-[#0B74B8] text-white shadow-sm';
              else if (isFlag) cls = 'border-amber-400 bg-amber-100 text-amber-900';
              else if (isDone) cls = 'border-emerald-300 bg-emerald-50 text-[#16A34A]';
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setActiveTaskIdx(idx)}
                  className={`h-8 min-w-[34px] rounded-lg border px-2 text-xs font-bold transition ${cls}`}
                >
                  {idx + 1}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setActiveTaskIdx((i) => Math.min(tasks.length - 1, i + 1))}
              disabled={activeTaskIdx >= tasks.length - 1}
              className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:opacity-40"
            >
              <ChevronRight className="h-4 w-4" />
            </button>

            <label className="ml-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs font-bold text-[#16A34A]">
              <input
                type="checkbox"
                checked={Boolean(checkedTasks[activeTaskIdx])}
                onChange={() => setCheckedTasks({ ...checkedTasks, [activeTaskIdx]: !checkedTasks[activeTaskIdx] })}
                className="accent-[#16A34A]"
              />
              Đã làm câu này
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowHints(!showHints)}
              className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100"
            >
              <Lightbulb className="h-3.5 w-3.5" /> Gợi ý
            </button>
            <button
              type="button"
              onClick={() => setFlaggedTasks({ ...flaggedTasks, [activeTaskIdx]: !flaggedTasks[activeTaskIdx] })}
              className={`inline-flex items-center gap-1 rounded-xl border px-3 py-1.5 text-xs font-bold ${
                flaggedTasks[activeTaskIdx]
                  ? 'border-amber-400 bg-amber-100 text-amber-900'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Flag className="h-3.5 w-3.5" /> Đánh dấu
            </button>

            {practiceMode === 'studio' ? (
              <>
                <button
                  type="button"
                  onClick={() => runGrade(true)}
                  disabled={grading}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-100"
                >
                  <FlaskConical className="h-3.5 w-3.5 text-[#185ABD]" /> Kiểm tra thử
                </button>
                <button
                  type="button"
                  onClick={() => runGrade(false)}
                  disabled={grading}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B74B8] px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-[#085D94] disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" /> {grading ? 'Đang chấm...' : 'Nộp bài & Chấm điểm'}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => handleCollectAndGradeDesktop(true)}
                  disabled={grading || !pollInfo?.exists}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 hover:bg-slate-100 disabled:opacity-40"
                >
                  <FlaskConical className="h-3.5 w-3.5 text-[#185ABD]" /> Kiểm tra thử .psd
                </button>
                <button
                  type="button"
                  onClick={() => handleCollectAndGradeDesktop(false)}
                  disabled={grading || !pollInfo?.exists}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-4 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-40"
                >
                  <Send className="h-3.5 w-3.5" /> Thu bài từ Photoshop &amp; Chấm điểm ngay
                </button>
              </>
            )}
          </div>
        </div>

        {errorMsg && (
          <div className="border-t border-red-200 bg-red-50 px-4 py-2 text-xs font-bold text-[#DC2626]">{errorMsg}</div>
        )}
      </section>

      {/* Auto-Grader 2-Layer Report */}
      {report && showReport && (
        <section
          className={`rounded-2xl border-2 bg-white p-4 shadow-md ${
            report.passed ? 'border-[#16A34A]' : 'border-[#DC2626]'
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-3">
              <span
                className={`rounded-xl px-3.5 py-1 text-sm font-extrabold text-white ${
                  report.passed ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                }`}
              >
                Kết quả Chấm 2 lớp: {report.totalScore} / 10
              </span>
              {xpEarned > 0 && (
                <span className="rounded-xl bg-[#FFAB19] px-3 py-1 text-xs font-extrabold text-slate-900">
                  +{xpEarned} XP
                </span>
              )}
              <span className="text-xs font-bold text-slate-700">{report.summary}</span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-[#185ABD]">
                Lớp 1 (30%): {report.layer1Score}/{report.layer1Max}
              </span>
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-[#107C41]">
                Lớp 2 (70%): {report.layer2Score}/{report.layer2Max}
              </span>
            </div>
            <button onClick={() => setShowReport(false)} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {report.criteria.map((c) => (
              <div
                key={c.id}
                className={`rounded-xl border p-2.5 text-xs ${
                  c.passed ? 'border-emerald-200 bg-emerald-50/50' : 'border-red-200 bg-red-50/60'
                }`}
              >
                <div className="flex items-start gap-1.5 font-bold">
                  {c.passed ? (
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#16A34A]" />
                  ) : (
                    <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#DC2626]" />
                  )}
                  <span className={c.passed ? 'text-emerald-900' : 'text-red-900'}>
                    [Lớp {c.layer}] {c.title}
                  </span>
                </div>
                <p className="mt-1 pl-5 text-[11px] text-slate-600">{c.hint}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* =================================================================
          PHẦN DƯỚI: WEB STUDIO HOẶC CHẾ ĐỘ GỌI ADOBE PHOTOSHOP THẬT (ICDL/ACP)
         ================================================================= */}
      {practiceMode === 'studio' ? (
        <PhotoshopStudio value={docState} onChange={setDocState} exercise={exercise} />
      ) : (
        <div className="space-y-5 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="overflow-hidden rounded-2xl border border-slate-200">
            <div className="flex flex-wrap items-center justify-between gap-3 bg-[#001E36] px-5 py-3 text-white">
              <div className="flex items-center gap-2.5">
                <MonitorCheck className="h-5 w-5 text-[#31A8FF]" />
                <div>
                  <div className="font-display text-base font-bold">
                    PhotoEdu | Skillsbox — Kiểm tra Hệ thống Thi ICDL / ACP Photoshop
                  </div>
                  <div className="text-[11px] text-sky-200">
                    Chia đôi màn hình tự động: Thanh đề thi Skillsbox ở trên + Cửa sổ {installedPsName} thật ở dưới
                  </div>
                </div>
              </div>
              <span
                className={`rounded-lg px-2.5 py-1 text-xs font-bold ${
                  agentStatus?.available ? 'bg-emerald-500 text-white' : 'bg-amber-400 text-slate-900'
                }`}
              >
                {agentStatus?.available ? 'Sẵn sàng gọi Photoshop thật' : 'Chưa kết nối Local Agent'}
              </span>
            </div>

            <div className="divide-y divide-slate-100 bg-white px-5 py-2 text-xs">
              {[
                {
                  label: 'Hệ điều hành (Operating System)',
                  val: agentStatus?.isWindows || navigator.userAgent.includes('Windows') ? 'Windows' : navigator.platform || 'Web',
                  ok: Boolean(agentStatus?.isWindows || navigator.userAgent.includes('Windows')),
                },
                {
                  label: 'Độ phân giải màn hình (Resolution)',
                  val: `${window.screen.width} × ${window.screen.height}`,
                  ok: true,
                },
                {
                  label: 'Trình duyệt (Browser)',
                  val: navigator.userAgent.includes('Edg') ? 'Microsoft Edge' : 'Google Chrome / Modern Browser',
                  ok: true,
                },
                {
                  label: 'Thanh Đề thi ghim nổi (Local Agent & WinForms HUD)',
                  val: agentStatus?.hudSupported
                    ? 'Đã kết nối Local Agent (Always-on-Top + Win32 Snap)'
                    : 'Chưa bật Local Agent trên máy (cổng 3001)',
                  ok: Boolean(agentStatus?.hudSupported),
                },
                {
                  label: 'Ứng dụng Adobe Photoshop (.psd)',
                  val: agentStatus?.apps?.photoshop
                    ? `${installedPsName} (1/1)`
                    : agentStatus?.available
                    ? 'Chưa tìm thấy Photoshop.exe trên máy (dùng Web Studio hoặc Tải đề .psd)'
                    : 'Cần bật Local Agent (PhotoEdu-Local-Agent.zip hoặc start.bat)',
                  ok: Boolean(agentStatus?.apps?.photoshop),
                },
              ].map((row, idx) => (
                <div key={idx} className="flex items-center justify-between py-2">
                  <span className="font-semibold text-slate-700">{row.label}</span>
                  <div className="flex items-center gap-4">
                    <span className="text-slate-500">{row.val}</span>
                    <span
                      className={`rounded px-2 py-0.5 text-[11px] font-bold text-white ${
                        row.ok ? 'bg-[#047857]' : 'bg-amber-500'
                      }`}
                    >
                      {row.ok ? 'OK' : agentStatus?.available ? 'KHÔNG CÓ' : 'CHỜ AGENT'}
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {!agentStatus?.available && (
              <div className="border-t border-amber-200 bg-amber-50/80 px-5 py-3 text-xs text-amber-950">
                <div className="font-bold">
                  Bạn đang mở từ web ({window.location.hostname}) — Để web tự mở phần mềm Adobe Photoshop trên máy Windows:
                </div>
                <ul className="mt-1.5 list-disc space-y-1 pl-5 text-[11px]">
                  <li>
                    <strong>Cách 1 (Thi gọi Adobe Photoshop thật + Thanh Skillsbox ghim nổi — không cần cài Node.js):</strong> Tải{' '}
                    <strong>PhotoEdu-Local-Agent.zip</strong> bên dưới, giải nén rồi nháy đúp{' '}
                    <code className="rounded bg-white px-1 font-mono font-bold">Chay-PhotoEdu-Agent.bat</code>, sau đó bấm{' '}
                    <strong>Kiểm tra lại kết nối Local Agent</strong> (nếu Chrome hỏi quyền truy cập mạng cục bộ, bấm <strong>Allow</strong>).
                  </li>
                  <li>
                    <strong>Cách 2 (Không cần Local Agent):</strong> Bấm <strong>Tải đề .psd</strong> ở thanh trên để mở bằng Photoshop máy bạn, làm xong nhấn Ctrl+S và bấm{' '}
                    <strong>Nộp file .psd / .pedu.json</strong> để chấm tự động!
                  </li>
                </ul>
                <div className="mt-2.5 flex flex-wrap gap-2">
                  <a
                    href="./PhotoEdu-Local-Agent.zip"
                    download="PhotoEdu-Local-Agent.zip"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 py-1.5 text-xs font-bold text-white shadow-sm hover:bg-emerald-700"
                  >
                    <Download className="h-3.5 w-3.5" /> Tải PhotoEdu-Local-Agent.zip (Cho mọi máy Windows)
                  </a>
                  <button
                    type="button"
                    onClick={handleRecheckAgent}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B74B8] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#085D94]"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Kiểm tra lại kết nối Local Agent
                  </button>
                  <button
                    type="button"
                    onClick={() => setPracticeMode('studio')}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#185ABD] bg-white px-3.5 py-1.5 text-xs font-bold text-[#185ABD] hover:bg-blue-50"
                  >
                    <Laptop className="h-3.5 w-3.5" /> Mở Web Studio làm luôn
                  </button>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 bg-slate-50 px-5 py-3">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleLaunchDesktopPhotoshop(false)}
                  disabled={grading || !agentStatus?.available}
                  className="inline-flex items-center gap-2 rounded-xl bg-[#0B74B8] px-5 py-2.5 text-xs font-bold text-white shadow transition hover:bg-[#085D94] disabled:opacity-50"
                >
                  <ExternalLink className="h-4 w-4" />
                  Tiếp tục &amp; Mở Adobe Photoshop + Thanh Skillsbox (Continue)
                </button>
                <button
                  type="button"
                  onClick={() => handleLaunchDesktopPhotoshop(true)}
                  disabled={grading || !agentStatus?.available}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-bold text-slate-700 hover:bg-slate-100 disabled:opacity-50"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Tạo lại đề .psd gốc
                </button>
                {pollInfo?.exists && agentStatus?.hudSupported && (
                  <button
                    type="button"
                    onClick={handleOpenHudOnly}
                    className="inline-flex items-center gap-1 rounded-xl border border-sky-200 bg-sky-50 px-3 py-2 text-xs font-bold text-[#0B74B8] hover:bg-sky-100"
                  >
                    <MonitorCheck className="h-3.5 w-3.5" /> Bật lại Thanh Skillsbox ở trên
                  </button>
                )}
              </div>

              {pollInfo?.exists && (
                <div className="text-xs font-semibold text-slate-600">
                  <span className="inline-flex items-center gap-1">
                    <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#0B74B8]" />
                    {hasDesktopSavedUpdate
                      ? `✓ Đã lưu .psd lúc ${new Date(pollInfo.lastModifiedMs).toLocaleTimeString('vi-VN')}`
                      : `Đang theo dõi ${pollInfo.fileName}`}
                  </span>
                </div>
              )}
            </div>
          </div>

          {desktopSession?.filePath && (
            <div className="rounded-2xl border border-blue-100 bg-blue-50/50 px-4 py-3 text-xs text-slate-600">
              <strong>Tệp .psd bài thi đang mở:</strong>{' '}
              <code className="font-mono text-[#185ABD]">{desktopSession.filePath}</code>
              <span className="ml-2 text-slate-500">
                — Thanh đề thi Skillsbox ở cạnh trên màn hình đã căn chỉnh Adobe Photoshop ngay bên dưới! Bạn có thể bấm <strong>Answer (Chấm)</strong> hoặc <strong>Kết thúc thi</strong> trực tiếp trên thanh đó.
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
