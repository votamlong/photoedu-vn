import { computePhotoshopStudentAnalytics } from '../shared/studentAnalytics.js';
import {
  generatePhotoshopExerciseWithGemini,
  analyzePhotoshopSelectionWithGemini,
} from '../shared/geminiAi.js';
import { exportPsdBuffer, parsePsdBuffer } from '../shared/psdCodec.js';
import { createGithubDbClient } from './githubDb.js';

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

export async function handleGithubDbApi({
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
  fetchImpl = fetch,
}) {
  const gh = createGithubDbClient(env, hashPassword, fetchImpl);

  // AUTH: REGISTER
  if (url.pathname === '/api/auth/register' && request.method === 'POST') {
    const { username, password, fullName, grade, className } = await request.json();
    if (!username || !password || !fullName) {
      return jsonResponse({ error: 'Vui lòng nhập đầy đủ Họ tên, Tên đăng nhập và Mật khẩu.' }, 400, request);
    }
    if (String(password).length < 4) {
      return jsonResponse({ error: 'Mật khẩu phải có ít nhất 4 ký tự.' }, 400, request);
    }
    const cleanUser = String(username).trim().toLowerCase();
    const passHash = await hashPassword(password);
    const parsedGrade = [6, 7, 8, 9].includes(Number(grade)) ? Number(grade) : 6;

    try {
      const { result } = await gh.mutateDb((db) => {
        if (db.users.some((u) => u.username === cleanUser)) {
          const e = new Error('Tên đăng nhập đã tồn tại. Hãy chọn tên khác.');
          e.status = 409;
          throw e;
        }
        const id = Math.max(0, ...db.users.map((u) => u.id)) + 1;
        const user = {
          id,
          username: cleanUser,
          passwordHash: passHash,
          fullName: String(fullName).trim(),
          role: 'student',
          grade: parsedGrade,
          className: String(className || `${parsedGrade}A1`).trim(),
          xp: 0,
          createdAt: new Date().toISOString(),
        };
        db.users.push(user);
        return { user, profile: gh.buildUserProfile(db, id) };
      }, `Register student ${cleanUser}`);

      const token = await signJwt(
        {
          id: result.user.id,
          username: result.user.username,
          role: result.user.role,
          fullName: result.user.fullName,
          grade: result.user.grade,
          className: result.user.className,
        },
        secret
      );
      return jsonResponse({ token, user: result.profile }, 201, request);
    } catch (err) {
      return jsonResponse({ error: err.message }, err.status || 500, request);
    }
  }

  // AUTH: LOGIN
  if (url.pathname === '/api/auth/login' && request.method === 'POST') {
    const { username, password } = await request.json();
    if (!username || !password) {
      return jsonResponse({ error: 'Vui lòng nhập Tên đăng nhập và Mật khẩu.' }, 400, request);
    }
    const cleanUser = String(username).trim().toLowerCase();
    const { db } = await gh.readDb();
    const user = (db.users || []).find((u) => u.username === cleanUser);
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return jsonResponse({ error: 'Sai tên đăng nhập hoặc mật khẩu.' }, 401, request);
    }
    const token = await signJwt(
      {
        id: user.id,
        username: user.username,
        role: user.role,
        fullName: user.fullName,
        grade: user.grade,
        className: user.className,
      },
      secret
    );
    return jsonResponse({ token, user: gh.buildUserProfile(db, user.id) }, 200, request);
  }

  // AUTH: ME
  if (url.pathname === '/api/auth/me' && request.method === 'GET') {
    if (!authUser) return jsonResponse({ error: 'Chưa đăng nhập.' }, 401, request);
    const { db } = await gh.readDb();
    const profile = gh.buildUserProfile(db, authUser.id);
    if (!profile) return jsonResponse({ error: 'Tài khoản không tồn tại.' }, 404, request);
    return jsonResponse({ user: profile }, 200, request);
  }

  // AUTH: CHANGE OWN PASSWORD
  if (url.pathname === '/api/auth/change-password' && request.method === 'POST') {
    if (!authUser) return jsonResponse({ error: 'Chưa đăng nhập.' }, 401, request);
    const { currentPassword, newPassword } = await request.json();
    if (!currentPassword || !newPassword) {
      return jsonResponse({ error: 'Vui lòng nhập mật khẩu hiện tại và mật khẩu mới.' }, 400, request);
    }
    if (String(newPassword).length < 4) {
      return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
    }
    const { db } = await gh.readDb();
    const target = (db.users || []).find((u) => u.id === authUser.id);
    if (!target) return jsonResponse({ error: 'Không tìm thấy tài khoản.' }, 404, request);
    if (!(await verifyPassword(currentPassword, target.passwordHash))) {
      return jsonResponse({ error: 'Mật khẩu hiện tại không đúng.' }, 400, request);
    }
    const nextHash = await hashPassword(newPassword);
    await gh.mutateDb((d) => {
      const u = (d.users || []).find((x) => x.id === authUser.id);
      if (u) u.passwordHash = nextHash;
    }, `Change password for ${authUser.username}`);
    return jsonResponse({ message: 'Đổi mật khẩu thành công!' }, 200, request);
  }

  // LESSONS: COMPLETE
  const lessonMatch = url.pathname.match(/^\/api\/lessons\/([^/]+)\/complete$/);
  if (lessonMatch && request.method === 'POST') {
    if (!authUser) return jsonResponse({ error: 'Chưa đăng nhập.' }, 401, request);
    const lessonId = decodeURIComponent(lessonMatch[1]);
    const lesson = gh.LESSONS.find((l) => l.id === lessonId);
    if (!lesson) return jsonResponse({ error: 'Không tìm thấy bài học.' }, 404, request);
    const { quizScore = 0, quizTotal = 0 } = await request.json().catch(() => ({}));

    const { result } = await gh.mutateDb((db) => {
      db.lessonProgress = db.lessonProgress || [];
      const existing = db.lessonProgress.find((lp) => lp.userId === authUser.id && lp.lessonId === lessonId);
      let xpEarned = 0;
      if (!existing) {
        xpEarned = 30;
        db.lessonProgress.push({
          userId: authUser.id,
          lessonId,
          quizScore: Number(quizScore),
          quizTotal: Number(quizTotal),
          completedAt: new Date().toISOString(),
        });
        gh.awardBadgesAndXp(db, authUser.id, xpEarned, { lessonCompleted: true });
      } else {
        existing.quizScore = Math.max(existing.quizScore || 0, Number(quizScore));
        existing.quizTotal = Number(quizTotal);
        existing.completedAt = new Date().toISOString();
      }
      return { xpEarned, user: gh.buildUserProfile(db, authUser.id) };
    }, `Complete lesson ${lessonId}`);

    return jsonResponse({ xpEarned: result.xpEarned, user: result.user }, 200, request);
  }

  // EXERCISES: LIST
  if (url.pathname === '/api/exercises' && request.method === 'GET') {
    const { db } = await gh.readDb();
    let list = gh.getMergedExercises(db);
    const category = url.searchParams.get('category');
    const grade = url.searchParams.get('grade');
    const level = url.searchParams.get('level');
    if (category) list = list.filter((e) => e.category === category);
    if (grade) list = list.filter((e) => String(e.grade) === String(grade));
    if (level) list = list.filter((e) => e.level === level);
    return jsonResponse({ exercises: list }, 200, request);
  }

  // EXERCISES: STARTER / SOLUTION (.psd or .pedu.json) DOWNLOAD
  const starterMatch = url.pathname.match(/^\/api\/exercises\/([^/]+)\/starter-file$/);
  if (starterMatch && request.method === 'GET') {
    const id = decodeURIComponent(starterMatch[1]);
    const { db } = await gh.readDb();
    const ex = gh.getMergedExercises(db).find((e) => e.id === id);
    if (!ex) return jsonResponse({ error: 'Không tìm thấy bài tập.' }, 404, request);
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

  // EXERCISES: CREATE
  if (url.pathname === '/api/exercises' && request.method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
    const b = await request.json();
    const id = b.id || `ex-custom-${Date.now()}`;
    const newEx = {
      id,
      category: b.category || 'lam-quen',
      grade: Number(b.grade || 7),
      level: b.level || 'co-ban',
      folderId: b.folderId || '07-DU-AN-THIET-KE',
      title: b.title || 'Bài tập Photoshop mới',
      description: b.description || '',
      xpReward: Number(b.xpReward || 80),
      durationMinutes: Number(b.durationMinutes || 20),
      tasks: b.tasks || ['Hoàn thành thiết kế theo yêu cầu'],
      hints: b.hints || ['Mở bảng Layers để kiểm tra thứ tự lớp và chế độ hòa trộn'],
      starterState: b.starterState || { width: 800, height: 600, backgroundColor: '#FFFFFF', layers: [] },
      solutionState: b.solutionState || { width: 800, height: 600, backgroundColor: '#FFFFFF', layers: [] },
      rubric: b.rubric || {},
      createdBy: authUser.id,
      createdAt: new Date().toISOString(),
    };

    await gh.mutateDb((db) => {
      db.deletedExerciseIds = (db.deletedExerciseIds || []).filter((x) => x !== id);
      db.customExercises = (db.customExercises || []).filter((x) => x.id !== id);
      db.customExercises.push(newEx);
    }, `Create exercise ${id}`);

    return jsonResponse({ exercise: newEx }, 201, request);
  }

  // EXERCISES: UPDATE / DELETE
  const exIdMatch = url.pathname.match(/^\/api\/exercises\/([^/]+)$/);
  if (exIdMatch && request.method === 'PUT') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
    const id = decodeURIComponent(exIdMatch[1]);
    const b = await request.json();
    try {
      const { result } = await gh.mutateDb((db) => {
        const existing = gh.getMergedExercises(db).find((e) => e.id === id);
        if (!existing) {
          const err = new Error('Không tìm thấy bài tập.');
          err.status = 404;
          throw err;
        }
        const updated = {
          ...existing,
          title: b.title ?? existing.title,
          description: b.description ?? existing.description,
          grade: b.grade ? Number(b.grade) : existing.grade,
          level: b.level ?? existing.level,
          xpReward: b.xpReward ? Number(b.xpReward) : existing.xpReward,
          tasks: b.tasks ?? existing.tasks,
          hints: b.hints ?? existing.hints,
          rubric: b.rubric ?? existing.rubric,
        };
        db.customExercises = (db.customExercises || []).filter((x) => x.id !== id);
        db.customExercises.push(updated);
        return updated;
      }, `Update exercise ${id}`);
      return jsonResponse({ exercise: result }, 200, request);
    } catch (err) {
      return jsonResponse({ error: err.message }, err.status || 500, request);
    }
  }

  if (exIdMatch && request.method === 'DELETE') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
    const id = decodeURIComponent(exIdMatch[1]);
    await gh.mutateDb((db) => {
      db.deletedExerciseIds = db.deletedExerciseIds || [];
      if (!db.deletedExerciseIds.includes(id)) db.deletedExerciseIds.push(id);
      db.customExercises = (db.customExercises || []).filter((x) => x.id !== id);
    }, `Delete exercise ${id}`);
    return jsonResponse({ ok: true }, 200, request);
  }

  // GRADE STUDIO
  const gradeStudioMatch = url.pathname.match(/^\/api\/grade\/([^/]+)$/);
  if (gradeStudioMatch && request.method === 'POST') {
    const id = decodeURIComponent(gradeStudioMatch[1]);
    const { db } = await gh.readDb();
    const ex = gh.getMergedExercises(db).find((e) => e.id === id);
    if (!ex) return jsonResponse({ error: 'Không tìm thấy bài tập.' }, 404, request);
    const { state, dryRun = false, mode = 'studio', fileName = '' } = await request.json();
    if (!state) return jsonResponse({ error: 'Thiếu dữ liệu dự án Photoshop.' }, 400, request);

    const report = gh.gradePhotoshop(state, ex.rubric);
    if (dryRun || !authUser) {
      return jsonResponse({ report, xpEarned: 0, user: null }, 200, request);
    }

    const { result } = await gh.mutateDb((mutDb) => {
      mutDb.submissions = mutDb.submissions || [];
      const prev = mutDb.submissions.filter((s) => s.userId === authUser.id && s.exerciseId === ex.id);
      const alreadyPassed = prev.some((s) => s.passed);
      let xpEarned = 0;
      if (report.passed && !alreadyPassed) xpEarned = ex.xpReward;
      else if (prev.length === 0) xpEarned = Math.round(ex.xpReward * 0.25);

      const subId = Math.max(0, ...mutDb.submissions.map((s) => s.id)) + 1;
      mutDb.submissions.push({
        id: subId,
        userId: authUser.id,
        exerciseId: ex.id,
        category: ex.category,
        mode,
        score: report.totalScore,
        layer1Score: report.layer1Score,
        layer2Score: report.layer2Score,
        passed: Boolean(report.passed),
        xpEarned,
        fileName: String(fileName || ''),
        createdAt: new Date().toISOString(),
      });
      gh.awardBadgesAndXp(mutDb, authUser.id, xpEarned, { category: ex.category, score: report.totalScore });
      return { xpEarned, user: gh.buildUserProfile(mutDb, authUser.id) };
    }, `Submit ${ex.id} by ${authUser.username}`);

    return jsonResponse({ report, xpEarned: result.xpEarned, user: result.user }, 200, request);
  }

  // GRADE UPLOAD (.psd or .pedu.json)
  const gradeUploadMatch = url.pathname.match(/^\/api\/grade\/([^/]+)\/upload$/);
  if (gradeUploadMatch && request.method === 'POST') {
    const id = decodeURIComponent(gradeUploadMatch[1]);
    const { db } = await gh.readDb();
    const ex = gh.getMergedExercises(db).find((e) => e.id === id);
    if (!ex) return jsonResponse({ error: 'Không tìm thấy bài tập.' }, 404, request);

    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file === 'string') {
      return jsonResponse({ error: 'Vui lòng chọn tệp Adobe Photoshop (.psd) hoặc .pedu.json.' }, 400, request);
    }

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
        const txt = new TextDecoder('utf-8').decode(u8);
        parsedState = JSON.parse(txt);
        if (!Array.isArray(parsedState?.layers)) {
          throw new Error('Tệp JSON không chứa cấu trúc layers của PhotoEdu Studio.');
        }
      }
      const report = gh.gradePhotoshop(parsedState, ex.rubric);
      const dryRun = formData.get('dryRun') === 'true';
      if (dryRun || !authUser) {
        return jsonResponse({ report, parsedState, fileName: file.name, xpEarned: 0, user: null }, 200, request);
      }

      const { result } = await gh.mutateDb((mutDb) => {
        mutDb.submissions = mutDb.submissions || [];
        const prev = mutDb.submissions.filter((s) => s.userId === authUser.id && s.exerciseId === ex.id);
        const alreadyPassed = prev.some((s) => s.passed);
        let xpEarned = 0;
        if (report.passed && !alreadyPassed) xpEarned = ex.xpReward;
        else if (prev.length === 0) xpEarned = Math.round(ex.xpReward * 0.25);

        const subId = Math.max(0, ...mutDb.submissions.map((s) => s.id)) + 1;
        mutDb.submissions.push({
          id: subId,
          userId: authUser.id,
          exerciseId: ex.id,
          category: ex.category,
          mode: 'upload',
          score: report.totalScore,
          layer1Score: report.layer1Score,
          layer2Score: report.layer2Score,
          passed: Boolean(report.passed),
          xpEarned,
          fileName: file.name,
          createdAt: new Date().toISOString(),
        });
        gh.awardBadgesAndXp(mutDb, authUser.id, xpEarned, { category: ex.category, score: report.totalScore });
        return { xpEarned, user: gh.buildUserProfile(mutDb, authUser.id) };
      }, `Upload grade ${ex.id} by ${authUser.username}`);

      return jsonResponse(
        { report, parsedState, fileName: file.name, xpEarned: result.xpEarned, user: result.user },
        200,
        request
      );
    } catch (err) {
      return jsonResponse({ error: 'Không đọc được tệp .pedu.json: ' + err.message }, 400, request);
    }
  }

  // MY SUBMISSIONS
  if (url.pathname === '/api/submissions/my' && request.method === 'GET') {
    if (!authUser) return jsonResponse({ error: 'Chưa đăng nhập.' }, 401, request);
    const { db } = await gh.readDb();
    const exMap = new Map(gh.getMergedExercises(db).map((e) => [e.id, e]));
    const rows = (db.submissions || [])
      .filter((s) => s.userId === authUser.id)
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 100)
      .map((s) => ({
        id: s.id,
        exercise_id: s.exerciseId,
        category: s.category,
        mode: s.mode,
        score: s.score,
        layer1_score: s.layer1Score,
        layer2_score: s.layer2Score,
        passed: s.passed ? 1 : 0,
        xp_earned: s.xpEarned,
        file_name: s.fileName || '',
        created_at: s.createdAt,
        exercise_title: exMap.get(s.exerciseId)?.title || s.exerciseId,
      }));
    return jsonResponse({ submissions: rows }, 200, request);
  }

  // MATERIALS: DOWNLOAD CUSTOM
  const matCustomMatch = url.pathname.match(/^\/api\/materials\/custom\/([^/]+)$/);
  if (matCustomMatch && request.method === 'GET') {
    const id = decodeURIComponent(matCustomMatch[1]);
    const { db } = await gh.readDb();
    const item = (db.customMaterials || []).find((m) => m.id === id);
    if (!item) return jsonResponse({ error: 'Không tìm thấy tài liệu.' }, 404, request);
    const bytes = base64ToUint8(item.contentBase64);
    return new Response(bytes, {
      headers: {
        'Content-Type': item.mimeType || 'application/octet-stream',
        'Content-Disposition': item.ext === 'pdf' ? 'inline' : `attachment; filename="${item.name}"`,
        ...corsHeaders(request),
      },
    });
  }

  // MATERIALS: UPLOAD CUSTOM
  if (url.pathname === '/api/materials/upload' && request.method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
    const formData = await request.formData();
    const folderId = formData.get('folderId');
    const file = formData.get('file');
    if (!gh.DRIVE_FOLDERS.some((f) => f.id === folderId)) {
      return jsonResponse({ error: 'Thư mục đích không hợp lệ.' }, 400, request);
    }
    if (!file || typeof file === 'string') {
      return jsonResponse({ error: 'Chưa chọn tệp tải lên.' }, 400, request);
    }
    const ext = file.name.split('.').pop()?.toLowerCase() || '';
    if (!['pdf', 'png', 'jpg', 'jpeg', 'svg', 'html', 'json'].includes(ext)) {
      return jsonResponse({ error: 'Chỉ hỗ trợ .pdf, .png, .jpg, .jpeg, .svg, .html, .json' }, 400, request);
    }
    const buf = await file.arrayBuffer();
    const newMat = {
      id: `mat-${Date.now()}`,
      folderId,
      name: file.name,
      ext,
      size: file.size,
      mimeType: file.type || (ext === 'pdf' ? 'application/pdf' : 'application/octet-stream'),
      contentBase64: arrayBufferToBase64(buf),
      updatedAt: new Date().toISOString(),
    };
    await gh.mutateDb((db) => {
      db.customMaterials = db.customMaterials || [];
      db.customMaterials.push(newMat);
    }, `Upload material ${file.name}`);

    const { db } = await gh.readDb();
    return jsonResponse({ ok: true, customMaterials: db.customMaterials || [] }, 201, request);
  }

  // MATERIALS: LIST MERGED
  if (url.pathname === '/api/materials' && request.method === 'GET') {
    const { db } = await gh.readDb();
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
    const custom = db.customMaterials || [];
    const mergedFolders = gh.DRIVE_FOLDERS.map((folder) => {
      const staticF = staticManifest.find((sf) => sf.id === folder.id);
      const customFiles = custom
        .filter((c) => c.folderId === folder.id)
        .map((c) => ({
          name: c.name,
          ext: c.ext,
          size: c.size,
          url: `/api/materials/custom/${c.id}`,
          updatedAt: c.updatedAt,
          isCustom: true,
        }));
      return {
        ...folder,
        files: [...(staticF?.files || []), ...customFiles],
      };
    });
    return jsonResponse({ folders: mergedFolders }, 200, request);
  }

  // MATERIALS: DELETE CUSTOM
  const matDelMatch = url.pathname.match(/^\/api\/materials\/([^/]+)\/([^/]+)$/);
  if (matDelMatch && request.method === 'DELETE') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
    const folderId = decodeURIComponent(matDelMatch[1]);
    const fileName = decodeURIComponent(matDelMatch[2]);
    await gh.mutateDb((db) => {
      db.customMaterials = (db.customMaterials || []).filter((m) => !(m.folderId === folderId && m.name === fileName));
    }, `Delete material ${fileName}`);
    return jsonResponse({ ok: true }, 200, request);
  }

  // TEACHER ROSTER
  if (url.pathname === '/api/teacher/students' && request.method === 'GET') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
    const { db } = await gh.readDb();
    const gradeFilter = url.searchParams.get('grade');
    const classFilter = url.searchParams.get('className');
    const students = (db.users || []).filter((u) => {
      if (u.role !== 'student') return false;
      if (gradeFilter && String(u.grade) !== String(gradeFilter)) return false;
      if (classFilter && !String(u.className || '').toLowerCase().includes(classFilter.trim().toLowerCase())) return false;
      return true;
    });

    const rows = students.map((st) => {
      const subs = (db.submissions || []).filter((s) => s.userId === st.id);
      const bestBy = (cat) => {
        const scores = subs.filter((s) => s.category === cat).map((s) => s.score);
        return scores.length ? Math.max(...scores) : null;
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
        xp: st.xp,
        levelInfo: gh.calculateLevelFromXp(st.xp),
        lessonsCompleted: (db.lessonProgress || []).filter((l) => l.userId === st.id).length,
        basicScore: c1,
        layerMaskScore: c2,
        retouchScore: c3,
        posterScore: c4,
        avgScore: avg,
      };
    });
    return jsonResponse({ students: rows }, 200, request);
  }

  // TEACHER: RESET STUDENT PASSWORD
  const resetPwdMatch = url.pathname.match(/^\/api\/teacher\/students\/([^/]+)\/reset-password$/);
  if (resetPwdMatch && request.method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
    const studentId = Number(resetPwdMatch[1]);
    const { newPassword } = await request.json();
    if (!newPassword || String(newPassword).length < 4) {
      return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
    }
    const nextHash = await hashPassword(newPassword);
    try {
      const { result } = await gh.mutateDb((db) => {
        const student = (db.users || []).find((u) => u.id === studentId && u.role === 'student');
        if (!student) {
          const e = new Error('Không tìm thấy tài khoản học sinh.');
          e.status = 404;
          throw e;
        }
        student.passwordHash = nextHash;
        return { fullName: student.fullName, username: student.username };
      }, `Reset password for student #${studentId}`);
      return jsonResponse(
        { message: `Đã đặt lại mật khẩu cho học sinh ${result.fullName} (${result.username}).` },
        200,
        request
      );
    } catch (err) {
      return jsonResponse({ error: err.message }, err.status || 500, request);
    }
  }

  // MULTI-TEACHER MANAGEMENT
  if (url.pathname === '/api/teacher/teachers' && request.method === 'GET') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
    const { db } = await gh.readDb();
    const teachers = (db.users || [])
      .filter((u) => u.role === 'teacher')
      .map((u) => ({
        id: u.id,
        username: u.username,
        fullName: u.fullName,
        className: u.className || 'Tổ Tin học & Mỹ thuật số',
        createdAt: u.createdAt,
      }));
    return jsonResponse({ teachers }, 200, request);
  }

  if (url.pathname === '/api/teacher/teachers' && request.method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
    const { username, password, fullName, department } = await request.json();
    if (!username || !password || !fullName) {
      return jsonResponse({ error: 'Vui lòng nhập đầy đủ Họ tên, Tên đăng nhập và Mật khẩu.' }, 400, request);
    }
    if (String(password).length < 4) {
      return jsonResponse({ error: 'Mật khẩu phải có ít nhất 4 ký tự.' }, 400, request);
    }
    const cleanUser = String(username).trim().toLowerCase();
    const passHash = await hashPassword(password);
    try {
      const { result } = await gh.mutateDb((db) => {
        if ((db.users || []).some((u) => u.username === cleanUser)) {
          const e = new Error('Tên đăng nhập đã tồn tại. Hãy chọn tên khác.');
          e.status = 409;
          throw e;
        }
        const id = Math.max(0, ...(db.users || []).map((u) => u.id)) + 1;
        const teacher = {
          id,
          username: cleanUser,
          passwordHash: passHash,
          fullName: String(fullName).trim(),
          role: 'teacher',
          grade: null,
          className: String(department || 'Tổ Tin học & Mỹ thuật số').trim(),
          xp: 0,
          createdAt: new Date().toISOString(),
        };
        db.users.push(teacher);
        return {
          id: teacher.id,
          username: teacher.username,
          fullName: teacher.fullName,
          className: teacher.className,
          createdAt: teacher.createdAt,
        };
      }, `Create teacher account ${cleanUser}`);
      return jsonResponse({ teacher: result, message: `Đã tạo tài khoản giáo viên ${result.fullName}.` }, 201, request);
    } catch (err) {
      return jsonResponse({ error: err.message }, err.status || 500, request);
    }
  }

  const resetTeacherPwdMatch = url.pathname.match(/^\/api\/teacher\/teachers\/([^/]+)\/reset-password$/);
  if (resetTeacherPwdMatch && request.method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
    const teacherId = Number(resetTeacherPwdMatch[1]);
    const { newPassword } = await request.json();
    if (!newPassword || String(newPassword).length < 4) {
      return jsonResponse({ error: 'Mật khẩu mới phải có ít nhất 4 ký tự.' }, 400, request);
    }
    const nextHash = await hashPassword(newPassword);
    try {
      const { result } = await gh.mutateDb((db) => {
        const teacher = (db.users || []).find((u) => u.id === teacherId && u.role === 'teacher');
        if (!teacher) {
          const e = new Error('Không tìm thấy tài khoản giáo viên.');
          e.status = 404;
          throw e;
        }
        teacher.passwordHash = nextHash;
        return { fullName: teacher.fullName, username: teacher.username };
      }, `Reset password for teacher #${teacherId}`);
      return jsonResponse(
        { message: `Đã đặt lại mật khẩu cho giáo viên ${result.fullName} (${result.username}).` },
        200,
        request
      );
    } catch (err) {
      return jsonResponse({ error: err.message }, err.status || 500, request);
    }
  }

  const delTeacherMatch = url.pathname.match(/^\/api\/teacher\/teachers\/([^/]+)$/);
  if (delTeacherMatch && request.method === 'DELETE') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
    const teacherId = Number(delTeacherMatch[1]);
    if (teacherId === Number(authUser.id)) {
      return jsonResponse({ error: 'Không thể tự xóa tài khoản giáo viên đang đăng nhập.' }, 400, request);
    }
    try {
      const { result } = await gh.mutateDb((db) => {
        const teachers = (db.users || []).filter((u) => u.role === 'teacher');
        if (teachers.length <= 1) {
          const e = new Error('Hệ thống phải giữ lại ít nhất 1 tài khoản giáo viên.');
          e.status = 400;
          throw e;
        }
        const target = teachers.find((u) => u.id === teacherId);
        if (!target) {
          const e = new Error('Không tìm thấy tài khoản giáo viên.');
          e.status = 404;
          throw e;
        }
        db.users = (db.users || []).filter((u) => u.id !== teacherId);
        return { fullName: target.fullName };
      }, `Delete teacher #${teacherId}`);
      return jsonResponse({ ok: true, message: `Đã xóa tài khoản giáo viên ${result.fullName}.` }, 200, request);
    } catch (err) {
      return jsonResponse({ error: err.message }, err.status || 500, request);
    }
  }

  // TEACHER EXPORT CSV
  if (url.pathname === '/api/teacher/export-csv' && request.method === 'GET') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
    const { db } = await gh.readDb();
    const gradeFilter = url.searchParams.get('grade');
    const students = (db.users || []).filter(
      (u) => u.role === 'student' && (!gradeFilter || String(u.grade) === String(gradeFilter))
    );
    const csvEscape = (v) => {
      const s = v === null || v === undefined ? '' : String(v);
      return `"${s.replace(/"/g, '""')}"`;
    };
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
    students.forEach((st, idx) => {
      const subs = (db.submissions || []).filter((s) => s.userId === st.id);
      const bestBy = (cat) => {
        const sc = subs.filter((s) => s.category === cat).map((s) => s.score);
        return sc.length ? Math.max(...sc) : null;
      };
      const c1 = bestBy('lam-quen');
      const c2 = bestBy('layer-mask');
      const c3 = bestBy('chinh-mau');
      const c4 = bestBy('poster-typo');
      const valid = [c1, c2, c3, c4].filter((v) => v !== null);
      const avg = valid.length ? (valid.reduce((a, b) => a + b, 0) / valid.length).toFixed(2) : '';
      const lessonsCnt = (db.lessonProgress || []).filter((l) => l.userId === st.id).length;
      const lvl = gh.calculateLevelFromXp(st.xp).title;
      lines.push(
        [
          idx + 1,
          st.fullName,
          st.username,
          `Khối ${st.grade}`,
          st.className,
          st.xp,
          lvl,
          lessonsCnt,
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

  // TEACHER ANALYTICS & GEMINI AI
  if (url.pathname === '/api/teacher/analytics' && request.method === 'GET') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
    const { db } = await gh.readDb();
    const analytics = computePhotoshopStudentAnalytics({
      users: (db.users || []).filter((u) => u.role === 'student'),
      submissions: db.submissions || [],
      lessonProgress: db.lessonProgress || [],
      exercises: gh.getMergedExercises(db),
      gradeFilter: url.searchParams.get('grade') || '',
      classFilter: url.searchParams.get('className') || '',
    });
    return jsonResponse({ analytics }, 200, request);
  }

  if (url.pathname === '/api/teacher/ai/generate-problem' && request.method === 'POST') {
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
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
    if (!authUser || authUser.role !== 'teacher') {
      return jsonResponse({ error: 'Chỉ tài khoản Giáo viên mới có quyền thực hiện.' }, 403, request);
    }
    const body = await request.json();
    const effectiveKey = String(body.apiKey || env.GEMINI_API_KEY || '').trim();
    if (!effectiveKey) return jsonResponse({ error: 'Vui lòng nhập Gemini API Key để chạy cố vấn AI.' }, 400, request);
    try {
      const { db } = await gh.readDb();
      const analytics = computePhotoshopStudentAnalytics({
        users: (db.users || []).filter((u) => u.role === 'student'),
        submissions: db.submissions || [],
        lessonProgress: db.lessonProgress || [],
        exercises: gh.getMergedExercises(db),
        gradeFilter: body.grade || '',
        classFilter: body.className || '',
      });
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

  return null;
}
