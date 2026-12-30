import { DRIVE_FOLDERS, PS_CATEGORIES, SCENE_PRESETS } from './constants.js';
import { gradePhotoshop } from './autoGrader.js';

export const GEMINI_MODELS = [
  { id: 'gemini-4-hydrogen', label: 'Gemini 4 Hydrogen (Nhanh, cân bằng — Khuyên dùng)' },
  { id: 'gemini-4-neon', label: 'Gemini 4 Neon (Thông minh vượt trội)' },
  { id: 'gemini-4-carbon', label: 'Gemini 4 Carbon (Thiết kế đồ họa chuyên sâu)' },
  { id: 'gemini-3.5-flash-lite', label: 'Gemini 3.5 Flash-Lite (Siêu nhanh, tiết kiệm)' },
];

const ALLOWED_MODELS = new Set(GEMINI_MODELS.map((m) => m.id));
const VALID_PRESETS = Object.keys(SCENE_PRESETS);

const PS_EXERCISE_SCHEMA = {
  type: 'object',
  properties: {
    title: { type: 'string', description: 'Tên bài tập Photoshop ngắn gọn, hấp dẫn cho học sinh THCS' },
    description: { type: 'string', description: 'Mô tả bối cảnh và mục tiêu thiết kế' },
    xpReward: { type: 'integer' },
    durationMinutes: { type: 'integer' },
    tasks: { type: 'array', items: { type: 'string' }, description: '3-5 yêu cầu kỹ thuật cụ thể' },
    hints: { type: 'array', items: { type: 'string' }, description: '3 gợi ý từng bước' },
    starterWidth: { type: 'integer', description: 'Chiều rộng Canvas ban đầu (thường 800 hoặc 900)' },
    starterHeight: { type: 'integer', description: 'Chiều cao Canvas ban đầu (thường 600)' },
    solutionWidth: { type: 'integer', description: 'Chiều rộng Canvas kết quả (800 | 1000 | 1200)' },
    solutionHeight: { type: 'integer', description: 'Chiều cao Canvas kết quả (450 | 600 | 700)' },
    bgPresetId: {
      type: 'string',
      description: 'Chọn đúng 1 trong: school-campus | green-earth | teacher-day | sunset-sea | cyber-shield | stem-lab | portrait-student | light-flare',
    },
    fgPresetId: {
      type: 'string',
      description: 'Lớp ảnh phụ/ánh sáng phía trên (hoặc rỗng "" nếu không cần): green-earth | teacher-day | light-flare | portrait-student',
    },
    fgBlendMode: { type: 'string', description: 'normal | screen | multiply | overlay' },
    fgMaskType: { type: 'string', description: 'none | center-circle | gradient-fade' },
    bgBrightness: { type: 'integer', description: 'Độ sáng ảnh nền lời giải (-50..50)' },
    bgContrast: { type: 'integer', description: 'Độ tương phản ảnh nền lời giải (-50..50)' },
    bgSaturation: { type: 'integer', description: 'Độ bão hòa màu ảnh nền lời giải (-50..50)' },
    bgBlur: { type: 'integer', description: 'Làm mờ hậu cảnh (0..15)' },
    bgSepia: { type: 'integer', description: 'Màu cổ điển Sepia (0..100)' },
    includeShape: { type: 'boolean' },
    shapeType: { type: 'string', description: 'rect | ellipse | pill' },
    shapeFillColor: { type: 'string', description: 'Mã hex ví dụ #185ABD hoặc #001E36 hoặc #107C41' },
    shapeOpacity: { type: 'integer', description: '40..100' },
    shapeBlendMode: { type: 'string', description: 'normal | multiply | overlay' },
    includeBrushStrokes: { type: 'boolean' },
    headlineText: { type: 'string', description: 'Chữ tiêu đề chính (tiếng Việt có dấu)' },
    headlineFontSize: { type: 'integer', description: '28..48' },
    headlineKeyword: { type: 'string', description: 'Cụm từ bắt buộc có nguyên văn trong headlineText để chấm điểm' },
    subtitleText: { type: 'string', description: 'Chữ phụ đề ngắn gọn (có thể để rỗng nếu không cần)' },
    subtitleKeyword: { type: 'string', description: 'Cụm từ bắt buộc trong subtitleText nếu có, không thì để rỗng' },
  },
  required: [
    'title',
    'description',
    'xpReward',
    'durationMinutes',
    'tasks',
    'hints',
    'starterWidth',
    'starterHeight',
    'solutionWidth',
    'solutionHeight',
    'bgPresetId',
    'fgPresetId',
    'fgBlendMode',
    'fgMaskType',
    'bgBrightness',
    'bgContrast',
    'bgSaturation',
    'bgBlur',
    'bgSepia',
    'includeShape',
    'shapeType',
    'shapeFillColor',
    'shapeOpacity',
    'shapeBlendMode',
    'includeBrushStrokes',
    'headlineText',
    'headlineFontSize',
    'headlineKeyword',
    'subtitleText',
    'subtitleKeyword',
  ],
};

