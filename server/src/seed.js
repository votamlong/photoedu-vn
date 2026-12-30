import bcrypt from 'bcryptjs';
import { getDb } from './db.js';
import { EXERCISES } from '../../shared/exercisesData.js';

export async function seedDatabase() {
  const db = getDb();

  const userCount = db.prepare('SELECT COUNT(*) as cnt FROM users').get().cnt;
  if (userCount === 0) {
    const passHash = bcrypt.hashSync('123456', 10);
    const insUser = db.prepare(
      `INSERT OR IGNORE INTO users (username, password_hash, full_name, role, grade, class_name, xp)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    );

    const demoUsers = [
      ['giaovien', passHash, 'Cô Nguyễn Thị Lan', 'teacher', null, 'Tổ Tin học & Mỹ thuật số', 0],
      ['hocsinh', passHash, 'Nguyễn Minh Quân', 'student', 7, '7A1', 210],
      ['hocsinh6', passHash, 'Trần Bảo Ngọc', 'student', 6, '6A2', 95],
      ['hocsinh8', passHash, 'Lê Hoàng Nam', 'student', 8, '8A1', 340],
      ['hocsinh9', passHash, 'Phạm Thu Hà', 'student', 9, '9A3', 520],
    ];

    for (const u of demoUsers) insUser.run(...u);

    const hs = db.prepare('SELECT id FROM users WHERE username = ?').get('hocsinh');
    const hs8 = db.prepare('SELECT id FROM users WHERE username = ?').get('hocsinh8');
    const hs9 = db.prepare('SELECT id FROM users WHERE username = ?').get('hocsinh9');
    if (hs) {
      db.prepare('INSERT OR IGNORE INTO lesson_progress (user_id, lesson_id, quiz_score, quiz_total) VALUES (?, ?, ?, ?)').run(
        hs.id,
        'ps-1-giao-dien-canvas',
        2,
        2
      );
      db.prepare(
        `INSERT INTO submissions (user_id, exercise_id, category, mode, score, layer1_score, layer2_score, passed, xp_earned, report_json)
         VALUES (?, ?, ?, 'studio', ?, ?, ?, 1, ?, '{}')`
      ).run(hs.id, 'ex-ps-1', 'lam-quen', 9.2, 2.8, 6.4, 70);
      db.prepare('INSERT OR IGNORE INTO badges (user_id, badge_id) VALUES (?, ?)').run(hs.id, 'first-step');
    }
    if (hs8) {
      db.prepare(
        `INSERT INTO submissions (user_id, exercise_id, category, mode, score, layer1_score, layer2_score, passed, xp_earned, report_json)
         VALUES (?, ?, ?, 'studio', ?, ?, ?, 1, ?, '{}')`
      ).run(hs8.id, 'ex-ps-5', 'layer-mask', 9.6, 3.0, 6.6, 100);
    }
    if (hs9) {
      db.prepare(
        `INSERT INTO submissions (user_id, exercise_id, category, mode, score, layer1_score, layer2_score, passed, xp_earned, report_json)
         VALUES (?, ?, ?, 'studio', ?, ?, ?, 1, ?, '{}')`
      ).run(hs9.id, 'ex-ps-10', 'poster-typo', 10.0, 3.0, 7.0, 150);
    }
  }

  const upsertEx = db.prepare(`
    INSERT INTO exercises (
      id, category, grade, level, folder_id, title, description, xp_reward, duration_minutes,
      tasks_json, hints_json, starter_json, solution_json, rubric_json, created_by
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL)
    ON CONFLICT(id) DO UPDATE SET
      category=excluded.category, grade=excluded.grade, level=excluded.level, folder_id=excluded.folder_id,
      title=excluded.title, description=excluded.description, xp_reward=excluded.xp_reward,
      duration_minutes=excluded.duration_minutes, tasks_json=excluded.tasks_json, hints_json=excluded.hints_json,
      starter_json=excluded.starter_json, solution_json=excluded.solution_json, rubric_json=excluded.rubric_json
  `);

  for (const ex of EXERCISES) {
    upsertEx.run(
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
    );
  }
}

if (process.argv[1]?.endsWith('seed.js')) {
  seedDatabase().then(() => {
    console.log('Seeded PhotoEdu VN SQLite database.');
    process.exit(0);
  });
}
