// Deterministic Layered Photoshop Canvas 2D Compositor & Vector Scene Renderer

function drawPresetScene(ctx, presetId, w, h) {
  ctx.save();
  switch (presetId) {
    case 'school-campus': {
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.65);
      sky.addColorStop(0, '#38BDF8');
      sky.addColorStop(1, '#BAE6FD');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h);

      // Sun & clouds
      ctx.fillStyle = 'rgba(255, 240, 150, 0.92)';
      ctx.beginPath();
      ctx.arc(w * 0.82, h * 0.18, Math.min(w, h) * 0.09, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (const [cx, cy, r] of [[0.2, 0.2, 34], [0.25, 0.18, 42], [0.55, 0.15, 28]]) {
        ctx.beginPath();
        ctx.arc(w * cx, h * cy, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Yard
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(0, h * 0.65, w, h * 0.35);
      ctx.fillStyle = '#16A34A';
      ctx.fillRect(0, h * 0.65, w, h * 0.08);

      // School Building
      ctx.fillStyle = '#FEF3C7';
      ctx.fillRect(w * 0.16, h * 0.34, w * 0.68, h * 0.32);
      ctx.fillStyle = '#C43E1C';
      ctx.beginPath();
      ctx.moveTo(w * 0.13, h * 0.34);
      ctx.lineTo(w * 0.5, h * 0.2);
      ctx.lineTo(w * 0.87, h * 0.34);
      ctx.closePath();
      ctx.fill();

      // Windows
      ctx.fillStyle = '#185ABD';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(w * (0.21 + i * 0.105), h * 0.4, w * 0.055, h * 0.1);
      }
      // Flagpole + VN red flag
      ctx.fillStyle = '#64748B';
      ctx.fillRect(w * 0.495, h * 0.44, 4, h * 0.28);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(w * 0.5, h * 0.44, w * 0.075, h * 0.06);

      // Trees
      for (const tx of [w * 0.09, w * 0.91]) {
        ctx.fillStyle = '#78350F';
        ctx.fillRect(tx - 8, h * 0.54, 16, h * 0.16);
        ctx.fillStyle = '#15803D';
        ctx.beginPath();
        ctx.arc(tx, h * 0.48, 38, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }

    case 'green-earth': {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#065F46');
      bg.addColorStop(1, '#10B981');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Globe
      const r = Math.min(w, h) * 0.34;
      const cx = w * 0.5;
      const cy = h * 0.48;
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();

      // Continents & leaves
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.ellipse(cx - r * 0.28, cy - r * 0.15, r * 0.35, r * 0.28, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx + r * 0.3, cy + r * 0.18, r * 0.32, r * 0.24, -0.3, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,255,255,0.5)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, r + 10, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'teacher-day': {
      const grad = ctx.createLinearGradient(0, 0, w, h);
      grad.addColorStop(0, '#FDBA74');
      grad.addColorStop(0.5, '#FB7185');
      grad.addColorStop(1, '#F59E0B');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Decorative petals / bokeh circles
      const circles = [
        [0.15, 0.22, 55, 'rgba(255,255,255,0.18)'],
        [0.85, 0.2, 70, 'rgba(254,240,138,0.25)'],
        [0.2, 0.8, 65, 'rgba(255,255,255,0.2)'],
        [0.82, 0.78, 50, 'rgba(254,240,138,0.2)'],
      ];
      for (const [px, py, rad, col] of circles) {
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(w * px, h * py, rad, 0, Math.PI * 2);
        ctx.fill();
      }
      // Stylised flower emblem at bottom right
      ctx.fillStyle = 'rgba(255,255,255,0.32)';
      for (let i = 0; i < 6; i++) {
        const ang = (i * Math.PI) / 3;
        ctx.beginPath();
        ctx.arc(w * 0.5 + Math.cos(ang) * 44, h * 0.5 + Math.sin(ang) * 44, 34, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, 26, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'sunset-sea': {
      const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
      sky.addColorStop(0, '#312E81');
      sky.addColorStop(0.5, '#DB2777');
      sky.addColorStop(1, '#F97316');
      ctx.fillStyle = sky;
      ctx.fillRect(0, 0, w, h * 0.62);

      // Setting sun
      ctx.fillStyle = '#FDE047';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.56, Math.min(w, h) * 0.14, Math.PI, 0);
      ctx.fill();

      // Ocean
      const sea = ctx.createLinearGradient(0, h * 0.62, 0, h);
      sea.addColorStop(0, '#9A3412');
      sea.addColorStop(1, '#0F172A');
      ctx.fillStyle = sea;
      ctx.fillRect(0, h * 0.62, w, h * 0.38);

      // Shimmer reflections
      ctx.fillStyle = 'rgba(253, 224, 71, 0.5)';
      for (let i = 0; i < 6; i++) {
        const rw = Math.max(20, 140 - i * 18);
        ctx.fillRect(w * 0.5 - rw / 2, h * (0.65 + i * 0.045), rw, 6);
      }
      break;
    }

    case 'cyber-shield': {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#020617');
      bg.addColorStop(0.5, '#0F172A');
      bg.addColorStop(1, '#1E3A8A');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Tech Grid
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
      ctx.lineWidth = 1;
      for (let gx = 0; gx < w; gx += 40) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, h);
        ctx.stroke();
      }
      for (let gy = 0; gy < h; gy += 40) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(w, gy);
        ctx.stroke();
      }

      // Shield center
      ctx.fillStyle = 'rgba(49, 168, 255, 0.2)';
      ctx.strokeStyle = '#31A8FF';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.22);
      ctx.lineTo(w * 0.62, h * 0.3);
      ctx.lineTo(w * 0.59, h * 0.56);
      ctx.lineTo(w * 0.5, h * 0.68);
      ctx.lineTo(w * 0.41, h * 0.56);
      ctx.lineTo(w * 0.38, h * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }

    case 'stem-lab': {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#0F172A');
      bg.addColorStop(1, '#0D9488');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Gear circles on right
      ctx.strokeStyle = 'rgba(255, 171, 25, 0.45)';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(w * 0.8, h * 0.5, 90, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(49, 168, 255, 0.45)';
      ctx.beginPath();
      ctx.arc(w * 0.67, h * 0.26, 48, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }

    case 'portrait-student': {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#64748B');
      bg.addColorStop(1, '#334155');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Clean student silhouette bust
      ctx.fillStyle = '#F8FAFC'; // White school uniform shirt
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.86, w * 0.3, h * 0.28, 0, Math.PI, 0);
      ctx.fill();

      // Red scarf (Khăn quàng đỏ)
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(w * 0.35, h * 0.62);
      ctx.lineTo(w * 0.5, h * 0.82);
      ctx.lineTo(w * 0.65, h * 0.62);
      ctx.closePath();
      ctx.fill();

      // Head & friendly smile
      ctx.fillStyle = '#FDBA74';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.42, Math.min(w, h) * 0.17, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1E293B'; // Hair & eyes
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.38, Math.min(w, h) * 0.175, Math.PI, 0);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(w * 0.44, h * 0.42, 6, 0, Math.PI * 2);
      ctx.arc(w * 0.56, h * 0.42, 6, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#9A3412';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.45, 22, 0.2, Math.PI - 0.2);
      ctx.stroke();
      break;
    }

    case 'coloring-page': {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#1E293B';
      ctx.lineWidth = 4;
      // Coloring line-art house + sun + trees
      ctx.strokeRect(w * 0.28, h * 0.44, w * 0.44, h * 0.36);
      ctx.beginPath();
      ctx.moveTo(w * 0.23, h * 0.44);
      ctx.lineTo(w * 0.5, h * 0.24);
      ctx.lineTo(w * 0.77, h * 0.44);
      ctx.closePath();
      ctx.stroke();
      ctx.strokeRect(w * 0.45, h * 0.58, w * 0.1, h * 0.22);
      ctx.beginPath();
      ctx.arc(w * 0.8, h * 0.18, 42, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(w * 0.14, h * 0.54, 46, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeRect(w * 0.12, h * 0.62, w * 0.04, h * 0.18);
      break;
    }

    case 'desk-study': {
      const wall = ctx.createLinearGradient(0, 0, 0, h);
      wall.addColorStop(0, '#FEF9C3');
      wall.addColorStop(1, '#FDE68A');
      ctx.fillStyle = wall;
      ctx.fillRect(0, 0, w, h);
      // Wooden study desk
      ctx.fillStyle = '#B45309';
      ctx.fillRect(0, h * 0.62, w, h * 0.38);
      ctx.fillStyle = '#D97706';
      ctx.fillRect(w * 0.06, h * 0.64, w * 0.88, h * 0.08);
      // Study lamp & books silhouette
      ctx.fillStyle = '#185ABD';
      ctx.fillRect(w * 0.15, h * 0.54, w * 0.18, h * 0.1);
      ctx.fillStyle = '#DC2626';
      ctx.fillRect(w * 0.18, h * 0.48, w * 0.14, h * 0.06);
      break;
    }

    case 'earth-trim': {
      ctx.fillStyle = '#E0F2FE';
      ctx.fillRect(0, 0, w, h);
      const r = Math.min(w, h) * 0.32;
      ctx.fillStyle = '#0284C7';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.5, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#22C55E';
      ctx.beginPath();
      ctx.ellipse(w * 0.42, h * 0.45, r * 0.36, r * 0.25, 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(w * 0.6, h * 0.56, r * 0.28, r * 0.22, -0.4, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'student-flip': {
      ctx.fillStyle = '#F1F5F9';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#185ABD';
      ctx.beginPath();
      ctx.ellipse(w * 0.72, h * 0.8, w * 0.13, h * 0.22, 0, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#FDBA74';
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.44, Math.min(w, h) * 0.11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0F172A';
      ctx.beginPath();
      ctx.arc(w * 0.72, h * 0.41, Math.min(w, h) * 0.115, Math.PI, 0);
      ctx.fill();
      break;
    }

    case 'boy-backpack': {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#DBEAFE');
      bg.addColorStop(1, '#F8FAFC');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      // Backpack & shirt outlines
      ctx.fillStyle = '#64748B';
      ctx.roundRect(w * 0.34, h * 0.46, w * 0.32, h * 0.3, 24);
      ctx.fill();
      ctx.fillStyle = '#94A3B8';
      ctx.roundRect(w * 0.29, h * 0.49, w * 0.12, h * 0.24, 16);
      ctx.fill();
      ctx.fillStyle = '#FDBA74';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.32, Math.min(w, h) * 0.12, 0, Math.PI * 2);
      ctx.fill();
      // Pinwheel on top-right
      ctx.fillStyle = '#FFAB19';
      ctx.beginPath();
      ctx.moveTo(w * 0.82, h * 0.2);
      ctx.lineTo(w * 0.88, h * 0.14);
      ctx.lineTo(w * 0.88, h * 0.26);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.moveTo(w * 0.82, h * 0.2);
      ctx.lineTo(w * 0.76, h * 0.14);
      ctx.lineTo(w * 0.76, h * 0.26);
      ctx.closePath();
      ctx.fill();
      break;
    }

    case 'poster-a4': {
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0F172A');
      bg.addColorStop(0.5, '#185ABD');
      bg.addColorStop(1, '#31A8FF');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      ctx.arc(w * 0.15, h * 0.18, 120, 0, Math.PI * 2);
      ctx.arc(w * 0.85, h * 0.82, 160, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'old-photo-scan': {
      const bg = ctx.createLinearGradient(0, 0, w, h);
      bg.addColorStop(0, '#78716C');
      bg.addColorStop(1, '#D6D3D1');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#44403C';
      ctx.fillRect(w * 0.18, h * 0.35, w * 0.64, h * 0.45);
      ctx.fillStyle = '#A8A29E';
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.26, 52, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'light-flare':
    default: {
      // Dark base so Blend Mode "Screen" removes dark area and glows!
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, w, h);
      const flare = ctx.createRadialGradient(w * 0.72, h * 0.24, 10, w * 0.72, h * 0.24, w * 0.55);
      flare.addColorStop(0, 'rgba(255, 250, 210, 0.98)');
      flare.addColorStop(0.25, 'rgba(255, 190, 90, 0.75)');
      flare.addColorStop(0.6, 'rgba(249, 115, 22, 0.25)');
      flare.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = flare;
      ctx.fillRect(0, 0, w, h);
      break;
    }
  }
  ctx.restore();
}

function buildFilterString(adj = {}) {
  const b = 100 + Number(adj.brightness || 0);
  const c = 100 + Number(adj.contrast || 0);
  const s = Math.max(0, 100 + Number(adj.saturation || 0));
  const blur = Math.max(0, Number(adj.blur || 0));
  const gs = Math.max(0, Math.min(100, Number(adj.grayscale || 0)));
  const sp = Math.max(0, Math.min(100, Number(adj.sepia || 0)));
  return `brightness(${b}%) contrast(${c}%) saturate(${s}%) blur(${blur}px) grayscale(${gs}%) sepia(${sp}%)`;
}

export function renderPhotoshopDocument(canvas, state, selectedLayerId = null) {
  if (!canvas || !state) return;
  const width = Number(state.width || 800);
  const height = Number(state.height || 600);
  if (canvas.width !== width) canvas.width = width;
  if (canvas.height !== height) canvas.height = height;

  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = state.backgroundColor || '#FFFFFF';
  ctx.fillRect(0, 0, width, height);

  const layers = state.layers || [];
  for (const layer of layers) {
    if (layer.visible === false) continue;

    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, Number(layer.opacity ?? 100) / 100));
    const bm = ['normal', 'multiply', 'screen', 'overlay'].includes(layer.blendMode) ? layer.blendMode : 'normal';
    ctx.globalCompositeOperation = bm === 'normal' ? 'source-over' : bm;

    const lx = Number(layer.x || 0);
    const ly = Number(layer.y || 0);
    const lw = Number(layer.width || width);
    const lh = Number(layer.height || height);

    // Optional Layer Mask Clipping (non-destructive)
    if (layer.maskEnabled && layer.maskType && layer.maskType !== 'none') {
      ctx.beginPath();
      if (layer.maskType === 'center-circle') {
        ctx.ellipse(lx + lw / 2, ly + lh / 2, lw * 0.44, lh * 0.44, 0, 0, Math.PI * 2);
      } else {
        // gradient-fade inset rounded reveal
        ctx.rect(lx + lw * 0.08, ly + lh * 0.08, lw * 0.84, lh * 0.84);
      }
      ctx.clip();
    }

    if (layer.adjustments) {
      ctx.filter = buildFilterString(layer.adjustments);
    }

    if (layer.type === 'image') {
      ctx.save();
      ctx.translate(lx, ly);
      if (layer.customDataUrl && typeof Image !== 'undefined') {
        // Cache loaded HTMLImageElement on a static Map if needed
        drawCustomOrFallbackImage(ctx, layer.customDataUrl, layer.presetId, lw, lh);
      } else {
        drawPresetScene(ctx, layer.presetId, lw, lh);
      }
      ctx.restore();
    } else if (layer.type === 'shape') {
      ctx.fillStyle = layer.fillColor || '#185ABD';
      ctx.strokeStyle = layer.strokeColor || '#FFFFFF';
      ctx.lineWidth = Number(layer.strokeWidth || 0);
      ctx.beginPath();
      if (layer.shapeType === 'ellipse') {
        ctx.ellipse(lx + lw / 2, ly + lh / 2, lw / 2, lh / 2, 0, 0, Math.PI * 2);
      } else {
        const rad = layer.shapeType === 'pill' ? Math.min(lw, lh) / 2 : Number(layer.cornerRadius ?? 14);
        ctx.roundRect(lx, ly, lw, lh, rad);
      }
      ctx.fill();
      if (ctx.lineWidth > 0) ctx.stroke();
    } else if (layer.type === 'text') {
      ctx.filter = 'none';
      const fSize = Number(layer.fontSize || 28);
      const weight = layer.bold ? '700' : '500';
      const family = layer.fontFamily || 'Be Vietnam Pro';
      ctx.font = `${weight} ${fSize}px "${family}", sans-serif`;
      ctx.fillStyle = layer.color || '#FFFFFF';
      ctx.textBaseline = 'top';
      const align = layer.align || 'left';
      ctx.textAlign = align;
      const anchorX = align === 'center' ? lx + lw / 2 : align === 'right' ? lx + lw : lx;
      const lines = String(layer.text || '').split('\n');
      lines.forEach((line, idx) => {
        ctx.fillText(line, anchorX, ly + idx * (fSize * 1.32), lw + 20);
      });
    }

    // Brush / Retouch strokes inside layer
    if (Array.isArray(layer.strokes) && layer.strokes.length > 0) {
      ctx.filter = 'none';
      for (const st of layer.strokes) {
        ctx.fillStyle = st.color || '#FFAB19';
        ctx.beginPath();
        ctx.arc(Number(st.x || 0), Number(st.y || 0), Number(st.radius || 8), 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore();
  }

  // Draw active marquee selection overlay (UI visual only, excluded when exporting)
  if (state.selection) {
    ctx.save();
    ctx.strokeStyle = '#31A8FF';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.strokeRect(state.selection.x, state.selection.y, state.selection.w, state.selection.h);
    ctx.restore();
  }

  // Highlight selected layer bounding box subtly in editor
  if (selectedLayerId) {
    const sel = layers.find((l) => l.id === selectedLayerId && l.visible !== false && l.type !== 'paint');
    if (sel && !(sel.type === 'image' && sel.x === 0 && sel.y === 0 && sel.width === width && sel.height === height)) {
      ctx.save();
      ctx.strokeStyle = '#31A8FF';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 3]);
      ctx.strokeRect(Number(sel.x || 0), Number(sel.y || 0), Number(sel.width || 100), Number(sel.height || 50));
      ctx.restore();
    }
  }
}

const imageCache = new Map();
function drawCustomOrFallbackImage(ctx, dataUrl, fallbackPreset, w, h) {
  let entry = imageCache.get(dataUrl);
  if (!entry) {
    const img = new Image();
    entry = { img, loaded: false };
    img.onload = () => {
      entry.loaded = true;
    };
    img.src = dataUrl;
    imageCache.set(dataUrl, entry);
  }
  if (entry.loaded) {
    ctx.drawImage(entry.img, 0, 0, w, h);
  } else {
    drawPresetScene(ctx, fallbackPreset || 'school-campus', w, h);
  }
}
