import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import multer from 'multer';

import { getDb, MATERIALS_DIR, PROJECT_ROOT } from './db.js';
import { signToken, optionalAuth, requireAuth, requireTeacher } from './auth.js';
import { scanMaterials, ALLOWED_EXTENSIONS } from './materialsScanner.js';
import { seedDatabase } from './seed.js';
import { LESSONS } from '../../shared/lessonsData.js';
import { EXERCISES } from '../../shared/exercisesData.js';
import { DRIVE_FOLDERS, calculateLevelFromXp } from '../../shared/constants.js';
import { gradePhotoshop } from '../../shared/autoGrader.js';
import { computePhotoshopStudentAnalytics } from '../../shared/studentAnalytics.js';
import {
  generatePhotoshopExerciseWithGemini,
  analyzePhotoshopSelectionWithGemini,
} from '../../shared/geminiAi.js';
import { exportPsdBuffer, parsePsdBuffer } from '../../shared/psdCodec.js';
import {
  detectInstalledPhotoshop,
  launchDesktopPhotoshopForExercise,
  launchHudOnlyForExercise,
  pollExamFileStatus,
  readAndParseExamFile,
  recordLatestDesktopResult,
} from './desktopAgent.js';

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.setHeader('Access-Control-Allow-Private-Network', 'true');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  return next();
});

app.use(cors());
app.use(express.json({ limit: '15mb' }));

app.use(
  '/materials',
  express.static(MATERIALS_DIR, {
    setHeaders(res, filePath) {
      if (filePath.toLowerCase().endsWith('.pdf')) {
        res.setHeader('Content-Type', 'application/pdf');
        res.setHeader('Content-Disposition', 'inline');
      }
    },
  })
);

const uploadMemory = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 },
});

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

function awardBadgesAndXp(db, userId, xpGain, context = {}) {
  if (xpGain > 0) {
    db.prepare('UPDATE users SET xp = xp + ? WHERE id = ?').run(xpGain, userId);
  }
  const user = db.prepare('SELECT xp FROM users WHERE id = ?').get(userId);
  const insBadge = db.prepare('INSERT OR IGNORE INTO badges (user_id, badge_id) VALUES (?, ?)');

  if (context.lessonCompleted) insBadge.run(userId, 'first-step');
  if (context.category === 'layer-mask' && context.score >= 8) insBadge.run(userId, 'layer-master');
  if (context.category === 'chinh-mau' && context.score >= 8) insBadge.run(userId, 'color-artist');
  if (context.category === 'poster-typo' && context.score >= 8) insBadge.run(userId, 'poster-creator');
  if (context.score >= 10) insBadge.run(userId, 'perfect-ten');
  if ((user?.xp || 0) >= 500) insBadge.run(userId, 'acp-ready');
}

function getUserProfile(db, userId) {
  const user = db
    .prepare('SELECT id, username, full_name, role, grade, class_name, xp, created_at FROM users WHERE id = ?')
    .get(userId);
  if (!user) return null;
  const badges = db.prepare('SELECT badge_id, earned_at FROM badges WHERE user_id = ?').all(userId);
  const completedLessons = db
    .prepare('SELECT lesson_id, quiz_score, quiz_total, completed_at FROM lesson_progress WHERE user_id = ?')
    .all(userId);
  return {
    id: user.id,
    username: user.username,
    fullName: user.full_name,
    role: user.role,
    grade: user.grade,
    className: user.class_name,
    xp: user.xp,
    levelInfo: calculateLevelFromXp(user.xp),
    badges,
    completedLessons,
  };
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'PhotoEdu VN API',
    hasServerGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/auth/register', (req, res) => {
  const { username, password, fullName, grade, className } = req.body || {};
  if (!username || !password || !fullName) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ Họ tên, Tên đăng nhập và Mật khẩu.' });
  }
  if (String(password).length < 4) {
    return res.status(400).json({ error: 'Mật khẩu phải có ít nhất 4 ký tự.' });
  }
  const cleanUser = String(username).trim().toLowerCase();
  const db = getDb();
  if (db.prepare('SELECT id FROM users WHERE username = ?').get(cleanUser)) {
    return res.status(409).json({ error: 'Tên đăng nhập đã tồn tại. Hãy chọn tên khác.' });
  }
  const hash = bcrypt.hashSync(String(password), 10);
  const parsedGrade = [6, 7, 8, 9].includes(Number(grade)) ? Number(grade) : 6;
  const info = db
    .prepare(
      `INSERT INTO users (username, password_hash, full_name, role, grade, class_name, xp)
       VALUES (?, ?, ?, 'student', ?, ?, 0)`
    )
    .run(cleanUser, hash, String(fullName).trim(), parsedGrade, String(className || `${parsedGrade}A1`).trim());

  const user = db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid);
  const token = signToken(user);
  res.status(201).json({ token, user: getUserProfile(db, user.id) });
});

