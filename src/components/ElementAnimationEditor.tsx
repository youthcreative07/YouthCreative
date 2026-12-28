import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  BookmarkPlus,
  ChevronDown,
  ChevronUp,
  Play,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
  X,
  Zap,
} from 'lucide-react';
import type { ElementAnimationLayer, ElementAnimationPreset } from '../types';
import { ELEMENT_ANIMATION_OPTIONS } from './CanvasElementRenderer';

export type ManualMotionType =
  | 'custom'
  | 'slide-top-ae'
  | 'slide-bottom-ae'
  | 'slide-left-ae'
  | 'slide-right-ae'
  | 'ae-overshoot-top'
  | 'ae-overshoot-bottom'
  | 'ae-overshoot-left'
  | 'ae-overshoot-right'
  | 'ae-overshoot'
  | 'ae-cinematic-blur';

const EASING_OPTIONS = [
  { value: 'cubic-bezier(0.16, 1, 0.3, 1)', label: 'AE Smooth Damping (Cubic)' },
  { value: 'cubic-bezier(0.075, 0.82, 0.165, 1)', label: 'AE Cinematic (Ultra Soft)' },
  { value: 'cubic-bezier(0.34, 1.56, 0.64, 1)', label: 'AE Overshoot Membal (Spring)' },
  { value: 'cubic-bezier(0.25, 1, 0.5, 1)', label: 'AE Easy Ease' },
  { value: 'cubic-bezier(0.87, 0, 0.13, 1)', label: 'AE Exponential Snap' },
  { value: 'ease', label: 'Ease Standard' },
  { value: 'ease-out', label: 'Ease Out' },
  { value: 'ease-in-out', label: 'Ease In-Out' },
  { value: 'linear', label: 'Linear' },
];

const DIRECTION_OPTIONS: Array<{
  value: NonNullable<ElementAnimationLayer['direction']>;
  label: string;
}> = [
  { value: 'normal', label: 'Normal' },
  { value: 'alternate', label: 'Bolak-balik' },
  { value: 'reverse', label: 'Mundur' },
  { value: 'alternate-reverse', label: 'Balik-Normal' },
];

