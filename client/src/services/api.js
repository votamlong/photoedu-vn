import { staticStore } from './staticStore.js';
import {
  generatePhotoshopExerciseWithGemini,
  analyzePhotoshopSelectionWithGemini,
} from '@shared/geminiAi.js';
import { exportPsdBuffer, parsePsdBuffer } from '@shared/psdCodec.js';

export const STATIC_MODE = import.meta.env.VITE_STATIC_MODE === 'true';

const LOCAL_AGENT_BASES = ['http://127.0.0.1:3001', 'http://localhost:3001'];
let detectedAgentBase = '';

function uint8ToBase64(u8) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < u8.length; i += chunk) {
    bin += String.fromCharCode(...u8.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToUint8(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function fetchLocalAgent(path, options = {}) {
  const isRemoteHost = typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname);
  const bases = isRemoteHost
    ? (detectedAgentBase ? [detectedAgentBase] : LOCAL_AGENT_BASES)
    : [''];

  let lastErr = null;
  for (const base of bases) {
    try {
      const headers = { ...(options.headers || {}) };
      if (!isRemoteHost) {
        const token = getToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      }
      if (options.body && !(options.body instanceof FormData) && !headers['Content-Type']) {
        headers['Content-Type'] = 'application/json';
      }
      const res = await fetch(`${base}${path}`, { ...options, headers });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json') ? await res.json() : null;
      if (!res.ok) {
        throw new Error(data?.error || `Lỗi Local Agent (${res.status})`);
      }
      if (isRemoteHost && base) detectedAgentBase = base;
      return data;
    } catch (err) {
      lastErr = err;
    }
  }
  throw lastErr || new Error('Chưa kết nối được PhotoEdu Local Agent (cổng 3001).');
}

let resolvedStaticMode = null;

function isStaticHost() {
  if (typeof window === 'undefined') return STATIC_MODE;
  const host = window.location.hostname;
  return host.endsWith('.github.io') || window.location.protocol === 'file:';
}

export async function detectStaticMode() {
  if (resolvedStaticMode !== null) return resolvedStaticMode;
  if (isStaticHost()) {
    resolvedStaticMode = true;
    return true;
  }
  try {
    const res = await fetch('/api/health', { method: 'GET' });
    if (!res.ok) {
      resolvedStaticMode = STATIC_MODE;
      return resolvedStaticMode;
    }
    const data = await res.json();
    resolvedStaticMode = !data.liveDb && STATIC_MODE;
  } catch {
    resolvedStaticMode = STATIC_MODE;
  }
  return resolvedStaticMode;
}

export function isStaticModeActive() {
  return resolvedStaticMode === true || isStaticHost();
}

export function getToken() {
  return localStorage.getItem('photoedu_token');
}

export function setToken(token) {
  if (token) localStorage.setItem('photoedu_token', token);
  else localStorage.removeItem('photoedu_token');
}

export async function apiFetch(path, options = {}) {
  const token = getToken();
  const isFormData = options.body instanceof FormData;
  const headers = {
    ...(isFormData ? {} : { 'Content-Type': 'application/json' }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(path, { ...options, headers });
  const contentType = res.headers.get('content-type') || '';
  let data = null;
  if (contentType.includes('application/json')) {
    data = await res.json();
  }
  if (!res.ok) {
    throw new Error(data?.error || `Lỗi máy chủ (${res.status})`);
  }
  return data;
}

async function runOrStatic(onlineFn, offlineFn) {
  const useStatic = await detectStaticMode();
  if (useStatic) return offlineFn();
  return onlineFn();
}

export const api = {
  getHealth: async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) return res.json();
    } catch {}
    return { ok: true, liveDb: false, mode: 'static-fallback' };
  },

  register: (payload) =>
    runOrStatic(
      () => apiFetch('/api/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
      () => staticStore.register(payload)
    ),
  login: (payload) =>
    runOrStatic(
      () => apiFetch('/api/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
      () => staticStore.login(payload)
    ),
  me: () =>
    runOrStatic(
      () => apiFetch('/api/auth/me'),
      () => staticStore.me(getToken())
    ),
  changePassword: (payload) =>
    runOrStatic(
      () => apiFetch('/api/auth/change-password', { method: 'POST', body: JSON.stringify(payload) }),
      () => staticStore.changePassword(getToken(), payload)
    ),

  getLessons: (params = {}) =>
    runOrStatic(
      () => {
        const q = new URLSearchParams(params).toString();
        return apiFetch(`/api/lessons${q ? `?${q}` : ''}`);
      },
      () => staticStore.getLessons(params)
    ),
  completeLesson: (id, payload) =>
    runOrStatic(
      () => apiFetch(`/api/lessons/${id}/complete`, { method: 'POST', body: JSON.stringify(payload) }),
      () => staticStore.completeLesson(getToken(), id, payload)
    ),

  getExercises: (params = {}) =>
    runOrStatic(
      () => {
        const q = new URLSearchParams(params).toString();
        return apiFetch(`/api/exercises${q ? `?${q}` : ''}`);
      },
      () => staticStore.getExercises(params)
    ),
  createExercise: (payload) =>
    runOrStatic(
      () => apiFetch('/api/exercises', { method: 'POST', body: JSON.stringify(payload) }),
      () => staticStore.createExercise(payload)
    ),
  updateExercise: (id, payload) =>
    runOrStatic(
      () => apiFetch(`/api/exercises/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
      () => staticStore.updateExercise(id, payload)
    ),
  deleteExercise: (id) =>
    runOrStatic(
      () => apiFetch(`/api/exercises/${id}`, { method: 'DELETE' }),
      () => staticStore.deleteExercise(id)
    ),

  gradeStudio: (exerciseId, payload) =>
    runOrStatic(
      () => apiFetch(`/api/grade/${exerciseId}`, { method: 'POST', body: JSON.stringify(payload) }),
      () => staticStore.gradeStudio(getToken(), exerciseId, payload)
    ),
  gradeUpload: async (exerciseId, file) =>
    runOrStatic(
      () => {
        const fd = new FormData();
        fd.append('file', file);
        return apiFetch(`/api/grade/${exerciseId}/upload`, { method: 'POST', body: fd });
      },
      () => staticStore.gradeUpload(getToken(), exerciseId, file)
    ),
  getMySubmissions: () =>
    runOrStatic(
      () => apiFetch('/api/submissions/my'),
      () => staticStore.getMySubmissions(getToken())
    ),

  getMaterials: () =>
    runOrStatic(
      () => apiFetch('/api/materials'),
      () => staticStore.getMaterials()
    ),
  uploadMaterial: (folderId, file) =>
    runOrStatic(
      () => {
        const fd = new FormData();
        fd.append('folderId', folderId);
        fd.append('file', file);
        return apiFetch('/api/materials/upload', { method: 'POST', body: fd });
      },
      () => staticStore.uploadMaterial(folderId, file)
    ),
  deleteMaterial: (folderId, filename) =>
    runOrStatic(
      () => apiFetch(`/api/materials/${encodeURIComponent(folderId)}/${encodeURIComponent(filename)}`, { method: 'DELETE' }),
      () => staticStore.deleteMaterial(folderId, filename)
    ),

  getTeacherStudents: (params = {}) =>
    runOrStatic(
      () => {
        const q = new URLSearchParams(params).toString();
        return apiFetch(`/api/teacher/students${q ? `?${q}` : ''}`);
      },
      () => staticStore.getTeacherStudents(params)
    ),
  resetStudentPassword: (studentId, newPassword) =>
    runOrStatic(
      () => apiFetch(`/api/teacher/students/${studentId}/reset-password`, { method: 'POST', body: JSON.stringify({ newPassword }) }),
      () => staticStore.resetStudentPassword(studentId, newPassword)
    ),

  getTeachers: () =>
    runOrStatic(
      () => apiFetch('/api/teacher/teachers'),
      () => staticStore.getTeachers()
    ),
  createTeacher: (payload) =>
    runOrStatic(
      () => apiFetch('/api/teacher/teachers', { method: 'POST', body: JSON.stringify(payload) }),
      () => staticStore.createTeacher(payload)
    ),
  resetTeacherPassword: (teacherId, newPassword) =>
    runOrStatic(
      () => apiFetch(`/api/teacher/teachers/${teacherId}/reset-password`, { method: 'POST', body: JSON.stringify({ newPassword }) }),
      () => staticStore.resetTeacherPassword(teacherId, newPassword)
    ),
  deleteTeacher: (teacherId) =>
    runOrStatic(
      () => apiFetch(`/api/teacher/teachers/${teacherId}`, { method: 'DELETE' }),
      () => staticStore.deleteTeacher(getToken(), teacherId)
    ),

  getTeacherAnalytics: (params = {}) =>
    runOrStatic(
      () => {
        const q = new URLSearchParams(params).toString();
        return apiFetch(`/api/teacher/analytics${q ? `?${q}` : ''}`);
      },
      () => Promise.resolve(staticStore.getTeacherAnalytics(params.grade || '', params.className || ''))
    ),

  // IMPORTANT: When the teacher provides a Gemini API Key in the browser, always call
  // generativelanguage.googleapis.com directly from the browser so Cloudflare edge IPs
  // never trigger "User location is not supported for the API use."
  aiGenerateExercise: async (payload) => {
    const clientKey = String(payload?.apiKey || '').trim();
    if (clientKey) {
      return generatePhotoshopExerciseWithGemini({
        apiKey: clientKey,
        model: payload.model || 'gemini-4-hydrogen',
        category: payload.category || 'poster-typo',
        grade: Number(payload.grade || 8),
        level: payload.level || 'kha',
        folderId: payload.folderId || '',
        topic: payload.topic || '',
        focusSkills: payload.focusSkills || '',
      });
    }
    const useStatic = await detectStaticMode();
    if (useStatic) {
      throw new Error('Vui lòng nhập Gemini API Key vào ô phía trên để tạo bài tập bằng AI.');
    }
    return apiFetch('/api/teacher/ai/generate-problem', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  aiAnalyzeStudents: async (payload) => {
    const clientKey = String(payload?.apiKey || '').trim();
    if (clientKey) {
      const { analytics } = await api.getTeacherAnalytics({
        grade: payload.grade || '',
        className: payload.className || '',
      });
      const result = await analyzePhotoshopSelectionWithGemini({
        apiKey: clientKey,
        model: payload.model || 'gemini-4-hydrogen',
        analytics,
        targetExam: payload.targetExam || 'Đội tuyển Thiết kế Đồ họa / Chứng chỉ Photoshop ACP',
        gradeFilter: payload.grade || '',
      });
      return { ...result, analytics };
    }
    const useStatic = await detectStaticMode();
    if (useStatic) {
      throw new Error('Vui lòng nhập Gemini API Key vào ô phía trên để chạy Cố vấn AI.');
    }
    return apiFetch('/api/teacher/ai/analyze-students', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  downloadCsvReport: async (grade = '') => {
    const useStatic = await detectStaticMode();
    if (useStatic) {
      const blob = staticStore.exportCsvBlob(grade);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'Bang-diem-PhotoEdu-VN.csv';
      a.click();
      URL.revokeObjectURL(url);
      return;
    }
    const token = getToken();
    const res = await fetch(`/api/teacher/export-csv${grade ? `?grade=${grade}` : ''}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) throw new Error('Không thể xuất báo cáo CSV');
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'Bang-diem-PhotoEdu-VN.csv';
    a.click();
    URL.revokeObjectURL(url);
  },

  downloadProjectJson(ex, type = 'starter') {
    const state = type === 'solution' ? ex.solutionState : ex.starterState;
    const prefix = type === 'solution' ? 'LoiGiai' : 'BaiTap';
    const payload = {
      format: 'photoedu-project',
      version: 1,
      exerciseId: ex.id,
      title: ex.title,
      exportedAt: new Date().toISOString(),
      ...state,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${prefix}-${ex.id}.pedu.json`;
    a.click();
    URL.revokeObjectURL(url);
  },

  downloadPsdStarter(ex, type = 'starter') {
    const state = type === 'solution' ? ex.solutionState : ex.starterState;
    const prefix = type === 'solution' ? 'LoiGiai' : 'BaiTap';
    const bytes = exportPsdBuffer(state);
    const blob = new Blob([bytes], { type: 'application/octet-stream' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${prefix}-${ex.id}.psd`;
    a.click();
    URL.revokeObjectURL(url);
  },

  async getDesktopAgentStatus() {
    try {
      return await fetchLocalAgent('/api/desktop-agent/status');
    } catch {
      return {
        available: false,
        isWindows: typeof navigator !== 'undefined' && navigator.userAgent.includes('Windows'),
        apps: {},
        names: {},
      };
    }
  },

  async launchDesktopPhotoshop(exerciseId, { reset = false, launchHud = true, exercise = null } = {}) {
    const isRemoteHost = typeof window !== 'undefined' && !['localhost', '127.0.0.1'].includes(window.location.hostname);
    try {
      const ex = exercise;
      let fileBase64 = '';
      let fileName = '';
      if (ex && isRemoteHost) {
        fileName = `photoedu-${ex.id}.psd`;
        const bytes = exportPsdBuffer(ex.starterState);
        fileBase64 = uint8ToBase64(bytes);
      }

      return await fetchLocalAgent(`/api/desktop-agent/launch/${exerciseId}`, {
        method: 'POST',
        body: JSON.stringify({
          reset,
          launchHud,
          app: 'photoshop',
          title: ex?.title,
          durationSeconds: (ex?.durationMinutes || 20) * 60,
          tasks: ex?.tasks || [],
          hints: ex?.hints || [],
          fileName,
          fileBase64,
        }),
      });
    } catch (err) {
      if (isRemoteHost) {
        throw new Error(
          'Chưa kết nối được PhotoEdu Local Agent trên máy tính (cổng 3001). Hãy tải & chạy PhotoEdu-Local-Agent.zip (hoặc start.bat), rồi bấm Kiểm tra lại.'
        );
      }
      throw err;
    }
  },

  async launchDesktopHudOnly(exerciseId) {
    return fetchLocalAgent(`/api/desktop-agent/hud/${exerciseId}`, { method: 'POST' });
  },

  async pollDesktopExamFile(exerciseId) {
    try {
      return await fetchLocalAgent(`/api/desktop-agent/poll/${exerciseId}`);
    } catch {
      return { exists: false };
    }
  },

  async collectAndGradeDesktopExam(exerciseId, { dryRun = false } = {}) {
    const res = await fetchLocalAgent(`/api/desktop-agent/collect/${exerciseId}`, {
      method: 'POST',
      body: JSON.stringify({ dryRun }),
    });

    if (res?.portable && res?.fileBase64) {
      const uint8 = base64ToUint8(res.fileBase64);
      const parsedState = parsePsdBuffer(uint8);
      const gradeRes = await api.gradeStudio(exerciseId, {
        state: parsedState,
        dryRun,
        mode: 'icdl-desktop',
        fileName: res.fileName || '',
      });
      return { ...gradeRes, parsedState, fileName: res.fileName };
    }
    return res;
  },
};