app.post('/api/auth/login', (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập Tên đăng nhập và Mật khẩu.' });
  }
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(String(username).trim().toLowerCase());
  if (!user || !bcrypt.compareSync(String(password), user.password_hash)) {
    return res.status(401).json({ error: 'Tên đăng nhập hoặc mật khẩu không đúng.' });
  }
  const token = signToken(user);
  res.json({ token, user: getUserProfile(db, user.id) });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  const db = getDb();
  const profile = getUserProfile(db, req.user.id);
  if (!profile) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
  res.json({ user: profile });
});

app.post('/api/auth/change-password', requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.' });
  }
  if (String(newPassword).length < 4) {
    return res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' });
  }
  const db = getDb();
  const user = db.prepare('SELECT id, password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
  if (!bcrypt.compareSync(String(currentPassword), user.password_hash)) {
    return res.status(401).json({ error: 'Mật khẩu hiện tại không đúng.' });
  }
  const nextHash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(nextHash, req.user.id);
  res.json({ message: 'Đã đổi mật khẩu thành công!' });
});

// LESSONS
app.get('/api/lessons', optionalAuth, (req, res) => {
  const db = getDb();
  const completedMap = {};
  if (req.user) {
    for (const r of db.prepare('SELECT * FROM lesson_progress WHERE user_id = ?').all(req.user.id)) {
      completedMap[r.lesson_id] = { quizScore: r.quiz_score, quizTotal: r.quiz_total, completedAt: r.completed_at };
    }
  }
  let list = LESSONS;
  const { grade, category, level, chapterId } = req.query;
  if (grade) list = list.filter((l) => l.grade === Number(grade) || l.grades?.includes(Number(grade)));
  if (category) list = list.filter((l) => l.category === category);
  if (level) list = list.filter((l) => l.level === level);
  if (chapterId) list = list.filter((l) => l.chapterId === chapterId);
  res.json({
    lessons: list.map((l) => ({ ...l, completion: completedMap[l.id] || null })),
    folders: DRIVE_FOLDERS,
  });
});

app.post('/api/lessons/:id/complete', requireAuth, (req, res) => {
  const lesson = LESSONS.find((l) => l.id === req.params.id);
  if (!lesson) return res.status(404).json({ error: 'Không tìm thấy bài học.' });
  const { quizScore = 0, quizTotal = lesson.quiz.length } = req.body || {};
  const db = getDb();
  const existing = db.prepare('SELECT id FROM lesson_progress WHERE user_id = ? AND lesson_id = ?').get(req.user.id, lesson.id);
  let xpAwarded = 0;
  if (!existing) {
    db.prepare('INSERT INTO lesson_progress (user_id, lesson_id, quiz_score, quiz_total) VALUES (?, ?, ?, ?)').run(
      req.user.id,
      lesson.id,
      Number(quizScore),
      Number(quizTotal)
    );
    xpAwarded = lesson.xpReward || 30;
  } else {
    db.prepare(
      'UPDATE lesson_progress SET quiz_score = MAX(quiz_score, ?), quiz_total = ?, completed_at = datetime("now") WHERE user_id = ? AND lesson_id = ?'
    ).run(Number(quizScore), Number(quizTotal), req.user.id, lesson.id);
  }
  awardBadgesAndXp(db, req.user.id, xpAwarded, { lessonCompleted: true });
  res.json({ ok: true, xpEarned: xpAwarded, xpAwarded, user: getUserProfile(db, req.user.id) });
});

