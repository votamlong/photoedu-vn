function normalizeText(str = '') {
  return String(str)
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

function approxEqual(a, b, tol = 2) {
  return Math.abs(Number(a) - Number(b)) <= tol;
}

/**
 * 2-Layer Photoshop Auto-Grader (Scale 0..10, pass threshold >= 7.5)
 * Layer 1 (30% - 3 points): Technical structure (Canvas size, Layer count/types, Blend modes, Mask, Adjustments, Brush strokes)
 * Layer 2 (70% - 7 points): Visual layout & accuracy (Visible layers, Required Typography, Shapes, Layer Z-order, No canvas overflow)
 */
export function gradePhotoshop(state, rubric = {}) {
  const l1 = [];
  const l2 = [];

  const width = Number(state?.width || 800);
  const height = Number(state?.height || 600);
  const layers = Array.isArray(state?.layers) ? state.layers : [];
  const visibleLayers = layers.filter((l) => l.visible !== false);

  // ==================== LAYER 1 (30%) ====================
  if (rubric.requiredCanvasSize) {
    const rw = Number(rubric.requiredCanvasSize.width);
    const rh = Number(rubric.requiredCanvasSize.height);
    const ok = approxEqual(width, rw, 8) && approxEqual(height, rh, 8);
    l1.push({
      id: 'ps-canvas-size',
      layer: 1,
      title: `Kích thước Canvas chuẩn (${rw} × ${rh} px)`,
      passed: ok,
      hint: ok
        ? `Kích thước khung ảnh hiện tại đạt chuẩn (${width}×${height} px).`
        : `Đổi kích thước Canvas / dùng Crop về đúng ${rw} × ${rh} px ở thanh Thuộc tính phía trên (hiện là ${width}×${height} px).`,
    });
  }

  if (rubric.minLayers) {
    const ok = visibleLayers.length >= Number(rubric.minLayers);
    l1.push({
      id: 'ps-layer-count',
      layer: 1,
      title: `Số lượng Layer hiển thị tối thiểu (${rubric.minLayers} lớp)`,
      passed: ok,
      hint: ok
        ? `Hiện có ${visibleLayers.length} lớp đang hiển thị.`
        : `Bài hiện mới có ${visibleLayers.length} lớp hiển thị; hãy tạo/bật đủ tối thiểu ${rubric.minLayers} Layer.`,
    });
  }

  if (Array.isArray(rubric.requiredLayerTypes)) {
    for (const reqType of rubric.requiredLayerTypes) {
      const labelMap = { image: 'Ảnh (Image)', text: 'Chữ (Text)', shape: 'Hình khối (Shape)', paint: 'Vẽ cọ (Brush/Paint)' };
      const ok = visibleLayers.some((l) => l.type === reqType);
      l1.push({
        id: `ps-type-${reqType}`,
        layer: 1,
        title: `Có Layer loại ${labelMap[reqType] || reqType}`,
        passed: ok,
        hint: ok
          ? `Đã có Layer ${labelMap[reqType] || reqType}.`
          : `Hãy thêm hoặc bật hiển thị ít nhất 1 lớp ${labelMap[reqType] || reqType}.`,
      });
    }
  }

  if (Array.isArray(rubric.requiredBlendModes)) {
    for (const bm of rubric.requiredBlendModes) {
      const ok = visibleLayers.some((l) => String(l.blendMode || 'normal').toLowerCase() === String(bm).toLowerCase());
      l1.push({
        id: `ps-blend-${bm}`,
        layer: 1,
        title: `Áp dụng chế độ hòa trộn Blend Mode: ${bm}`,
        passed: ok,
        hint: ok
          ? `Đã dùng Blend Mode "${bm}".`
          : `Chọn một Layer cần hòa trộn (ví dụ lớp ánh sáng/hình khối) trong bảng Layers → đổi Hòa trộn sang "${bm}".`,
      });
    }
  }

  if (rubric.requireLayerMask) {
    const ok = visibleLayers.some((l) => Boolean(l.maskEnabled) && l.maskType && l.maskType !== 'none');
    l1.push({
      id: 'ps-layer-mask',
      layer: 1,
      title: 'Sử dụng Mặt nạ lớp (Layer Mask) không phá hủy ảnh',
      passed: ok,
      hint: ok
        ? 'Đã bật Layer Mask thành công.'
        : 'Chọn Layer ảnh phía trên trong bảng Layers → bấm nút "Mặt nạ (Layer Mask)" và chọn kiểu Center Circle hoặc Gradient Fade.',
    });
  }

  if (rubric.requireBrushOrRetouch) {
    const minStrokes = Number(rubric.minBrushStrokes || 2);
    const totalStrokes = visibleLayers.reduce((acc, l) => acc + (Array.isArray(l.strokes) ? l.strokes.length : 0), 0);
    const ok = totalStrokes >= minStrokes;
    l1.push({
      id: 'ps-brush-strokes',
      layer: 1,
      title: `Sử dụng công cụ Cọ Brush / Retouch (>= ${minStrokes} nét vẽ/chấm)`,
      passed: ok,
      hint: ok
        ? `Đã vẽ/phục chế ${totalStrokes} nét cọ trên Canvas.`
        : `Chọn công cụ Brush / Retouch (phím B) ở thanh công cụ bên trái và tô/chấm trực tiếp lên vùng ảnh tối thiểu ${minStrokes} nét.`,
    });
  }

  if (Array.isArray(rubric.adjustmentChecks)) {
    for (const adj of rubric.adjustmentChecks) {
      const targetLayers = adj.presetId
        ? visibleLayers.filter((l) => l.presetId === adj.presetId)
        : adj.layerType
        ? visibleLayers.filter((l) => l.type === adj.layerType)
        : visibleLayers;
      const ok = targetLayers.some((l) => {
        const val = Number(l.adjustments?.[adj.field] ?? 0);
        if (adj.min !== undefined && val < adj.min) return false;
        if (adj.max !== undefined && val > adj.max) return false;
        return true;
      });
      const fieldLabels = {
        brightness: 'Độ sáng (Brightness)',
        contrast: 'Tương phản (Contrast)',
        saturation: 'Độ bão hòa màu (Saturation)',
        blur: 'Làm mờ (Blur)',
        grayscale: 'Đen trắng (Grayscale)',
        sepia: 'Màu cổ điển (Sepia)',
      };
      const condText =
        adj.min !== undefined && adj.max !== undefined
          ? `từ ${adj.min} đến ${adj.max}`
          : adj.min !== undefined
          ? `>= ${adj.min}`
          : `<= ${adj.max}`;
      l1.push({
        id: `ps-adj-${adj.field}-${adj.presetId || 'any'}`,
        layer: 1,
        title: `Chỉnh thông số ${fieldLabels[adj.field] || adj.field} (${condText})`,
        passed: ok,
        hint: ok
          ? `Đã chỉnh ${fieldLabels[adj.field] || adj.field} đạt chuẩn.`
          : `Chọn Layer ảnh tương ứng → mở bảng Chỉnh màu (Adjustments) → kéo thanh ${fieldLabels[adj.field] || adj.field} đạt mức ${condText}.`,
      });
    }
  }

  if (Array.isArray(rubric.opacityChecks)) {
    for (const oc of rubric.opacityChecks) {
      const ok = visibleLayers.some((l) => {
        if (oc.layerType && l.type !== oc.layerType) return false;
        const op = Number(l.opacity ?? 100);
        return op >= (oc.min ?? 0) && op <= (oc.max ?? 100);
      });
      l1.push({
        id: `ps-opacity-${oc.layerType || 'any'}`,
        layer: 1,
        title: `Điều chỉnh độ mờ Opacity lớp ${oc.layerType || ''} (${oc.min ?? 0}–${oc.max ?? 100}%)`,
        passed: ok,
        hint: ok
          ? 'Đã thiết lập Opacity hợp lý.'
          : `Chọn lớp ${oc.layerType || ''} trong bảng Layers và chỉnh thanh Opacity về khoảng ${oc.min ?? 0}–${oc.max ?? 100}%.`,
      });
    }
  }

  // ==================== LAYER 2 (70%) ====================
  if (Array.isArray(rubric.requiredTexts)) {
    const textLayers = visibleLayers.filter((l) => l.type === 'text' && (l.text || '').trim().length > 0);
    for (const req of rubric.requiredTexts) {
      const kw = typeof req === 'string' ? req : req.contains;
      const minSize = typeof req === 'object' && req.minFontSize ? Number(req.minFontSize) : 0;
      const matchLayer = textLayers.find((l) => normalizeText(l.text).includes(normalizeText(kw)));
      const sizeOk = matchLayer ? Number(matchLayer.fontSize || 16) >= minSize : false;
      const ok = Boolean(matchLayer && sizeOk);
      l2.push({
        id: `ps-text-${kw}`,
        layer: 2,
        title: `Chữ Typography chứa "${kw}"${minSize ? ` (cỡ >= ${minSize}px)` : ''}`,
        passed: ok,
        hint: ok
          ? `Tìm thấy lớp chữ "${matchLayer.text}" đạt chuẩn.`
          : !matchLayer
          ? `Hãy dùng công cụ Chữ (T) hoặc sửa lớp chữ để có nội dung chứa cụm từ "${kw}".`
          : `Lớp chữ chứa "${kw}" hiện có cỡ ${matchLayer.fontSize}px, cần tăng lên tối thiểu ${minSize}px.`,
      });
    }
  }

  if (rubric.minShapes) {
    const shapeCount = visibleLayers.filter((l) => l.type === 'shape').length;
    const ok = shapeCount >= Number(rubric.minShapes);
    l2.push({
      id: 'ps-shapes',
      layer: 2,
      title: `Có hình khối đồ họa / khung nền Shape (>= ${rubric.minShapes} khối)`,
      passed: ok,
      hint: ok
        ? `Đã có ${shapeCount} khối hình học hiển thị.`
        : `Dùng công cụ Hình khối (U) để chèn ít nhất ${rubric.minShapes} khối trang trí/khung nền.`,
    });
  }

  if (Array.isArray(rubric.requiredPresetIds)) {
    for (const pid of rubric.requiredPresetIds) {
      const ok = visibleLayers.some((l) => l.presetId === pid);
      l2.push({
        id: `ps-preset-${pid}`,
        layer: 2,
        title: `Lớp ảnh mẫu "${pid}" đang hiển thị`,
        passed: ok,
        hint: ok
          ? `Đã có lớp ảnh "${pid}".`
          : `Kiểm tra bảng Layers xem lớp ảnh "${pid}" có đang bị tắt biểu tượng Con mắt hoặc bị xóa nhầm không.`,
      });
    }
  }

  // Z-order check: e.g. { topType: 'text', aboveType: 'image' }
  if (Array.isArray(rubric.layerOrderChecks)) {
    for (const rule of rubric.layerOrderChecks) {
      let ok = false;
      const topIndices = visibleLayers.map((l, i) => (l.type === rule.topType ? i : -1)).filter((i) => i >= 0);
      const belowIndices = visibleLayers.map((l, i) => (l.type === rule.belowType ? i : -1)).filter((i) => i >= 0);
      if (topIndices.length && belowIndices.length) {
        const maxBelow = Math.max(...belowIndices);
        ok = topIndices.some((ti) => ti > maxBelow);
      }
      l2.push({
        id: `ps-zorder-${rule.topType}-${rule.belowType}`,
        layer: 2,
        title: rule.label || `Lớp ${rule.topType} phải xếp nằm TRÊN lớp ${rule.belowType}`,
        passed: ok,
        hint: ok
          ? 'Thứ tự xếp chồng Layer chuẩn xác, chữ/đối tượng không bị che khuất.'
          : `Trong bảng Layers, dùng nút mũi tên Đưa lên (▲) để đẩy lớp "${rule.topType}" lên cao hơn lớp "${rule.belowType}".`,
      });
    }
  }

  if (rubric.checkNoOverflow !== false) {
    let overflowed = false;
    for (const l of visibleLayers) {
      if (l.type === 'image') continue; // background images may bleed nicely; check text/shape/paint boxes
      const x = Number(l.x || 0);
      const y = Number(l.y || 0);
      const w = Number(l.width || 100);
      const h = Number(l.height || 50);
      if (x < -12 || y < -12 || x + w > width + 12 || y + h > height + 12) {
        overflowed = true;
      }
    }
    l2.push({
      id: 'ps-no-overflow',
      layer: 2,
      title: `Bố cục gọn gàng, mọi chữ và hình nằm gọn trong Canvas ${width}×${height}`,
      passed: !overflowed,
      hint: !overflowed
        ? 'Các đối tượng nằm gọn đẹp trong vùng an toàn Canvas.'
        : 'Có khung chữ hoặc hình khối bị đặt tràn ra ngoài mép Canvas. Hãy dùng công cụ Di chuyển (V) kéo vào trong.',
    });
  }

  if (rubric.checkCropApplied) {
    const ok = Boolean(state?.cropApplied) || (rubric.requiredCanvasSize && approxEqual(width, rubric.requiredCanvasSize.width, 4));
    l2.push({
      id: 'ps-crop-applied',
      layer: 2,
      title: 'Đã thực hiện cắt cúp (Crop) / chỉnh khung ảnh hợp lệ',
      passed: ok,
      hint: ok ? 'Đã cắt khung chuẩn xác.' : 'Dùng công cụ Crop (C) hoặc chỉnh kích thước Canvas về đúng tỉ lệ yêu cầu.',
    });
  }

  const l1Passed = l1.filter((c) => c.passed).length;
  const l2Passed = l2.filter((c) => c.passed).length;
  const l1Ratio = l1.length > 0 ? l1Passed / l1.length : 1;
  const l2Ratio = l2.length > 0 ? l2Passed / l2.length : 1;

  const layer1Score = Number((l1Ratio * 3).toFixed(2));
  const layer2Score = Number((l2Ratio * 7).toFixed(2));
  const totalScore = Number(Math.min(10, layer1Score + layer2Score).toFixed(1));
  const passed = totalScore >= 7.5;

  return {
    totalScore,
    maxScore: 10,
    layer1Score,
    layer1Max: 3,
    layer2Score,
    layer2Max: 7,
    passed,
    criteria: [...l1, ...l2],
    summary: passed
      ? `Xuất sắc! Sản phẩm Photoshop đạt ${totalScore}/10 điểm (Đạt chuẩn >= 7.5/10).`
      : `Bài đạt ${totalScore}/10 điểm (Cần >= 7.5/10 để đạt). Xem hướng dẫn màu đỏ bên dưới để chỉnh lại Layer hoặc Thông số nhé!`,
  };
}
