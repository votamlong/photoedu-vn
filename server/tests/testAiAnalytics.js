import assert from 'node:assert/strict';
import {
  generatePhotoshopExerciseWithGemini,
  analyzePhotoshopSelectionWithGemini,
} from '../../shared/geminiAi.js';
import { computePhotoshopStudentAnalytics } from '../../shared/studentAnalytics.js';

const capturedHeaders = [];

const mockGeminiFetch = async (_url, init = {}) => {
  capturedHeaders.push(init.headers || {});
  const body = JSON.parse(init.body || '{}');
  const isExerciseGen = Boolean(body?.generation_config?.response_mime_type && body?.response_format?.properties?.headlineText);

  const outputObj = isExerciseGen
    ? {
        title: 'Thiết kế Poster Ngày Hội Xanh 1000×700',
        description: 'Thiết kế poster cổ động môi trường bằng Layer Mask và Typography.',
        xpReward: 110,
        durationMinutes: 25,
        tasks: ['Đổi khổ Canvas 1000x700', 'Bật Layer Mask', 'Thêm tiêu đề Ngày Hội Xanh'],
        hints: ['Dùng Crop chỉnh 1000x700', 'Bật Mask Center Circle', 'Thêm chữ Typography'],
        starterWidth: 900,
        starterHeight: 650,
        solutionWidth: 1000,
        solutionHeight: 700,
        bgPresetId: 'green-earth',
        fgPresetId: 'light-flare',
        fgBlendMode: 'screen',
        fgMaskType: 'center-circle',
        bgBrightness: 15,
        bgContrast: 12,
        bgSaturation: 10,
        bgBlur: 0,
        bgSepia: 0,
        includeShape: true,
        shapeType: 'pill',
        shapeFillColor: '#064E3B',
        shapeOpacity: 85,
        shapeBlendMode: 'normal',
        includeBrushStrokes: true,
        headlineText: 'NGÀY HỘI SỐNG XANH THCS',
        headlineFontSize: 36,
        headlineKeyword: 'SỐNG XANH',
        subtitleText: 'Chung tay bảo vệ Trái Đất',
        subtitleKeyword: 'Trái Đất',
      }
    : {
        summaryOverview: 'Học sinh lớp 9 và 8 đạt điểm nổi bật ở kỹ năng Layer Mask và Poster.',
        officialTeam: [{ username: 'hocsinh9', fullName: 'Phạm Thu Hà', reason: 'Đạt 10/10 dự án tổng hợp ACP', strengths: 'Typography & Layer', focusAreas: 'Phối màu nâng cao' }],
        reserveTeam: [{ username: 'hocsinh8', fullName: 'Lê Hoàng Nam', reason: 'Vững Layer Mask', potential: 'Có thể bồi dưỡng nhanh Poster' }],
        mostImproved: [{ username: 'hocsinh8', fullName: 'Lê Hoàng Nam', progressNote: 'Điểm thực hành tăng đều' }],
        needSupport: [],
        recommendedExercisesToAssign: [{ category: 'chinh-mau', level: 'nang-cao', topic: 'Cân bằng màu nâng cao', why: 'Củng cố trước kỳ thi' }],
      };

  return new Response(
    JSON.stringify({
      outputs: [{ type: 'text', text: JSON.stringify(outputObj) }],
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } }
  );
};

console.log('1. Testing Gemini Problem Generation + Auto-Verification = 10/10 + NO Api-Revision header...');
const gen = await generatePhotoshopExerciseWithGemini({
  apiKey: 'AIza-mock-test-key',
  model: 'gemini-4-hydrogen',
  category: 'poster-typo',
  grade: 8,
  level: 'kha',
  folderId: '06-TYPOGRAPHY-VA-POSTER',
  topic: 'Poster Ngày Hội Xanh',
  focusSkills: 'Layer Mask & Typography',
  fetchImpl: mockGeminiFetch,
});

assert.equal(gen.verification.solutionScore, 10, 'AI generated solution MUST verify 10/10 on gradePhotoshop');
assert.equal(gen.verification.solutionPassed, true);
assert.equal('Api-Revision' in (capturedHeaders[0] || {}), false, 'Must NEVER send Api-Revision header to avoid CORS failure');
assert.equal(capturedHeaders[0]['x-goog-api-key'], 'AIza-mock-test-key');

console.log('2. Testing Student Analytics & Gemini Advisory...');
const analytics = computePhotoshopStudentAnalytics({
  users: [
    { id: 1, username: 'hocsinh9', full_name: 'Phạm Thu Hà', grade: 9, class_name: '9A3', xp: 520 },
    { id: 2, username: 'hocsinh8', full_name: 'Lê Hoàng Nam', grade: 8, class_name: '8A1', xp: 340 },
  ],
  submissions: [
    { user_id: 1, exercise_id: 'ex-ps-10', category: 'poster-typo', score: 10, passed: 1 },
    { user_id: 2, exercise_id: 'ex-ps-5', category: 'layer-mask', score: 9.6, passed: 1 },
  ],
  lessonProgress: [{ user_id: 1, lesson_id: 'ps-1-giao-dien-canvas' }],
  exercises: [],
});

const adv = await analyzePhotoshopSelectionWithGemini({
  apiKey: 'AIza-mock-test-key',
  model: 'gemini-4-hydrogen',
  analytics,
  fetchImpl: mockGeminiFetch,
});
assert.ok(adv.analysis.officialTeam.length >= 1);
assert.equal('Api-Revision' in (capturedHeaders[1] || {}), false);

console.log('ALL GEMINI AI & STUDENT ANALYTICS TESTS PASSED!');
