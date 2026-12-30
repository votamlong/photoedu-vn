import React, { useEffect, useRef, useState } from 'react';
import {
  MousePointer2,
  SquareDashed,
  Crop,
  Paintbrush,
  Type,
  Shapes,
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  Copy,
  Trash2,
  Undo2,
  Redo2,
  Download,
  Upload,
  ImagePlus,
  Layers,
  SlidersHorizontal,
  Sparkles,
} from 'lucide-react';
import { SCENE_PRESETS } from '@shared/constants.js';
import { renderPhotoshopDocument } from '@shared/canvasRenderer.js';

function cloneState(st) {
  return JSON.parse(JSON.stringify(st));
}

const TOOLS = [
  { id: 'move', key: 'V', label: 'Di chuyển Layer (V)', icon: MousePointer2 },
  { id: 'marquee', key: 'M', label: 'Vùng chọn Chữ nhật (M)', icon: SquareDashed },
  { id: 'crop', key: 'C', label: 'Cắt khung / Crop (C)', icon: Crop },
  { id: 'brush', key: 'B', label: 'Cọ tô sáng Brush (B)', icon: Paintbrush },
  { id: 'text', key: 'T', label: 'Chữ Typography (T)', icon: Type },
  { id: 'shape', key: 'U', label: 'Hình khối Shape (U)', icon: Shapes },
];

