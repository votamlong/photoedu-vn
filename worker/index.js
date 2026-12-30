import { DRIVE_FOLDERS, calculateLevelFromXp } from '../shared/constants.js';
import { LESSONS } from '../shared/lessonsData.js';
import { EXERCISES } from '../shared/exercisesData.js';
import { gradePhotoshop } from '../shared/autoGrader.js';
import { computePhotoshopStudentAnalytics } from '../shared/studentAnalytics.js';
import {
  generatePhotoshopExerciseWithGemini,
  analyzePhotoshopSelectionWithGemini,
} from '../shared/geminiAi.js';
import { exportPsdBuffer, parsePsdBuffer } from '../shared/psdCodec.js';
import { handleGithubDbApi } from './githubRouter.js';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

function corsHeaders(request) {
  const origin = request.headers.get('Origin') || '*';
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Private-Network': 'true',
  };
}

function jsonResponse(data, status = 200, request = null) {
  const headers = {
    'Content-Type': 'application/json; charset=utf-8',
    ...(request ? corsHeaders(request) : {}),
  };
  return new Response(JSON.stringify(data), { status, headers });
}

function bytesToHex(bytes) {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) {
    out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  }
  return out;
}

function base64UrlEncode(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(str) {
  const pad = str.length % 4 === 0 ? '' : '='.repeat(4 - (str.length % 4));
  const bin = atob(str.replace(/-/g, '+').replace(/_/g, '/') + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function arrayBufferToBase64(ab) {
  const bytes = new Uint8Array(ab);
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToUint8(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function hashPassword(password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMat = await crypto.subtle.importKey('raw', encoder.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 10000, hash: 'SHA-256' },
    keyMat,
    256
  );
  return `pbkdf2:${bytesToHex(salt)}:${bytesToHex(new Uint8Array(bits))}`;
}

async function verifyPassword(password, stored) {
  if (!stored || !stored.startsWith('pbkdf2:')) return false;
  const [, saltHex, hashHex] = stored.split(':');
  const salt = hexToBytes(saltHex);
  const keyMat = await crypto.subtle.importKey('raw', encoder.encode(String(password)), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 10000, hash: 'SHA-256' },
    keyMat,
    256
  );
  return bytesToHex(new Uint8Array(bits)) === hashHex;
}

async function signJwt(payload, secret) {
  const header = base64UrlEncode(encoder.encode(JSON.stringify({ alg: 'HS256', typ: 'JWT' })));
  const body = base64UrlEncode(
    encoder.encode(
      JSON.stringify({
        ...payload,
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 60 * 60 * 24 * 7,
      })
    )
  );
  const signingInput = `${header}.${body}`;
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(signingInput));
  return `${signingInput}.${base64UrlEncode(new Uint8Array(sig))}`;
}

async function verifyJwt(token, secret) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, sig] = parts;
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    );
    const ok = await crypto.subtle.verify('HMAC', key, base64UrlDecode(sig), encoder.encode(`${header}.${body}`));
    if (!ok) return null;
    const payload = JSON.parse(decoder.decode(base64UrlDecode(body)));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) return null;
    return payload;
  } catch {
    return null;
  }
}

let d1SchemaReady = false;