// EXERCISES
app.get('/api/exercises', optionalAuth, (req, res) => {
  const db = getDb();
  const rows = db.prepare('SELECT * FROM exercises ORDER BY grade, id').all();
  const bestScores = {};
  if (req.user) {
    const subs = db
      .prepare('SELECT exercise_id, MAX(score) as best_score, MAX(passed) as passed FROM submissions WHERE user_id = ? GROUP BY exercise_id')
      .all(req.user.id);
    for (const s of subs) {
      bestScores[s.exercise_id] = { bestScore: s.best_score, passed: Boolean(s.passed) };
    }
  }
  let formatted = rows.map((r) => ({ ...formatExerciseRow(r), userStatus: bestScores[r.id] || null }));
  const { grade, category, level } = req.query;
  if (grade) formatted = formatted.filter((e) => String(e.grade) === String(grade));
  if (category) formatted = formatted.filter((e) => e.category === category);
  if (level) formatted = formatted.filter((e) => e.level === level);
  formatted.sort((a, b) => (a.tiet || 99) - (b.tiet || 99) || a.grade - b.grade);
  res.json({ exercises: formatted });
});

app.get('/api/exercises/:id/starter-file', (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM exercises WHERE id = ?').get(req.params.id);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });
  const ex = formatExerciseRow(row);
  const type = req.query.type === 'solution' ? 'solution' : 'starter';
  const format = String(req.query.format || 'psd').toLowerCase();
  const state = type === 'solution' ? ex.solutionState : ex.starterState;

  if (format === 'json') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${ex.id}-${type}.pedu.json"`);
    return res.send(JSON.stringify(state, null, 2));
  }

  const psdBuf = exportPsdBuffer(state);
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${ex.id}-${type}.psd"`);
  return res.send(Buffer.from(psdBuf));
});

