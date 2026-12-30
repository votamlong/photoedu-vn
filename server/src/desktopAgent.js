import fs from 'node:fs';
import path from 'node:path';
import { execSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { SERVER_ROOT } from './db.js';
import { exportPsdBuffer, parsePsdBuffer } from '../../shared/psdCodec.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const EXAM_WORKSPACE_DIR = path.join(SERVER_ROOT, 'exam-workspace');
export const HUD_SCRIPT_PATH = path.join(__dirname, 'examHud.ps1');
fs.mkdirSync(EXAM_WORKSPACE_DIR, { recursive: true });

const latestResults = new Map();

function queryRegDefaultValue(keyPath) {
  try {
    const out = execSync(`reg query "${keyPath}" /ve`, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
      timeout: 1500,
    });
    const m = out.match(/REG_\w+\s+([^\r\n]+)/);
    if (!m) return null;
    return m[1].trim().replace(/^"|"$/g, '');
  } catch {
    return null;
  }
}

function findPhotoshopExe() {
  // 1. Scan Program Files\Adobe for Adobe Photoshop* folders (CS5, CS6, CC 2015–2026)
  for (const adobeRoot of [
    'C:\\Program Files\\Adobe',
    'C:\\Program Files (x86)\\Adobe',
    'D:\\Program Files\\Adobe',
  ]) {
    try {
      if (fs.existsSync(adobeRoot)) {
        const dirs = fs
          .readdirSync(adobeRoot, { withFileTypes: true })
          .filter((d) => d.isDirectory() && d.name.toLowerCase().includes('photoshop'))
          .sort((a, b) => b.name.localeCompare(a.name));
        for (const d of dirs) {
          const candidate = path.join(adobeRoot, d.name, 'Photoshop.exe');
          if (fs.existsSync(candidate)) {
            return { path: candidate, label: d.name };
          }
        }
      }
    } catch {
      // ignore folder permission error
    }
  }

  // 2. Query Windows Registry App Paths\Photoshop.exe
  for (const rk of [
    'HKLM\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\Photoshop.exe',
    'HKLM\\SOFTWARE\\WOW6432Node\\Microsoft\\Windows\\CurrentVersion\\App Paths\\Photoshop.exe',
    'HKCU\\SOFTWARE\\Microsoft\\Windows\\CurrentVersion\\App Paths\\Photoshop.exe',
  ]) {
    const found = queryRegDefaultValue(rk);
    if (found && fs.existsSync(found)) {
      return { path: found, label: 'Adobe Photoshop (Desktop)' };
    }
  }

  // 3. GIMP fallback if Photoshop isn't installed
  for (const gimpDir of [
    'C:\\Program Files\\GIMP 2\\bin',
    'C:\\Program Files\\GIMP 3\\bin',
  ]) {
    try {
      if (fs.existsSync(gimpDir)) {
        const exe = fs.readdirSync(gimpDir).find((f) => /^gimp-.*\.exe$/i.test(f));
        if (exe) return { path: path.join(gimpDir, exe), label: 'GIMP (Tương thích .psd)' };
      }
    } catch {}
  }

  // 4. Default Windows file handler for .psd
  const assoc = queryRegDefaultValue('HKCR\\.psd');
  if (assoc) {
    return { path: 'default-handler', label: `Trình mở .psd mặc định (${assoc})` };
  }

  return { path: null, label: null };
}

let cachedDetection = null;
let cachedDetectionAt = 0;

export function detectInstalledPhotoshop() {
  const now = Date.now();
  if (cachedDetection && now - cachedDetectionAt < 30000) {
    return cachedDetection;
  }
  const isWindows = process.platform === 'win32';
  const ps = isWindows ? findPhotoshopExe() : { path: null, label: null };
  cachedDetection = {
    platform: process.platform,
    isWindows,
    hudSupported: isWindows && fs.existsSync(HUD_SCRIPT_PATH),
    apps: {
      photoshop: ps.path,
    },
    names: {
      photoshop: ps.label || (ps.path ? 'Adobe Photoshop (Desktop)' : 'Chưa cài đặt Adobe Photoshop'),
    },
  };
  cachedDetectionAt = now;
  return cachedDetection;
}

export function getExamFilePath(exercise, userKey = 'guest') {
  const safeUser = String(userKey).replace(/[^a-zA-Z0-9_-]/g, '_');
  const fileName = `${safeUser}-${exercise.id}.psd`;
  return {
    ext: 'psd',
    fileName,
    filePath: path.join(EXAM_WORKSPACE_DIR, fileName),
    hudConfigPath: path.join(EXAM_WORKSPACE_DIR, `${safeUser}-${exercise.id}.hud.json`),
  };
}