export const PS_SELECTION_SCHEMA = {
  type: 'object',
  properties: {
    summaryOverview: { type: 'string' },
    officialTeam: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          username: { type: 'string' },
          fullName: { type: 'string' },
          reason: { type: 'string' },
          strengths: { type: 'string' },
          focusAreas: { type: 'string' },
        },
        required: ['username', 'fullName', 'reason', 'strengths', 'focusAreas'],
      },
    },
    reserveTeam: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          username: { type: 'string' },
          fullName: { type: 'string' },
          reason: { type: 'string' },
          potential: { type: 'string' },
        },
        required: ['username', 'fullName', 'reason', 'potential'],
      },
    },
    mostImproved: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          username: { type: 'string' },
          fullName: { type: 'string' },
          progressNote: { type: 'string' },
        },
        required: ['username', 'fullName', 'progressNote'],
      },
    },
    needSupport: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          username: { type: 'string' },
          fullName: { type: 'string' },
          weakTopics: { type: 'string' },
          recommendedAction: { type: 'string' },
        },
        required: ['username', 'fullName', 'weakTopics', 'recommendedAction'],
      },
    },
    recommendedExercisesToAssign: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          category: { type: 'string', description: 'lam-quen | layer-mask | chinh-mau | poster-typo' },
          level: { type: 'string', description: 'co-ban | kha | nang-cao' },
          topic: { type: 'string' },
          why: { type: 'string' },
        },
        required: ['category', 'level', 'topic', 'why'],
      },
    },
  },
  required: [
    'summaryOverview',
    'officialTeam',
    'reserveTeam',
    'mostImproved',
    'needSupport',
    'recommendedExercisesToAssign',
  ],
};

function extractInteractionText(data) {
  if (typeof data?.output_text === 'string' && data.output_text.trim()) {
    return data.output_text.trim();
  }
  if (Array.isArray(data?.steps)) {
    const chunks = [];
    for (const step of data.steps) {
      if (step?.type === 'model_output' && Array.isArray(step.content)) {
        for (const item of step.content) {
          if (item?.type === 'text' && typeof item.text === 'string') chunks.push(item.text);
        }
      }
    }
    if (chunks.length) return chunks.join('').trim();
  }
  if (Array.isArray(data?.outputs)) {
    const chunks = [];
    for (const out of data.outputs) {
      if (typeof out?.text === 'string') chunks.push(out.text);
    }
    if (chunks.length) return chunks.join('').trim();
  }
  return '';
}