app.post('/api/exercises', requireAuth, requireTeacher, (req, res) => {
  const body = req.body || {};
  if (!body.title || !body.grade) {
    return res.status(400).json({ error: 'Thiếu thông tin bài tập.' });
  }
  const db = getDb();
  const id = body.id || `ex-ps-${Date.now()}`;
  const defaultStarter = {
    width: 800,
    height: 600,
    backgroundColor: '#0F172A',
    cropApplied: false,
    layers: [
      {
        id: 'bg-default',
        name: 'Ảnh nền mặc định',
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
        strokes: [],
      },
    ],
  };
  const starterState = body.starterState || defaultStarter;
  const solutionState = body.solutionState || starterState;
  const rubric = body.rubric || { minLayers: 2, requiredLayerTypes: ['image', 'text'], checkNoOverflow: true };

  db.prepare(`
    INSERT INTO exercises (
      id, category, grade, level, folder_id, title, description, xp_reward, duration_minutes,
      tasks_json, hints_json, starter_json, solution_json, rubric_json, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    id,
    body.category || 'poster-typo',
    Number(body.grade),
    body.level || 'co-ban',
    body.folderId || '07-DU-AN-THIET-KE-THUC-TE',
    body.title,
    body.description || '',
    Number(body.xpReward || 80),
    Number(body.durationMinutes || 20),
    JSON.stringify(body.tasks || ['Hoàn thành bài tập theo hướng dẫn giáo viên.']),
    JSON.stringify(body.hints || ['Kiểm tra lại thứ tự Layer trước khi nộp bài.']),
    JSON.stringify(starterState),
    JSON.stringify(solutionState),
    JSON.stringify(rubric),
    req.user.id
  );
  const created = db.prepare('SELECT * FROM exercises WHERE id = ?').get(id);
  res.status(201).json({ exercise: formatExerciseRow(created) });
});

app.put('/api/exercises/:id', requireAuth, requireTeacher, (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT * FROM exercises WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });
  const b = req.body || {};
  db.prepare(`
    UPDATE exercises SET
      title = ?, description = ?, category = ?, grade = ?, level = ?, folder_id = ?,
      xp_reward = ?, duration_minutes = ?, tasks_json = ?, hints_json = ?, rubric_json = ?
    WHERE id = ?
  `).run(
    b.title ?? existing.title,
    b.description ?? existing.description,
    b.category ?? existing.category,
    Number(b.grade ?? existing.grade),
    b.level ?? existing.level,
    b.folderId ?? existing.folder_id,
    Number(b.xpReward ?? existing.xp_reward),
    Number(b.durationMinutes ?? existing.duration_minutes),
    b.tasks ? JSON.stringify(b.tasks) : existing.tasks_json,
    b.hints ? JSON.stringify(b.hints) : existing.hints_json,
    b.rubric ? JSON.stringify(b.rubric) : existing.rubric_json,
    req.params.id
  );
  const updated = db.prepare('SELECT * FROM exercises WHERE id = ?').get(req.params.id);
  res.json({ exercise: formatExerciseRow(updated) });
});

app.delete('/api/exercises/:id', requireAuth, requireTeacher, (req, res) => {
  const db = getDb();
  db.prepare('DELETE FROM exercises WHERE id = ?').run(req.params.id);
  res.json({ ok: true });
});

// AUTO-GRADER
function recordSubmissionAndReward(db, user, ex, state, report, mode, fileName = '') {
  if (!user) return { xpEarned: 0, profile: null };
  const prevBest = db
    .prepare('SELECT MAX(score) as best, MAX(passed) as passed FROM submissions WHERE user_id = ? AND exercise_id = ?')
    .get(user.id, ex.id);

  let xpEarned = 0;
  if (report.passed && !prevBest?.passed) xpEarned = ex.xpReward;
  else if (!prevBest?.best) xpEarned = Math.round(ex.xpReward * 0.25);

  db.prepare(`
    INSERT INTO submissions (
      user_id, exercise_id, category, mode, score, layer1_score, layer2_score,
      passed, xp_earned, report_json, submitted_state_json, file_name
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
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
  );

  awardBadgesAndXp(db, user.id, xpEarned, { category: ex.category, score: report.totalScore });
  return { xpEarned, profile: getUserProfile(db, user.id) };
}

app.post('/api/grade/:exerciseId', optionalAuth, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM exercises WHERE id = ?').get(req.params.exerciseId);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });
  const ex = formatExerciseRow(row);
  const { state, dryRun = false, mode = 'studio' } = req.body || {};
  if (!state) return res.status(400).json({ error: 'Thiếu dữ liệu dự án Photoshop.' });

  const report = gradePhotoshop(state, ex.rubric);
  let reward = { xpEarned: 0, profile: null };
  if (!dryRun && req.user) {
    reward = recordSubmissionAndReward(db, req.user, ex, state, report, mode);
  }
  res.json({ report, xpEarned: reward.xpEarned, user: reward.profile });
});

app.post('/api/grade/:exerciseId/upload', optionalAuth, uploadMemory.single('file'), (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM exercises WHERE id = ?').get(req.params.id || req.params.exerciseId);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });
  const ex = formatExerciseRow(row);
  if (!req.file) return res.status(400).json({ error: 'Vui lòng chọn tệp Adobe Photoshop (.psd) hoặc .pedu.json.' });

  try {
    const buf = req.file.buffer;
    const isPsd =
      req.file.originalname.toLowerCase().endsWith('.psd') ||
      (buf.length >= 4 && buf.slice(0, 4).toString('ascii') === '8BPS');
    let parsedState;
    if (isPsd) {
      parsedState = parsePsdBuffer(buf);
    } else {
      parsedState = JSON.parse(buf.toString('utf8'));
      if (!Array.isArray(parsedState?.layers)) {
        throw new Error('Tệp JSON không chứa danh sách layers hợp lệ của PhotoEdu Studio.');
      }
    }
    const report = gradePhotoshop(parsedState, ex.rubric);
    let reward = { xpEarned: 0, profile: null };
    if (req.user && req.body?.dryRun !== 'true') {
      reward = recordSubmissionAndReward(db, req.user, ex, parsedState, report, 'upload', req.file.originalname);
    }
    return res.json({
      report,
      parsedState,
      fileName: req.file.originalname,
      xpEarned: reward.xpEarned,
      user: reward.profile,
    });
  } catch (err) {
    return res.status(400).json({ error: 'Không đọc được tệp bài làm (.psd / .pedu.json): ' + err.message });
  }
});

app.get('/api/submissions/my', requireAuth, (req, res) => {
  const db = getDb();
  const rows = db
    .prepare(
      `SELECT s.id, s.exercise_id, s.category, s.mode, s.score, s.layer1_score, s.layer2_score, s.passed, s.xp_earned, s.file_name, s.created_at, e.title as exercise_title
       FROM submissions s
       LEFT JOIN exercises e ON e.id = s.exercise_id
       WHERE s.user_id = ?
       ORDER BY s.created_at DESC
       LIMIT 100`
    )
    .all(req.user.id);
  res.json({ submissions: rows });
});

// MATERIALS
app.get('/api/materials', (_req, res) => {
  res.json({ folders: scanMaterials() });
});

app.post('/api/materials/upload', requireAuth, requireTeacher, uploadMemory.single('file'), (req, res) => {
  const { folderId } = req.body || {};
  const validFolder = DRIVE_FOLDERS.find((f) => f.id === folderId);
  if (!validFolder) return res.status(400).json({ error: 'Thư mục đích không hợp lệ.' });
  if (!req.file) return res.status(400).json({ error: 'Chưa chọn tệp tải lên.' });
  const originalName = Buffer.from(req.file.originalname, 'latin1').toString('utf8');
  const safeName = originalName.replace(/[<>:"/\\|?*]+/g, '_');
  const ext = path.extname(safeName).toLowerCase();
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return res.status(400).json({ error: 'Chỉ hỗ trợ .pdf, .png, .jpg, .jpeg, .svg, .html, .json' });
  }
  const dest = path.join(MATERIALS_DIR, validFolder.id, safeName);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, req.file.buffer);
  res.status(201).json({ ok: true, folders: scanMaterials() });
});

app.delete('/api/materials/:folderId/:filename', requireAuth, requireTeacher, (req, res) => {
  const validFolder = DRIVE_FOLDERS.find((f) => f.id === req.params.folderId);
  if (!validFolder) return res.status(400).json({ error: 'Thư mục không hợp lệ.' });
  const target = path.join(MATERIALS_DIR, validFolder.id, path.basename(req.params.filename));
  if (fs.existsSync(target)) fs.unlinkSync(target);
  res.json({ ok: true, folders: scanMaterials() });
});

// TEACHER ROSTER, MULTI-TEACHER, ANALYTICS & GEMINI AI
function getStudentRosterRows(db, gradeFilter, classFilter) {
  let sql = `SELECT id, username, full_name, grade, class_name, xp, created_at FROM users WHERE role = 'student'`;
  const params = [];
  if (gradeFilter) {
    sql += ` AND grade = ?`;
    params.push(Number(gradeFilter));
  }
  if (classFilter) {
    sql += ` AND LOWER(class_name) LIKE ?`;
    params.push(`%${String(classFilter).trim().toLowerCase()}%`);
  }
  sql += ` ORDER BY grade ASC, class_name ASC, full_name ASC`;

  const students = db.prepare(sql).all(...params);
  const subs = db
    .prepare('SELECT user_id, category, MAX(score) as best_score FROM submissions GROUP BY user_id, category')
    .all();

  const subMap = {};
  for (const s of subs) {
    if (!subMap[s.user_id]) subMap[s.user_id] = {};
    subMap[s.user_id][s.category] = s.best_score;
  }
  const lessonMap = Object.fromEntries(
    db.prepare('SELECT user_id, COUNT(*) as cnt FROM lesson_progress GROUP BY user_id').all().map((l) => [l.user_id, l.cnt])
  );

  return students.map((st) => {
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
}

app.get('/api/teacher/students', requireAuth, requireTeacher, (req, res) => {
  const db = getDb();
  res.json({ students: getStudentRosterRows(db, req.query.grade, req.query.className) });
});

app.post('/api/teacher/students/:id/reset-password', requireAuth, requireTeacher, (req, res) => {
  const studentId = Number(req.params.id);
  const { newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 4) {
    return res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' });
  }
  const db = getDb();
  const student = db.prepare('SELECT id, full_name, username, role FROM users WHERE id = ?').get(studentId);
  if (!student || student.role !== 'student') {
    return res.status(404).json({ error: 'Không tìm thấy tài khoản học sinh.' });
  }
  const nextHash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(nextHash, studentId);
  res.json({ message: `Đã đặt lại mật khẩu cho học sinh ${student.full_name} (${student.username}).` });
});

app.get('/api/teacher/teachers', requireAuth, requireTeacher, (_req, res) => {
  const db = getDb();
  const rows = db.prepare("SELECT id, username, full_name, class_name, created_at FROM users WHERE role = 'teacher' ORDER BY id ASC").all();
  res.json({
    teachers: rows.map((r) => ({
      id: r.id,
      username: r.username,
      fullName: r.full_name,
      className: r.class_name || 'Tổ Tin học',
      role: 'teacher',
      createdAt: r.created_at,
    })),
  });
});

app.post('/api/teacher/teachers', requireAuth, requireTeacher, (req, res) => {
  const { username, password, fullName, department } = req.body || {};
  const cleanUser = String(username || '').trim().toLowerCase();
  const cleanName = String(fullName || '').trim();
  const cleanDept = String(department || 'Tổ Tin học & Mỹ thuật số').trim();
  if (!cleanUser || cleanUser.length < 3 || !/^[a-z0-9_.-]+$/.test(cleanUser)) {
    return res.status(400).json({ error: 'Tên đăng nhập giáo viên tối thiểu 3 ký tự (chữ không dấu, số, _ . -).' });
  }
  if (!cleanName || cleanName.length < 2) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ Họ và tên giáo viên.' });
  }
  if (!password || String(password).length < 4) {
    return res.status(400).json({ error: 'Mật khẩu khởi tạo phải có ít nhất 4 ký tự.' });
  }
  const db = getDb();
  if (db.prepare('SELECT id FROM users WHERE username = ?').get(cleanUser)) {
    return res.status(409).json({ error: 'Tên đăng nhập này đã tồn tại.' });
  }
  const hash = bcrypt.hashSync(String(password), 10);
  const info = db
    .prepare("INSERT INTO users (username, password_hash, full_name, role, grade, class_name, xp) VALUES (?, ?, ?, 'teacher', NULL, ?, 0)")
    .run(cleanUser, hash, cleanName, cleanDept);
  const created = db.prepare('SELECT id, username, full_name, class_name, created_at FROM users WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({
    message: `Đã tạo tài khoản giáo viên ${created.full_name} (@${created.username}).`,
    teacher: {
      id: created.id,
      username: created.username,
      fullName: created.full_name,
      className: created.class_name,
      role: 'teacher',
      createdAt: created.created_at,
    },
  });
});

app.post('/api/teacher/teachers/:id/reset-password', requireAuth, requireTeacher, (req, res) => {
  const teacherId = Number(req.params.id);
  const { newPassword } = req.body || {};
  if (!newPassword || String(newPassword).length < 4) {
    return res.status(400).json({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' });
  }
  const db = getDb();
  const target = db.prepare('SELECT id, full_name, username, role FROM users WHERE id = ?').get(teacherId);
  if (!target || target.role !== 'teacher') {
    return res.status(404).json({ error: 'Không tìm thấy tài khoản giáo viên.' });
  }
  const nextHash = bcrypt.hashSync(String(newPassword), 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(nextHash, teacherId);
  res.json({ message: `Đã đặt lại mật khẩu cho giáo viên ${target.full_name} (${target.username}).` });
});

app.delete('/api/teacher/teachers/:id', requireAuth, requireTeacher, (req, res) => {
  const teacherId = Number(req.params.id);
  if (teacherId === req.user.id) {
    return res.status(400).json({ error: 'Không thể tự xóa tài khoản đang đăng nhập.' });
  }
  const db = getDb();
  const target = db.prepare('SELECT id, username, role FROM users WHERE id = ?').get(teacherId);
  if (!target || target.role !== 'teacher') {
    return res.status(404).json({ error: 'Không tìm thấy tài khoản giáo viên.' });
  }
  if (target.username === 'giaovien') {
    return res.status(400).json({ error: 'Không thể xóa tài khoản giáo viên quản trị gốc (giaovien).' });
  }
  db.prepare('DELETE FROM users WHERE id = ?').run(teacherId);
  res.json({ ok: true, message: `Đã xóa tài khoản giáo viên @${target.username}.` });
});

app.get('/api/teacher/export-csv', requireAuth, requireTeacher, (req, res) => {
  const db = getDb();
  const students = getStudentRosterRows(db, req.query.grade, req.query.className);
  const headers = ['STT', 'Họ và tên', 'Tên đăng nhập', 'Khối', 'Lớp', 'XP', 'Lý thuyết', 'Cơ bản & Crop', 'Layer & Mask', 'Chỉnh màu & Retouch', 'Poster & Chữ', 'Trung bình'];
  const csvEscape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = [headers.map(csvEscape).join(',')];
  students.forEach((s, idx) => {
    lines.push(
      [
        idx + 1,
        s.fullName,
        s.username,
        `Khối ${s.grade || ''}`,
        s.className,
        s.xp,
        s.lessonsCompleted,
        s.basicScore ?? 'Chưa làm',
        s.layerMaskScore ?? 'Chưa làm',
        s.retouchScore ?? 'Chưa làm',
        s.posterScore ?? 'Chưa làm',
        s.avgScore ?? 'Chưa có',
      ]
        .map(csvEscape)
        .join(',')
    );
  });
  const csvWithBom = '\uFEFF' + lines.join('\r\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="Bang-diem-PhotoEdu-VN.csv"');
  res.send(Buffer.from(csvWithBom, 'utf8'));
});

function computeLocalAnalytics(db, gradeFilter, classFilter) {
  const users = db.prepare("SELECT id, username, full_name, role, grade, class_name, xp FROM users WHERE role = 'student'").all();
  const submissions = db.prepare('SELECT id, user_id, exercise_id, category, mode, score, passed, created_at FROM submissions').all();
  const lessonProgress = db.prepare('SELECT user_id, lesson_id FROM lesson_progress').all();
  const exercises = db.prepare('SELECT id, category, grade, level, title FROM exercises').all();
  return computePhotoshopStudentAnalytics({
    users,
    submissions,
    lessonProgress,
    exercises,
    gradeFilter: gradeFilter || '',
    classFilter: classFilter || '',
  });
}

app.get('/api/teacher/analytics', requireAuth, requireTeacher, (req, res) => {
  const db = getDb();
  res.json({ analytics: computeLocalAnalytics(db, req.query.grade, req.query.className) });
});

app.post('/api/teacher/ai/generate-problem', requireAuth, requireTeacher, async (req, res) => {
  const body = req.body || {};
  const effectiveKey = String(body.apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!effectiveKey) return res.status(400).json({ error: 'Vui lòng nhập Gemini API Key để tạo bài tập bằng AI.' });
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
    });
    return res.json(result);
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Lỗi khi gọi Gemini AI soạn bài Photoshop.' });
  }
});

app.post('/api/teacher/ai/analyze-students', requireAuth, requireTeacher, async (req, res) => {
  const body = req.body || {};
  const effectiveKey = String(body.apiKey || process.env.GEMINI_API_KEY || '').trim();
  if (!effectiveKey) return res.status(400).json({ error: 'Vui lòng nhập Gemini API Key để chạy cố vấn AI.' });
  try {
    const db = getDb();
    const analytics = computeLocalAnalytics(db, body.grade, body.className);
    const result = await analyzePhotoshopSelectionWithGemini({
      apiKey: effectiveKey,
      model: body.model || 'gemini-4-hydrogen',
      analytics,
      targetExam: body.targetExam || 'Đội tuyển Thiết kế Đồ họa / Chứng chỉ Photoshop ACP',
      gradeFilter: body.grade || '',
    });
    return res.json({ ...result, analytics });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Lỗi khi gọi Gemini AI phân tích học sinh.' });
  }
});

// DESKTOP PHOTOSHOP EXAM AGENT (ICDL / ACP REAL APP LAUNCHER & COLLECTOR)
app.get('/api/desktop-agent/status', (_req, res) => {
  res.json({ available: true, ...detectInstalledPhotoshop() });
});

app.post('/api/desktop-agent/launch/:exerciseId', optionalAuth, async (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM exercises WHERE id = ?').get(req.params.exerciseId);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });
  const ex = formatExerciseRow(row);
  const userKey = req.user?.username || 'guest';
  const reset = Boolean(req.body?.reset);
  const launchHud = req.body?.launchHud !== false;
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const apiBase = `http://127.0.0.1:${req.socket.localPort || PORT}`;

  try {
    const info = await launchDesktopPhotoshopForExercise(ex, userKey, { reset, launchHud, token, apiBase });
    return res.json({ ok: true, ...info });
  } catch (err) {
    return res.status(500).json({ error: 'Không mở được Adobe Photoshop trên máy tính: ' + err.message });
  }
});

app.post('/api/desktop-agent/hud/:exerciseId', optionalAuth, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM exercises WHERE id = ?').get(req.params.exerciseId);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });
  const ex = formatExerciseRow(row);
  const userKey = req.user?.username || 'guest';
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : '';
  const apiBase = `http://127.0.0.1:${req.socket.localPort || PORT}`;

  try {
    const info = launchHudOnlyForExercise(ex, userKey, { token, apiBase });
    return res.json(info);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

app.get('/api/desktop-agent/poll/:exerciseId', optionalAuth, (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM exercises WHERE id = ?').get(req.params.exerciseId);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });
  const ex = formatExerciseRow(row);
  const userKey = req.user?.username || 'guest';
  res.json(pollExamFileStatus(ex, userKey));
});

app.post('/api/desktop-agent/collect/:exerciseId', optionalAuth, async (req, res) => {
  const db = getDb();
  const row = db.prepare('SELECT * FROM exercises WHERE id = ?').get(req.params.exerciseId);
  if (!row) return res.status(404).json({ error: 'Không tìm thấy bài tập.' });
  const ex = formatExerciseRow(row);
  const userKey = req.user?.username || 'guest';

  try {
    const { fileName, parsedState } = await readAndParseExamFile(ex, userKey);
    const report = gradePhotoshop(parsedState, ex.rubric);
    let reward = { xpEarned: 0, profile: null };
    if (req.user && !req.body?.dryRun) {
      reward = recordSubmissionAndReward(db, req.user, ex, parsedState, report, 'icdl-desktop', fileName);
    }
    const resultPayload = {
      report,
      parsedState,
      fileName,
      xpEarned: reward.xpEarned,
      user: reward.profile,
      dryRun: Boolean(req.body?.dryRun),
    };
    recordLatestDesktopResult(ex.id, userKey, resultPayload);
    return res.json(resultPayload);
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
});

const clientDist = path.join(PROJECT_ROOT, 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res, next) => {
    if (req.path.startsWith('/api') || req.path.startsWith('/materials') || req.path.startsWith('/assets')) {
      return next();
    }
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

export async function startServer(port = PORT) {
  await seedDatabase();
  return new Promise((resolve) => {
    const server = app.listen(port, () => {
      console.log(`PhotoEdu VN server running at http://localhost:${server.address().port}`);
      resolve(server);
    });
  });
}

const __filename = fileURLToPath(import.meta.url);
const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(__filename);
if (isMain) {
  startServer().catch((err) => {
    console.error('Failed to start server:', err);
    process.exit(1);
  });
}

export default app;