export function spawnExamHudBar(
  exercise,
  userKey,
  { fileName, filePath, hudConfigPath, appLabel, initialModifiedMs, token = '', apiBase = 'http://127.0.0.1:3001' }
) {
  if (process.platform !== 'win32' || !fs.existsSync(HUD_SCRIPT_PATH)) return false;

  const hudConfig = {
    exerciseId: exercise.id,
    app: 'photoshop',
    appLabel,
    title: exercise.title,
    durationSeconds: (exercise.durationMinutes || 20) * 60,
    tasks: exercise.tasks || [],
    hints: exercise.hints || [],
    fileName,
    filePath,
    initialModifiedMs,
    token,
    apiBase,
  };

  fs.writeFileSync(hudConfigPath, JSON.stringify(hudConfig, null, 2), 'utf8');

  const child = spawn(
    'cmd.exe',
    [
      '/c',
      'start',
      '""',
      'powershell.exe',
      '-NoProfile',
      '-ExecutionPolicy',
      'Bypass',
      '-STA',
      '-WindowStyle',
      'Minimized',
      '-File',
      HUD_SCRIPT_PATH,
      '-ConfigPath',
      hudConfigPath,
    ],
    { detached: true, stdio: 'ignore' }
  );
  child.unref();
  return true;
}

export async function launchDesktopPhotoshopForExercise(
  exercise,
  userKey = 'guest',
  { reset = false, launchHud = true, token = '', apiBase = 'http://127.0.0.1:3001' } = {}
) {
  fs.mkdirSync(EXAM_WORKSPACE_DIR, { recursive: true });
  const { ext, fileName, filePath, hudConfigPath } = getExamFilePath(exercise, userKey);

  if (reset || !fs.existsSync(filePath)) {
    const psdBytes = exportPsdBuffer(exercise.starterState);
    fs.writeFileSync(filePath, Buffer.from(psdBytes));
  }

  const stat = fs.statSync(filePath);
  const detected = detectInstalledPhotoshop();
  const exePath = detected.apps.photoshop;
  const appLabel = detected.names.photoshop;

  if (process.platform === 'win32') {
    if (exePath && exePath !== 'default-handler' && fs.existsSync(exePath)) {
      const child = spawn(exePath, [filePath], { detached: true, stdio: 'ignore', windowsHide: false });
      child.unref();
    } else {
      const child = spawn('cmd.exe', ['/c', 'start', '""', filePath], {
        detached: true,
        stdio: 'ignore',
        windowsHide: false,
      });
      child.unref();
    }
  } else {
    throw new Error('Tính năng mở Adobe Photoshop trên máy tính chỉ khả dụng khi chạy máy chủ trên Windows.');
  }

  let hudLaunched = false;
  if (launchHud) {
    hudLaunched = spawnExamHudBar(exercise, userKey, {
      fileName,
      filePath,
      hudConfigPath,
      appLabel,
      initialModifiedMs: stat.mtimeMs,
      token,
      apiBase,
    });
  }

  return {
    fileName,
    filePath,
    ext,
    appLabel,
    hudLaunched,
    lastModifiedMs: stat.mtimeMs,
  };
}

export function launchHudOnlyForExercise(
  exercise,
  userKey = 'guest',
  { token = '', apiBase = 'http://127.0.0.1:3001' } = {}
) {
  const { fileName, filePath, hudConfigPath } = getExamFilePath(exercise, userKey);
  if (!fs.existsSync(filePath)) {
    throw new Error('Chưa khởi tạo tệp .psd bài thi. Hãy mở Adobe Photoshop trước.');
  }
  const stat = fs.statSync(filePath);
  const detected = detectInstalledPhotoshop();
  const appLabel = detected.names.photoshop;
  const ok = spawnExamHudBar(exercise, userKey, {
    fileName,
    filePath,
    hudConfigPath,
    appLabel,
    initialModifiedMs: stat.mtimeMs,
    token,
    apiBase,
  });
  return { ok, fileName };
}

export function recordLatestDesktopResult(exerciseId, userKey, payload) {
  latestResults.set(`${userKey}:${exerciseId}`, {
    ...payload,
    updatedAt: Date.now(),
  });
}

export function pollExamFileStatus(exercise, userKey = 'guest') {
  const { fileName, filePath, ext } = getExamFilePath(exercise, userKey);
  const latestResult = latestResults.get(`${userKey}:${exercise.id}`) || null;
  if (!fs.existsSync(filePath)) {
    return { exists: false, fileName, filePath, ext, lastModifiedMs: 0, latestResult };
  }
  const stat = fs.statSync(filePath);
  return {
    exists: true,
    fileName,
    filePath,
    ext,
    sizeBytes: stat.size,
    lastModifiedMs: stat.mtimeMs,
    latestResult,
  };
}

export async function readAndParseExamFile(exercise, userKey = 'guest') {
  const { fileName, filePath } = getExamFilePath(exercise, userKey);
  const snapPath = `${filePath}.snap`;
  if (!fs.existsSync(filePath) && !fs.existsSync(snapPath)) {
    throw new Error('Chưa tìm thấy tệp .psd bài thi trên máy. Hãy bấm "Mở Adobe Photoshop trên máy tính" trước.');
  }

  let buf;
  try {
    buf = fs.readFileSync(filePath);
  } catch (err) {
    if ((err.code === 'EBUSY' || err.code === 'EACCES') && fs.existsSync(snapPath)) {
      buf = fs.readFileSync(snapPath);
    } else if (err.code === 'EBUSY' || err.code === 'EACCES') {
      throw new Error('Tệp đang được Photoshop sử dụng. Hãy nhấn Ctrl+S để lưu rồi bấm Chấm điểm lại nhé!');
    } else {
      throw err;
    }
  }

  const parsedState = parsePsdBuffer(buf);
  return { fileName, filePath, parsedState };
}