function parseJsonSafe(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

export async function callGeminiStructured({ apiKey, model, input, schema, fetchImpl = fetch }) {
  const cleanKey = String(apiKey || '').trim();
  if (!cleanKey) {
    throw new Error('Vui lòng nhập Gemini API Key trước khi gọi AI.');
  }
  const chosenModel = ALLOWED_MODELS.has(model) ? model : 'gemini-4-hydrogen';

  const res = await fetchImpl('https://generativelanguage.googleapis.com/v1beta/interactions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-goog-api-key': cleanKey,
    },
    body: JSON.stringify({
      model: chosenModel,
      input,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema,
      },
    }),
  });

  const payload = await res.json().catch(() => ({}));
  if (!res.ok) {
    const firstErr = Array.isArray(payload) ? payload[0] : payload;
    const rawMsg = firstErr?.error?.message || firstErr?.message || `Lỗi Gemini API (${res.status})`;
    if (/location is not supported/i.test(rawMsg)) {
      throw new Error(
        `Google Gemini từ chối khu vực IP đang gọi API ("${rawMsg}"). Hãy tải lại trang (Ctrl+F5) để trình duyệt tại Việt Nam gọi thẳng Gemini (không qua máy chủ trung gian Hồng Kông), hoặc tắt VPN nếu đang bật.`
      );
    }
    throw new Error(rawMsg);
  }

  const text = extractInteractionText(payload);
  if (!text) throw new Error('Gemini không trả về nội dung JSON hợp lệ.');
  return { data: parseJsonSafe(text), modelUsed: chosenModel };
}

function defaultFolderForCategory(cat) {
  if (cat === 'lam-quen') return '01-LAM-QUEN-PHOTOSHOP';
  if (cat === 'layer-mask') return '03-LAYER-VA-MAT-NA';
  if (cat === 'chinh-mau') return '04-CHINH-MAU-VA-ANH-SANG';
  return '07-DU-AN-THIET-KE-THUC-TE';
}

