import { calculateLevelFromXp } from '@shared/constants.js';
import { gradePhotoshop } from '@shared/autoGrader.js';
import { computePhotoshopStudentAnalytics } from '@shared/studentAnalytics.js';
import { parsePsdBuffer } from '@shared/psdCodec.js';
import {
  STATIC_USERS_SEED,
  STATIC_SUBMISSIONS_SEED,
  STATIC_LESSONS,
  STATIC_EXERCISES,
  STATIC_DRIVE_FOLDERS,
} from './staticSeed.js';

const STORAGE_KEY = 'photoedu_static_db_v1';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function loadStore() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.exercises)) {
        const existingIds = new Set(parsed.exercises.map((e) => e.id));
        let changed = false;
        for (const seedEx of STATIC_EXERCISES) {
          if (!existingIds.has(seedEx.id)) {
            parsed.exercises.push(clone(seedEx));
            changed = true;
          }
        }
        if (changed) saveStore(parsed);
        return parsed;
      }
    }
  } catch {
    // ignore storage corruption
  }
  const initial = {
    users: clone(STATIC_USERS_SEED),
    submissions: clone(STATIC_SUBMISSIONS_SEED),
    exercises: clone(STATIC_EXERCISES),
    customMaterials: [],
  };
  saveStore(initial);
  return initial;
}

function saveStore(store) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // ignore quota issues
  }
}

function formatUserProfile(u) {
  if (!u) return null;
  return {
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    role: u.role,
    grade: u.grade,
    className: u.className,
    xp: u.xp || 0,
    levelInfo: calculateLevelFromXp(u.xp || 0),
    badges: u.badges || [],
    completedLessons: u.completedLessons || [],
  };
}

function getCurrentTokenUserId(token) {
  if (!token || !token.startsWith('static:')) return null;
  return Number(token.split(':')[1]);
}

function awardBadgesAndXpLocal(user, xpGain, ctx = {}) {
  user.xp = (user.xp || 0) + xpGain;
  user.badges = user.badges || [];
  const give = (id) => {
    if (!user.badges.some((b) => b.badge_id === id)) {
      user.badges.push({ badge_id: id, earned_at: new Date().toISOString() });
    }
  };
  if (ctx.lessonCompleted) give('first-step');
  if (ctx.category === 'layer-mask' && ctx.score >= 8) give('layer-master');
  if (ctx.category === 'chinh-mau' && ctx.score >= 8) give('color-artist');
  if (ctx.category === 'poster-typo' && ctx.score >= 8) give('poster-creator');
  if (ctx.score >= 10) give('perfect-ten');
  if (user.xp >= 500) give('acp-ready');
}

