import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  Download,
  KeyRound,
  Plus,
  Trash2,
  Sparkles,
  BookOpen,
  UserCheck,
  CheckCircle2,
  AlertCircle,
  Link2,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../services/api.js';
import { GRADES, PS_CATEGORIES, LEVELS, DRIVE_FOLDERS } from '@shared/constants.js';
import TeacherAiPanel from '../components/TeacherAiPanel.jsx';
import { buildExerciseLinks, copyTextToClipboard, isTeacherAiExercise } from '../utils/exerciseLinks.js';

export default function TeacherPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('students');

  // Student roster
  const [students, setStudents] = useState([]);
  const [gradeFilter, setGradeFilter] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [resetMsg, setResetMsg] = useState('');
  const [resetTarget, setResetTarget] = useState(null);
  const [resetPwdValue, setResetPwdValue] = useState('123456');

  // Exercises manager
  const [exercises, setExercises] = useState([]);
  const [exerciseFilter, setExerciseFilter] = useState('all'); // 'all' | 'custom' | 'seed'
  const [exerciseQuery, setExerciseQuery] = useState('');
  const [copiedExKey, setCopiedExKey] = useState('');
  const [newEx, setNewEx] = useState({
    title: '',
    category: 'lam-quen',
    grade: 7,
    level: 'co-ban',
    folderId: '07-DU-AN-THIET-KE-THUC-TE',
    description: '',
    xpReward: 80,
    tasksText: 'Thiết lập kích thước Canvas 800x600\nThêm chữ tiêu đề rõ ràng',
  });
  const [exMsg, setExMsg] = useState('');
  const [createdEx, setCreatedEx] = useState(null);

  // Multi-teacher manager
  const [teachers, setTeachers] = useState([]);
  const [newTeacher, setNewTeacher] = useState({
    fullName: '',
    username: '',
    password: '',
    department: 'Tổ Tin học & Mỹ thuật số',
  });
  const [teacherMsg, setTeacherMsg] = useState('');
  const [teacherErr, setTeacherErr] = useState('');

  async function loadStudents() {
    const res = await api.getTeacherStudents({ grade: gradeFilter, className: classFilter });
    setStudents(res.students || []);
  }

  async function loadExercises() {
    const res = await api.getExercises();
    setExercises(res.exercises || []);
  }

  async function loadTeachers() {
    const res = await api.getTeachers();
    setTeachers(res.teachers || []);
  }

  useEffect(() => {
    if (user?.role === 'teacher') {
      loadStudents();
      loadExercises();
      loadTeachers();
    }
  }, [user, gradeFilter, classFilter]);

  if (user?.role !== 'teacher') {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12 text-center space-y-3">
        <h1 className="font-display text-2xl font-bold text-slate-900">Khu vực dành riêng cho Giáo viên</h1>
        <p className="text-sm text-slate-600">Vui lòng đăng nhập bằng tài khoản Giáo viên để quản lý lớp học &amp; trợ lý AI Gemini.</p>
      </div>
    );
  }

  async function handleResetStudentPassword(e) {
    e.preventDefault();
    if (!resetTarget) return;
    try {
      const res = await api.resetStudentPassword(resetTarget.id, resetPwdValue);
      setResetMsg(res.message);
      setResetTarget(null);
    } catch (err) {
      setResetMsg(err.message);
    }
  }

  async function handleAddExercise(e) {
    e.preventDefault();
    setExMsg('');
    setCreatedEx(null);
    try {
      const tasks = newEx.tasksText.split('\n').map((s) => s.trim()).filter(Boolean);
      const { exercise } = await api.createExercise({
        title: newEx.title,
        category: newEx.category,
        grade: Number(newEx.grade),
        level: newEx.level,
        folderId: newEx.folderId,
        description: newEx.description,
        xpReward: Number(newEx.xpReward || 80),
        tasks,
        starterState: {
          width: 800,
          height: 600,
          backgroundColor: '#FFFFFF',
          cropApplied: false,
          layers: [
            {
              id: 'bg-init',
              name: 'Ảnh Sân trường',
              type: 'image',
              presetId: 'school-campus',
              x: 0,
              y: 0,
              width: 800,
              height: 600,
              opacity: 100,
              blendMode: 'normal',
              visible: true,
              adjustments: { brightness: 0, contrast: 0, saturation: 0, blur: 0, grayscale: 0, sepia: 0 },
            },
          ],
        },
        solutionState: {
          width: 800,
          height: 600,
          backgroundColor: '#FFFFFF',
          cropApplied: true,
          layers: [
            {
              id: 'bg-init',
              name: 'Ảnh Sân trường',
              type: 'image',
              presetId: 'school-campus',
              x: 0,
              y: 0,
              width: 800,
              height: 600,
              opacity: 100,
              blendMode: 'normal',
              visible: true,
              adjustments: { brightness: 15, contrast: 10, saturation: 10, blur: 0, grayscale: 0, sepia: 0 },
            },
            {
              id: 'txt-sol',
              name: 'Tiêu đề chính',
              type: 'text',
              text: newEx.title.toUpperCase(),
              x: 40,
              y: 40,
              width: 720,
              height: 60,
              fontFamily: 'Be Vietnam Pro',
              fontSize: 32,
              bold: true,
              color: '#FFFFFF',
              align: 'center',
              opacity: 100,
              blendMode: 'normal',
              visible: true,
            },
          ],
        },
        rubric: {
          requiredCanvasSize: { width: 800, height: 600 },
          minLayers: 2,
          requiredLayerTypes: ['image', 'text'],
          checkNoOverflow: true,
        },
      });
      setNewEx({ ...newEx, title: '', description: '' });
      setCreatedEx(exercise);
      setExMsg('Đã thêm bài tập thực hành mới thành công!');
      await loadExercises();
    } catch (err) {
      setExMsg(err.message);
    }
  }

  async function handleCopyExLink(text, key) {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedExKey(key);
      setTimeout(() => setCopiedExKey((prev) => (prev === key ? '' : prev)), 2200);
    }
  }

  const customExercisesCount = useMemo(
    () => exercises.filter((ex) => isTeacherAiExercise(ex)).length,
    [exercises]
  );

  const visibleExercises = useMemo(() => {
    const q = exerciseQuery.trim().toLowerCase();
    return [...exercises]
      .sort((a, b) => {
        const aCustom = isTeacherAiExercise(a) ? 1 : 0;
        const bCustom = isTeacherAiExercise(b) ? 1 : 0;
        if (aCustom !== bCustom) return bCustom - aCustom;
        if (aCustom && bCustom) {
          return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
        }
        return (a.tiet || 99) - (b.tiet || 99) || a.grade - b.grade;
      })
      .filter((ex) => {
        if (exerciseFilter === 'custom' && !isTeacherAiExercise(ex)) return false;
        if (exerciseFilter === 'seed' && isTeacherAiExercise(ex)) return false;
        if (!q) return true;
        return (
          String(ex.title || '').toLowerCase().includes(q) ||
          String(ex.id || '').toLowerCase().includes(q)
        );
      });
  }, [exercises, exerciseFilter, exerciseQuery]);

  async function handleCreateTeacher(e) {
    e.preventDefault();
    setTeacherErr('');
    setTeacherMsg('');
    try {
      const res = await api.createTeacher(newTeacher);
      setTeacherMsg(res.message);
      setNewTeacher({ fullName: '', username: '', password: '', department: 'Tổ Tin học & Mỹ thuật số' });
      await loadTeachers();
    } catch (err) {
      setTeacherErr(err.message);
    }
  }

  async function handleResetTeacherPwd(t) {
    const next = window.prompt(`Nhập mật khẩu mới cho giáo viên ${t.fullName} (@${t.username}):`, '123456');
    if (!next) return;
    try {
      const res = await api.resetTeacherPassword(t.id, next);
      setTeacherMsg(res.message);
    } catch (err) {
      setTeacherErr(err.message);
    }
  }

  async function handleDeleteTeacher(t) {
    if (!window.confirm(`Xóa tài khoản giáo viên ${t.fullName}?`)) return;
    try {
      const res = await api.deleteTeacher(t.id);
      setTeacherMsg(res.message);
      await loadTeachers();
    } catch (err) {
      setTeacherErr(err.message);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Bảng điều khiển Giáo viên &amp; Quản trị lớp học</h1>
          <p className="text-sm text-slate-500">
            Theo dõi điểm chấm tự động, xuất CSV chuẩn Excel, soạn bài tập AI Gemini &amp; quản lý nhiều tài khoản giáo viên.
          </p>
        </div>
        <button
          onClick={() => api.downloadCsvReport(gradeFilter)}
          className="rounded-xl bg-[#107C41] px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 flex items-center gap-2 shrink-0"
        >
          <Download className="h-4 w-4" /> Xuất bảng điểm .CSV (UTF-8)
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'students', label: `Học sinh & Bảng điểm (${students.length})`, icon: Users },
          { id: 'ai', label: 'Soạn đề AI & Tuyển Đội tuyển Gemini', icon: Sparkles },
          { id: 'exercises', label: `Quản lý Bài tập (${exercises.length})`, icon: BookOpen },
          { id: 'teachers', label: `Tài khoản Giáo viên (${teachers.length})`, icon: UserCheck },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setTab(item.id)}
              className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition ${
                active ? 'bg-[#001E36] text-[#31A8FF] shadow-sm' : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" /> {item.label}
            </button>
          );
        })}
      </div>

      {tab === 'students' && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
          <div className="flex flex-wrap gap-3">
            <select value={gradeFilter} onChange={(e) => setGradeFilter(e.target.value)} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
              <option value="">Tất cả khối</option>
              {GRADES.map((g) => (
                <option key={g} value={g}>Khối {g}</option>
              ))}
            </select>
            <input
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              placeholder="Lọc theo tên lớp (VD: 7A1)..."
              className="rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>

          {resetMsg && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-700">
              {resetMsg}
            </div>
          )}

          {resetTarget && (
            <form onSubmit={handleResetStudentPassword} className="flex flex-wrap items-center gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs">
              <span>
                Đặt lại mật khẩu cho <strong>{resetTarget.fullName} (@{resetTarget.username})</strong>:
              </span>
              <input
                value={resetPwdValue}
                onChange={(e) => setResetPwdValue(e.target.value)}
                className="rounded-lg border border-slate-300 px-2.5 py-1 bg-white"
                minLength={4}
                required
              />
              <button type="submit" className="rounded-lg bg-[#185ABD] px-3 py-1 font-bold text-white">Xác nhận</button>
              <button type="button" onClick={() => setResetTarget(null)} className="rounded-lg border px-2.5 py-1 bg-white">Hủy</button>
            </form>
          )}

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="p-3">Họ và tên</th>
                  <th className="p-3">Khối / Lớp</th>
                  <th className="p-3">XP / Cấp</th>
                  <th className="p-3">Lý thuyết</th>
                  <th className="p-3">Làm quen</th>
                  <th className="p-3">Layer/Mask</th>
                  <th className="p-3">Chỉnh màu</th>
                  <th className="p-3">Poster</th>
                  <th className="p-3">TB Thực hành</th>
                  <th className="p-3">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((st) => (
                  <tr key={st.id} className="hover:bg-slate-50">
                    <td className="p-3">
                      <div className="font-bold text-slate-900">{st.fullName}</div>
                      <div className="text-[11px] text-slate-500">@{st.username}</div>
                    </td>
                    <td className="p-3">Khối {st.grade} • {st.className}</td>
                    <td className="p-3 font-semibold text-amber-600">{st.xp} XP</td>
                    <td className="p-3">{st.lessonsCompleted}/35</td>
                    <td className="p-3">{st.basicScore ?? '—'}</td>
                    <td className="p-3">{st.layerMaskScore ?? '—'}</td>
                    <td className="p-3">{st.retouchScore ?? '—'}</td>
                    <td className="p-3">{st.posterScore ?? '—'}</td>
                    <td className="p-3 font-bold text-[#185ABD]">{st.avgScore ?? '—'}</td>
                    <td className="p-3">
                      <button
                        onClick={() => {
                          setResetTarget(st);
                          setResetPwdValue('123456');
                        }}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 hover:bg-slate-100 inline-flex items-center gap-1"
                      >
                        <KeyRound className="h-3 w-3" /> Cấp lại MK
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'ai' && (
        <TeacherAiPanel
          exercises={exercises}
          onPublished={loadExercises}
          onDeleted={loadExercises}
        />
      )}

      {tab === 'exercises' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleAddExercise} className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
            <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-1.5">
              <Plus className="h-4 w-4 text-[#185ABD]" /> Thêm nhanh bài tập mới
            </h3>
            <input
              required
              placeholder="Tên bài tập Photoshop"
              value={newEx.title}
              onChange={(e) => setNewEx({ ...newEx, title: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select value={newEx.category} onChange={(e) => setNewEx({ ...newEx, category: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
                {PS_CATEGORIES.map((c) => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
              <select value={newEx.grade} onChange={(e) => setNewEx({ ...newEx, grade: Number(e.target.value) })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
                {GRADES.map((g) => (
                  <option key={g} value={g}>Khối {g}</option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select value={newEx.level} onChange={(e) => setNewEx({ ...newEx, level: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
                {LEVELS.map((l) => (
                  <option key={l.id} value={l.id}>{l.label}</option>
                ))}
              </select>
              <select value={newEx.folderId} onChange={(e) => setNewEx({ ...newEx, folderId: e.target.value })} className="rounded-xl border border-slate-300 px-3 py-2 text-sm">
                {DRIVE_FOLDERS.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </div>
            <textarea
              rows={2}
              placeholder="Mô tả đề bài"
              value={newEx.description}
              onChange={(e) => setNewEx({ ...newEx, description: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <textarea
              rows={3}
              placeholder="Mỗi dòng 1 yêu cầu"
              value={newEx.tasksText}
              onChange={(e) => setNewEx({ ...newEx, tasksText: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            {exMsg && (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-2.5 text-xs font-semibold text-emerald-800 space-y-1.5">
                <div>{exMsg}</div>
                {createdEx && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleCopyExLink(buildExerciseLinks(createdEx.id).studioUrl, `new-${createdEx.id}`)}
                      className="rounded-lg bg-[#185ABD] px-2.5 py-1 text-[11px] font-bold text-white"
                    >
                      {copiedExKey === `new-${createdEx.id}` ? '✓ Đã chép Link' : 'Sao chép Link gửi HS'}
                    </button>
                    <Link
                      to={buildExerciseLinks(createdEx.id).studioRoute}
                      className="rounded-lg bg-[#16A34A] px-2.5 py-1 text-[11px] font-bold text-white"
                    >
                      Mở bài ngay
                    </Link>
                  </div>
                )}
              </div>
            )}
            <button type="submit" className="w-full rounded-xl bg-[#185ABD] py-2.5 text-sm font-bold text-white hover:bg-[#13489B]">
              Lưu bài tập mới
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-base font-bold text-slate-900 flex items-center gap-1.5">
                <Link2 className="h-4 w-4 text-[#185ABD]" /> Quản lý Bài tập &amp; Link giao bài ({visibleExercises.length})
              </h3>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                {[
                  { id: 'all', label: `Tất cả (${exercises.length})` },
                  { id: 'custom', label: `🤖 Bài AI / GV (${customExercisesCount})` },
                  { id: 'seed', label: 'Bài PPCT mặc định' },
                ].map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setExerciseFilter(f.id)}
                    className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                      exerciseFilter === f.id
                        ? 'bg-[#185ABD] text-white'
                        : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <input
              value={exerciseQuery}
              onChange={(e) => setExerciseQuery(e.target.value)}
              placeholder="Tìm theo tên bài tập hoặc mã ID..."
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-xs"
            />

            <div className="space-y-2.5 max-h-[600px] overflow-y-auto pr-1">
              {visibleExercises.map((ex) => {
                const links = buildExerciseLinks(ex.id);
                const isCustom = isTeacherAiExercise(ex);
                return (
                  <div key={ex.id} className="rounded-xl border border-slate-200 p-3 space-y-2 bg-slate-50/50">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                          {isCustom && (
                            <span className="rounded-md bg-purple-100 text-purple-800 px-2 py-0.5 font-bold">
                              {String(ex.id).startsWith('ex-ai-') ? '🤖 AI Gemini tạo' : '✏️ GV tự tạo'}
                            </span>
                          )}
                          {ex.ppctLabel && (
                            <span className="rounded-md bg-[#001E36] text-[#31A8FF] px-2 py-0.5 font-bold">{ex.ppctLabel}</span>
                          )}
                          <span>Lớp {ex.grade} • {ex.category} • +{ex.xpReward} XP</span>
                        </div>
                        <div className="font-bold text-sm text-slate-900 mt-0.5">{ex.title}</div>
                      </div>
                      <button
                        onClick={async () => {
                          if (window.confirm(`Xóa bài "${ex.title}"?`)) {
                            await api.deleteExercise(ex.id);
                            await loadExercises();
                          }
                        }}
                        title="Xóa bài tập"
                        className="rounded-lg border border-red-200 bg-white p-2 text-red-600 hover:bg-red-50 shrink-0"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <input
                        readOnly
                        value={links.studioUrl}
                        onClick={(e) => e.target.select()}
                        className="flex-1 min-w-[200px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-mono text-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() => handleCopyExLink(links.studioUrl, `list-studio-${ex.id}`)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#185ABD] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#13489B]"
                      >
                        {copiedExKey === `list-studio-${ex.id}` ? (
                          <><Check className="h-3 w-3" /> Đã chép</>
                        ) : (
                          <><Copy className="h-3 w-3" /> Copy Link</>
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopyExLink(links.examUrl, `list-exam-${ex.id}`)}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
                      >
                        {copiedExKey === `list-exam-${ex.id}` ? '✓ Đã chép Thi' : 'Link Thi'}
                      </button>
                      <Link
                        to={links.studioRoute}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                      >
                        <ExternalLink className="h-3 w-3" /> Mở bài
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'teachers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <form onSubmit={handleCreateTeacher} className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-sm">
            <h3 className="font-display text-base font-bold text-slate-900">Thêm tài khoản Giáo viên quản trị</h3>
            <input
              required
              placeholder="Họ và tên giáo viên"
              value={newTeacher.fullName}
              onChange={(e) => setNewTeacher({ ...newTeacher, fullName: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Tên đăng nhập (vd: gv_lan)"
              value={newTeacher.username}
              onChange={(e) => setNewTeacher({ ...newTeacher, username: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              required
              type="password"
              minLength={4}
              placeholder="Mật khẩu (>= 4 ký tự)"
              value={newTeacher.password}
              onChange={(e) => setNewTeacher({ ...newTeacher, password: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            <input
              placeholder="Tổ chuyên môn"
              value={newTeacher.department}
              onChange={(e) => setNewTeacher({ ...newTeacher, department: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
            {teacherErr && (
              <div className="flex items-center gap-1.5 text-xs text-red-600">
                <AlertCircle className="h-4 w-4" /> {teacherErr}
              </div>
            )}
            {teacherMsg && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-semibold">
                <CheckCircle2 className="h-4 w-4" /> {teacherMsg}
              </div>
            )}
            <button type="submit" className="w-full rounded-xl bg-[#185ABD] py-2.5 text-sm font-bold text-white hover:bg-[#13489B]">
              + Tạo tài khoản Giáo viên
            </button>
          </form>

          <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5 space-y-2.5 shadow-sm">
            <h3 className="font-display text-base font-bold text-slate-900">Danh sách Giáo viên Quản trị</h3>
            {teachers.map((t) => (
              <div key={t.id} className="flex items-center justify-between gap-3 rounded-xl border border-slate-200 p-3">
                <div>
                  <div className="font-bold text-sm text-slate-900">{t.fullName}</div>
                  <div className="text-xs text-slate-500">
                    @{t.username} • {t.className}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleResetTeacherPwd(t)}
                    className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold hover:bg-slate-100"
                  >
                    Đổi MK
                  </button>
                  {t.id !== user.id && (
                    <button
                      onClick={() => handleDeleteTeacher(t)}
                      className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