export default function PhotoshopStudio({ value, onChange, exercise }) {
  const canvasRef = useRef(null);
  const jsonInputRef = useRef(null);
  const imgInputRef = useRef(null);

  const [tool, setTool] = useState('move');
  const [selectedLayerId, setSelectedLayerId] = useState(
    value?.layers?.[value.layers.length - 1]?.id || null
  );
  const [rightTab, setRightTab] = useState('layers');
  const [history, setHistory] = useState([]);
  const [future, setFuture] = useState([]);

  const [cropW, setCropW] = useState(value?.width || 800);
  const [cropH, setCropH] = useState(value?.height || 600);
  const [brushColor, setBrushColor] = useState('#FFAB19');
  const [brushRadius, setBrushRadius] = useState(14);
  const [marqueeRect, setMarqueeRect] = useState(null);

  const dragRef = useRef(null);

  useEffect(() => {
    setCropW(value?.width || 800);
    setCropH(value?.height || 600);
    if (value?.layers?.length && !value.layers.some((l) => l.id === selectedLayerId)) {
      setSelectedLayerId(value.layers[value.layers.length - 1].id);
    }
  }, [value?.width, value?.height, value?.layers?.length]);

  useEffect(() => {
    if (!canvasRef.current || !value) return;
    renderPhotoshopDocument(canvasRef.current, value, selectedLayerId);
    if (marqueeRect && marqueeRect.w > 4 && marqueeRect.h > 4) {
      const ctx = canvasRef.current.getContext('2d');
      ctx.save();
      ctx.setLineDash([6, 4]);
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 2;
      ctx.strokeRect(marqueeRect.x, marqueeRect.y, marqueeRect.w, marqueeRect.h);
      ctx.setLineDash([6, 4]);
      ctx.lineDashOffset = 5;
      ctx.strokeStyle = '#0F172A';
      ctx.strokeRect(marqueeRect.x, marqueeRect.y, marqueeRect.w, marqueeRect.h);
      ctx.restore();
    }
  }, [value, selectedLayerId, marqueeRect]);

  function commitChange(nextState, recordHistory = true) {
    if (recordHistory) {
      setHistory((prev) => [...prev.slice(-24), cloneState(value)]);
      setFuture([]);
    }
    onChange(nextState);
  }

  function handleUndo() {
    if (!history.length) return;
    const prev = history[history.length - 1];
    setHistory((h) => h.slice(0, -1));
    setFuture((f) => [cloneState(value), ...f]);
    onChange(prev);
  }

  function handleRedo() {
    if (!future.length) return;
    const next = future[0];
    setFuture((f) => f.slice(1));
    setHistory((h) => [...h, cloneState(value)]);
    onChange(next);
  }

  const selectedLayer = (value?.layers || []).find((l) => l.id === selectedLayerId) || null;

  function updateSelectedLayer(patch, recordHistory = true) {
    if (!selectedLayer) return;
    const next = cloneState(value);
    const idx = next.layers.findIndex((l) => l.id === selectedLayer.id);
    if (idx < 0) return;
    next.layers[idx] = { ...next.layers[idx], ...patch };
    commitChange(next, recordHistory);
  }

  function updateAdjustment(key, val) {
    if (!selectedLayer) return;
    const nextAdj = {
      brightness: 0,
      contrast: 0,
      saturation: 0,
      blur: 0,
      grayscale: 0,
      sepia: 0,
      ...(selectedLayer.adjustments || {}),
      [key]: Number(val),
    };
    updateSelectedLayer({ adjustments: nextAdj });
  }

  function applyCanvasSize(w, h) {
    const rw = Math.max(200, Math.min(2000, Number(w || 800)));
    const rh = Math.max(150, Math.min(2000, Number(h || 600)));
    const next = cloneState(value);
    next.width = rw;
    next.height = rh;
    next.cropApplied = true;
    // Also scale background base image layer smoothly so it fits nicely
    if (next.layers?.[0]?.type === 'image' && (next.layers[0].x || 0) === 0 && (next.layers[0].y || 0) === 0) {
      next.layers[0].width = rw;
      next.layers[0].height = rh;
    }
    setCropW(rw);
    setCropH(rh);
    commitChange(next);
  }

  function addTextLayer() {
    const next = cloneState(value);
    const id = `txt-${Date.now()}`;
    const layer = {
      id,
      name: `Chữ ${next.layers.filter((l) => l.type === 'text').length + 1}`,
      type: 'text',
      text: 'TIÊU ĐỀ MỚI',
      x: Math.round((next.width || 800) * 0.08),
      y: Math.round((next.height || 600) * 0.14),
      width: Math.round((next.width || 800) * 0.84),
      height: 60,
      fontFamily: 'Be Vietnam Pro',
      fontSize: 34,
      bold: true,
      color: '#FFFFFF',
      align: 'center',
      opacity: 100,
      blendMode: 'normal',
      visible: true,
    };
    next.layers.push(layer);
    commitChange(next);
    setSelectedLayerId(id);
    setRightTab('props');
    setTool('move');
  }

  function addShapeLayer(shapeType = 'rect') {
    const next = cloneState(value);
    const id = `shape-${Date.now()}`;
    const w = Math.round((next.width || 800) * 0.6);
    const layer = {
      id,
      name: shapeType === 'ellipse' ? 'Khối Tròn / Elip' : shapeType === 'pill' ? 'Nút Bo tròn' : 'Khung Hình chữ nhật',
      type: 'shape',
      shapeType,
      x: Math.round(((next.width || 800) - w) / 2),
      y: Math.round((next.height || 600) * 0.72),
      width: w,
      height: shapeType === 'ellipse' ? 140 : 90,
      fillColor: '#001E36',
      strokeColor: '#FFFFFF',
      strokeWidth: 0,
      cornerRadius: 16,
      opacity: 85,
      blendMode: 'normal',
      visible: true,
    };
    next.layers.push(layer);
    commitChange(next);
    setSelectedLayerId(id);
    setRightTab('props');
    setTool('move');
  }

  function addPresetImageLayer(presetId = 'light-flare') {
    const next = cloneState(value);
    const id = `img-${Date.now()}`;
    const presetLabel = SCENE_PRESETS[presetId]?.label || presetId;
    next.layers.push({
      id,
      name: `Ảnh: ${presetLabel}`,
      type: 'image',
      presetId,
      x: 0,
      y: 0,
      width: next.width || 800,
      height: next.height || 600,
      opacity: 90,
      blendMode: presetId === 'light-flare' ? 'screen' : 'normal',
      maskEnabled: false,
      maskType: 'none',
      visible: true,
      adjustments: { brightness: 0, contrast: 0, saturation: 0, blur: 0, grayscale: 0, sepia: 0 },
      strokes: [],
    });
    commitChange(next);
    setSelectedLayerId(id);
    setRightTab('layers');
  }

  function handleUploadImage(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const next = cloneState(value);
      const id = `custom-img-${Date.now()}`;
      next.layers.push({
        id,
        name: `Ảnh: ${file.name}`,
        type: 'image',
        presetId: 'school-campus',
        customDataUrl: reader.result,
        x: 60,
        y: 60,
        width: Math.round((next.width || 800) * 0.7),
        height: Math.round((next.height || 600) * 0.7),
        opacity: 100,
        blendMode: 'normal',
        maskEnabled: false,
        maskType: 'none',
        visible: true,
        adjustments: { brightness: 0, contrast: 0, saturation: 0, blur: 0, grayscale: 0, sepia: 0 },
        strokes: [],
      });
      commitChange(next);
      setSelectedLayerId(id);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  }

  function moveLayer(layerId, dir) {
    const next = cloneState(value);
    const idx = next.layers.findIndex((l) => l.id === layerId);
    if (idx < 0) return;
    const targetIdx = dir === 'up' ? idx + 1 : idx - 1;
    if (targetIdx < 0 || targetIdx >= next.layers.length) return;
    const [item] = next.layers.splice(idx, 1);
    next.layers.splice(targetIdx, 0, item);
    commitChange(next);
  }

  function toggleLayerVisible(layerId) {
    const next = cloneState(value);
    const item = next.layers.find((l) => l.id === layerId);
    if (!item) return;
    item.visible = item.visible === false;
    commitChange(next);
  }

  function duplicateLayer(layerId) {
    const next = cloneState(value);
    const idx = next.layers.findIndex((l) => l.id === layerId);
    if (idx < 0) return;
    const copy = cloneState(next.layers[idx]);
    copy.id = `${copy.id}-copy-${Date.now()}`;
    copy.name = `${copy.name} (Bản sao)`;
    copy.x = (copy.x || 0) + 18;
    copy.y = (copy.y || 0) + 18;
    next.layers.splice(idx + 1, 0, copy);
    commitChange(next);
    setSelectedLayerId(copy.id);
  }

  function deleteLayer(layerId) {
    if ((value?.layers || []).length <= 1) return;
    const next = cloneState(value);
    next.layers = next.layers.filter((l) => l.id !== layerId);
    commitChange(next);
    if (selectedLayerId === layerId) {
      setSelectedLayerId(next.layers[next.layers.length - 1]?.id || null);
    }
  }

  function getCanvasCoords(clientX, clientY) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: Math.round((clientX - rect.left) * scaleX),
      y: Math.round((clientY - rect.top) * scaleY),
    };
  }

  function handleCanvasMouseDown(e) {
    const pt = getCanvasCoords(e.clientX, e.clientY);

    if (tool === 'brush') {
      const targetLayer =
        selectedLayer && selectedLayer.visible !== false
          ? selectedLayer
          : value.layers[value.layers.length - 1];
      if (!targetLayer) return;
      setSelectedLayerId(targetLayer.id);
      const snapshot = cloneState(value);
      setHistory((prev) => [...prev.slice(-24), snapshot]);
      setFuture([]);

      const next = cloneState(value);
      const layerObj = next.layers.find((l) => l.id === targetLayer.id);
      layerObj.strokes = layerObj.strokes || [];
      layerObj.strokes.push({ x: pt.x, y: pt.y, radius: brushRadius, color: brushColor });
      onChange(next);
      dragRef.current = { type: 'brush', layerId: targetLayer.id };
      return;
    }

    if (tool === 'marquee') {
      setMarqueeRect({ x: pt.x, y: pt.y, w: 0, h: 0 });
      dragRef.current = { type: 'marquee', startX: pt.x, startY: pt.y };
      return;
    }

    if (tool === 'move') {
      // Pick topmost visible layer whose box hits pt, else keep selectedLayer
      let hit = null;
      for (let i = (value.layers || []).length - 1; i >= 0; i--) {
        const l = value.layers[i];
        if (l.visible === false) continue;
        const lx = Number(l.x || 0);
        const ly = Number(l.y || 0);
        const lw = Number(l.width || value.width);
        const lh = Number(l.height || value.height);
        if (pt.x >= lx && pt.x <= lx + lw && pt.y >= ly && pt.y <= ly + lh) {
          hit = l;
          break;
        }
      }
      const active = hit || selectedLayer;
      if (!active) return;
      setSelectedLayerId(active.id);
      const snapshot = cloneState(value);
      dragRef.current = {
        type: 'move',
        layerId: active.id,
        startX: pt.x,
        startY: pt.y,
        origX: Number(active.x || 0),
        origY: Number(active.y || 0),
        snapshot,
        moved: false,
      };
    }
  }

  function handleCanvasMouseMove(e) {
    if (!dragRef.current) return;
    const pt = getCanvasCoords(e.clientX, e.clientY);

    if (dragRef.current.type === 'move') {
      const dx = pt.x - dragRef.current.startX;
      const dy = pt.y - dragRef.current.startY;
      if (Math.abs(dx) > 1 || Math.abs(dy) > 1) dragRef.current.moved = true;
      const next = cloneState(value);
      const item = next.layers.find((l) => l.id === dragRef.current.layerId);
      if (item) {
        item.x = dragRef.current.origX + dx;
        item.y = dragRef.current.origY + dy;
        onChange(next);
      }
    } else if (dragRef.current.type === 'brush') {
      const next = cloneState(value);
      const item = next.layers.find((l) => l.id === dragRef.current.layerId);
      if (item) {
        item.strokes = item.strokes || [];
        item.strokes.push({ x: pt.x, y: pt.y, radius: brushRadius, color: brushColor });
        onChange(next);
      }
    } else if (dragRef.current.type === 'marquee') {
      const sx = dragRef.current.startX;
      const sy = dragRef.current.startY;
      setMarqueeRect({
        x: Math.min(sx, pt.x),
        y: Math.min(sy, pt.y),
        w: Math.abs(pt.x - sx),
        h: Math.abs(pt.y - sy),
      });
    }
  }

  function handleCanvasMouseUp() {
    if (dragRef.current?.type === 'move' && dragRef.current.moved && dragRef.current.snapshot) {
      setHistory((prev) => [...prev.slice(-24), dragRef.current.snapshot]);
      setFuture([]);
    }
    dragRef.current = null;
  }

  function exportImage(ext = 'png') {
    if (!canvasRef.current) return;
    // Render clean copy without marquee dashes
    const off = document.createElement('canvas');
    renderPhotoshopDocument(off, value, null);
    const mime = ext === 'jpg' ? 'image/jpeg' : 'image/png';
    const url = off.toDataURL(mime, 0.92);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exercise?.id || 'thiet-ke'}-PhotoEdu.${ext}`;
    a.click();
  }

  function exportProjectJson() {
    const payload = {
      format: 'photoedu-project',
      version: 1,
      exerciseId: exercise?.id || 'custom',
      exportedAt: new Date().toISOString(),
      ...value,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${exercise?.id || 'du-an'}.pedu.json`;
    a.click();
    URL.revokeObjectURL(url);
  }

  function handleImportJson(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(reader.result);
        if (!Array.isArray(parsed?.layers)) {
          alert('Tệp JSON không hợp lệ.');
          return;
        }
        commitChange({
          width: parsed.width || 800,
          height: parsed.height || 600,
          backgroundColor: parsed.backgroundColor || '#FFFFFF',
          cropApplied: Boolean(parsed.cropApplied),
          layers: parsed.layers,
        });
      } catch (err) {
        alert('Không đọc được tệp .pedu.json: ' + err.message);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  // Layers displayed top-most first (Photoshop convention)
  const layersDisplay = [...(value?.layers || [])].reverse();

  return (
    <div className="rounded-2xl border border-slate-700 bg-[#0F172A] text-slate-100 shadow-lg overflow-hidden">
      {/* Top Options Bar (Photoshop Context Toolbar) */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-700 bg-[#001E36] px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-lg bg-[#31A8FF]/20 border border-[#31A8FF]/40 px-2.5 py-1 text-xs font-bold text-[#31A8FF]">
            Ps Studio • {value?.width || 800}×{value?.height || 600}px
          </span>

          <button
            type="button"
            onClick={handleUndo}
            disabled={!history.length}
            title="Hoàn tác (Ctrl+Z)"
            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs hover:bg-slate-700 disabled:opacity-40 flex items-center gap-1"
          >
            <Undo2 className="h-3.5 w-3.5" /> Hoàn tác
          </button>
          <button
            type="button"
            onClick={handleRedo}
            disabled={!future.length}
            title="Làm lại"
            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs hover:bg-slate-700 disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          {/* Context options depending on selected tool */}
          <div className="h-4 w-px bg-slate-700 mx-1" />

          <div className="flex flex-wrap items-center gap-1 text-xs">
            <span className="text-slate-400">Khổ:</span>
            <button
              type="button"
              onClick={() => applyCanvasSize(800, 600)}
              className={`rounded-md px-2 py-1 ${value?.width === 800 && value?.height === 600 ? 'bg-[#185ABD] text-white' : 'bg-slate-800 hover:bg-slate-700'}`}
            >
              800×600
            </button>
            <button
              type="button"
              onClick={() => applyCanvasSize(1200, 450)}
              className={`rounded-md px-2 py-1 ${value?.width === 1200 && value?.height === 450 ? 'bg-[#185ABD] text-white' : 'bg-slate-800 hover:bg-slate-700'}`}
            >
              1200×450
            </button>
            <button
              type="button"
              onClick={() => applyCanvasSize(1000, 700)}
              className={`rounded-md px-2 py-1 ${value?.width === 1000 && value?.height === 700 ? 'bg-[#185ABD] text-white' : 'bg-slate-800 hover:bg-slate-700'}`}
            >
              1000×700
            </button>
            <input
              type="number"
              value={cropW}
              onChange={(e) => setCropW(e.target.value)}
              className="w-16 rounded-md bg-slate-800 border border-slate-600 px-1.5 py-0.5 text-xs text-center"
            />
            <span>×</span>
            <input
              type="number"
              value={cropH}
              onChange={(e) => setCropH(e.target.value)}
              className="w-16 rounded-md bg-slate-800 border border-slate-600 px-1.5 py-0.5 text-xs text-center"
            />
            <button
              type="button"
              onClick={() => applyCanvasSize(cropW, cropH)}
              className="rounded-md bg-emerald-600 px-2 py-1 font-semibold hover:bg-emerald-500"
            >
              Áp dụng Crop
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={addTextLayer}
            className="rounded-lg bg-[#C43E1C] px-2.5 py-1.5 text-xs font-semibold hover:opacity-90 flex items-center gap-1"
          >
            <Type className="h-3.5 w-3.5" /> + Chữ (T)
          </button>
          <button
            type="button"
            onClick={() => addShapeLayer('rect')}
            className="rounded-lg bg-[#7C3AED] px-2.5 py-1.5 text-xs font-semibold hover:opacity-90 flex items-center gap-1"
          >
            <Shapes className="h-3.5 w-3.5" /> + Hình (U)
          </button>
          <button
            type="button"
            onClick={() => imgInputRef.current?.click()}
            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs hover:bg-slate-700 flex items-center gap-1"
          >
            <ImagePlus className="h-3.5 w-3.5" /> Nạp ảnh
          </button>
          <input ref={imgInputRef} type="file" accept="image/*" onChange={handleUploadImage} className="hidden" />

          <button
            type="button"
            onClick={() => exportImage('png')}
            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs hover:bg-slate-700 flex items-center gap-1"
          >
            <Download className="h-3.5 w-3.5" /> PNG
          </button>
          <button
            type="button"
            onClick={exportProjectJson}
            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs hover:bg-slate-700 flex items-center gap-1"
          >
            <Download className="h-3.5 w-3.5" /> .pedu.json
          </button>
          <button
            type="button"
            onClick={() => jsonInputRef.current?.click()}
            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs hover:bg-slate-700 flex items-center gap-1"
          >
            <Upload className="h-3.5 w-3.5" /> Mở .pedu.json
          </button>
          <input ref={jsonInputRef} type="file" accept=".json,.pedu.json" onChange={handleImportJson} className="hidden" />
        </div>
      </div>

      {/* Brush quick options strip when Brush tool selected */}
      {tool === 'brush' && (
        <div className="flex flex-wrap items-center gap-4 border-b border-slate-700 bg-slate-800 px-4 py-1.5 text-xs">
          <span className="font-semibold text-[#FFAB19] flex items-center gap-1">
            <Paintbrush className="h-3.5 w-3.5" /> Tùy chỉnh Cọ vẽ (Brush):
          </span>
          <label className="flex items-center gap-1.5">
            Màu cọ:
            <input type="color" value={brushColor} onChange={(e) => setBrushColor(e.target.value)} className="h-6 w-8 rounded border-0 bg-transparent" />
          </label>
          <label className="flex items-center gap-1.5">
            Cỡ nét ({brushRadius}px):
            <input type="range" min="4" max="36" value={brushRadius} onChange={(e) => setBrushRadius(Number(e.target.value))} />
          </label>
          <span className="text-slate-400">Nhấp hoặc kéo chuột trực tiếp trên Canvas để tô nét cọ/chấm sáng lên Layer đang chọn.</span>
        </div>
      )}

      {/* Main 3-Column Photoshop Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 min-h-[540px]">
        {/* Left Tools Bar */}
        <div className="lg:col-span-1 flex lg:flex-col items-center gap-1.5 border-b lg:border-b-0 lg:border-r border-slate-700 bg-[#0B1324] p-2">
          {TOOLS.map((t) => {
            const Icon = t.icon;
            const active = tool === t.id;
            return (
              <button
                key={t.id}
                type="button"
                title={t.label}
                onClick={() => {
                  setTool(t.id);
                  if (t.id === 'text') addTextLayer();
                  if (t.id === 'shape') addShapeLayer('rect');
                }}
                className={`flex flex-col items-center justify-center rounded-xl p-2 w-12 transition-colors ${
                  active ? 'bg-[#185ABD] text-white shadow' : 'text-slate-400 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="text-[10px] font-bold mt-0.5">{t.key}</span>
              </button>
            );
          })}
        </div>

        {/* Center Canvas Viewport */}
        <div className="lg:col-span-7 flex flex-col items-center justify-center checkerboard-canvas p-4 overflow-auto">
          <canvas
            ref={canvasRef}
            onMouseDown={handleCanvasMouseDown}
            onMouseMove={handleCanvasMouseMove}
            onMouseUp={handleCanvasMouseUp}
            onMouseLeave={handleCanvasMouseUp}
            className={`max-w-full max-h-[520px] shadow-2xl border border-slate-600 bg-white ${
              tool === 'brush' ? 'cursor-crosshair' : tool === 'move' ? 'cursor-move' : 'cursor-default'
            }`}
            style={{ width: 'auto', height: 'auto', objectFit: 'contain' }}
          />
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[11px] text-slate-700 bg-white/90 px-3 py-1 rounded-full shadow-sm">
            <span>Canvas: <strong>{value?.width} × {value?.height} px</strong></span>
            <span>Đang chọn: <strong className="text-[#185ABD]">{selectedLayer?.name || 'Chưa chọn'}</strong></span>
            {marqueeRect && marqueeRect.w > 4 && (
              <span>Vùng chọn: <strong>{marqueeRect.w}×{marqueeRect.h}px</strong></span>
            )}
          </div>
        </div>

        {/* Right Dock: Layers & Adjustments */}
        <div className="lg:col-span-4 border-t lg:border-t-0 lg:border-l border-slate-700 bg-[#0F172A] flex flex-col">
          <div className="grid grid-cols-2 border-b border-slate-700 bg-[#1E293B]">
            <button
              type="button"
              onClick={() => setRightTab('layers')}
              className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold ${
                rightTab === 'layers' ? 'bg-[#0F172A] text-[#31A8FF] border-b-2 border-[#31A8FF]' : 'text-slate-400'
              }`}
            >
              <Layers className="h-3.5 w-3.5" /> Bảng Layers ({value?.layers?.length || 0})
            </button>
            <button
              type="button"
              onClick={() => setRightTab('props')}
              className={`flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold ${
                rightTab === 'props' ? 'bg-[#0F172A] text-[#31A8FF] border-b-2 border-[#31A8FF]' : 'text-slate-400'
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" /> Chỉnh màu &amp; Thuộc tính
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3 max-h-[500px]">
            {rightTab === 'layers' ? (
              <>
                {/* Layer Blend Mode, Opacity & Mask Bar */}
                {selectedLayer && (
                  <div className="rounded-xl border border-slate-700 bg-slate-800/80 p-2.5 space-y-2">
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">Hòa trộn (Blend Mode)</label>
                        <select
                          value={selectedLayer.blendMode || 'normal'}
                          onChange={(e) => updateSelectedLayer({ blendMode: e.target.value })}
                          className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs"
                        >
                          <option value="normal">Normal (Bình thường)</option>
                          <option value="multiply">Multiply (Làm tối / Hòa nền)</option>
                          <option value="screen">Screen (Tỏa sáng / Lọc đen)</option>
                          <option value="overlay">Overlay (Tăng tương phản)</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">
                          Độ mờ (Opacity: {selectedLayer.opacity ?? 100}%)
                        </label>
                        <input
                          type="range"
                          min="0"
                          max="100"
                          value={selectedLayer.opacity ?? 100}
                          onChange={(e) => updateSelectedLayer({ opacity: Number(e.target.value) })}
                          className="w-full"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-700/70">
                      <label className="flex items-center gap-1.5 text-xs cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(selectedLayer.maskEnabled)}
                          onChange={(e) =>
                            updateSelectedLayer({
                              maskEnabled: e.target.checked,
                              maskType: e.target.checked
                                ? selectedLayer.maskType && selectedLayer.maskType !== 'none'
                                  ? selectedLayer.maskType
                                  : 'center-circle'
                                : 'none',
                            })
                          }
                        />
                        <span>Mặt nạ (Layer Mask)</span>
                      </label>
                      {selectedLayer.maskEnabled && (
                        <select
                          value={selectedLayer.maskType || 'center-circle'}
                          onChange={(e) => updateSelectedLayer({ maskType: e.target.value })}
                          className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs"
                        >
                          <option value="center-circle">Center Circle (Tròn tâm)</option>
                          <option value="gradient-fade">Gradient Fade (Khung viền)</option>
                        </select>
                      )}
                    </div>
                  </div>
                )}

                {/* Layers Stack */}
                <div className="space-y-1.5">
                  {layersDisplay.map((layer) => {
                    const isSel = layer.id === selectedLayerId;
                    const typeBadge =
                      layer.type === 'image' ? 'Ảnh' : layer.type === 'text' ? 'Chữ' : layer.type === 'shape' ? 'Hình' : 'Cọ';
                    return (
                      <div
                        key={layer.id}
                        onClick={() => setSelectedLayerId(layer.id)}
                        className={`flex items-center justify-between gap-2 rounded-xl border p-2 cursor-pointer transition-colors ${
                          isSel
                            ? 'border-[#31A8FF] bg-[#185ABD]/30'
                            : 'border-slate-700 bg-slate-800/60 hover:bg-slate-800'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleLayerVisible(layer.id);
                            }}
                            className="rounded p-1 hover:bg-slate-700 text-slate-300"
                            title="Ẩn / Hiện Layer"
                          >
                            {layer.visible === false ? <EyeOff className="h-3.5 w-3.5 text-slate-500" /> : <Eye className="h-3.5 w-3.5 text-[#31A8FF]" />}
                          </button>
                          <div className="min-w-0">
                            <div className={`truncate text-xs font-semibold ${layer.visible === false ? 'line-through text-slate-500' : 'text-slate-100'}`}>
                              {layer.name}
                            </div>
                            <div className="flex items-center gap-1 text-[10px] text-slate-400">
                              <span className="rounded bg-slate-900 px-1.5 py-0.2">{typeBadge}</span>
                              {layer.blendMode && layer.blendMode !== 'normal' && (
                                <span className="rounded bg-purple-900/60 text-purple-200 px-1">{layer.blendMode}</span>
                              )}
                              {layer.maskEnabled && (
                                <span className="rounded bg-emerald-900/60 text-emerald-200 px-1">Mask</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-0.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveLayer(layer.id, 'up');
                            }}
                            title="Đưa Layer lên trên"
                            className="rounded p-1 hover:bg-slate-700 text-slate-300"
                          >
                            <ArrowUp className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              moveLayer(layer.id, 'down');
                            }}
                            title="Đưa Layer xuống dưới"
                            className="rounded p-1 hover:bg-slate-700 text-slate-300"
                          >
                            <ArrowDown className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              duplicateLayer(layer.id);
                            }}
                            title="Nhân đôi Layer (Ctrl+J)"
                            className="rounded p-1 hover:bg-slate-700 text-slate-300"
                          >
                            <Copy className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteLayer(layer.id);
                            }}
                            title="Xóa Layer"
                            className="rounded p-1 hover:bg-red-900/60 text-slate-400 hover:text-red-300"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Add Sample Preset Layer */}
                <div className="pt-2 border-t border-slate-700 flex items-center justify-between gap-2">
                  <span className="text-[11px] text-slate-400 flex items-center gap-1">
                    <Sparkles className="h-3.5 w-3.5 text-[#FFAB19]" /> Chèn ảnh mẫu nhanh:
                  </span>
                  <select
                    defaultValue=""
                    onChange={(e) => {
                      if (e.target.value) {
                        addPresetImageLayer(e.target.value);
                        e.target.value = '';
                      }
                    }}
                    className="rounded-lg bg-slate-800 border border-slate-600 px-2 py-1 text-xs"
                  >
                    <option value="">+ Chọn ảnh mẫu...</option>
                    {Object.entries(SCENE_PRESETS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : selectedLayer ? (
              <div className="space-y-3">
                <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-2.5">
                  <label className="block text-[10px] text-slate-400 mb-1">Tên Layer</label>
                  <input
                    value={selectedLayer.name || ''}
                    onChange={(e) => updateSelectedLayer({ name: e.target.value })}
                    className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs"
                  />
                </div>

                {selectedLayer.type === 'image' && (
                  <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 space-y-2.5">
                    <div className="text-xs font-bold text-[#31A8FF]">Điều chỉnh màu &amp; Ánh sáng (Adjustments)</div>
                    {[
                      ['brightness', 'Độ sáng (Brightness)', -60, 60],
                      ['contrast', 'Tương phản (Contrast)', -60, 60],
                      ['saturation', 'Độ bão hòa màu (Saturation)', -100, 60],
                      ['blur', 'Làm mờ (Gaussian Blur px)', 0, 20],
                      ['grayscale', 'Đen trắng (Grayscale %)', 0, 100],
                      ['sepia', 'Màu cổ điển (Sepia %)', 0, 100],
                    ].map(([k, label, min, max]) => {
                      const val = selectedLayer.adjustments?.[k] ?? 0;
                      return (
                        <div key={k}>
                          <div className="flex justify-between text-[11px]">
                            <span>{label}</span>
                            <span className="font-mono text-[#31A8FF]">{val}</span>
                          </div>
                          <input
                            type="range"
                            min={min}
                            max={max}
                            value={val}
                            onChange={(e) => updateAdjustment(k, e.target.value)}
                            className="w-full"
                          />
                        </div>
                      );
                    })}
                  </div>
                )}

                {selectedLayer.type === 'text' && (
                  <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 space-y-2.5">
                    <div className="text-xs font-bold text-[#FFAB19]">Thuộc tính Chữ (Typography)</div>
                    <textarea
                      rows={2}
                      value={selectedLayer.text || ''}
                      onChange={(e) => updateSelectedLayer({ text: e.target.value })}
                      className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2.5 py-1.5 text-xs"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] text-slate-400">Cỡ chữ ({selectedLayer.fontSize || 28}px)</label>
                        <input
                          type="number"
                          min="12"
                          max="96"
                          value={selectedLayer.fontSize || 28}
                          onChange={(e) => updateSelectedLayer({ fontSize: Number(e.target.value) })}
                          className="w-full rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400">Màu chữ</label>
                        <input
                          type="color"
                          value={selectedLayer.color || '#FFFFFF'}
                          onChange={(e) => updateSelectedLayer({ color: e.target.value })}
                          className="h-7 w-full rounded bg-slate-900 border border-slate-700"
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={selectedLayer.fontFamily || 'Be Vietnam Pro'}
                        onChange={(e) => updateSelectedLayer({ fontFamily: e.target.value })}
                        className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs"
                      >
                        <option value="Be Vietnam Pro">Be Vietnam Pro</option>
                        <option value="Fredoka">Fredoka</option>
                        <option value="Arial">Arial</option>
                        <option value="Times New Roman">Times New Roman</option>
                      </select>
                      <select
                        value={selectedLayer.align || 'left'}
                        onChange={(e) => updateSelectedLayer({ align: e.target.value })}
                        className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs"
                      >
                        <option value="left">Căn trái</option>
                        <option value="center">Căn giữa</option>
                        <option value="right">Căn phải</option>
                      </select>
                    </div>
                    <label className="flex items-center gap-2 text-xs">
                      <input
                        type="checkbox"
                        checked={Boolean(selectedLayer.bold)}
                        onChange={(e) => updateSelectedLayer({ bold: e.target.checked })}
                      />
                      In đậm (Bold)
                    </label>
                  </div>
                )}

                {selectedLayer.type === 'shape' && (
                  <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-3 space-y-2.5">
                    <div className="text-xs font-bold text-purple-300">Thuộc tính Hình khối (Shape)</div>
                    <div className="grid grid-cols-2 gap-2">
                      <select
                        value={selectedLayer.shapeType || 'rect'}
                        onChange={(e) => updateSelectedLayer({ shapeType: e.target.value })}
                        className="rounded-lg bg-slate-900 border border-slate-700 px-2 py-1 text-xs"
                      >
                        <option value="rect">Hình chữ nhật (Bo góc)</option>
                        <option value="ellipse">Hình tròn / Elip</option>
                        <option value="pill">Thanh viên thuốc (Pill)</option>
                      </select>
                      <input
                        type="color"
                        value={selectedLayer.fillColor || '#185ABD'}
                        onChange={(e) => updateSelectedLayer({ fillColor: e.target.value })}
                        className="h-7 w-full rounded bg-slate-900 border border-slate-700"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <label>
                        Rộng (px)
                        <input
                          type="number"
                          value={selectedLayer.width || 200}
                          onChange={(e) => updateSelectedLayer({ width: Number(e.target.value) })}
                          className="w-full rounded bg-slate-900 border border-slate-700 px-2 py-1 mt-0.5"
                        />
                      </label>
                      <label>
                        Cao (px)
                        <input
                          type="number"
                          value={selectedLayer.height || 80}
                          onChange={(e) => updateSelectedLayer({ height: Number(e.target.value) })}
                          className="w-full rounded bg-slate-900 border border-slate-700 px-2 py-1 mt-0.5"
                        />
                      </label>
                    </div>
                  </div>
                )}

                {/* Common coordinates */}
                <div className="rounded-xl bg-slate-800/80 border border-slate-700 p-2.5 grid grid-cols-2 gap-2 text-xs">
                  <label>
                    Vị trí X
                    <input
                      type="number"
                      value={selectedLayer.x ?? 0}
                      onChange={(e) => updateSelectedLayer({ x: Number(e.target.value) })}
                      className="w-full rounded bg-slate-900 border border-slate-700 px-2 py-1 mt-0.5"
                    />
                  </label>
                  <label>
                    Vị trí Y
                    <input
                      type="number"
                      value={selectedLayer.y ?? 0}
                      onChange={(e) => updateSelectedLayer({ y: Number(e.target.value) })}
                      className="w-full rounded bg-slate-900 border border-slate-700 px-2 py-1 mt-0.5"
                    />
                  </label>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">Hãy chọn một Layer bên bảng Layers để chỉnh thuộc tính.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