export function createLayerFromPreset(presetId: ElementAnimationPreset): ElementAnimationLayer {
  const meta = ELEMENT_ANIMATION_OPTIONS.find((o) => o.id === presetId);
  return {
    id: `anim-${presetId}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    preset: presetId,
    label: meta?.label ?? presetId,
    duration: meta?.defaultDuration ?? 0.9,
    delay: 0,
    iterationCount: meta?.defaultInfinite ? 'infinite' : 'once',
    direction: meta?.defaultInfinite && meta?.category === 'masuk' ? 'alternate' : 'normal',
    easing: meta?.category === 'masuk' ? 'cubic-bezier(0.16, 1, 0.3, 1)' : 'ease-in-out',
  };
}

export function createManualCustomLayer(
  label = 'Animasi Manual',
  motionType: ManualMotionType = 'custom'
): ElementAnimationLayer {
  if (motionType === 'slide-top-ae') {
    return {
      id: `anim-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      preset: 'custom',
      label: label || 'Muncul dari Atas (AE)',
      duration: 0.95,
      delay: 0,
      iterationCount: 'once',
      direction: 'normal',
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      fromX: 0,
      fromY: -160,
      toX: 0,
      toY: 0,
      fromScale: 1,
      toScale: 1,
      fromRotate: 0,
      toRotate: 0,
      fromOpacity: 0,
      toOpacity: 1,
      fromBlur: 6,
      toBlur: 0,
    };
  }
  if (motionType === 'slide-bottom-ae') {
    return {
      id: `anim-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      preset: 'custom',
      label: label || 'Muncul dari Bawah (AE)',
      duration: 0.95,
      delay: 0,
      iterationCount: 'once',
      direction: 'normal',
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      fromX: 0,
      fromY: 160,
      toX: 0,
      toY: 0,
      fromScale: 1,
      toScale: 1,
      fromRotate: 0,
      toRotate: 0,
      fromOpacity: 0,
      toOpacity: 1,
      fromBlur: 6,
      toBlur: 0,
    };
  }
  if (motionType === 'slide-left-ae') {
    return {
      id: `anim-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      preset: 'custom',
      label: label || 'Muncul Samping Kiri (AE)',
      duration: 0.95,
      delay: 0,
      iterationCount: 'once',
      direction: 'normal',
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      fromX: -180,
      fromY: 0,
      toX: 0,
      toY: 0,
      fromScale: 1,
      toScale: 1,
      fromRotate: 0,
      toRotate: 0,
      fromOpacity: 0,
      toOpacity: 1,
      fromBlur: 6,
      toBlur: 0,
    };
  }
  if (motionType === 'slide-right-ae') {
    return {
      id: `anim-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      preset: 'custom',
      label: label || 'Muncul Samping Kanan (AE)',
      duration: 0.95,
      delay: 0,
      iterationCount: 'once',
      direction: 'normal',
      easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
      fromX: 180,
      fromY: 0,
      toX: 0,
      toY: 0,
      fromScale: 1,
      toScale: 1,
      fromRotate: 0,
      toRotate: 0,
      fromOpacity: 0,
      toOpacity: 1,
      fromBlur: 6,
      toBlur: 0,
    };
  }
  if (motionType === 'ae-overshoot-top') {
    return {
      id: `anim-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      preset: 'custom',
      label: label || 'Atas Membal (Overshoot AE)',
      duration: 1.1,
      delay: 0,
      iterationCount: 'once',
      direction: 'normal',
      easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      fromX: 0,
      fromY: -180,
      toX: 0,
      toY: 0,
      fromScale: 0.88,
      toScale: 1,
      fromRotate: 0,
      toRotate: 0,
      fromOpacity: 0,
      toOpacity: 1,
      fromBlur: 4,
      toBlur: 0,
    };
  }
  if (motionType === 'ae-overshoot-bottom') {
    return {
      id: `anim-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      preset: 'custom',
      label: label || 'Bawah Membal (Overshoot AE)',
      duration: 1.1,
      delay: 0,
      iterationCount: 'once',
      direction: 'normal',
      easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      fromX: 0,
      fromY: 180,
      toX: 0,
      toY: 0,
      fromScale: 0.88,
      toScale: 1,
      fromRotate: 0,
      toRotate: 0,
      fromOpacity: 0,
      toOpacity: 1,
      fromBlur: 4,
      toBlur: 0,
    };
  }
  if (motionType === 'ae-overshoot' || motionType === 'ae-overshoot-left') {
    return {
      id: `anim-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      preset: 'custom',
      label: label || 'Kiri Membal (Overshoot AE)',
      duration: 1.1,
      delay: 0,
      iterationCount: 'once',
      direction: 'normal',
      easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      fromX: -200,
      fromY: 0,
      toX: 0,
      toY: 0,
      fromScale: 0.88,
      toScale: 1,
      fromRotate: 0,
      toRotate: 0,
      fromOpacity: 0,
      toOpacity: 1,
      fromBlur: 4,
      toBlur: 0,
    };
  }
  if (motionType === 'ae-overshoot-right') {
    return {
      id: `anim-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      preset: 'custom',
      label: label || 'Kanan Membal (Overshoot AE)',
      duration: 1.1,
      delay: 0,
      iterationCount: 'once',
      direction: 'normal',
      easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      fromX: 200,
      fromY: 0,
      toX: 0,
      toY: 0,
      fromScale: 0.88,
      toScale: 1,
      fromRotate: 0,
      toRotate: 0,
      fromOpacity: 0,
      toOpacity: 1,
      fromBlur: 4,
      toBlur: 0,
    };
  }
  if (motionType === 'ae-cinematic-blur') {
    return {
      id: `anim-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      preset: 'custom',
      label: label || 'Sinematik Blur (AE)',
      duration: 1.25,
      delay: 0,
      iterationCount: 'once',
      direction: 'normal',
      easing: 'cubic-bezier(0.075, 0.82, 0.165, 1)',
      fromX: 240,
      fromY: 0,
      toX: 0,
      toY: 0,
      fromScale: 1,
      toScale: 1,
      fromRotate: 0,
      toRotate: 0,
      fromOpacity: 0,
      toOpacity: 1,
      fromBlur: 14,
      toBlur: 0,
    };
  }
  return {
    id: `anim-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    preset: 'custom',
    label,
    duration: 1.0,
    delay: 0,
    iterationCount: 'once',
    direction: 'normal',
    easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
    fromX: -160,
    fromY: 0,
    toX: 0,
    toY: 0,
    fromScale: 1,
    toScale: 1,
    fromRotate: 0,
    toRotate: 0,
    fromOpacity: 0,
    toOpacity: 1,
    fromBlur: 6,
    toBlur: 0,
  };
}

export interface ElementAnimationEditorProps {
  title?: string;
  layers: ElementAnimationLayer[];
  hiddenPresets?: string[];
  customPresets?: ElementAnimationLayer[];
  onChangeLayers: (next: ElementAnimationLayer[]) => void;
  onHidePreset?: (presetId: string) => void;
  onRestoreAllPresets?: () => void;
  onSaveCustomPreset?: (layer: ElementAnimationLayer) => void;
  onDeleteCustomPreset?: (presetId: string) => void;
  onReplay: () => void;
  onOpenAnimationTab?: () => void;
  onNotify?: (msg: string) => void;
}

export const ElementAnimationEditor: React.FC<ElementAnimationEditorProps> = ({
  title = 'Efek Animasi Elemen',
  layers,
  hiddenPresets = [],
  customPresets = [],
  onChangeLayers,
  onHidePreset,
  onRestoreAllPresets,
  onSaveCustomPreset,
  onDeleteCustomPreset,
  onReplay,
  onOpenAnimationTab,
  onNotify,
}) => {
  const [expandedId, setExpandedId] = useState<string>('');
  const [showPicker, setShowPicker] = useState<boolean>(layers.length === 0);

  const visibleBuiltIn = ELEMENT_ANIMATION_OPTIONS.filter(
    (o) => o.id !== 'none' && !hiddenPresets.includes(o.id)
  );
  const hiddenCount = ELEMENT_ANIMATION_OPTIONS.filter(
    (o) => o.id !== 'none' && hiddenPresets.includes(o.id)
  ).length;

  const handleAddPreset = (presetId: ElementAnimationPreset) => {
    const newLayer = createLayerFromPreset(presetId);
    onChangeLayers([...layers, newLayer]);
    setExpandedId(newLayer.id);
    onReplay();
  };

  const handleAddSavedCustom = (preset: ElementAnimationLayer) => {
    const clone: ElementAnimationLayer = {
      ...preset,
      id: `anim-custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    };
    onChangeLayers([...layers, clone]);
    setExpandedId(clone.id);
    onReplay();
  };

  const handleAddManual = (type: ManualMotionType = 'custom') => {
    const nextIdx = layers.filter((l) => l.preset === 'custom').length + 1;
    const label =
      type === 'slide-top-ae'
        ? 'Muncul dari Atas (AE)'
        : type === 'slide-bottom-ae'
        ? 'Muncul dari Bawah (AE)'
        : type === 'slide-left-ae'
        ? 'Muncul Samping Kiri (AE)'
        : type === 'slide-right-ae'
        ? 'Muncul Samping Kanan (AE)'
        : type === 'ae-overshoot-top'
        ? 'Atas Membal (AE)'
        : type === 'ae-overshoot-bottom'
        ? 'Bawah Membal (AE)'
        : type === 'ae-overshoot' || type === 'ae-overshoot-left'
        ? 'Kiri Membal (AE)'
        : type === 'ae-overshoot-right'
        ? 'Kanan Membal (AE)'
        : type === 'ae-cinematic-blur'
        ? 'Sinematik Blur (AE)'
        : `Manual Animasi ${nextIdx}`;
    const newLayer = createManualCustomLayer(label, type);
    onChangeLayers([...layers, newLayer]);
    setExpandedId(newLayer.id);
    onReplay();
  };

  const handleUpdateLayer = (id: string, patch: Partial<ElementAnimationLayer>) => {
    onChangeLayers(layers.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    onReplay();
  };

  const handleRemoveLayer = (id: string) => {
    onChangeLayers(layers.filter((l) => l.id !== id));
    if (expandedId === id) setExpandedId('');
    onReplay();
  };

  const handleMoveLayer = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= layers.length) return;
    const next = [...layers];
    const [moved] = next.splice(idx, 1);
    next.splice(target, 0, moved);
    onChangeLayers(next);
    onReplay();
  };

  const handleClearAll = () => {
    onChangeLayers([]);
    setExpandedId('');
    onReplay();
  };

  return (
    <div className="space-y-2 p-2.5 rounded-lg bg-[#132024] border border-[#23484d]">
      {/* Header */}
      <div className="flex items-center justify-between gap-2">
        <p className="text-[10px] font-semibold text-[#9adfe3] flex items-center gap-1 min-w-0">
          <Zap className="w-3 h-3 text-[#00c4cc] shrink-0" />
          <span className="truncate">{title}</span>
          <span className="px-1.5 py-0.2 rounded bg-[#00c4cc]/15 text-[#6df0f6] font-mono-data text-[9px] shrink-0">
            {layers.length}
          </span>
        </p>
        <div className="flex items-center gap-1.5 shrink-0">
          {layers.length > 0 && (
            <>
              <button
                type="button"
                onClick={onReplay}
                className="inline-flex items-center gap-0.5 text-[9.5px] text-[#6df0f6] hover:underline cursor-pointer"
                title="Putar ulang animasi"
              >
                <Play className="w-2.5 h-2.5" /> Putar
              </button>
              <button
                type="button"
                onClick={handleClearAll}
                className="text-[9.5px] text-rose-300 hover:text-rose-200 hover:underline cursor-pointer"
                title="Hapus semua animasi elemen ini"
              >
                Hapus Semua
              </button>
            </>
          )}
          {onOpenAnimationTab && (
            <button
              type="button"
              onClick={onOpenAnimationTab}
              className="text-[9.5px] text-[#00c4cc] hover:underline cursor-pointer"
            >
              Tab Animasi
            </button>
          )}
        </div>
      </div>

      {/* Active Animation Stack */}
      {layers.length === 0 ? (
        <div className="px-2.5 py-2 rounded-md border border-dashed border-[#2b4d52] bg-[#0e171a] text-center">
          <p className="text-[10px] text-[#8fa9ae]">
            Tanpa animasi. Tambah efek apa saja atau buat animasi manual di bawah.
          </p>
        </div>
      ) : (
        <div className="space-y-1.5">
          {layers.map((layer, idx) => {
            const isExpanded = expandedId === layer.id;
            const meta =
              layer.preset === 'custom'
                ? null
                : ELEMENT_ANIMATION_OPTIONS.find((o) => o.id === layer.preset);
            const displayLabel = layer.label?.trim() || meta?.label || layer.preset;
            const badgeText =
              layer.preset === 'custom'
                ? 'Manual'
                : meta?.category === 'terus'
                ? 'Loop'
                : 'Masuk';
            const isInfinite = layer.iterationCount === 'infinite';
            const repeatNum =
              typeof layer.iterationCount === 'number' ? layer.iterationCount : 1;

            return (
              <div
                key={layer.id}
                className="rounded-lg bg-[#0f191d] border border-[#2c5459] overflow-hidden"
              >
                <div className="flex items-center justify-between gap-1 px-2 py-1.5">
                  <button
                    type="button"
                    onClick={() => setExpandedId(isExpanded ? '' : layer.id)}
                    className="flex items-center gap-1.5 min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <span className="text-[9px] font-mono-data text-[#6df0f6] opacity-75">
                      {idx + 1}
                    </span>
                    <span className="text-[10.5px] font-medium text-white truncate">
                      {displayLabel}
                    </span>
                    <span
                      className={`px-1 py-0.2 rounded text-[8.5px] shrink-0 ${
                        layer.preset === 'custom'
                          ? 'bg-amber-500/20 text-amber-200'
                          : badgeText === 'Loop'
                          ? 'bg-[#00c4cc]/20 text-[#6df0f6]'
                          : 'bg-slate-600/40 text-slate-200'
                      }`}
                    >
                      {badgeText}
                    </span>
                    <span className="text-[9px] font-mono-data text-[#8fa9ae] shrink-0">
                      {layer.duration}s
                    </span>
                  </button>

                  <div className="flex items-center gap-0.5 shrink-0">
                    {layers.length > 1 && (
                      <>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => handleMoveLayer(idx, -1)}
                          className="p-0.5 rounded hover:bg-[#1e3137] text-[#9adfe3] disabled:opacity-30 cursor-pointer"
                          title="Geser ke atas"
                        >
                          <ArrowUp className="w-2.5 h-2.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === layers.length - 1}
                          onClick={() => handleMoveLayer(idx, 1)}
                          className="p-0.5 rounded hover:bg-[#1e3137] text-[#9adfe3] disabled:opacity-30 cursor-pointer"
                          title="Geser ke bawah"
                        >
                          <ArrowDown className="w-2.5 h-2.5" />
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? '' : layer.id)}
                      className="p-0.5 rounded hover:bg-[#1e3137] text-[#9adfe3] cursor-pointer"
                      title="Edit detail manual"
                    >
                      {isExpanded ? (
                        <ChevronUp className="w-3 h-3" />
                      ) : (
                        <ChevronDown className="w-3 h-3" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveLayer(layer.id)}
                      className="p-0.5 rounded hover:bg-rose-500/25 text-rose-300 cursor-pointer"
                      title="Hapus animasi ini"
                      aria-label={`Hapus animasi ${displayLabel}`}
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-2 pb-2 pt-1.5 border-t border-[#1e3539] space-y-2 text-[10px]">
                    {/* Nama label bebas */}
                    <div className="flex items-center gap-1.5">
                      <label className="text-[9.5px] text-[#9ba1a6] shrink-0">Label</label>
                      <input
                        type="text"
                        value={layer.label ?? ''}
                        placeholder={displayLabel}
                        onChange={(e) => handleUpdateLayer(layer.id, { label: e.target.value })}
                        className="flex-1 min-w-0 px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-[10.5px] text-white"
                      />
                    </div>

                    {/* Durasi & Jeda manual */}
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-0.5 text-[#c7cdd6]">
                        <span>Durasi (detik)</span>
                        <input
                          type="number"
                          min={0.05}
                          max={60}
                          step={0.05}
                          value={layer.duration}
                          onChange={(e) => {
                            const v = Math.max(0.05, Number(e.target.value) || 0.05);
                            handleUpdateLayer(layer.id, { duration: v });
                          }}
                          className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10.5px]"
                        />
                      </label>
                      <label className="space-y-0.5 text-[#c7cdd6]">
                        <span>Jeda (detik)</span>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          step={0.1}
                          value={layer.delay}
                          onChange={(e) => {
                            const v = Math.max(0, Number(e.target.value) || 0);
                            handleUpdateLayer(layer.id, { delay: v });
                          }}
                          className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10.5px]"
                        />
                      </label>
                    </div>

                    {/* Pengulangan */}
                    <div className="space-y-1">
                      <span className="text-[9.5px] text-[#c7cdd6]">Pengulangan</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => handleUpdateLayer(layer.id, { iterationCount: 'once' })}
                          className={`px-2 py-1 rounded border text-[9.5px] cursor-pointer ${
                            layer.iterationCount === 'once'
                              ? 'bg-[#00c4cc]/20 border-[#00c4cc] text-[#6df0f6] font-semibold'
                              : 'bg-[#182226] border-[#28484d] text-[#c7cdd6]'
                          }`}
                        >
                          1x
                        </button>
                        <button
                          type="button"
                          onClick={() => handleUpdateLayer(layer.id, { iterationCount: 'infinite' })}
                          className={`px-2 py-1 rounded border text-[9.5px] cursor-pointer ${
                            isInfinite
                              ? 'bg-[#00c4cc]/20 border-[#00c4cc] text-[#6df0f6] font-semibold'
                              : 'bg-[#182226] border-[#28484d] text-[#c7cdd6]'
                          }`}
                        >
                          Loop ∞
                        </button>
                        <input
                          type="number"
                          min={1}
                          max={99}
                          value={typeof layer.iterationCount === 'number' ? layer.iterationCount : repeatNum}
                          onChange={(e) =>
                            handleUpdateLayer(layer.id, {
                              iterationCount: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-14 px-1.5 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10px]"
                          title="Jumlah putaran manual"
                        />
                        <span className="text-[9px] text-[#8fa9ae]">kali</span>
                      </div>
                    </div>

                    {/* Arah & Easing */}
                    <div className="grid grid-cols-2 gap-2">
                      <label className="space-y-0.5 text-[#c7cdd6]">
                        <span>Arah</span>
                        <select
                          value={layer.direction ?? 'normal'}
                          onChange={(e) =>
                            handleUpdateLayer(layer.id, {
                              direction: e.target.value as ElementAnimationLayer['direction'],
                            })
                          }
                          className="w-full px-1.5 py-1 rounded bg-[#182226] border border-[#2c5459] text-white text-[10px]"
                        >
                          {DIRECTION_OPTIONS.map((d) => (
                            <option key={d.value} value={d.value}>
                              {d.label}
                            </option>
                          ))}
                        </select>
                      </label>
                      <label className="space-y-0.5 text-[#c7cdd6]">
                        <span>Gaya Gerak</span>
                        <select
                          value={layer.easing ?? 'ease'}
                          onChange={(e) =>
                            handleUpdateLayer(layer.id, { easing: e.target.value })
                          }
                          className="w-full px-1.5 py-1 rounded bg-[#182226] border border-[#2c5459] text-white text-[10px]"
                        >
                          {EASING_OPTIONS.map((es) => (
                            <option key={es.value} value={es.value}>
                              {es.label}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>

                    {/* Full Manual Keyframe Controls when preset === 'custom' */}
                    {layer.preset === 'custom' && (
                      <div className="space-y-2 pt-1.5 border-t border-[#1e3539]">
                        <div className="flex items-center justify-between">
                          <p className="text-[9.5px] font-semibold text-amber-200 flex items-center gap-1">
                            <SlidersHorizontal className="w-3 h-3 text-[#00c4cc]" /> Parameter Manual (After Effects)
                          </p>
                          <span className="text-[8.5px] text-[#6df0f6] bg-[#00c4cc]/15 px-1.5 py-0.2 rounded font-mono-data">
                            Slide In FX
                          </span>
                        </div>

                        {/* After Effects Quick 4-Direction Presets */}
                        <div className="p-2 rounded-lg bg-[#0c1619] border border-[#1e3e44] space-y-1.5">
                          <p className="text-[9px] font-bold text-[#6df0f6] uppercase tracking-wide flex items-center justify-between">
                            <span>Preset 4 Arah (After Effects)</span>
                            <span className="text-[8px] text-amber-300 font-normal">Atas • Bawah • Kiri • Kanan</span>
                          </p>
                          <div className="grid grid-cols-2 gap-1">
                            {/* Smooth AE Damping */}
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateLayer(layer.id, {
                                  fromX: 0,
                                  toX: 0,
                                  fromY: -160,
                                  toY: 0,
                                  fromOpacity: 0,
                                  toOpacity: 1,
                                  fromBlur: 6,
                                  toBlur: 0,
                                  easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                                });
                              }}
                              className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#20393f] border border-[#2e5960] text-[9.5px] font-medium text-white text-left cursor-pointer"
                            >
                              ⬆ Dari Atas (-160px)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateLayer(layer.id, {
                                  fromX: 0,
                                  toX: 0,
                                  fromY: 160,
                                  toY: 0,
                                  fromOpacity: 0,
                                  toOpacity: 1,
                                  fromBlur: 6,
                                  toBlur: 0,
                                  easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                                });
                              }}
                              className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#20393f] border border-[#2e5960] text-[9.5px] font-medium text-white text-left cursor-pointer"
                            >
                              ⬇ Dari Bawah (+160px)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateLayer(layer.id, {
                                  fromX: -180,
                                  toX: 0,
                                  fromY: 0,
                                  toY: 0,
                                  fromOpacity: 0,
                                  toOpacity: 1,
                                  fromBlur: 6,
                                  toBlur: 0,
                                  easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                                });
                              }}
                              className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#20393f] border border-[#2e5960] text-[9.5px] font-medium text-white text-left cursor-pointer"
                            >
                              ⬅ Samping Kiri (-180px)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateLayer(layer.id, {
                                  fromX: 180,
                                  toX: 0,
                                  fromY: 0,
                                  toY: 0,
                                  fromOpacity: 0,
                                  toOpacity: 1,
                                  fromBlur: 6,
                                  toBlur: 0,
                                  easing: 'cubic-bezier(0.16, 1, 0.3, 1)',
                                });
                              }}
                              className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#20393f] border border-[#2e5960] text-[9.5px] font-medium text-white text-left cursor-pointer"
                            >
                              Samping Kanan (+180px) ➡
                            </button>

                            {/* Overshoot Spring */}
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateLayer(layer.id, {
                                  fromX: 0,
                                  toX: 0,
                                  fromY: -180,
                                  toY: 0,
                                  fromScale: 0.9,
                                  toScale: 1,
                                  fromOpacity: 0,
                                  toOpacity: 1,
                                  fromBlur: 4,
                                  toBlur: 0,
                                  easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
                                });
                              }}
                              className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#20393f] border border-[#2e5960] text-[9.5px] font-medium text-amber-200 text-left cursor-pointer"
                            >
                              ⬆ Atas Membal (Overshoot)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateLayer(layer.id, {
                                  fromX: 0,
                                  toX: 0,
                                  fromY: 180,
                                  toY: 0,
                                  fromScale: 0.9,
                                  toScale: 1,
                                  fromOpacity: 0,
                                  toOpacity: 1,
                                  fromBlur: 4,
                                  toBlur: 0,
                                  easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
                                });
                              }}
                              className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#20393f] border border-[#2e5960] text-[9.5px] font-medium text-amber-200 text-left cursor-pointer"
                            >
                              ⬇ Bawah Membal (Overshoot)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateLayer(layer.id, {
                                  fromX: -200,
                                  toX: 0,
                                  fromY: 0,
                                  toY: 0,
                                  fromScale: 0.88,
                                  toScale: 1,
                                  fromOpacity: 0,
                                  toOpacity: 1,
                                  fromBlur: 4,
                                  toBlur: 0,
                                  easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
                                });
                              }}
                              className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#20393f] border border-[#2e5960] text-[9.5px] font-medium text-amber-200 text-left cursor-pointer"
                            >
                              ⬅ Kiri Membal (Overshoot)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateLayer(layer.id, {
                                  fromX: 200,
                                  toX: 0,
                                  fromY: 0,
                                  toY: 0,
                                  fromScale: 0.88,
                                  toScale: 1,
                                  fromOpacity: 0,
                                  toOpacity: 1,
                                  fromBlur: 4,
                                  toBlur: 0,
                                  easing: 'cubic-bezier(0.34, 1.56, 0.64, 1)',
                                });
                              }}
                              className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#20393f] border border-[#2e5960] text-[9.5px] font-medium text-amber-200 text-left cursor-pointer"
                            >
                              Kanan Membal (Overshoot) ➡
                            </button>

                            {/* Velocity Blur */}
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateLayer(layer.id, {
                                  fromX: 0,
                                  toX: 0,
                                  fromY: -260,
                                  toY: 0,
                                  fromOpacity: 0,
                                  toOpacity: 1,
                                  fromBlur: 14,
                                  toBlur: 0,
                                  easing: 'cubic-bezier(0.075, 0.82, 0.165, 1)',
                                });
                              }}
                              className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#20393f] border border-[#2e5960] text-[9.5px] font-medium text-cyan-200 text-left cursor-pointer"
                            >
                              ⬆ Jauh Atas + Blur (-260px)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateLayer(layer.id, {
                                  fromX: 0,
                                  toX: 0,
                                  fromY: 260,
                                  toY: 0,
                                  fromOpacity: 0,
                                  toOpacity: 1,
                                  fromBlur: 14,
                                  toBlur: 0,
                                  easing: 'cubic-bezier(0.075, 0.82, 0.165, 1)',
                                });
                              }}
                              className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#20393f] border border-[#2e5960] text-[9.5px] font-medium text-cyan-200 text-left cursor-pointer"
                            >
                              ⬇ Jauh Bawah + Blur (+260px)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateLayer(layer.id, {
                                  fromX: -280,
                                  toX: 0,
                                  fromY: 0,
                                  toY: 0,
                                  fromOpacity: 0,
                                  toOpacity: 1,
                                  fromBlur: 14,
                                  toBlur: 0,
                                  easing: 'cubic-bezier(0.075, 0.82, 0.165, 1)',
                                });
                              }}
                              className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#20393f] border border-[#2e5960] text-[9.5px] font-medium text-cyan-200 text-left cursor-pointer"
                            >
                              ⬅ Jauh Kiri + Blur (-280px)
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateLayer(layer.id, {
                                  fromX: 280,
                                  toX: 0,
                                  fromY: 0,
                                  toY: 0,
                                  fromOpacity: 0,
                                  toOpacity: 1,
                                  fromBlur: 14,
                                  toBlur: 0,
                                  easing: 'cubic-bezier(0.075, 0.82, 0.165, 1)',
                                });
                              }}
                              className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#20393f] border border-[#2e5960] text-[9.5px] font-medium text-cyan-200 text-left cursor-pointer"
                            >
                              Jauh Kanan + Blur (+280px) ➡
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                handleUpdateLayer(layer.id, {
                                  fromX: 0,
                                  toX: 0,
                                  fromY: 0,
                                  toY: 0,
                                  fromBlur: 0,
                                  toBlur: 0,
                                });
                              }}
                              className="col-span-2 px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#20393f] border border-[#2e5960] text-[9.5px] font-medium text-white text-center cursor-pointer"
                            >
                              Reset Posisi ke Tengah (0px, 0px)
                            </button>
                          </div>
                        </div>

                        {/* Interactive Range Slider for X Offset (Horizontal: Kiri ↔ Kanan) */}
                        <div className="p-2 rounded-lg bg-[#142125] border border-[#23484d] space-y-1.5">
                          <div className="flex items-center justify-between text-[9.5px]">
                            <span className="font-semibold text-[#9adfe3]">
                              Jarak Geser Horizontal (X Awal)
                            </span>
                            <span className="font-mono-data text-[#6df0f6] font-bold">
                              {(layer.fromX ?? 0) < 0
                                ? `⬅ ${(layer.fromX ?? 0)}px (Dari Kiri)`
                                : (layer.fromX ?? 0) > 0
                                ? `➡ +${(layer.fromX ?? 0)}px (Dari Kanan)`
                                : '0px (Tengah)'}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={-350}
                            max={350}
                            step={10}
                            value={layer.fromX ?? 0}
                            onChange={(e) =>
                              handleUpdateLayer(layer.id, { fromX: Number(e.target.value) || 0 })
                            }
                            className="w-full accent-[#00c4cc] cursor-pointer"
                          />
                          <div className="flex justify-between text-[8px] text-[#78969b]">
                            <span>⬅ Dari Kiri (-350)</span>
                            <span>Tengah (0)</span>
                            <span>Dari Kanan (+350) ➡</span>
                          </div>
                        </div>

                        {/* Interactive Range Slider for Y Offset (Vertical: Atas ↕ Bawah) */}
                        <div className="p-2 rounded-lg bg-[#142125] border border-[#23484d] space-y-1.5">
                          <div className="flex items-center justify-between text-[9.5px]">
                            <span className="font-semibold text-[#9adfe3]">
                              Jarak Geser Vertikal (Y Awal)
                            </span>
                            <span className="font-mono-data text-[#6df0f6] font-bold">
                              {(layer.fromY ?? 0) < 0
                                ? `⬆ ${(layer.fromY ?? 0)}px (Dari Atas)`
                                : (layer.fromY ?? 0) > 0
                                ? `⬇ +${(layer.fromY ?? 0)}px (Dari Bawah)`
                                : '0px (Tengah)'}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={-350}
                            max={350}
                            step={10}
                            value={layer.fromY ?? 0}
                            onChange={(e) =>
                              handleUpdateLayer(layer.id, { fromY: Number(e.target.value) || 0 })
                            }
                            className="w-full accent-[#00c4cc] cursor-pointer"
                          />
                          <div className="flex justify-between text-[8px] text-[#78969b]">
                            <span>⬆ Dari Atas (-350)</span>
                            <span>Tengah (0)</span>
                            <span>Dari Bawah (+350) ⬇</span>
                          </div>
                        </div>

                        {/* Interactive Range Slider for Motion Blur */}
                        <div className="p-2 rounded-lg bg-[#142125] border border-[#23484d] space-y-1.5">
                          <div className="flex items-center justify-between text-[9.5px]">
                            <span className="font-semibold text-[#9adfe3]">
                              Velocity Motion Blur (Blur Awal)
                            </span>
                            <span className="font-mono-data text-cyan-300 font-bold">
                              {layer.fromBlur ?? 0}px {(layer.fromBlur ?? 0) > 0 ? '(Motion Blur Aktif)' : '(Off)'}
                            </span>
                          </div>
                          <input
                            type="range"
                            min={0}
                            max={30}
                            step={1}
                            value={layer.fromBlur ?? 0}
                            onChange={(e) =>
                              handleUpdateLayer(layer.id, { fromBlur: Number(e.target.value) || 0 })
                            }
                            className="w-full accent-cyan-400 cursor-pointer"
                          />
                          <div className="flex justify-between text-[8px] text-[#78969b]">
                            <span>0px (Tanpa Blur)</span>
                            <span>12px (Standar AE)</span>
                            <span>30px (Fast Blur)</span>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-1.5">
                          <label className="space-y-0.5 text-[#c7cdd6]">
                            <span>Geser X Awal (px)</span>
                            <input
                              type="number"
                              value={layer.fromX ?? 0}
                              onChange={(e) =>
                                handleUpdateLayer(layer.id, { fromX: Number(e.target.value) || 0 })
                              }
                              className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10px]"
                            />
                          </label>
                          <label className="space-y-0.5 text-[#c7cdd6]">
                            <span>Geser X Akhir (px)</span>
                            <input
                              type="number"
                              value={layer.toX ?? 0}
                              onChange={(e) =>
                                handleUpdateLayer(layer.id, { toX: Number(e.target.value) || 0 })
                              }
                              className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10px]"
                            />
                          </label>
                          <label className="space-y-0.5 text-[#c7cdd6]">
                            <span>Geser Y Awal (px)</span>
                            <input
                              type="number"
                              value={layer.fromY ?? 0}
                              onChange={(e) =>
                                handleUpdateLayer(layer.id, { fromY: Number(e.target.value) || 0 })
                              }
                              className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10px]"
                            />
                          </label>
                          <label className="space-y-0.5 text-[#c7cdd6]">
                            <span>Geser Y Akhir (px)</span>
                            <input
                              type="number"
                              value={layer.toY ?? 0}
                              onChange={(e) =>
                                handleUpdateLayer(layer.id, { toY: Number(e.target.value) || 0 })
                              }
                              className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10px]"
                            />
                          </label>
                          <label className="space-y-0.5 text-[#c7cdd6]">
                            <span>Skala Awal</span>
                            <input
                              type="number"
                              step={0.05}
                              min={0.05}
                              max={5}
                              value={layer.fromScale ?? 1}
                              onChange={(e) =>
                                handleUpdateLayer(layer.id, {
                                  fromScale: Number(e.target.value) || 1,
                                })
                              }
                              className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10px]"
                            />
                          </label>
                          <label className="space-y-0.5 text-[#c7cdd6]">
                            <span>Skala Akhir</span>
                            <input
                              type="number"
                              step={0.05}
                              min={0.05}
                              max={5}
                              value={layer.toScale ?? 1}
                              onChange={(e) =>
                                handleUpdateLayer(layer.id, {
                                  toScale: Number(e.target.value) || 1,
                                })
                              }
                              className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10px]"
                            />
                          </label>
                          <label className="space-y-0.5 text-[#c7cdd6]">
                            <span>Rotasi Awal (°)</span>
                            <input
                              type="number"
                              value={layer.fromRotate ?? 0}
                              onChange={(e) =>
                                handleUpdateLayer(layer.id, {
                                  fromRotate: Number(e.target.value) || 0,
                                })
                              }
                              className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10px]"
                            />
                          </label>
                          <label className="space-y-0.5 text-[#c7cdd6]">
                            <span>Rotasi Akhir (°)</span>
                            <input
                              type="number"
                              value={layer.toRotate ?? 0}
                              onChange={(e) =>
                                handleUpdateLayer(layer.id, {
                                  toRotate: Number(e.target.value) || 0,
                                })
                              }
                              className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10px]"
                            />
                          </label>
                          <label className="space-y-0.5 text-[#c7cdd6]">
                            <span>Opasitas Awal (%)</span>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={Math.round((layer.fromOpacity ?? 1) * 100)}
                              onChange={(e) =>
                                handleUpdateLayer(layer.id, {
                                  fromOpacity: Math.max(0, Math.min(100, Number(e.target.value) || 0)) / 100,
                                })
                              }
                              className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10px]"
                            />
                          </label>
                          <label className="space-y-0.5 text-[#c7cdd6]">
                            <span>Opasitas Akhir (%)</span>
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={Math.round((layer.toOpacity ?? 1) * 100)}
                              onChange={(e) =>
                                handleUpdateLayer(layer.id, {
                                  toOpacity: Math.max(0, Math.min(100, Number(e.target.value) || 0)) / 100,
                                })
                              }
                              className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10px]"
                            />
                          </label>
                          <label className="space-y-0.5 text-[#c7cdd6]">
                            <span>Blur Awal (px)</span>
                            <input
                              type="number"
                              min={0}
                              max={40}
                              value={layer.fromBlur ?? 0}
                              onChange={(e) =>
                                handleUpdateLayer(layer.id, {
                                  fromBlur: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10px]"
                            />
                          </label>
                          <label className="space-y-0.5 text-[#c7cdd6]">
                            <span>Blur Akhir (px)</span>
                            <input
                              type="number"
                              min={0}
                              max={40}
                              value={layer.toBlur ?? 0}
                              onChange={(e) =>
                                handleUpdateLayer(layer.id, {
                                  toBlur: Math.max(0, Number(e.target.value) || 0),
                                })
                              }
                              className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10px]"
                            />
                          </label>
                        </div>

                        {onSaveCustomPreset && (
                          <button
                            type="button"
                            onClick={() => {
                              onSaveCustomPreset({
                                ...layer,
                                id: `preset-${Date.now()}`,
                                label: layer.label?.trim() || 'Animasi Manual',
                              });
                              onNotify?.(
                                `Animasi "${layer.label?.trim() || 'Animasi Manual'}" disimpan ke daftar efek.`
                              );
                            }}
                            className="w-full inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-100 text-[10px] font-semibold cursor-pointer"
                          >
                            <BookmarkPlus className="w-3 h-3" /> Simpan ke Daftar Efek
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Action Buttons: 4-Direction AE Entrance + Manual Custom + Library */}
      <div className="space-y-1.5">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => handleAddManual('slide-top-ae')}
            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[10px] font-semibold cursor-pointer"
            title="Animasi muncul dari atas bergaya After Effects"
          >
            <Plus className="w-3 h-3 text-[#00c4cc]" /> ⬆ Atas (AE)
          </button>
          <button
            type="button"
            onClick={() => handleAddManual('slide-bottom-ae')}
            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[10px] font-semibold cursor-pointer"
            title="Animasi muncul dari bawah bergaya After Effects"
          >
            <Plus className="w-3 h-3 text-[#00c4cc]" /> ⬇ Bawah (AE)
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => handleAddManual('slide-left-ae')}
            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[10px] font-semibold cursor-pointer"
            title="Animasi muncul dari samping kiri bergaya After Effects"
          >
            <Plus className="w-3 h-3 text-[#00c4cc]" /> ⬅ Kiri (AE)
          </button>
          <button
            type="button"
            onClick={() => handleAddManual('slide-right-ae')}
            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/50 text-amber-200 text-[10px] font-semibold cursor-pointer"
            title="Animasi muncul dari samping kanan bergaya After Effects"
          >
            <Plus className="w-3 h-3 text-[#00c4cc]" /> Kanan (AE) ➡
          </button>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={() => handleAddManual('custom')}
            className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md bg-[#182226] hover:bg-[#1f2f35] border border-[#2c5459] text-amber-100 text-[10px] font-medium cursor-pointer"
          >
            <SlidersHorizontal className="w-3 h-3 text-amber-300" /> Kustom Bebas
          </button>
          <button
            type="button"
            onClick={() => setShowPicker((v) => !v)}
            className={`inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-md border text-[10px] font-semibold cursor-pointer ${
              showPicker
                ? 'bg-[#00c4cc] text-[#0e1318] border-[#00c4cc]'
                : 'bg-[#182226] hover:bg-[#1f2f35] text-[#6df0f6] border-[#2c5459]'
            }`}
          >
            <Plus className="w-3 h-3" /> {showPicker ? 'Tutup Daftar' : 'Daftar Preset'}
          </button>
        </div>
      </div>

      {/* Add/Remove Effects Library */}
      {showPicker && (
        <div className="space-y-2 pt-1.5 border-t border-[#1f3b40]">
          {customPresets.length > 0 && (
            <div className="space-y-1">
              <p className="text-[9.5px] font-semibold text-amber-200">
                Efek Manual Tersimpan ({customPresets.length})
              </p>
              <div className="flex flex-wrap gap-1">
                {customPresets.map((cp) => (
                  <div
                    key={cp.id}
                    className="inline-flex items-center rounded bg-amber-500/15 border border-amber-400/40 text-[9.5px] text-amber-100"
                  >
                    <button
                      type="button"
                      onClick={() => handleAddSavedCustom(cp)}
                      className="pl-2 pr-1 py-1 hover:text-white cursor-pointer"
                    >
                      + {cp.label || 'Manual'}
                    </button>
                    {onDeleteCustomPreset && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomPreset(cp.id)}
                        className="pr-1.5 pl-0.5 py-1 text-rose-300 hover:text-rose-100 cursor-pointer"
                        title="Hapus preset manual ini"
                      >
                        <X className="w-2.5 h-2.5" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Quick After Effects 4-Direction Entrance Presets in Library */}
          <div className="space-y-1">
            <p className="text-[9.5px] font-semibold text-[#6df0f6] flex items-center gap-1">
              <Zap className="w-3 h-3 text-[#00c4cc]" /> Efek 4 Arah Masuk After Effects (Siap Pakai)
            </p>
            <div className="grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => handleAddManual('slide-top-ae')}
                className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#213b42] border border-[#2c5459] text-[9.5px] text-[#6df0f6] text-left cursor-pointer"
              >
                + ⬆ Dari Atas (AE)
              </button>
              <button
                type="button"
                onClick={() => handleAddManual('slide-bottom-ae')}
                className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#213b42] border border-[#2c5459] text-[9.5px] text-[#6df0f6] text-left cursor-pointer"
              >
                + ⬇ Dari Bawah (AE)
              </button>
              <button
                type="button"
                onClick={() => handleAddManual('slide-left-ae')}
                className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#213b42] border border-[#2c5459] text-[9.5px] text-[#6df0f6] text-left cursor-pointer"
              >
                + ⬅ Samping Kiri (AE)
              </button>
              <button
                type="button"
                onClick={() => handleAddManual('slide-right-ae')}
                className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#213b42] border border-[#2c5459] text-[9.5px] text-[#6df0f6] text-left cursor-pointer"
              >
                + Samping Kanan (AE) ➡
              </button>
              <button
                type="button"
                onClick={() => handleAddManual('ae-overshoot-top')}
                className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#213b42] border border-[#2c5459] text-[9.5px] text-amber-200 text-left cursor-pointer"
              >
                + ⬆ Atas Membal (Overshoot)
              </button>
              <button
                type="button"
                onClick={() => handleAddManual('ae-overshoot-bottom')}
                className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#213b42] border border-[#2c5459] text-[9.5px] text-amber-200 text-left cursor-pointer"
              >
                + ⬇ Bawah Membal (Overshoot)
              </button>
              <button
                type="button"
                onClick={() => handleAddManual('ae-overshoot-left')}
                className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#213b42] border border-[#2c5459] text-[9.5px] text-amber-200 text-left cursor-pointer"
              >
                + ⬅ Kiri Membal (Overshoot)
              </button>
              <button
                type="button"
                onClick={() => handleAddManual('ae-overshoot-right')}
                className="px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#213b42] border border-[#2c5459] text-[9.5px] text-amber-200 text-left cursor-pointer"
              >
                + Kanan Membal (Overshoot) ➡
              </button>
              <button
                type="button"
                onClick={() => handleAddManual('ae-cinematic-blur')}
                className="col-span-2 px-2 py-1.5 rounded bg-[#182a2e] hover:bg-[#213b42] border border-[#2c5459] text-[9.5px] text-cyan-200 text-left cursor-pointer"
              >
                + Sinematik Blur (AE)
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[9.5px] font-semibold text-[#9adfe3]">
                Pilih untuk Ditambah (bisa gabung beberapa)
              </p>
              {hiddenCount > 0 && onRestoreAllPresets && (
                <button
                  type="button"
                  onClick={onRestoreAllPresets}
                  className="inline-flex items-center gap-0.5 text-[9px] text-emerald-300 hover:underline cursor-pointer"
                >
                  <RotateCcw className="w-2.5 h-2.5" /> Pulihkan ({hiddenCount})
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1">
              {visibleBuiltIn.map((opt) => (
                <div
                  key={opt.id}
                  className="group inline-flex items-center rounded bg-[#182226] border border-[#2c5459] hover:border-[#00c4cc] text-[9.5px] text-[#d1d5db]"
                >
                  <button
                    type="button"
                    onClick={() => handleAddPreset(opt.id)}
                    className="pl-2 pr-1 py-1 hover:text-white cursor-pointer"
                  >
                    + {opt.label}
                  </button>
                  {onHidePreset && (
                    <button
                      type="button"
                      onClick={() => onHidePreset(opt.id)}
                      className="pr-1.5 pl-0.5 py-1 text-[#70858a] hover:text-rose-300 cursor-pointer"
                      title={`Hapus "${opt.label}" dari daftar`}
                      aria-label={`Hapus efek ${opt.label} dari daftar`}
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