async function ensureD1Ready(db) {
  if (d1SchemaReady) return;
  const statements = [
    `CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      role TEXT NOT NULL CHECK(role IN ('student', 'teacher')),
      grade INTEGER,
      class_name TEXT DEFAULT '',
      xp INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS lesson_progress (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      lesson_id TEXT NOT NULL,
      quiz_score INTEGER NOT NULL DEFAULT 0,
      quiz_total INTEGER NOT NULL DEFAULT 0,
      completed_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, lesson_id)
    )`,
    `CREATE TABLE IF NOT EXISTS exercises (
      id TEXT PRIMARY KEY,
      category TEXT NOT NULL,
      grade INTEGER NOT NULL,
      level TEXT NOT NULL,
      folder_id TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      xp_reward INTEGER NOT NULL DEFAULT 80,
      duration_minutes INTEGER NOT NULL DEFAULT 20,
      tasks_json TEXT NOT NULL,
      hints_json TEXT NOT NULL,
      starter_json TEXT NOT NULL,
      solution_json TEXT NOT NULL,
      rubric_json TEXT NOT NULL,
      created_by INTEGER,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      exercise_id TEXT NOT NULL,
      category TEXT NOT NULL,
      mode TEXT NOT NULL DEFAULT 'studio',
      score REAL NOT NULL,
      layer1_score REAL NOT NULL,
      layer2_score REAL NOT NULL,
      passed INTEGER NOT NULL DEFAULT 0,
      xp_earned INTEGER NOT NULL DEFAULT 0,
      report_json TEXT NOT NULL,
      submitted_state_json TEXT,
      file_name TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
    `CREATE TABLE IF NOT EXISTS badges (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      badge_id TEXT NOT NULL,
      earned_at TEXT NOT NULL DEFAULT (datetime('now')),
      UNIQUE(user_id, badge_id)
    )`,
    `CREATE TABLE IF NOT EXISTS custom_materials (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      folder_id TEXT NOT NULL,
      file_name TEXT NOT NULL,
      ext TEXT NOT NULL,
      size INTEGER NOT NULL,
      mime_type TEXT NOT NULL,
      content_base64 TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    )`,
  ];

  for (const sql of statements) {
    await db.prepare(sql).run();
  }

  for (const ex of EXERCISES) {
    await db
      .prepare(
        `INSERT OR IGNORE INTO exercises (id, category, grade, level, folder_id, title, description, xp_reward, duration_minutes, tasks_json, hints_json, starter_json, solution_json, rubric_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        ex.id,
        ex.category,
        ex.grade,
        ex.level,
        ex.folderId,
        ex.title,
        ex.description,
        ex.xpReward,
        ex.durationMinutes,
        JSON.stringify(ex.tasks),
        JSON.stringify(ex.hints),
        JSON.stringify(ex.starterState),
        JSON.stringify(ex.solutionState),
        JSON.stringify(ex.rubric)
      )
      .run();
  }

  const teacher = await db.prepare('SELECT id FROM users WHERE username = ?').bind('giaovien').first();
  if (!teacher) {
    const passHash = await hashPassword('123456');
    const demoUsers = [
      { username: 'giaovien', fullName: 'Cô Nguyễn Thị Lan', role: 'teacher', grade: null, className: 'Tổ Tin học & Mỹ thuật số', xp: 0 },
      { username: 'hocsinh', fullName: 'Nguyễn Minh Quân', role: 'student', grade: 7, className: '7A1', xp: 210 },
      { username: 'hocsinh6', fullName: 'Trần Bảo Ngọc', role: 'student', grade: 6, className: '6A2', xp: 95 },
      { username: 'hocsinh8', fullName: 'Lê Hoàng Nam', role: 'student', grade: 8, className: '8A1', xp: 340 },
      { username: 'hocsinh9', fullName: 'Phạm Thu Hà', role: 'student', grade: 9, className: '9A3', xp: 520 },
    ];
    for (const u of demoUsers) {
      await db
        .prepare('INSERT OR IGNORE INTO users (username, password_hash, full_name, role, grade, class_name, xp) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(u.username, passHash, u.fullName, u.role, u.grade, u.className, u.xp)
        .run();
    }

    const hs = await db.prepare('SELECT id FROM users WHERE username = ?').bind('hocsinh').first();
    const hs8 = await db.prepare('SELECT id FROM users WHERE username = ?').bind('hocsinh8').first();
    const hs9 = await db.prepare('SELECT id FROM users WHERE username = ?').bind('hocsinh9').first();
    if (hs) {
      await db.prepare('INSERT OR IGNORE INTO lesson_progress (user_id, lesson_id, quiz_score, quiz_total) VALUES (?, ?, ?, ?)').bind(hs.id, 'icdl-tiet-08', 1, 1).run();
      await db.prepare('INSERT OR IGNORE INTO badges (user_id, badge_id) VALUES (?, ?)').bind(hs.id, 'first-step').run();
      await db
        .prepare('INSERT INTO submissions (user_id, exercise_id, category, mode, score, layer1_score, layer2_score, passed, xp_earned, report_json, file_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(hs.id, 'ex-ps-1', 'lam-quen', 'studio', 9.2, 2.8, 6.4, 1, 70, '{}', '')
        .run();
    }
    if (hs8) {
      await db.prepare('INSERT OR IGNORE INTO badges (user_id, badge_id) VALUES (?, ?)').bind(hs8.id, 'layer-master').run();
      await db
        .prepare('INSERT INTO submissions (user_id, exercise_id, category, mode, score, layer1_score, layer2_score, passed, xp_earned, report_json, file_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(hs8.id, 'ex-ps-5', 'layer-mask', 'studio', 9.6, 3.0, 6.6, 1, 100, '{}', '')
        .run();
    }
    if (hs9) {
      await db.prepare('INSERT OR IGNORE INTO badges (user_id, badge_id) VALUES (?, ?)').bind(hs9.id, 'poster-creator').run();
      await db.prepare('INSERT OR IGNORE INTO badges (user_id, badge_id) VALUES (?, ?)').bind(hs9.id, 'perfect-ten').run();
      await db
        .prepare('INSERT INTO submissions (user_id, exercise_id, category, mode, score, layer1_score, layer2_score, passed, xp_earned, report_json, file_name) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
        .bind(hs9.id, 'ex-ps-10', 'poster-typo', 'studio', 10.0, 3.0, 7.0, 1, 150, '{}', '')
        .run();
    }
  }

  d1SchemaReady = true;
}

function formatExerciseRow(row) {
  const seedMeta = EXERCISES.find((e) => e.id === row.id);
  return {
    id: row.id,
    tiet: seedMeta?.tiet ?? null,
    ppctLabel: seedMeta?.ppctLabel ?? null,
    category: row.category,
    grade: row.grade,
    level: row.level,
    folderId: row.folder_id,
    title: row.title,
    description: row.description,
    xpReward: row.xp_reward,
    durationMinutes: row.duration_minutes,
    tasks: JSON.parse(row.tasks_json),
    hints: JSON.parse(row.hints_json),
    starterState: JSON.parse(row.starter_json),
    solutionState: JSON.parse(row.solution_json),
    rubric: JSON.parse(row.rubric_json),
    createdBy: row.created_by ?? null,
    createdAt: row.created_at,
  };
}

async function getUserProfile(db, userId) {
  const user = await db
    .prepare('SELECT id, username, full_name, role, grade, class_name, xp, created_at FROM users WHERE id = ?')
    .bind(userId)
    .first();
  if (!user) return null;
  const badgesRes = await db.prepare('SELECT badge_id, earned_at FROM badges WHERE user_id = ?').bind(userId).all();
  const lessonsRes = await db
    .prepare('SELECT lesson_id, quiz_score, quiz_total, completed_at FROM lesson_progress WHERE user_id = ?')
    .bind(userId)
    .all();

  return {
    id: user.id,
    username: user.username,
    fullName: user.full_name,
    role: user.role,
    grade: user.grade,
    className: user.class_name,
    xp: user.xp,
    levelInfo: calculateLevelFromXp(user.xp),
    badges: badgesRes.results || [],
    completedLessons: lessonsRes.results || [],
  };
}

async function awardBadgesAndXp(db, userId, xpGain, ctx = {}) {
  if (xpGain > 0) {
    await db.prepare('UPDATE users SET xp = xp + ? WHERE id = ?').bind(xpGain, userId).run();
  }
  const user = await db.prepare('SELECT xp FROM users WHERE id = ?').bind(userId).first();
  const give = async (badgeId) => {
    await db.prepare('INSERT OR IGNORE INTO badges (user_id, badge_id) VALUES (?, ?)').bind(userId, badgeId).run();
  };
  if (ctx.lessonCompleted) await give('first-step');
  if (ctx.category === 'layer-mask' && ctx.score >= 8) await give('layer-master');
  if (ctx.category === 'chinh-mau' && ctx.score >= 8) await give('color-artist');
  if (ctx.category === 'poster-typo' && ctx.score >= 8) await give('poster-creator');
  if (ctx.score >= 10) await give('perfect-ten');
  if ((user?.xp || 0) >= 500) await give('acp-ready');
}

async function computeD1Analytics(db, gradeFilter, classFilter) {
  const usersRes = await db
    .prepare("SELECT id, username, full_name, role, grade, class_name, xp FROM users WHERE role = 'student'")
    .all();
  const subsRes = await db
    .prepare('SELECT id, user_id, exercise_id, category, mode, score, passed, created_at FROM submissions')
    .all();
  const lessonRes = await db.prepare('SELECT user_id, lesson_id FROM lesson_progress').all();
  const exRes = await db.prepare('SELECT id, category, grade, level, title FROM exercises').all();
  return computePhotoshopStudentAnalytics({
    users: usersRes.results || [],
    submissions: subsRes.results || [],
    lessonProgress: lessonRes.results || [],
    exercises: exRes.results || [],
    gradeFilter: gradeFilter || '',
    classFilter: classFilter || '',
  });
}

async function handleApi(request, env, ctx, fetchImpl = fetch) {
  const url = new URL(request.url);
  if (request.method === 'OPTIONS') {
    return new Response(null, { status: 204, headers: corsHeaders(request) });
  }

  const hasD1 = Boolean(env.DB);
  const hasGithubDb = Boolean(env.GITHUB_TOKEN);
  const dbRepo = env.GITHUB_DB_REPO || 'votamlong/photoedu-db';
  const dbMode = hasGithubDb ? 'github-db' : hasD1 ? 'cloudflare-d1' : 'static-fallback';
  const secret = env.JWT_SECRET || 'photoedu-vn-cloudflare-jwt-secret-2026';

  if (url.pathname === '/api/health') {
    return jsonResponse(
      {
        ok: true,
        service: 'PhotoEdu VN Cloudflare Worker',
        liveDb: hasGithubDb || hasD1,
        mode: dbMode,
        repo: hasGithubDb ? dbRepo : null,
        hasServerGeminiKey: Boolean(env.GEMINI_API_KEY),
        timestamp: new Date().toISOString(),
      },
      200,
      request
    );
  }

  const authHeader = request.headers.get('Authorization') || '';
  const bearer = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
  const authUser = bearer ? await verifyJwt(bearer, secret) : null;

  // Common read-only routes
  if (url.pathname === '/api/lessons' && request.method === 'GET') {
    let list = LESSONS;
    const category = url.searchParams.get('category');
    const grade = url.searchParams.get('grade');
    const level = url.searchParams.get('level');
    const chapterId = url.searchParams.get('chapterId');
    if (category) list = list.filter((l) => l.category === category);
    if (grade) list = list.filter((l) => l.grade === Number(grade) || l.grades?.includes(Number(grade)));
    if (level) list = list.filter((l) => l.level === level);
    if (chapterId) list = list.filter((l) => l.chapterId === chapterId);
    return jsonResponse({ lessons: list }, 200, request);
  }

  if (hasGithubDb) {
    const ghResponse = await handleGithubDbApi({
      request,
      env,
      url,
      authUser,
      secret,
      hashPassword,
      verifyPassword,
      signJwt,
      jsonResponse,
      corsHeaders,
      fetchImpl,
    });
    if (ghResponse) return ghResponse;
  }

  if (!hasD1) {
    if (url.pathname === '/api/exercises' && request.method === 'GET') {
      let list = EXERCISES;
      const category = url.searchParams.get('category');
      const grade = url.searchParams.get('grade');
      const level = url.searchParams.get('level');
      if (category) list = list.filter((e) => e.category === category);
      if (grade) list = list.filter((e) => String(e.grade) === String(grade));
      if (level) list = list.filter((e) => e.level === level);
      return jsonResponse({ exercises: list }, 200, request);
    }

    if (url.pathname === '/api/materials' && request.method === 'GET') {
      if (env.ASSETS) {
        try {
          const manRes = await env.ASSETS.fetch(new Request(`${url.origin}/materials-manifest.json`));
          if (manRes.ok) {
            const parsed = await manRes.json();
            return jsonResponse({ folders: parsed.folders || DRIVE_FOLDERS.map((f) => ({ ...f, files: [] })) }, 200, request);
          }
        } catch {}
      }
      return jsonResponse({ folders: DRIVE_FOLDERS.map((f) => ({ ...f, files: [] })) }, 200, request);
    }

    return jsonResponse(
      {
        error: 'Cloudflare Worker chưa cấu hình GITHUB_TOKEN (kho GitHub DB) hoặc D1 database.',
        staticFallbackRecommended: true,
      },
      503,
      request
    );
  }

  // ==================== CLOUDFLARE D1 LIVE DATABASE MODE ====================
  await ensureD1Ready(env.DB);
  const db = env.DB;

  if (url.pathname === '/api/auth/register' && request.method === 'POST') {
    const { username, password, fullName, grade, className } = await request.json();
    if (!username || !password || !fullName) {
      return jsonResponse({ error: 'Vui lòng nhập đầy đủ Họ tên, Tên đăng nhập và Mật khẩu.' }, 400, request);
    }
    if (String(password).length < 4) {
      return jsonResponse({ error: 'Mật khẩu phải có ít nhất 4 ký tự.' }, 400, request);
    }
    const cleanUser = String(username).trim().toLowerCase();
    const existing = await db.prepare('SELECT id FROM users WHERE username = ?').bind(cleanUser).first();
    if (existing) return jsonResponse({ error: 'Tên đăng nhập đã tồn tại. Hãy chọn tên khác.' }, 409, request);

    const passHash = await hashPassword(password);
    const parsedGrade = [6, 7, 8, 9].includes(Number(grade)) ? Number(grade) : 6;
    const cleanClass = String(className || `${parsedGrade}A1`).trim();
    const res = await db
      .prepare('INSERT INTO users (username, password_hash, full_name, role, grade, class_name, xp) VALUES (?, ?, ?, ?, ?, ?, 0)')
      .bind(cleanUser, passHash, String(fullName).trim(), 'student', parsedGrade, cleanClass)
      .run();

    const userId = res.meta?.last_row_id;
    const profile = await getUserProfile(db, userId);
    const token = await signJwt(
      { id: profile.id, username: profile.username, role: profile.role, fullName: profile.fullName, grade: profile.grade, className: profile.className },
      secret
    );
    return jsonResponse({ token, user: profile }, 201, request);
  }

  if (url.pathname === '/api/auth/login' && request.method === 'POST') {
    const { username, password } = await request.json();
    if (!username || !password) return jsonResponse({ error: 'Vui lòng nhập Tên đăng nhập và Mật khẩu.' }, 400, request);
    const cleanUser = String(username).trim().toLowerCase();
    const user = await db.prepare('SELECT * FROM users WHERE username = ?').bind(cleanUser).first();
    if (!user || !(await verifyPassword(password, user.password_hash))) {
      return jsonResponse({ error: 'Sai tên đăng nhập hoặc mật khẩu.' }, 401, request);
    }
    const profile = await getUserProfile(db, user.id);
    const token = await signJwt(
      { id: profile.id, username: profile.username, role: profile.role, fullName: profile.fullName, grade: profile.grade, className: profile.className },
      secret
    );
    return jsonResponse({ token, user: profile }, 200, request);
  }

  if (url.pathname === '/api/auth/me' && request.method === 'GET') {
    if (!authUser) return jsonResponse({ error: 'Chưa đăng nhập.' }, 401, request);
    const profile = await getUserProfile(db, authUser.id);
    if (!profile) return jsonResponse({ error: 'Tài khoản không tồn tại.' }, 404, request);
    return jsonResponse({ user: profile }, 200, request);
  }

  if (url.pathname === '/api/auth/change-password' && request.method === 'POST') {
    if (!authUser) return jsonResponse({ error: 'Chưa đăng nhập.' }, 401, request);
    const { currentPassword, newPassword } = await request.json();
    if (!currentPassword || !newPassword) return jsonResponse({ error: 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.' }, 400, request);
    if (String(newPassword).length < 4) return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
    const userRow = await db.prepare('SELECT id, password_hash FROM users WHERE id = ?').bind(authUser.id).first();
    if (!userRow || !(await verifyPassword(currentPassword, userRow.password_hash))) {
      return jsonResponse({ error: 'Mật khẩu hiện tại không đúng.' }, 400, request);
    }
    const nextHash = await hashPassword(newPassword);
    await db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(nextHash, authUser.id).run();
    return jsonResponse({ message: 'Đổi mật khẩu thành công!' }, 200, request);
  }

  const lessonMatch = url.pathname.match(/^\/api\/lessons\/([^/]+)\/complete$/);
  if (lessonMatch && request.method === 'POST') {
    if (!authUser) return jsonResponse({ error: 'Chưa đăng nhập.' }, 401, request);
    const lessonId = decodeURIComponent(lessonMatch[1]);
    const lesson = LESSONS.find((l) => l.id === lessonId);
    if (!lesson) return jsonResponse({ error: 'Không tìm thấy bài học.' }, 404, request);
    const { quizScore = 0, quizTotal = 0 } = await request.json().catch(() => ({}));
    const existing = await db.prepare('SELECT id FROM lesson_progress WHERE user_id = ? AND lesson_id = ?').bind(authUser.id, lessonId).first();
    let xpEarned = 0;
    if (!existing) {
      xpEarned = 30;
      await db.prepare('INSERT INTO lesson_progress (user_id, lesson_id, quiz_score, quiz_total) VALUES (?, ?, ?, ?)').bind(authUser.id, lessonId, quizScore, quizTotal).run();
      await awardBadgesAndXp(db, authUser.id, xpEarned, { lessonCompleted: true });
    } else {
      await db.prepare("UPDATE lesson_progress SET quiz_score = MAX(quiz_score, ?), quiz_total = ?, completed_at = datetime('now') WHERE id = ?").bind(quizScore, quizTotal, existing.id).run();
    }
    const profile = await getUserProfile(db, authUser.id);
    return jsonResponse({ xpEarned, user: profile }, 200, request);
  }

  if (url.pathname === '/api/exercises' && request.method === 'GET') {
    let sql = 'SELECT * FROM exercises WHERE 1=1';
    const params = [];
    const category = url.searchParams.get('category');
    const grade = url.searchParams.get('grade');
    const level = url.searchParams.get('level');
    if (category) {
      sql += ' AND category = ?';
      params.push(category);
    }
    if (grade) {
      sql += ' AND grade = ?';
      params.push(Number(grade));
    }
    if (level) {
      sql += ' AND level = ?';
      params.push(level);
    }
    sql += ' ORDER BY grade ASC, id ASC';
    const rows = await db.prepare(sql).bind(...params).all();
    const list = (rows.results || [])
      .map(formatExerciseRow)
      .sort((a, b) => (a.tiet || 99) - (b.tiet || 99) || a.grade - b.grade);
    return jsonResponse({ exercises: list }, 200, request);
  }

  const starterMatch = url.pathname.match(/^\/api\/exercises\/([^/]+)\/starter-file$/);
  if (starterMatch && request.method === 'GET') {
    const id = decodeURIComponent(starterMatch[1]);
    const row = await db.prepare('SELECT * FROM exercises WHERE id = ?').bind(id).first();
    if (!row) return jsonResponse({ error: 'Không tìm thấy bài tập.' }, 404, request);
    const ex = formatExerciseRow(row);
    const isSol = url.searchParams.get('type') === 'solution';
    const format = String(url.searchParams.get('format') || 'psd').toLowerCase();
    const state = isSol ? ex.solutionState : ex.starterState;
    const prefix = isSol ? 'LoiGiai' : 'BaiTap';

    if (format === 'json') {
      const payload = {
        format: 'photoedu-project',
        version: 1,
        exerciseId: ex.id,
        title: ex.title,
        exportedAt: new Date().toISOString(),
        ...state,
      };
      return new Response(JSON.stringify(payload, null, 2), {
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Content-Disposition': `attachment; filename="${prefix}-${ex.id}.pedu.json"`,
          ...corsHeaders(request),
        },
      });
    }

    const psdBytes = exportPsdBuffer(state);
    return new Response(psdBytes, {
      headers: {
        'Content-Type': 'application/octet-stream',
        'Content-Disposition': `attachment; filename="${prefix}-${ex.id}.psd"`,
        ...corsHeaders(request),
      },
    });
  }

  if (url.pathname === '/api/exercises' && request.method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    const b = await request.json();
    const id = b.id || `ex-custom-${Date.now()}`;
    await db
      .prepare(
        `INSERT INTO exercises (id, category, grade, level, folder_id, title, description, xp_reward, duration_minutes, tasks_json, hints_json, starter_json, solution_json, rubric_json, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        id,
        b.category || 'lam-quen',
        Number(b.grade || 7),
        b.level || 'co-ban',
        b.folderId || '07-DU-AN-THIET-KE',
        b.title || 'Bài tập Photoshop mới',
        b.description || '',
        Number(b.xpReward || 80),
        Number(b.durationMinutes || 20),
        JSON.stringify(b.tasks || ['Hoàn thành thiết kế theo yêu cầu']),
        JSON.stringify(b.hints || ['Mở bảng Layers để kiểm tra thứ tự lớp']),
        JSON.stringify(b.starterState || { width: 800, height: 600, backgroundColor: '#FFFFFF', layers: [] }),
        JSON.stringify(b.solutionState || { width: 800, height: 600, backgroundColor: '#FFFFFF', layers: [] }),
        JSON.stringify(b.rubric || {}),
        authUser.id
      )
      .run();
    const row = await db.prepare('SELECT * FROM exercises WHERE id = ?').bind(id).first();
    return jsonResponse({ exercise: formatExerciseRow(row) }, 201, request);
  }

  const exIdMatch = url.pathname.match(/^\/api\/exercises\/([^/]+)$/);
  if (exIdMatch && request.method === 'PUT') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    const id = decodeURIComponent(exIdMatch[1]);
    const existing = await db.prepare('SELECT * FROM exercises WHERE id = ?').bind(id).first();
    if (!existing) return jsonResponse({ error: 'Không tìm thấy bài tập.' }, 404, request);
    const b = await request.json();
    await db
      .prepare('UPDATE exercises SET title=?, description=?, grade=?, level=?, xp_reward=?, tasks_json=?, hints_json=?, rubric_json=? WHERE id=?')
      .bind(
        b.title ?? existing.title,
        b.description ?? existing.description,
        b.grade ? Number(b.grade) : existing.grade,
        b.level ?? existing.level,
        b.xpReward ? Number(b.xpReward) : existing.xp_reward,
        b.tasks ? JSON.stringify(b.tasks) : existing.tasks_json,
        b.hints ? JSON.stringify(b.hints) : existing.hints_json,
        b.rubric ? JSON.stringify(b.rubric) : existing.rubric_json,
        id
      )
      .run();
    const updated = await db.prepare('SELECT * FROM exercises WHERE id = ?').bind(id).first();
    return jsonResponse({ exercise: formatExerciseRow(updated) }, 200, request);
  }

  if (exIdMatch && request.method === 'DELETE') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    await db.prepare('DELETE FROM exercises WHERE id = ?').bind(decodeURIComponent(exIdMatch[1])).run();
    return jsonResponse({ ok: true }, 200, request);
  }

  async function recordD1Submission(user, ex, state, report, mode, fileName = '') {
    if (!user) return { xpEarned: 0, profile: null };
    const prevBest = await db
      .prepare('SELECT MAX(score) as best, MAX(passed) as passed FROM submissions WHERE user_id = ? AND exercise_id = ?')
      .bind(user.id, ex.id)
      .first();
    let xpEarned = 0;
    if (report.passed && !prevBest?.passed) xpEarned = ex.xpReward;
    else if (!prevBest?.best) xpEarned = Math.round(ex.xpReward * 0.25);

    await db
      .prepare(
        `INSERT INTO submissions (user_id, exercise_id, category, mode, score, layer1_score, layer2_score, passed, xp_earned, report_json, submitted_state_json, file_name)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .bind(
        user.id,
        ex.id,
        ex.category,
        mode,
        report.totalScore,
        report.layer1Score,
        report.layer2Score,
        report.passed ? 1 : 0,
        xpEarned,
        JSON.stringify(report),
        JSON.stringify(state),
        fileName
      )
      .run();
    await awardBadgesAndXp(db, user.id, xpEarned, { category: ex.category, score: report.totalScore });
    return { xpEarned, profile: await getUserProfile(db, user.id) };
  }

  const gradeStudioMatch = url.pathname.match(/^\/api\/grade\/([^/]+)$/);
  if (gradeStudioMatch && request.method === 'POST') {
    const id = decodeURIComponent(gradeStudioMatch[1]);
    const row = await db.prepare('SELECT * FROM exercises WHERE id = ?').bind(id).first();
    if (!row) return jsonResponse({ error: 'Không tìm thấy bài tập.' }, 404, request);
    const ex = formatExerciseRow(row);
    const { state, dryRun = false, mode = 'studio', fileName = '' } = await request.json();
    if (!state) return jsonResponse({ error: 'Thiếu dữ liệu dự án Photoshop.' }, 400, request);
    const report = gradePhotoshop(state, ex.rubric);
    const reward = !dryRun && authUser ? await recordD1Submission(authUser, ex, state, report, mode, String(fileName || '')) : { xpEarned: 0, profile: null };
    return jsonResponse({ report, xpEarned: reward.xpEarned, user: reward.profile }, 200, request);
  }

  const gradeUploadMatch = url.pathname.match(/^\/api\/grade\/([^/]+)\/upload$/);
  if (gradeUploadMatch && request.method === 'POST') {
    const id = decodeURIComponent(gradeUploadMatch[1]);
    const row = await db.prepare('SELECT * FROM exercises WHERE id = ?').bind(id).first();
    if (!row) return jsonResponse({ error: 'Không tìm thấy bài tập.' }, 404, request);
    const ex = formatExerciseRow(row);
    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file === 'string') return jsonResponse({ error: 'Vui lòng chọn tệp Adobe Photoshop (.psd) hoặc .pedu.json.' }, 400, request);
    try {
      const ab = await file.arrayBuffer();
      const u8 = new Uint8Array(ab);
      const isPsd =
        file.name.toLowerCase().endsWith('.psd') ||
        (u8.length >= 4 && u8[0] === 0x38 && u8[1] === 0x42 && u8[2] === 0x50 && u8[3] === 0x53);

      let parsedState;
      if (isPsd) {
        parsedState = parsePsdBuffer(u8);
      } else {
        parsedState = JSON.parse(new TextDecoder('utf-8').decode(u8));
        if (!Array.isArray(parsedState?.layers)) throw new Error('Tệp JSON không chứa danh sách layers hợp lệ.');
      }
      const report = gradePhotoshop(parsedState, ex.rubric);
      const reward =
        authUser && formData.get('dryRun') !== 'true'
          ? await recordD1Submission(authUser, ex, parsedState, report, 'upload', file.name)
          : { xpEarned: 0, profile: null };
      return jsonResponse({ report, parsedState, fileName: file.name, xpEarned: reward.xpEarned, user: reward.profile }, 200, request);
    } catch (err) {
      return jsonResponse({ error: 'Không đọc được tệp .pedu.json: ' + err.message }, 400, request);
    }
  }

  if (url.pathname === '/api/submissions/my' && request.method === 'GET') {
    if (!authUser) return jsonResponse({ error: 'Chưa đăng nhập.' }, 401, request);
    const rows = await db
      .prepare(
        `SELECT s.id, s.exercise_id, s.category, s.mode, s.score, s.layer1_score, s.layer2_score, s.passed, s.xp_earned, s.file_name, s.created_at, e.title as exercise_title
         FROM submissions s LEFT JOIN exercises e ON e.id = s.exercise_id
         WHERE s.user_id = ? ORDER BY s.created_at DESC LIMIT 100`
      )
      .bind(authUser.id)
      .all();
    return jsonResponse({ submissions: rows.results || [] }, 200, request);
  }

  const matCustomMatch = url.pathname.match(/^\/api\/materials\/custom\/([^/]+)$/);
  if (matCustomMatch && request.method === 'GET') {
    const row = await db.prepare('SELECT * FROM custom_materials WHERE id = ?').bind(Number(matCustomMatch[1])).first();
    if (!row) return jsonResponse({ error: 'Không tìm thấy tài liệu.' }, 404, request);
    return new Response(base64ToUint8(row.content_base64), {
      headers: {
        'Content-Type': row.mime_type || 'application/octet-stream',
        'Content-Disposition': row.ext === 'pdf' ? 'inline' : `attachment; filename="${row.file_name}"`,
        ...corsHeaders(request),
      },
    });
  }

  if (url.pathname === '/api/materials' && request.method === 'GET') {
    let staticManifest = [];
    if (env.ASSETS) {
      try {
        const manRes = await env.ASSETS.fetch(new Request(`${url.origin}/materials-manifest.json`));
        if (manRes.ok) {
          const parsed = await manRes.json();
          staticManifest = parsed.folders || [];
        }
      } catch {}
    }
    const customRes = await db.prepare('SELECT id, folder_id, file_name, ext, size, created_at FROM custom_materials').all();
    const custom = customRes.results || [];
    const mergedFolders = DRIVE_FOLDERS.map((folder) => {
      const staticF = staticManifest.find((sf) => sf.id === folder.id);
      const customFiles = custom
        .filter((c) => c.folder_id === folder.id)
        .map((c) => ({
          name: c.file_name,
          ext: c.ext,
          size: c.size,
          url: `/api/materials/custom/${c.id}`,
          updatedAt: c.created_at,
          isCustom: true,
        }));
      return { ...folder, files: [...(staticF?.files || []), ...customFiles] };
    });
    return jsonResponse({ folders: mergedFolders }, 200, request);
  }

  if (url.pathname === '/api/materials/upload' && request.method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    const formData = await request.formData();
    const folderId = formData.get('folderId');
    const file = formData.get('file');
    if (!DRIVE_FOLDERS.some((f) => f.id === folderId)) return jsonResponse({ error: 'Thư mục đích không hợp lệ.' }, 400, request);
    if (!file || typeof file === 'string') return jsonResponse({ error: 'Chưa chọn tệp tải lên.' }, 400, request);
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['pdf', 'png', 'jpg', 'jpeg', 'svg', 'html', 'json'].includes(ext)) {
      return jsonResponse({ error: 'Chỉ hỗ trợ .pdf, .png, .jpg, .jpeg, .svg, .html, .json' }, 400, request);
    }
    const buf = await file.arrayBuffer();
    await db
      .prepare('INSERT INTO custom_materials (folder_id, file_name, ext, size, mime_type, content_base64) VALUES (?, ?, ?, ?, ?, ?)')
      .bind(folderId, file.name, ext, file.size, file.type || 'application/octet-stream', arrayBufferToBase64(buf))
      .run();
    return jsonResponse({ ok: true }, 201, request);
  }

  const matDelMatch = url.pathname.match(/^\/api\/materials\/([^/]+)\/([^/]+)$/);
  if (matDelMatch && request.method === 'DELETE') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    await db.prepare('DELETE FROM custom_materials WHERE folder_id = ? AND file_name = ?').bind(decodeURIComponent(matDelMatch[1]), decodeURIComponent(matDelMatch[2])).run();
    return jsonResponse({ ok: true }, 200, request);
  }

  if (url.pathname === '/api/teacher/students' && request.method === 'GET') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    let sql = "SELECT id, username, full_name, grade, class_name, xp, created_at FROM users WHERE role = 'student'";
    const params = [];
    const gradeFilter = url.searchParams.get('grade');
    const classFilter = url.searchParams.get('className');
    if (gradeFilter) {
      sql += ' AND grade = ?';
      params.push(Number(gradeFilter));
    }
    if (classFilter) {
      sql += ' AND LOWER(class_name) LIKE ?';
      params.push(`%${classFilter.trim().toLowerCase()}%`);
    }
    sql += ' ORDER BY grade ASC, class_name ASC, full_name ASC';
    const studentsRes = await db.prepare(sql).bind(...params).all();
    const subsRes = await db.prepare('SELECT user_id, category, MAX(score) as best_score FROM submissions GROUP BY user_id, category').all();
    const lessonsRes = await db.prepare('SELECT user_id, COUNT(*) as cnt FROM lesson_progress GROUP BY user_id').all();

    const subMap = {};
    for (const s of subsRes.results || []) {
      if (!subMap[s.user_id]) subMap[s.user_id] = {};
      subMap[s.user_id][s.category] = s.best_score;
    }
    const lessonMap = Object.fromEntries((lessonsRes.results || []).map((l) => [l.user_id, l.cnt]));

    const rows = (studentsRes.results || []).map((st) => {
      const sc = subMap[st.id] || {};
      const c1 = sc['lam-quen'] ?? null;
      const c2 = sc['layer-mask'] ?? null;
      const c3 = sc['chinh-mau'] ?? null;
      const c4 = sc['poster-typo'] ?? null;
      const valid = [c1, c2, c3, c4].filter((v) => v !== null);
      const avg = valid.length ? Number((valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(2)) : null;
      return {
        id: st.id,
        username: st.username,
        fullName: st.full_name,
        grade: st.grade,
        className: st.class_name,
        xp: st.xp,
        levelInfo: calculateLevelFromXp(st.xp),
        lessonsCompleted: lessonMap[st.id] || 0,
        basicScore: c1,
        layerMaskScore: c2,
        retouchScore: c3,
        posterScore: c4,
        avgScore: avg,
      };
    });
    return jsonResponse({ students: rows }, 200, request);
  }

  const resetPwdMatch = url.pathname.match(/^\/api\/teacher\/students\/([^/]+)\/reset-password$/);
  if (resetPwdMatch && request.method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    const studentId = Number(resetPwdMatch[1]);
    const { newPassword } = await request.json();
    if (!newPassword || String(newPassword).length < 4) return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
    const student = await db.prepare('SELECT id, full_name, username, role FROM users WHERE id = ?').bind(studentId).first();
    if (!student || student.role !== 'student') return jsonResponse({ error: 'Không tìm thấy tài khoản học sinh.' }, 404, request);
    const nextHash = await hashPassword(newPassword);
    await db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(nextHash, studentId).run();
    return jsonResponse({ message: `Đã đặt lại mật khẩu cho học sinh ${student.full_name} (${student.username}).` }, 200, request);
  }

  if (url.pathname === '/api/teacher/teachers' && request.method === 'GET') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    const rows = await db.prepare("SELECT id, username, full_name, class_name, created_at FROM users WHERE role = 'teacher' ORDER BY id ASC").all();
    return jsonResponse(
      {
        teachers: (rows.results || []).map((r) => ({
          id: r.id,
          username: r.username,
          fullName: r.full_name,
          className: r.class_name || 'Tổ Tin học & Mỹ thuật số',
          createdAt: r.created_at,
        })),
      },
      200,
      request
    );
  }

  if (url.pathname === '/api/teacher/teachers' && request.method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    const { username, password, fullName, department } = await request.json();
    if (!username || !password || !fullName) return jsonResponse({ error: 'Vui lòng nhập đầy đủ Họ tên, Tên đăng nhập và Mật khẩu.' }, 400, request);
    if (String(password).length < 4) return jsonResponse({ error: 'Mật khẩu phải có ít nhất 4 ký tự.' }, 400, request);
    const cleanUser = String(username).trim().toLowerCase();
    const existing = await db.prepare('SELECT id FROM users WHERE username = ?').bind(cleanUser).first();
    if (existing) return jsonResponse({ error: 'Tên đăng nhập đã tồn tại. Hãy chọn tên khác.' }, 409, request);
    const passHash = await hashPassword(password);
    const dept = String(department || 'Tổ Tin học & Mỹ thuật số').trim();
    const res = await db
      .prepare("INSERT INTO users (username, password_hash, full_name, role, grade, class_name, xp) VALUES (?, ?, ?, 'teacher', NULL, ?, 0)")
      .bind(cleanUser, passHash, String(fullName).trim(), dept)
      .run();
    const created = await db.prepare('SELECT id, username, full_name, class_name, created_at FROM users WHERE id = ?').bind(res.meta?.last_row_id).first();
    return jsonResponse(
      {
        teacher: { id: created.id, username: created.username, fullName: created.full_name, className: created.class_name, createdAt: created.created_at },
        message: `Đã tạo tài khoản giáo viên ${created.full_name}.`,
      },
      201,
      request
    );
  }

  const resetTeacherMatch = url.pathname.match(/^\/api\/teacher\/teachers\/([^/]+)\/reset-password$/);
  if (resetTeacherMatch && request.method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    const teacherId = Number(resetTeacherMatch[1]);
    const { newPassword } = await request.json();
    if (!newPassword || String(newPassword).length < 4) return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
    const teacher = await db.prepare("SELECT id, full_name, username FROM users WHERE id = ? AND role = 'teacher'").bind(teacherId).first();
    if (!teacher) return jsonResponse({ error: 'Không tìm thấy tài khoản giáo viên.' }, 404, request);
    const nextHash = await hashPassword(newPassword);
    await db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').bind(nextHash, teacherId).run();
    return jsonResponse({ message: `Đã đặt lại mật khẩu cho giáo viên ${teacher.full_name} (${teacher.username}).` }, 200, request);
  }

  const delTeacherMatch = url.pathname.match(/^\/api\/teacher\/teachers\/([^/]+)$/);
  if (delTeacherMatch && request.method === 'DELETE') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    const teacherId = Number(delTeacherMatch[1]);
    if (teacherId === Number(authUser.id)) return jsonResponse({ error: 'Không thể tự xóa tài khoản giáo viên đang đăng nhập.' }, 400, request);
    const cntRes = await db.prepare("SELECT COUNT(*) as cnt FROM users WHERE role = 'teacher'").first();
    if ((cntRes?.cnt || 0) <= 1) return jsonResponse({ error: 'Hệ thống phải giữ lại ít nhất 1 tài khoản giáo viên.' }, 400, request);
    const target = await db.prepare("SELECT id, full_name FROM users WHERE id = ? AND role = 'teacher'").bind(teacherId).first();
    if (!target) return jsonResponse({ error: 'Không tìm thấy tài khoản giáo viên.' }, 404, request);
    await db.prepare('DELETE FROM users WHERE id = ?').bind(teacherId).run();
    return jsonResponse({ ok: true, message: `Đã xóa tài khoản giáo viên ${target.full_name}.` }, 200, request);
  }

  if (url.pathname === '/api/teacher/export-csv' && request.method === 'GET') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    let sql = "SELECT id, username, full_name, grade, class_name, xp FROM users WHERE role = 'student'";
    const params = [];
    const gradeFilter = url.searchParams.get('grade');
    if (gradeFilter) {
      sql += ' AND grade = ?';
      params.push(Number(gradeFilter));
    }
    sql += ' ORDER BY grade ASC, class_name ASC, full_name ASC';
    const studentsRes = await db.prepare(sql).bind(...params).all();
    const subsRes = await db.prepare('SELECT user_id, category, MAX(score) as best_score FROM submissions GROUP BY user_id, category').all();
    const lessonsRes = await db.prepare('SELECT user_id, COUNT(*) as cnt FROM lesson_progress GROUP BY user_id').all();
    const subMap = {};
    for (const s of subsRes.results || []) {
      if (!subMap[s.user_id]) subMap[s.user_id] = {};
      subMap[s.user_id][s.category] = s.best_score;
    }
    const lessonMap = Object.fromEntries((lessonsRes.results || []).map((l) => [l.user_id, l.cnt]));
    const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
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
    const lines = [header.map(csvEscape).join(',')];
    (studentsRes.results || []).forEach((st, idx) => {
      const sc = subMap[st.id] || {};
      const c1 = sc['lam-quen'] ?? null;
      const c2 = sc['layer-mask'] ?? null;
      const c3 = sc['chinh-mau'] ?? null;
      const c4 = sc['poster-typo'] ?? null;
      const valid = [c1, c2, c3, c4].filter((v) => v !== null);
      const avg = valid.length ? (valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(2) : '';
      lines.push(
        [
          idx + 1,
          st.full_name,
          st.username,
          `Khối ${st.grade}`,
          st.class_name,
          st.xp,
          calculateLevelFromXp(st.xp).title,
          lessonMap[st.id] || 0,
          c1 ?? '',
          c2 ?? '',
          c3 ?? '',
          c4 ?? '',
          avg,
        ]
          .map(csvEscape)
          .join(',')
      );
    });
    return new Response('\uFEFF' + lines.join('\r\n'), {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': 'attachment; filename="Bang-diem-PhotoEdu-VN.csv"',
        ...corsHeaders(request),
      },
    });
  }

  if (url.pathname === '/api/teacher/analytics' && request.method === 'GET') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    const analytics = await computeD1Analytics(db, url.searchParams.get('grade'), url.searchParams.get('className'));
    return jsonResponse({ analytics }, 200, request);
  }

  if (url.pathname === '/api/teacher/ai/generate-problem' && request.method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    const body = await request.json();
    const effectiveKey = String(body.apiKey || env.GEMINI_API_KEY || '').trim();
    if (!effectiveKey) return jsonResponse({ error: 'Vui lòng nhập Gemini API Key để tạo bài tập bằng AI.' }, 400, request);
    try {
      const result = await generatePhotoshopExerciseWithGemini({
        apiKey: effectiveKey,
        model: body.model || 'gemini-4-hydrogen',
        category: body.category || 'poster-typo',
        grade: Number(body.grade || 8),
        level: body.level || 'kha',
        folderId: body.folderId || '',
        topic: body.topic || '',
        focusSkills: body.focusSkills || '',
        fetchImpl,
      });
      return jsonResponse(result, 200, request);
    } catch (err) {
      return jsonResponse({ error: err.message || 'Lỗi khi gọi Gemini AI soạn bài Photoshop.' }, 400, request);
    }
  }

  if (url.pathname === '/api/teacher/ai/analyze-students' && request.method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền.' }, 403, request);
    const body = await request.json();
    const effectiveKey = String(body.apiKey || env.GEMINI_API_KEY || '').trim();
    if (!effectiveKey) return jsonResponse({ error: 'Vui lòng nhập Gemini API Key để chạy cố vấn AI.' }, 400, request);
    try {
      const analytics = await computeD1Analytics(db, body.grade, body.className);
      const result = await analyzePhotoshopSelectionWithGemini({
        apiKey: effectiveKey,
        model: body.model || 'gemini-4-hydrogen',
        analytics,
        targetExam: body.targetExam || 'Đội tuyển Thiết kế Đồ họa / Chứng chỉ Photoshop ACP',
        gradeFilter: body.grade || '',
        fetchImpl,
      });
      return jsonResponse({ ...result, analytics }, 200, request);
    } catch (err) {
      return jsonResponse({ error: err.message || 'Lỗi khi gọi Gemini AI phân tích học sinh.' }, 400, request);
    }
  }

  return jsonResponse({ error: 'API endpoint không tồn tại.' }, 404, request);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname.startsWith('/api/')) {
      try {
        return await handleApi(request, env, ctx);
      } catch (err) {
        return jsonResponse({ error: err.message || 'Lỗi Worker API PhotoEdu VN' }, 500, request);
      }
    }
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }
    return new Response('PhotoEdu VN Worker Online', { status: 200 });
  },
};