export function normalizeAndVerifyPhotoshopExercise(raw, opts = {}) {
  const category = PS_CATEGORIES.some((c) => c.id === opts.category) ? opts.category : 'poster-typo';
  const grade = [6, 7, 8, 9].includes(Number(opts.grade)) ? Number(opts.grade) : 8;
  const level = ['co-ban', 'kha', 'nang-cao'].includes(opts.level) ? opts.level : 'kha';
  const folderId = DRIVE_FOLDERS.some((f) => f.id === opts.folderId)
    ? opts.folderId
    : defaultFolderForCategory(category);

  const id = String(opts.id || `ex-ai-ps-${Date.now().toString(36)}`);
  const sw = [800, 900, 1000, 1200].includes(Number(raw?.starterWidth)) ? Number(raw.starterWidth) : 800;
  const sh = [450, 600, 680, 700].includes(Number(raw?.starterHeight)) ? Number(raw.starterHeight) : 600;
  const rw = [800, 1000, 1200].includes(Number(raw?.solutionWidth)) ? Number(raw.solutionWidth) : 800;
  const rh = [450, 600, 700].includes(Number(raw?.solutionHeight)) ? Number(raw.solutionHeight) : 600;

  const bgPreset = VALID_PRESETS.includes(raw?.bgPresetId) ? raw.bgPresetId : 'school-campus';
  const fgPreset = VALID_PRESETS.includes(raw?.fgPresetId) ? raw.fgPresetId : '';
  const fgBlend = ['normal', 'screen', 'multiply', 'overlay'].includes(raw?.fgBlendMode) ? raw.fgBlendMode : 'normal';
  const fgMask = ['none', 'center-circle', 'gradient-fade'].includes(raw?.fgMaskType) ? raw.fgMaskType : 'none';

  const starterLayers = [
    {
      id: 'bg-starter',
      name: `Ảnh nền ${SCENE_PRESETS[bgPreset]?.label || bgPreset}`,
      type: 'image',
      presetId: bgPreset,
      x: 0,
      y: 0,
      width: sw,
      height: sh,
      opacity: 100,
      blendMode: 'normal',
      visible: true,
      adjustments: { brightness: -10, contrast: 0, saturation: 0, blur: 0, grayscale: 0, sepia: 0 },
      strokes: [],
    },
  ];
  if (fgPreset) {
    starterLayers.push({
      id: 'fg-starter',
      name: `Lớp phụ ${SCENE_PRESETS[fgPreset]?.label || fgPreset}`,
      type: 'image',
      presetId: fgPreset,
      x: Math.round(sw * 0.15),
      y: Math.round(sh * 0.1),
      width: Math.round(sw * 0.7),
      height: Math.round(sh * 0.65),
      opacity: 90,
      blendMode: 'normal',
      visible: true,
      maskEnabled: false,
      maskType: 'none',
      adjustments: { brightness: 0, contrast: 0, saturation: 0, blur: 0, grayscale: 0, sepia: 0 },
      strokes: [],
    });
  }

  const starterState = {
    width: sw,
    height: sh,
    backgroundColor: '#0F172A',
    cropApplied: false,
    layers: starterLayers,
  };

  const bgAdj = {
    brightness: Number(raw?.bgBrightness ?? 0),
    contrast: Number(raw?.bgContrast ?? 0),
    saturation: Number(raw?.bgSaturation ?? 0),
    blur: Math.max(0, Number(raw?.bgBlur ?? 0)),
    grayscale: 0,
    sepia: Math.max(0, Number(raw?.bgSepia ?? 0)),
  };

  const solutionLayers = [
    {
      id: 'bg-solution',
      name: `Ảnh nền ${SCENE_PRESETS[bgPreset]?.label || bgPreset}`,
      type: 'image',
      presetId: bgPreset,
      x: 0,
      y: 0,
      width: rw,
      height: rh,
      opacity: 100,
      blendMode: 'normal',
      visible: true,
      adjustments: bgAdj,
      strokes: raw?.includeBrushStrokes
        ? [
            { x: Math.round(rw * 0.2), y: Math.round(rh * 0.25), radius: 10, color: '#FFAB19', tool: 'brush' },
            { x: Math.round(rw * 0.8), y: Math.round(rh * 0.28), radius: 10, color: '#31A8FF', tool: 'brush' },
            { x: Math.round(rw * 0.5), y: Math.round(rh * 0.18), radius: 9, color: '#FFFFFF', tool: 'brush' },
          ]
        : [],
    },
  ];

  if (fgPreset) {
    solutionLayers.push({
      id: 'fg-solution',
      name: `Lớp phụ ${SCENE_PRESETS[fgPreset]?.label || fgPreset}`,
      type: 'image',
      presetId: fgPreset,
      x: fgBlend === 'screen' ? 0 : Math.round(rw * 0.18),
      y: fgBlend === 'screen' ? 0 : Math.round(rh * 0.12),
      width: fgBlend === 'screen' ? rw : Math.round(rw * 0.64),
      height: fgBlend === 'screen' ? rh : Math.round(rh * 0.6),
      opacity: 92,
      blendMode: fgBlend,
      visible: true,
      maskEnabled: fgMask !== 'none',
      maskType: fgMask,
      adjustments: { brightness: 8, contrast: 10, saturation: 10, blur: 0, grayscale: 0, sepia: 0 },
      strokes: [],
    });
  }

  const shapeBlend = ['normal', 'multiply', 'overlay'].includes(raw?.shapeBlendMode) ? raw.shapeBlendMode : 'normal';
  if (raw?.includeShape) {
    solutionLayers.push({
      id: 'shape-solution',
      name: 'Khung Hình khối Shape',
      type: 'shape',
      shapeType: ['rect', 'ellipse', 'pill'].includes(raw?.shapeType) ? raw.shapeType : 'rect',
      fillColor: raw?.shapeFillColor || '#185ABD',
      strokeColor: '#FFFFFF',
      strokeWidth: 3,
      x: Math.round(rw * 0.08),
      y: Math.round(rh * 0.62),
      width: Math.round(rw * 0.84),
      height: Math.round(rh * 0.28),
      opacity: Math.max(40, Math.min(100, Number(raw?.shapeOpacity || 85))),
      blendMode: shapeBlend,
      visible: true,
      adjustments: { brightness: 0, contrast: 0, saturation: 0, blur: 0, grayscale: 0, sepia: 0 },
      strokes: [],
    });
  }

  const headlineText = String(raw?.headlineText || raw?.title || 'THIẾT KẾ PHOTOSHOP').trim();
  const headlineSize = Math.max(26, Math.min(48, Number(raw?.headlineFontSize) || 34));
  solutionLayers.push({
    id: 'txt-headline',
    name: 'Tiêu đề chính',
    type: 'text',
    text: headlineText,
    x: Math.round(rw * 0.1),
    y: raw?.includeShape ? Math.round(rh * 0.66) : 45,
    width: Math.round(rw * 0.8),
    height: 60,
    fontFamily: 'Fredoka',
    fontSize: headlineSize,
    bold: true,
    color: '#FFFFFF',
    align: 'center',
    opacity: 100,
    blendMode: 'normal',
    visible: true,
    adjustments: { brightness: 0, contrast: 0, saturation: 0, blur: 0, grayscale: 0, sepia: 0 },
    strokes: [],
  });

  const subText = String(raw?.subtitleText || '').trim();
  if (subText) {
    solutionLayers.push({
      id: 'txt-sub',
      name: 'Phụ đề',
      type: 'text',
      text: subText,
      x: Math.round(rw * 0.12),
      y: raw?.includeShape ? Math.round(rh * 0.78) : 115,
      width: Math.round(rw * 0.76),
      height: 44,
      fontFamily: 'Be Vietnam Pro',
      fontSize: 20,
      bold: true,
      color: '#FEF3C7',
      align: 'center',
      opacity: 100,
      blendMode: 'normal',
      visible: true,
      adjustments: { brightness: 0, contrast: 0, saturation: 0, blur: 0, grayscale: 0, sepia: 0 },
      strokes: [],
    });
  }

  const solutionState = {
    width: rw,
    height: rh,
    backgroundColor: '#0F172A',
    cropApplied: sw !== rw || sh !== rh,
    layers: solutionLayers,
  };

  // Build strict 2-layer rubric matching solutionState
  const headKw = headlineText.toLowerCase().includes(String(raw?.headlineKeyword || '').toLowerCase()) && String(raw?.headlineKeyword || '').trim()
    ? String(raw.headlineKeyword).trim()
    : headlineText.slice(0, Math.min(20, headlineText.length));
  const reqTexts = [{ contains: headKw, minFontSize: Math.max(24, headlineSize - 4) }];
  if (subText && raw?.subtitleKeyword && subText.toLowerCase().includes(String(raw.subtitleKeyword).toLowerCase())) {
    reqTexts.push({ contains: String(raw.subtitleKeyword).trim(), minFontSize: 18 });
  }

  const blendModes = [];
  if (fgPreset && fgBlend !== 'normal') blendModes.push(fgBlend);
  if (raw?.includeShape && shapeBlend !== 'normal') blendModes.push(shapeBlend);

  const adjChecks = [];
  if (bgAdj.brightness >= 15) adjChecks.push({ presetId: bgPreset, field: 'brightness', min: bgAdj.brightness - 5 });
  if (bgAdj.contrast >= 15) adjChecks.push({ presetId: bgPreset, field: 'contrast', min: bgAdj.contrast - 5 });
  if (bgAdj.saturation >= 15) adjChecks.push({ presetId: bgPreset, field: 'saturation', min: bgAdj.saturation - 5 });
  if (bgAdj.blur >= 5) adjChecks.push({ presetId: bgPreset, field: 'blur', min: Math.max(4, bgAdj.blur - 2) });
  if (bgAdj.sepia >= 35) adjChecks.push({ presetId: bgPreset, field: 'sepia', min: Math.max(30, bgAdj.sepia - 10) });

  const rubric = {
    ...(sw !== rw || sh !== rh ? { requiredCanvasSize: { width: rw, height: rh }, checkCropApplied: true } : {}),
    minLayers: solutionLayers.length,
    requiredLayerTypes: ['image', ...(raw?.includeShape ? ['shape'] : []), 'text'],
    ...(blendModes.length ? { requiredBlendModes: [...new Set(blendModes)] } : {}),
    ...(fgPreset && fgMask !== 'none' ? { requireLayerMask: true } : {}),
    ...(raw?.includeBrushStrokes ? { requireBrushOrRetouch: true, minBrushStrokes: 3 } : {}),
    ...(adjChecks.length ? { adjustmentChecks: adjChecks } : {}),
    ...(raw?.includeShape ? { minShapes: 1 } : {}),
    requiredTexts: reqTexts,
    layerOrderChecks: [{ topType: 'text', belowType: 'image', label: 'Chữ phải nằm TRÊN các lớp ảnh nền' }],
    checkNoOverflow: true,
  };

  const exercise = {
    id,
    category,
    grade,
    level,
    folderId,
    title: String(raw?.title || 'Bài tập Photoshop AI').trim(),
    description: String(raw?.description || '').trim(),
    xpReward: Math.max(50, Math.min(200, Number(raw?.xpReward) || (level === 'nang-cao' ? 120 : 90))),
    durationMinutes: Math.max(10, Math.min(40, Number(raw?.durationMinutes) || 20)),
    tasks: Array.isArray(raw?.tasks) && raw.tasks.length ? raw.tasks.map(String) : ['Hoàn thiện bài thiết kế theo yêu cầu.'],
    hints: Array.isArray(raw?.hints) && raw.hints.length ? raw.hints.map(String) : ['Kiểm tra lại thứ tự Layer trước khi nộp bài.'],
    starterState,
    solutionState,
    rubric,
    createdByAi: true,
  };

  const solutionReport = gradePhotoshop(solutionState, rubric);
  const starterReport = gradePhotoshop(starterState, rubric);

  return {
    exercise,
    verification: {
      solutionScore: solutionReport.totalScore,
      solutionPassed: solutionReport.passed,
      starterScore: starterReport.totalScore,
      criteria: solutionReport.criteria,
      summary: solutionReport.summary,
    },
  };
}

