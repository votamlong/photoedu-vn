import { PS_CATEGORIES, calculateLevelFromXp } from './constants.js';
import { EXERCISES } from './exercisesData.js';

export function mergeAllExercises(baseExercises = EXERCISES, customExercises = [], deletedIds = []) {
  const deleted = new Set(deletedIds || []);
  const customMap = new Map((customExercises || []).map((e) => [e.id, e]));
  const merged = [];
  for (const ex of baseExercises) {
    if (deleted.has(ex.id)) continue;
    merged.push(customMap.get(ex.id) || ex);
    customMap.delete(ex.id);
  }
  for (const ce of customMap.values()) {
    if (!deleted.has(ce.id)) merged.push(ce);
  }
  return merged;
}

function catShortLabel(catId) {
  return PS_CATEGORIES.find((c) => c.id === catId)?.label || catId;
}

/**
 * Compute quantitative progress across Photoshop categories (lam-quen, layer-mask, chinh-mau, poster-typo),
 * trend delta, and team selection score (0-100) for Tin hoc tre / Adobe Certified Professional (ACP).
 */
export function computePhotoshopStudentAnalytics({
  users = [],
  submissions = [],
  lessonProgress = [],
  exercises = EXERCISES,
  gradeFilter = '',
  classFilter = '',
} = {}) {
  const exMap = new Map((exercises || []).map((e) => [e.id, e]));
  let studentUsers = (users || []).filter((u) => u.role === 'student');

  if (gradeFilter) {
    studentUsers = studentUsers.filter((u) => Number(u.grade) === Number(gradeFilter));
  }
  if (classFilter && String(classFilter).trim()) {
    const q = String(classFilter).trim().toLowerCase();
    studentUsers = studentUsers.filter((u) => String(u.className || u.class_name || '').toLowerCase().includes(q));
  }

  const students = studentUsers.map((st) => {
    const stSubs = (submissions || [])
      .filter((s) => (s.userId ?? s.user_id) === st.id)
      .map((s) => {
        const exId = s.exerciseId ?? s.exercise_id;
        return {
          id: s.id,
          exerciseId: exId,
          category: s.category || exMap.get(exId)?.category || 'lam-quen',
          mode: s.mode || 'studio',
          score: Number(s.score || 0),
          passed: Boolean(s.passed),
          createdAt: s.createdAt ?? s.created_at ?? '',
        };
      })
      .sort((a, b) => new Date(a.createdAt || 0) - new Date(b.createdAt || 0));

    const lessonsCount = (lessonProgress || []).filter((l) => (l.userId ?? l.user_id) === st.id).length;

    const catKeys = PS_CATEGORIES.map((c) => c.id);
    const catStats = {};
    for (const cat of catKeys) {
      const list = stSubs.filter((s) => s.category === cat);
      if (list.length === 0) {
        catStats[cat] = { attempts: 0, bestScore: null, passedCount: 0 };
      } else {
        catStats[cat] = {
          attempts: list.length,
          bestScore: Math.max(...list.map((x) => x.score)),
          passedCount: new Set(list.filter((x) => x.passed).map((x) => x.exerciseId)).size,
        };
      }
    }

    const attemptedScores = catKeys.map((c) => catStats[c].bestScore).filter((v) => v !== null);
    const avgScore = attemptedScores.length
      ? Number((attemptedScores.reduce((a, b) => a + b, 0) / attemptedScores.length).toFixed(2))
      : null;

    // Trend calculation: recent half vs earlier half
    let earlierAvg = null;
    let recentAvg = null;
    let trendDelta = 0;
    let trendLabel = 'Chưa luyện tập';

    if (stSubs.length === 1) {
      recentAvg = Number(stSubs[0].score.toFixed(2));
      trendLabel = 'Mới bắt đầu';
    } else if (stSubs.length >= 2) {
      const mid = Math.floor(stSubs.length / 2);
      const early = stSubs.slice(0, mid);
      const recent = stSubs.slice(mid);
      earlierAvg = Number((early.reduce((a, s) => a + s.score, 0) / early.length).toFixed(2));
      recentAvg = Number((recent.reduce((a, s) => a + s.score, 0) / recent.length).toFixed(2));
      trendDelta = Number((recentAvg - earlierAvg).toFixed(2));

      if (trendDelta >= 1.0) trendLabel = 'Tiến bộ mạnh';
      else if (trendDelta >= 0.3) trendLabel = 'Tiến bộ';
      else if (trendDelta <= -0.5) trendLabel = 'Giảm phong độ';
      else trendLabel = 'Ổn định';
    }

    const uniquePassedIds = new Set(stSubs.filter((s) => s.passed).map((s) => s.exerciseId));
    const uniqueExercisesPassed = uniquePassedIds.size;
    const passedSubmissions = stSubs.filter((s) => s.passed).length;
    const uploadPassed = stSubs.filter((s) => s.passed && s.mode === 'upload').length;

    const strongTopics = catKeys.filter((c) => (catStats[c].bestScore ?? 0) >= 8.0).map(catShortLabel);
    const weakTopics = catKeys
      .filter((c) => catStats[c].bestScore === null || catStats[c].bestScore < 7.5)
      .map(catShortLabel);

    const advancedPassed = [...uniquePassedIds].filter((id) => exMap.get(id)?.level === 'nang-cao').length;

    // Selection Score (0 - 100)
    const fourCatSum = catKeys.reduce((acc, c) => acc + (catStats[c].bestScore ?? 0), 0);
    const masteryPart = (fourCatSum / 40) * 45; // 45 pts across all 4 Photoshop pillars
    const breadthPart = Math.min(1, uniqueExercisesPassed / 6) * 20; // 20 pts
    const xp = Number(st.xp || 0);
    const engagementPart = Math.min(1, (xp / 500) * 0.6 + (lessonsCount / 6) * 0.4) * 15; // 15 pts
    const trendPart =
      stSubs.length === 0
        ? 0
        : stSubs.length === 1
        ? recentAvg >= 8
          ? 6
          : 4
        : Math.max(0, Math.min(10, 5 + trendDelta * 2.5)); // 10 pts
    const advancedPart = advancedPassed >= 2 || uploadPassed > 0 ? 10 : passedSubmissions > 0 ? 5 : 0; // 10 pts

    const selectionScore = Math.round(
      Math.max(0, Math.min(100, masteryPart + breadthPart + engagementPart + trendPart + advancedPart))
    );

    let tier = 'CanBoiDuong';
    let tierLabel = 'Cần bồi dưỡng nền';
    if (selectionScore >= 65 && (avgScore ?? 0) >= 8.0 && uniqueExercisesPassed >= 2) {
      tier = 'DoiTuyen';
      tierLabel = 'Đề xuất ĐỘI TUYỂN';
    } else if (selectionScore >= 38 || (trendDelta >= 0.4 && passedSubmissions >= 1) || (avgScore ?? 0) >= 7.5) {
      tier = 'TiemNang';
      tierLabel = 'Tiềm năng / Dự bị';
    }

    let recommendationHint = '';
    if (stSubs.length === 0) {
      recommendationHint = 'Chưa nộp bài Photoshop; nên giao bài Cơ bản Crop & Chỉnh sáng để đánh giá.';
    } else if (tier === 'DoiTuyen') {
      recommendationHint = weakTopics.length
        ? `Nổi bật (${strongTopics.join(', ')}); nên bổ sung thêm ${weakTopics[0]} để hoàn thiện kỹ năng thi ACP.`
        : 'Thành thạo cả 4 nhóm kỹ năng Photoshop (Crop, Layer/Mask, Màu/Retouch, Poster), đủ chuẩn thi ACP/Sáng tạo trẻ.';
    } else if (trendDelta >= 0.4) {
      recommendationHint = `Đang tiến bộ (+${trendDelta}đ); nên giao thêm bài mức Khá/Nâng cao nhóm ${weakTopics[0] || 'Layer & Mặt nạ'}.`;
    } else {
      recommendationHint = `Cần củng cố ${weakTopics[0] || 'kỹ năng Layer và Bố cục'} từ mức Cơ bản.`;
    }

    return {
      id: st.id,
      username: st.username,
      fullName: st.fullName ?? st.full_name,
      grade: st.grade,
      className: st.className ?? st.class_name,
      xp,
      levelInfo: calculateLevelFromXp(xp),
      lessonsCompleted: lessonsCount,
      totalSubmissions: stSubs.length,
      passedSubmissions,
      uniqueExercisesPassed,
      advancedPassed,
      catStats,
      basicScore: catStats['lam-quen'].bestScore,
      layerMaskScore: catStats['layer-mask'].bestScore,
      retouchScore: catStats['chinh-mau'].bestScore,
      posterScore: catStats['poster-typo'].bestScore,
      avgScore,
      earlierAvg,
      recentAvg,
      trendDelta,
      trendLabel,
      strongTopics,
      weakTopics,
      selectionScore,
      tier,
      tierLabel,
      recommendationHint,
      lastSubmittedAt: stSubs.length ? stSubs[stSubs.length - 1].createdAt : null,
    };
  });

  students.sort(
    (a, b) =>
      b.selectionScore - a.selectionScore ||
      (b.avgScore ?? 0) - (a.avgScore ?? 0) ||
      b.xp - a.xp
  );

  const avgForCat = (cat) => {
    const vals = students.map((s) => s.catStats[cat]?.bestScore).filter((v) => v !== null);
    return vals.length ? Number((vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(2)) : null;
  };

  return {
    students,
    summary: {
      totalStudents: students.length,
      teamCandidatesCount: students.filter((s) => s.tier === 'DoiTuyen').length,
      reserveCandidatesCount: students.filter((s) => s.tier === 'TiemNang').length,
      mostImprovedCount: students.filter((s) => s.trendDelta >= 0.3).length,
      needSupportCount: students.filter((s) => s.tier === 'CanBoiDuong').length,
      categoryAverages: {
        'lam-quen': avgForCat('lam-quen'),
        'layer-mask': avgForCat('layer-mask'),
        'chinh-mau': avgForCat('chinh-mau'),
        'poster-typo': avgForCat('poster-typo'),
      },
    },
  };
}

export function buildFallbackTeamAnalysis(analytics) {
  const list = analytics?.students || [];
  const official = list.filter((s) => s.tier === 'DoiTuyen').slice(0, 6);
  const reserve = list.filter((s) => s.tier === 'TiemNang').slice(0, 6);
  const improved = [...list]
    .filter((s) => s.trendDelta > 0 || (s.totalSubmissions >= 2 && (s.avgScore ?? 0) >= 7.5))
    .sort((a, b) => b.trendDelta - a.trendDelta || (b.avgScore ?? 0) - (a.avgScore ?? 0))
    .slice(0, 5);
  const support = list.filter((s) => s.tier === 'CanBoiDuong').slice(0, 6);

  const focusSet = new Set();
  for (const s of [...official, ...reserve]) {
    for (const w of s.weakTopics || []) focusSet.add(w);
  }
  const focusTopics = focusSet.size ? [...focusSet] : ['Layer & Mặt nạ', 'Chữ & Poster dự án'];

  return {
    source: 'local-heuristic',
    summaryOverview:
      list.length === 0
        ? 'Chưa có học sinh nào trong bộ lọc hiện tại.'
        : `Hệ thống đã phân tích ${list.length} học sinh dựa trên điểm tự chấm 2 lớp (Cấu trúc Layer/Mask/Color + Thị giác/Typography), tiến độ lý thuyết, XP và xu hướng tiến bộ. Hiện có ${official.length} ứng viên Đội tuyển và ${reserve.length} học sinh tiềm năng.`,
    officialTeam: official.map((s) => ({
      username: s.username,
      fullName: s.fullName,
      reason: `Điểm tuyển chọn ${s.selectionScore}/100, ĐTB ${s.avgScore ?? 0}/10, đạt ${s.uniqueExercisesPassed} bài (${s.xp} XP).`,
      strengths: s.strongTopics.length ? s.strongTopics.join(', ') : 'Nền tảng vững',
      focusAreas: s.weakTopics.length ? `Cần luyện thêm ${s.weakTopics[0]}` : 'Ôn luyện đề tổng hợp Poster/Tạp san chuẩn ACP',
    })),
    reserveTeam: reserve.map((s) => ({
      username: s.username,
      fullName: s.fullName,
      reason: `Điểm tuyển chọn ${s.selectionScore}/100 (${s.trendLabel}).`,
      potential: s.recommendationHint,
    })),
    mostImproved: improved.map((s) => ({
      username: s.username,
      fullName: s.fullName,
      progressNote:
        s.trendDelta > 0
          ? `Tăng +${s.trendDelta} điểm ở các lần nộp gần nhất (gần đây đạt TB ${s.recentAvg}/10).`
          : `Duy trì phong độ ổn định qua ${s.totalSubmissions} lượt nộp (TB ${s.avgScore ?? 0}/10).`,
    })),
    needSupport: support.map((s) => ({
      username: s.username,
      fullName: s.fullName,
      weakTopics: s.weakTopics.slice(0, 2).join(', ') || 'Chưa làm đủ bài',
      recommendedAction: s.recommendationHint,
    })),
    recommendedExercisesToAssign: focusTopics.slice(0, 3).map((catLabel) => {
      const catObj = PS_CATEGORIES.find((c) => c.label === catLabel) || PS_CATEGORIES[1];
      return {
        category: catObj.id,
        level: official.length > 0 ? 'nang-cao' : 'kha',
        topic:
          catObj.id === 'layer-mask'
            ? 'Ghép ảnh đa lớp với Layer Mask & Blending Mode Screen/Overlay'
            : catObj.id === 'chinh-mau'
            ? 'Phục chế ảnh, xóa phông Blur & cân bằng ánh sáng'
            : 'Thiết kế Banner/Poster đa lớp chuẩn Typography',
        why: `Giúp học sinh hoàn thiện nhóm kỹ năng "${catObj.label}" để đạt điểm tối đa khi thi.`,
      };
    }),
  };
}