function getStaticStudentsRows(store, grade, className) {
  const students = store.users.filter((u) => {
    if (u.role !== 'student') return false;
    if (grade && String(u.grade) !== String(grade)) return false;
    if (className && !String(u.className || '').toLowerCase().includes(String(className).trim().toLowerCase())) {
      return false;
    }
    return true;
  });

  return students.map((st) => {
    const subs = store.submissions.filter((s) => s.userId === st.id);
    const bestBy = (cat) => {
      const sc = subs.filter((s) => s.category === cat).map((s) => s.score);
      return sc.length ? Math.max(...sc) : null;
    };
    const c1 = bestBy('lam-quen');
    const c2 = bestBy('layer-mask');
    const c3 = bestBy('chinh-mau');
    const c4 = bestBy('poster-typo');
    const valid = [c1, c2, c3, c4].filter((v) => v !== null);
    const avg = valid.length ? Number((valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(2)) : null;
    return {
      id: st.id,
      username: st.username,
      fullName: st.fullName,
      grade: st.grade,
      className: st.className,
      xp: st.xp || 0,
      levelInfo: calculateLevelFromXp(st.xp || 0),
      lessonsCompleted: (st.completedLessons || []).length,
      basicScore: c1,
      layerMaskScore: c2,
      retouchScore: c3,
      posterScore: c4,
      avgScore: avg,
    };
  });
}

let cachedManifest = null;
async function fetchStaticManifest() {
  if (cachedManifest) return cachedManifest;
  try {
    const res = await fetch('./materials-manifest.json');
    if (res.ok) {
      cachedManifest = await res.json();
      return cachedManifest;
    }
  } catch {
    // ignore
  }
  return null;
}

export const staticStore = {
  async login({ username, password }) {
    const store = loadStore();
    const user = store.users.find(
      (u) => u.username === String(username).trim().toLowerCase() && u.passwordHash === `plain:${password}`
    );
    if (!user) throw new Error('Sai tên đăng nhập hoặc mật khẩu.');
    return { token: `static:${user.id}`, user: formatUserProfile(user) };
  },

  async register({ username, password, fullName, grade, className }) {
    if (!username || !password || !fullName) {
      throw new Error('Vui lòng nhập đầy đủ Họ tên, Tên đăng nhập và Mật khẩu.');
    }
    if (String(password).length < 4) throw new Error('Mật khẩu phải có ít nhất 4 ký tự.');
    const clean = String(username).trim().toLowerCase();
    const store = loadStore();
    if (store.users.some((u) => u.username === clean)) {
      throw new Error('Tên đăng nhập đã tồn tại. Hãy chọn tên khác.');
    }
    const g = [6, 7, 8, 9].includes(Number(grade)) ? Number(grade) : 6;
    const newId = Math.max(0, ...store.users.map((u) => u.id)) + 1;
    const newUser = {
      id: newId,
      username: clean,
      passwordHash: `plain:${password}`,
      fullName: String(fullName).trim(),
      role: 'student',
      grade: g,
      className: String(className || `${g}A1`).trim(),
      xp: 0,
      badges: [],
      completedLessons: [],
      createdAt: new Date().toISOString(),
    };
    store.users.push(newUser);
    saveStore(store);
    return { token: `static:${newUser.id}`, user: formatUserProfile(newUser) };
  },

  async me(token) {
    const store = loadStore();
    const uid = getCurrentTokenUserId(token);
    const user = store.users.find((u) => u.id === uid);
    if (!user) throw new Error('Phiên đăng nhập hết hạn.');
    return { user: formatUserProfile(user) };
  },

  async changePassword(token, { currentPassword, newPassword }) {
    const store = loadStore();
    const uid = getCurrentTokenUserId(token);
    const user = store.users.find((u) => u.id === uid);
    if (!user) throw new Error('Chưa đăng nhập.');
    if (!currentPassword || !newPassword) throw new Error('Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.');
    if (String(newPassword).length < 4) throw new Error('Mật khẩu mới phải có ít nhất 4 ký tự.');
    if (user.passwordHash !== `plain:${currentPassword}`) {
      throw new Error('Mật khẩu hiện tại không đúng.');
    }
    user.passwordHash = `plain:${newPassword}`;
    saveStore(store);
    return { message: 'Đổi mật khẩu thành công!' };
  },

  async getLessons(params = {}) {
    let list = STATIC_LESSONS;
    if (params.category) list = list.filter((l) => l.category === params.category);
    if (params.grade) list = list.filter((l) => String(l.grade) === String(params.grade) || l.grades?.includes(Number(params.grade)));
    if (params.level) list = list.filter((l) => l.level === params.level);
    if (params.chapterId) list = list.filter((l) => l.chapterId === params.chapterId);
    return { lessons: list };
  },

  async completeLesson(token, id, payload = {}) {
    const store = loadStore();
    const uid = getCurrentTokenUserId(token);
    const user = store.users.find((u) => u.id === uid);
    if (!user) throw new Error('Chưa đăng nhập.');
    user.completedLessons = user.completedLessons || [];
    const existing = user.completedLessons.find((l) => l.lesson_id === id);
    let xpEarned = 0;
    if (!existing) {
      xpEarned = 30;
      user.completedLessons.push({
        lesson_id: id,
        quiz_score: Number(payload.quizScore || 0),
        quiz_total: Number(payload.quizTotal || 0),
        completed_at: new Date().toISOString(),
      });
      awardBadgesAndXpLocal(user, xpEarned, { lessonCompleted: true });
    } else {
      existing.quiz_score = Math.max(existing.quiz_score || 0, Number(payload.quizScore || 0));
    }
    saveStore(store);
    return { xpEarned, user: formatUserProfile(user) };
  },

  async getExercises(params = {}) {
    const store = loadStore();
    let list = store.exercises;
    if (params.category) list = list.filter((e) => e.category === params.category);
    if (params.grade) list = list.filter((e) => String(e.grade) === String(params.grade));
    if (params.level) list = list.filter((e) => e.level === params.level);
    return { exercises: list };
  },

  async createExercise(payload) {
    const store = loadStore();
    const id = payload.id || `ex-custom-${Date.now()}`;
    const newEx = {
      id,
      category: payload.category || 'lam-quen',
      grade: Number(payload.grade || 7),
      level: payload.level || 'co-ban',
      folderId: payload.folderId || '07-DU-AN-THIET-KE',
      title: payload.title || 'Bài tập Photoshop mới',
      description: payload.description || '',
      xpReward: Number(payload.xpReward || 80),
      durationMinutes: Number(payload.durationMinutes || 20),
      tasks: payload.tasks || ['Hoàn thành thiết kế theo yêu cầu'],
      hints: payload.hints || ['Mở bảng Layers để kiểm tra thứ tự lớp'],
      starterState: payload.starterState || { width: 800, height: 600, backgroundColor: '#FFFFFF', layers: [] },
      solutionState: payload.solutionState || { width: 800, height: 600, backgroundColor: '#FFFFFF', layers: [] },
      rubric: payload.rubric || {},
      createdBy: payload.createdBy ?? 1,
      createdAt: new Date().toISOString(),
    };
    store.exercises.push(newEx);
    saveStore(store);
    return { exercise: newEx };
  },

  async updateExercise(id, payload) {
    const store = loadStore();
    const idx = store.exercises.findIndex((e) => e.id === id);
    if (idx < 0) throw new Error('Không tìm thấy bài tập.');
    store.exercises[idx] = { ...store.exercises[idx], ...payload };
    saveStore(store);
    return { exercise: store.exercises[idx] };
  },

  async deleteExercise(id) {
    const store = loadStore();
    store.exercises = store.exercises.filter((e) => e.id !== id);
    saveStore(store);
    return { ok: true };
  },

  async gradeStudio(token, exerciseId, { state, dryRun = false, mode = 'studio' }) {
    const store = loadStore();
    const ex = store.exercises.find((e) => e.id === exerciseId);
    if (!ex) throw new Error('Không tìm thấy bài tập.');
    const report = gradePhotoshop(state, ex.rubric);
    let xpEarned = 0;
    let profile = null;
    const uid = getCurrentTokenUserId(token);
    const user = store.users.find((u) => u.id === uid);
    if (!dryRun && user) {
      const prev = store.submissions.filter((s) => s.userId === user.id && s.exercise_id === ex.id);
      const alreadyPassed = prev.some((s) => s.passed === 1);
      if (report.passed && !alreadyPassed) xpEarned = ex.xpReward;
      else if (prev.length === 0) xpEarned = Math.round(ex.xpReward * 0.25);

      const newSub = {
        id: Math.max(0, ...store.submissions.map((s) => s.id)) + 1,
        userId: user.id,
        exercise_id: ex.id,
        category: ex.category,
        mode,
        score: report.totalScore,
        layer1_score: report.layer1Score,
        layer2_score: report.layer2Score,
        passed: report.passed ? 1 : 0,
        xp_earned: xpEarned,
        file_name: '',
        exercise_title: ex.title,
        created_at: new Date().toISOString(),
      };
      store.submissions.push(newSub);
      awardBadgesAndXpLocal(user, xpEarned, { category: ex.category, score: report.totalScore });
      profile = formatUserProfile(user);
      saveStore(store);
    }
    return { report, xpEarned, user: profile };
  },

  async gradeUpload(token, exerciseId, file) {
    const store = loadStore();
    const ex = store.exercises.find((e) => e.id === exerciseId);
    if (!ex) throw new Error('Không tìm thấy bài tập.');
    const ab = await file.arrayBuffer();
    const u8 = new Uint8Array(ab);
    const isPsd =
      file.name.toLowerCase().endsWith('.psd') ||
      (u8.length >= 4 && u8[0] === 0x38 && u8[1] === 0x42 && u8[2] === 0x50 && u8[3] === 0x53);

    let parsedState;
    if (isPsd) {
      parsedState = parsePsdBuffer(u8);
    } else {
      const text = new TextDecoder('utf-8').decode(u8);
      parsedState = JSON.parse(text);
      if (!Array.isArray(parsedState?.layers)) {
        throw new Error('Tệp JSON không đúng định dạng dự án PhotoEdu (.pedu.json).');
      }
    }
    const report = gradePhotoshop(parsedState, ex.rubric);
    const res = await this.gradeStudio(token, exerciseId, { state: parsedState, dryRun: false, mode: 'upload' });
    return { ...res, report, parsedState, fileName: file.name };
  },

  async getMySubmissions(token) {
    const store = loadStore();
    const uid = getCurrentTokenUserId(token);
    const rows = store.submissions
      .filter((s) => s.userId === uid)
      .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));
    return { submissions: rows };
  },

  async getMaterials() {
    const store = loadStore();
    const man = await fetchStaticManifest();
    const baseFolders = man?.folders || STATIC_DRIVE_FOLDERS.map((f) => ({ ...f, files: [] }));
    const merged = baseFolders.map((folder) => {
      const customFiles = (store.customMaterials || [])
        .filter((m) => m.folderId === folder.id)
        .map((m) => ({
          name: m.name,
          ext: m.ext,
          size: m.size,
          url: m.dataUrl,
          updatedAt: m.updatedAt,
          isCustom: true,
        }));
      return { ...folder, files: [...(folder.files || []), ...customFiles] };
    });
    return { folders: merged };
  },

  async uploadMaterial(folderId, file) {
    const store = loadStore();
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
    store.customMaterials = store.customMaterials || [];
    store.customMaterials.push({
      folderId,
      name: file.name,
      ext,
      size: file.size,
      dataUrl,
      updatedAt: new Date().toISOString(),
    });
    saveStore(store);
    return this.getMaterials();
  },

  async deleteMaterial(folderId, filename) {
    const store = loadStore();
    store.customMaterials = (store.customMaterials || []).filter(
      (m) => !(m.folderId === folderId && m.name === filename)
    );
    saveStore(store);
    return this.getMaterials();
  },

  async getTeacherStudents(params = {}) {
    const store = loadStore();
    return { students: getStaticStudentsRows(store, params.grade, params.className) };
  },

  async resetStudentPassword(studentId, newPassword) {
    if (!newPassword || String(newPassword).length < 4) {
      throw new Error('Mật khẩu mới phải có ít nhất 4 ký tự.');
    }
    const store = loadStore();
    const st = store.users.find((u) => u.id === Number(studentId) && u.role === 'student');
    if (!st) throw new Error('Không tìm thấy tài khoản học sinh.');
    st.passwordHash = `plain:${newPassword}`;
    saveStore(store);
    return { message: `Đã đặt lại mật khẩu cho học sinh ${st.fullName} (${st.username}).` };
  },

  async getTeachers() {
    const store = loadStore();
    const teachers = store.users
      .filter((u) => u.role === 'teacher')
      .map((u) => ({
        id: u.id,
        username: u.username,
        fullName: u.fullName,
        className: u.className || 'Tổ Tin học & Mỹ thuật số',
        createdAt: u.createdAt,
      }));
    return { teachers };
  },

  async createTeacher({ username, password, fullName, department }) {
    if (!username || !password || !fullName) throw new Error('Vui lòng nhập đầy đủ Họ tên, Tên đăng nhập và Mật khẩu.');
    if (String(password).length < 4) throw new Error('Mật khẩu phải có ít nhất 4 ký tự.');
    const clean = String(username).trim().toLowerCase();
    const store = loadStore();
    if (store.users.some((u) => u.username === clean)) throw new Error('Tên đăng nhập đã tồn tại.');
    const id = Math.max(0, ...store.users.map((u) => u.id)) + 1;
    const t = {
      id,
      username: clean,
      passwordHash: `plain:${password}`,
      fullName: String(fullName).trim(),
      role: 'teacher',
      grade: null,
      className: String(department || 'Tổ Tin học & Mỹ thuật số').trim(),
      xp: 0,
      badges: [],
      completedLessons: [],
      createdAt: new Date().toISOString(),
    };
    store.users.push(t);
    saveStore(store);
    return {
      teacher: { id: t.id, username: t.username, fullName: t.fullName, className: t.className, createdAt: t.createdAt },
      message: `Đã tạo tài khoản giáo viên ${t.fullName}.`,
    };
  },

  async resetTeacherPassword(teacherId, newPassword) {
    if (!newPassword || String(newPassword).length < 4) throw new Error('Mật khẩu mới phải có ít nhất 4 ký tự.');
    const store = loadStore();
    const t = store.users.find((u) => u.id === Number(teacherId) && u.role === 'teacher');
    if (!t) throw new Error('Không tìm thấy tài khoản giáo viên.');
    t.passwordHash = `plain:${newPassword}`;
    saveStore(store);
    return { message: `Đã đặt lại mật khẩu cho giáo viên ${t.fullName} (${t.username}).` };
  },

  async deleteTeacher(token, teacherId) {
    const store = loadStore();
    const uid = getCurrentTokenUserId(token);
    if (Number(teacherId) === uid) throw new Error('Không thể tự xóa tài khoản giáo viên đang đăng nhập.');
    const teachers = store.users.filter((u) => u.role === 'teacher');
    if (teachers.length <= 1) throw new Error('Hệ thống phải giữ lại ít nhất 1 tài khoản giáo viên.');
    const target = teachers.find((u) => u.id === Number(teacherId));
    if (!target) throw new Error('Không tìm thấy tài khoản giáo viên.');
    store.users = store.users.filter((u) => u.id !== Number(teacherId));
    saveStore(store);
    return { ok: true, message: `Đã xóa tài khoản giáo viên ${target.fullName}.` };
  },

  exportCsvBlob(grade = '') {
    const store = loadStore();
    const rows = getStaticStudentsRows(store, grade, '');
    const esc = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const header = [
      'STT',
      'Họ và tên',
      'Tên đăng nhập',
      'Khối',
      'Lớp',
      'Điểm XP',
      'Cấp bậc',
      'Số bài lý thuyết đã học',
      'Làm quen & Cắt ảnh',
      'Layer & Mặt nạ',
      'Chỉnh màu & Phục chế',
      'Poster & Typography',
      'Điểm TB Thực hành',
    ];
    const lines = [header.map(esc).join(',')];
    rows.forEach((st, idx) => {
      lines.push(
        [
          idx + 1,
          st.fullName,
          st.username,
          `Khối ${st.grade}`,
          st.className,
          st.xp,
          st.levelInfo.title,
          st.lessonsCompleted,
          st.basicScore ?? '',
          st.layerMaskScore ?? '',
          st.retouchScore ?? '',
          st.posterScore ?? '',
          st.avgScore ?? '',
        ]
          .map(esc)
          .join(',')
      );
    });
    return new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  },

  getTeacherAnalytics(grade = '', className = '') {
    const store = loadStore();
    const lessonProgress = [];
    for (const u of store.users) {
      for (const lp of u.completedLessons || []) {
        lessonProgress.push({ user_id: u.id, lesson_id: lp.lesson_id });
      }
    }
    const analytics = computePhotoshopStudentAnalytics({
      users: store.users.filter((u) => u.role === 'student'),
      submissions: store.submissions,
      lessonProgress,
      exercises: store.exercises,
      gradeFilter: grade,
      classFilter: className,
    });
    return { analytics };
  },
};