export async function generatePhotoshopExerciseWithGemini({
  apiKey,
  model = 'gemini-4-hydrogen',
  category = 'poster-typo',
  grade = 8,
  level = 'kha',
  folderId = '',
  topic = '',
  focusSkills = '',
  fetchImpl = fetch,
}) {
  const levelLabel = level === 'co-ban' ? 'Cơ bản' : level === 'nang-cao' ? 'Nâng cao – Ôn thi ACP' : 'Khá';
  const catLabel = PS_CATEGORIES.find((c) => c.id === category)?.label || category;

  const prompt = `Bạn là Chuyên gia EdTech dạy Adobe Photoshop THCS & Luyện thi chứng chỉ Adobe Certified Professional (ACP) tại Việt Nam.
Hãy soạn 01 bài tập thực hành Photoshop hoàn chỉnh trên Photoshop Studio.

THÔNG SỐ YÊU CẦU:
- Nhóm kỹ năng: ${catLabel} (${category})
- Khối lớp: Lớp ${grade}
- Cấp độ: ${levelLabel}
- Chủ đề mong muốn: ${topic || `Thiết kế ấn phẩm hoặc chỉnh sửa ảnh chủ đề trường học lớp ${grade}`}
- Kỹ năng trọng tâm: ${focusSkills || 'Thực hành Layer, Adjustments, Shape, Typography hoặc Layer Mask'}

HƯỚNG DẪN THIẾT KẾ SCHEMA:
- starterWidth/starterHeight thường là 800x600 (hoặc 900x600 nếu muốn học sinh Crop về 800x600 hoặc đổi sang Banner 1200x450 / Bìa 1000x700).
- bgPresetId: chọn 1 ảnh cảnh quan/chủ đề phù hợp nhất trong 8 preset (school-campus, green-earth, teacher-day, sunset-sea, cyber-shield, stem-lab, portrait-student, light-flare).
- Nếu bài về Hòa trộn/Mặt nạ: đặt fgPresetId = "light-flare" (với fgBlendMode="screen") hoặc "green-earth"/"teacher-day" (với fgMaskType="center-circle").
- headlineKeyword PHẢI là chuỗi con có thật nguyên văn trong headlineText.

Trả về duy nhất JSON theo đúng Schema.`;

  const { data, modelUsed } = await callGeminiStructured({
    apiKey,
    model,
    input: prompt,
    schema: PS_EXERCISE_SCHEMA,
    fetchImpl,
  });

  const normalized = normalizeAndVerifyPhotoshopExercise(data, {
    category,
    grade,
    level,
    folderId: folderId || defaultFolderForCategory(category),
  });

  return {
    ...normalized,
    modelUsed,
  };
}

export async function analyzePhotoshopSelectionWithGemini({
  apiKey,
  model = 'gemini-4-hydrogen',
  analytics,
  targetExam = 'Đội tuyển Thiết kế Đồ họa / Chứng chỉ Photoshop ACP',
  gradeFilter = '',
  fetchImpl = fetch,
}) {
  const roster = (analytics?.students || []).slice(0, 45).map((s) => ({
    username: s.username,
    fullName: s.fullName,
    grade: s.grade,
    className: s.className,
    selectionScore: s.selectionScore,
    tierLabel: s.tierLabel,
    xp: s.xp,
    lessonsCompleted: s.lessonsCompleted,
    basicScore: s.basicScore,
    layerMaskScore: s.layerMaskScore,
    retouchScore: s.retouchScore,
    posterScore: s.posterScore,
    avgScore: s.avgScore,
    totalSubmissions: s.totalSubmissions,
    uniqueExercisesPassed: s.uniqueExercisesPassed,
    trendDelta: s.trendDelta,
    trendLabel: s.trendLabel,
    strongTopics: s.strongTopics,
    weakTopics: s.weakTopics,
  }));

  const prompt = `Bạn là Huấn luyện viên Đội tuyển Tin học & Thiết kế Đồ họa Photoshop THCS (mục tiêu giải Tin học trẻ & chứng chỉ Adobe Certified Professional).
Dựa trên dữ liệu học tập thực tế từ hệ thống PhotoEdu VN dưới đây, hãy phân tích rõ:
1. Em nào xuất sắc đều các nhóm kỹ năng Photoshop (Làm quen/Crop, Layer & Mask, Chỉnh màu/Retouch, Poster/Typography) để vào Đội tuyển chính thức (${targetExam}).
2. Em nào tiến bộ rõ rệt (trendDelta dương) hoặc thuộc nhóm dự bị tiềm năng.
3. Em nào còn yếu mảng nào và nên giao thêm bài tập thực hành nào.

BỘ LỌC HIỆN TẠI: ${gradeFilter ? `Khối ${gradeFilter}` : 'Tất cả khối 6–9'}
THỐNG KÊ TỔNG QUAN: ${JSON.stringify(analytics?.summary || {})}
DANH SÁCH HỌC SINH:
${JSON.stringify(roster, null, 2)}

Hãy trả về nhận xét chi tiết bằng tiếng Việt, sử dụng chính xác username & fullName trong danh sách trên. Trả về đúng JSON Schema.`;

  const { data, modelUsed } = await callGeminiStructured({
    apiKey,
    model,
    input: prompt,
    schema: PS_SELECTION_SCHEMA,
    fetchImpl,
  });

  return {
    analysis: {
      source: 'gemini-ai',
      modelUsed,
      ...data,
    },
  };
}
