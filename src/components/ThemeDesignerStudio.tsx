import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowUp,
  Bold,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  FileEdit,
  Grid,
  Image as ImageIcon,
  Italic,
  Layers,
  Layout,
  Lock,
  Maximize2,
  Palette,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  Users,
  Zap,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { ANIMATION_LABEL_MAP } from '../data/seed';
import { getDefaultThemeStationery } from '../lib/themeStationery';
import type {
  BlockTransform,
  CanvasElementShape,
  CanvasSectionId,
  CustomCanvasElement,
  ElementAnimationPreset,
  Invitation,
  PhotoMotionPreset,
  SectionDesignOverride,
  SectionScrollTransition,
  ThemeAnimationPreset,
  ThemeCategory,
  ThemeMotionLevel,
  ThemePalette,
  ThemeTemplate,
} from '../types';
import {
  CANVAS_SECTION_META,
  CanvasElementNode,
  ELEMENT_ANIMATION_OPTIONS,
  hasBlockTransform,
  PHOTO_MOTION_OPTIONS,
  resolveBodySectionOrder,
  SECTION_BLOCKS_META,
  SECTION_SCROLL_TRANSITION_OPTIONS,
} from './CanvasElementRenderer';
import { CanvasInvitationDataTab } from './CanvasInvitationDataTab';
import { CanvasSectionPreview } from './CanvasSectionPreview';
import { CreateFromScratchModal } from './CreateFromScratchModal';
import { InvitationView } from './InvitationView';
import { LuxuryAmbientLayer } from './LuxuryAmbientLayer';

interface ThemeDesignerStudioProps {
  existingThemes: ThemeTemplate[];
  existingInvitations?: Invitation[];
  onSaveTheme: (theme: ThemeTemplate) => void;
  onSaveInvitation?: (inv: Invitation, previousSlug?: string) => void;
  onSelectCreatedTheme?: (name: string) => void;
  onSetAsHeroMockup?: (theme: ThemeTemplate) => void;
}

type SidebarTab =
  | 'page'
  | 'data'
  | 'elements'
  | 'layers'
  | 'palette'
  | 'media'
  | 'layout'
  | 'animation'
  | 'info';

const FONT_OPTIONS = [
  { label: 'Cormorant Garamond (Serif Elegan)', value: 'Cormorant Garamond, serif' },
  { label: 'Playfair Display (Serif Mewah)', value: 'Playfair Display, serif' },
  { label: 'Plus Jakarta Sans (Modern Bersih)', value: 'Plus Jakarta Sans, sans-serif' },
  { label: 'JetBrains Mono (Monospace)', value: 'JetBrains Mono, monospace' },
];

const QUICK_PALETTES: Array<{ label: string; palette: ThemePalette }> = [
  {
    label: 'Jawa Keraton',
    palette: {
      bg: '#F7F1E5',
      surface: '#FFFDF8',
      surfaceAlt: '#EFE6D5',
      text: '#3B281B',
      muted: '#7A634E',
      border: '#D8C39E',
      accent: '#A67C37',
      accentInk: '#FFFDF8',
      coverOverlay: 'linear-gradient(to top, rgba(247,241,229,0.92) 0%, rgba(247,241,229,0.4) 50%, transparent 100%)',
      isDark: false,
    },
  },
  {
    label: 'Betawi Gading',
    palette: {
      bg: '#F6F1E8',
      surface: '#FFFDF9',
      surfaceAlt: '#ECE3D5',
      text: '#4A1A21',
      muted: '#7C5C58',
      border: '#D6C2AA',
      accent: '#6E1D28',
      accentInk: '#FFFBF5',
      coverOverlay: 'linear-gradient(to top, rgba(246,241,232,0.92) 0%, rgba(246,241,232,0.38) 50%, transparent 100%)',
      isDark: false,
    },
  },
  {
    label: 'Botani Rose',
    palette: {
      bg: '#F9F5EE',
      surface: '#FFFFFF',
      surfaceAlt: '#F1EAE0',
      text: '#3A332D',
      muted: '#7D7168',
      border: '#DED0BC',
      accent: '#A66E78',
      accentInk: '#FFFFFF',
      coverOverlay: 'linear-gradient(to top, rgba(249,245,238,0.92) 0%, rgba(249,245,238,0.4) 50%, transparent 100%)',
      isDark: false,
    },
  },
  {
    label: 'Starlight Navy',
    palette: {
      bg: '#0F1D33',
      surface: '#162742',
      surfaceAlt: '#1E3252',
      text: '#F7F2E8',
      muted: '#B2BDCF',
      border: '#C7A463',
      accent: '#D4AF6A',
      accentInk: '#0F1D33',
      coverOverlay: 'linear-gradient(to top, rgba(15,29,51,0.95) 0%, rgba(15,29,51,0.5) 50%, rgba(15,29,51,0.2) 100%)',
      isDark: true,
    },
  },
];

const STICKER_PRESETS = ['✦', '❖', '❀', '✧', '♡', '◈', '☾', '★', '❦', '❊', '❖', '❂'];
const DIVIDER_PRESETS = ['─── ✦ ───', '═══ ❖ ═══', '· · · ◈ · · ·', '—— ♡ ——', '──────────'];
const SHAPE_PRESETS: Array<{ kind: CanvasElementShape; label: string }> = [
  { kind: 'rounded', label: 'Kartu Bulat' },
  { kind: 'rect', label: 'Kotak' },
  { kind: 'circle', label: 'Lingkaran' },
  { kind: 'arch', label: 'Lengkungan' },
  { kind: 'outline', label: 'Bingkai' },
];

const FRAME_OPTIONS: Array<{
  id: 'oval-gold' | 'pavilion' | 'arch-floral' | 'arch-starlight';
  label: string;
}> = [
  { id: 'oval-gold', label: 'Oval Emas (Keraton)' },
  { id: 'pavilion', label: 'Ilustrasi Pavilion' },
  { id: 'arch-floral', label: 'Lengkungan Botani' },
  { id: 'arch-starlight', label: 'Lengkungan Bintang' },
];

const BUTTON_ROUNDED_OPTIONS: Array<{
  id: 'rounded-full' | 'rounded-md' | 'rounded-none';
  label: string;
}> = [
  { id: 'rounded-full', label: 'Pil Bulat' },
  { id: 'rounded-md', label: 'Kotak Halus' },
  { id: 'rounded-none', label: 'Tajam' },
];

function readImageFile(file: File, onLoad: (dataUrl: string) => void, onError: (msg: string) => void) {
  if (!file.type.startsWith('image/')) {
    onError('Pilih file gambar (JPG, PNG, atau WebP).');
    return;
  }
  if (file.type === 'image/svg+xml' || file.size <= 500 * 1024) {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onLoad(reader.result);
    };
    reader.onerror = () => onError('Gagal membaca file gambar.');
    reader.readAsDataURL(file);
    return;
  }

  const objectUrl = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    try {
      const maxDim = 2048;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        const reader = new FileReader();
        reader.onload = () => { if (typeof reader.result === 'string') onLoad(reader.result); };
        reader.readAsDataURL(file);
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      URL.revokeObjectURL(objectUrl);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      onLoad(dataUrl);
    } catch {
      URL.revokeObjectURL(objectUrl);
      const reader = new FileReader();
      reader.onload = () => { if (typeof reader.result === 'string') onLoad(reader.result); };
      reader.readAsDataURL(file);
    }
  };
  img.onerror = () => {
    URL.revokeObjectURL(objectUrl);
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === 'string') onLoad(reader.result); };
    reader.readAsDataURL(file);
  };
  img.src = objectUrl;
}

interface ImageFieldControlProps {
  label: string;
  helper?: string;
  value: string;
  placeholder?: string;
  onChange: (next: string) => void;
  onReset?: () => void;
  onNotify: (msg: string) => void;
}

const ImageFieldControl: React.FC<ImageFieldControlProps> = ({
  label,
  helper,
  value,
  placeholder,
  onChange,
  onReset,
  onNotify,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  return (
    <div className="space-y-1.5 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[11px] font-semibold text-[#e5e7eb] truncate">{label}</label>
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#00c4cc]/15 text-[#00c4cc] hover:bg-[#00c4cc]/25 text-[10px] font-semibold cursor-pointer"
          >
            <Upload className="w-3 h-3" /> Upload
          </button>
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="p-1 rounded-md text-[#9ba1a6] hover:text-white hover:bg-[#343840] cursor-pointer"
              title="Reset ke bawaan"
            >
              <RotateCcw className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) {
            readImageFile(
              file,
              (url) => {
                onChange(url);
                onNotify(`Gambar "${label}" diperbarui.`);
              },
              onNotify
            );
          }
          e.target.value = '';
        }}
      />

      {value && (
        <div className="relative h-16 w-full rounded-lg overflow-hidden border border-[#3a3f48] bg-[#18191b]">
          <img src={value} alt={label} referrerPolicy="no-referrer" className="w-full h-full object-contain" />
        </div>
      )}

      <input
        type="text"
        value={value.startsWith('data:') ? '' : value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={value.startsWith('data:') ? '(Gambar upload lokal aktif)' : (placeholder || 'Tempel URL gambar...')}
        className="w-full px-2.5 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-[11px] text-white placeholder:text-[#727882] focus:outline-none focus:border-[#00c4cc]"
      />
      {helper && <p className="text-[10px] text-[#8f96a0] leading-snug">{helper}</p>}
    </div>
  );
};

interface ColorFieldProps {
  label: string;
  value: string;
  onChange: (next: string) => void;
  onClear?: () => void;
}

const ColorField: React.FC<ColorFieldProps> = ({ label, value, onChange, onClear }) => {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(value) ? value : '#000000';
  return (
    <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-[#26282c] border border-[#353941]">
      <label className="text-[11px] text-[#d1d5db] truncate">{label}</label>
      <div className="flex items-center gap-1 shrink-0">
        {onClear && (
          <button
            type="button"
            onClick={onClear}
            className="p-1 text-[#8f96a0] hover:text-white cursor-pointer"
            title="Reset warna"
          >
            <RotateCcw className="w-2.5 h-2.5" />
          </button>
        )}
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-[62px] px-1.5 py-1 rounded bg-[#1c1d20] border border-[#353941] text-[10px] font-mono-data text-white uppercase focus:outline-none focus:border-[#00c4cc]"
        />
        <input
          type="color"
          value={safeHex}
          onChange={(e) => onChange(e.target.value)}
          className="w-6 h-6 rounded cursor-pointer border-0 bg-transparent p-0"
        />
      </div>
    </div>
  );
};

export const ThemeDesignerStudio: React.FC<ThemeDesignerStudioProps> = ({
  existingThemes,
  existingInvitations = [],
  onSaveTheme,
  onSaveInvitation,
  onSelectCreatedTheme,
  onSetAsHeroMockup,
}) => {
  const firstTheme = existingThemes[0];
  const makeFallbackTheme = (): ThemeTemplate => ({
    id: `theme-custom-${Date.now()}`,
    name: 'Tema Kustom Baru',
    category: 'Minimalis',
    priceBasic: 150000,
    priceExclusive: 299000,
    description: '',
    thumbnail: '',
    swatches: ['#F9F5EE', '#A66E78', '#3A332D'],
    palette: QUICK_PALETTES[2].palette,
    sampleSlug: existingInvitations[0]?.slug ?? 'dimas-nadia',
    typographyStyle: 'serif-clean',
    animationPreset: 'gold-dust',
    motionLevel: 'Dinamis',
  });

  const [selectedThemeId, setSelectedThemeId] = useState<string>(firstTheme?.id ?? '');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('page');
  const [activeSectionId, setActiveSectionId] = useState<CanvasSectionId>('cover');
  const [viewMode, setViewMode] = useState<'editor' | 'preview'>('editor');
  const [previewCoverOpen, setPreviewCoverOpen] = useState(false);
  const BASE_PHONE_W = 344;
  const BASE_PHONE_H = 650;
  const MIN_ZOOM = 40;
  const MAX_ZOOM = 200;
  const clampZoom = (z: number) => Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(z)));

  const [showGrid, setShowGrid] = useState(false);
  const [animReplayKey, setAnimReplayKey] = useState(0);
  const [previewCanvasAmbient, setPreviewCanvasAmbient] = useState(true);
  const [zoom, setZoom] = useState<number>(85);
  const stageViewportRef = useRef<HTMLDivElement | null>(null);
  const initialFitApplied = useRef(false);
  const [toastMessage, setToastMessage] = useState('');
  const [snapGuideX, setSnapGuideX] = useState(false);
  const [snapGuideY, setSnapGuideY] = useState(false);

  const [draft, setDraft] = useState<ThemeTemplate>(() =>
    firstTheme ? structuredClone(firstTheme) : makeFallbackTheme()
  );
  const [historyPast, setHistoryPast] = useState<ThemeTemplate[]>([]);
  const [historyFuture, setHistoryFuture] = useState<ThemeTemplate[]>([]);
  const dragSnapshotTaken = useRef(false);

  const [selectedElementId, setSelectedElementId] = useState<string>('');
  const [selectedBlockId, setSelectedBlockId] = useState<string>('');
  const [isDragging, setIsDragging] = useState(false);
  const blockDragRef = useRef<{
    blockId: string;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    snapshotTaken: boolean;
  } | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const imageElUploadRef = useRef<HTMLInputElement | null>(null);
  const animTabImageUploadRef = useRef<HTMLInputElement | null>(null);
  const [customImageUrlInput, setCustomImageUrlInput] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const initialMatchedInv =
    existingInvitations.find((inv) => inv.slug === (firstTheme?.sampleSlug ?? '')) ??
    existingInvitations[0] ??
    null;
  const [selectedInvSlug, setSelectedInvSlug] = useState<string>(initialMatchedInv?.slug ?? '');
  const [originalInvSlug, setOriginalInvSlug] = useState<string | undefined>(initialMatchedInv?.slug);
  const [invDraft, setInvDraft] = useState<Invitation | null>(() =>
    initialMatchedInv ? structuredClone(initialMatchedInv) : null
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage(''), 2800);
  }, []);

  // Push history helper for clean Undo/Redo
  const applyDraft = useCallback((updater: (prev: ThemeTemplate) => ThemeTemplate, recordHistory = true) => {
    setDraft((prev) => {
      const next = updater(prev);
      if (recordHistory) {
        setHistoryPast((past) => [...past.slice(-24), structuredClone(prev)]);
        setHistoryFuture([]);
      }
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setHistoryPast((past) => {
      if (past.length === 0) return past;
      const previous = past[past.length - 1];
      setDraft((curr) => {
        setHistoryFuture((f) => [structuredClone(curr), ...f.slice(0, 24)]);
        return previous;
      });
      return past.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setHistoryFuture((future) => {
      if (future.length === 0) return future;
      const next = future[0];
      setDraft((curr) => {
        setHistoryPast((p) => [...p.slice(-24), structuredClone(curr)]);
        return next;
      });
      return future.slice(1);
    });
  }, []);

  const syncInvitationBySlug = useCallback(
    (slug?: string) => {
      const matched =
        existingInvitations.find((inv) => inv.slug === slug) ??
        existingInvitations[0] ??
        null;
      setSelectedInvSlug(matched?.slug ?? '');
      setOriginalInvSlug(matched?.slug);
      setInvDraft(matched ? structuredClone(matched) : null);
    },
    [existingInvitations]
  );

  const handleSelectTheme = (themeId: string) => {
    const target = existingThemes.find((t) => t.id === themeId);
    if (!target) return;
    setSelectedThemeId(target.id);
    setDraft(structuredClone(target));
    setHistoryPast([]);
    setHistoryFuture([]);
    setSelectedElementId('');
    setSelectedBlockId('');
    setPreviewCoverOpen(false);
    syncInvitationBySlug(target.sampleSlug);
    showToast(`Tema "${target.name}" dimuat ke Studio.`);
  };

  useEffect(() => {
    if (existingThemes.length === 0) return;
    if (!existingThemes.some((t) => t.id === selectedThemeId)) {
      const next = existingThemes[0];
      setSelectedThemeId(next.id);
      setDraft(structuredClone(next));
      setHistoryPast([]);
      setHistoryFuture([]);
      syncInvitationBySlug(next.sampleSlug);
    }
  }, [existingThemes, selectedThemeId, syncInvitationBySlug]);

  const activeInvitation = useMemo(
    () =>
      existingInvitations.find((inv) => inv.slug === (selectedInvSlug || draft.sampleSlug)) ??
      existingInvitations[0] ??
      null,
    [existingInvitations, selectedInvSlug, draft.sampleSlug]
  );
  const effectiveInvitation = invDraft ?? activeInvitation;

  const defaultStationery = useMemo(
    () => getDefaultThemeStationery(draft),
    [draft.id, draft.adatRegion, draft.category]
  );
  const custom = draft.customDesign ?? {};
  const allElements: CustomCanvasElement[] = custom.canvasElements ?? [];
  const sectionElements = useMemo(
    () => allElements.filter((el) => el.sectionId === activeSectionId),
    [allElements, activeSectionId]
  );
  const selectedElement = allElements.find((el) => el.id === selectedElementId) ?? null;
  const bodyOrder = useMemo(
    () => resolveBodySectionOrder(custom.sectionOrder),
    [custom.sectionOrder]
  );
  const orderedSectionMeta = useMemo(() => {
    const map = new Map(CANVAS_SECTION_META.map((m) => [m.id, m]));
    return [
      map.get('cover')!,
      map.get('hero')!,
      ...bodyOrder.map((id) => map.get(id)!).filter(Boolean),
    ];
  }, [bodyOrder]);
  const activeMeta = CANVAS_SECTION_META.find((m) => m.id === activeSectionId) ?? CANVAS_SECTION_META[0];
  const activeSectionIdx = orderedSectionMeta.findIndex((m) => m.id === activeSectionId);
  const activeSectionOverride: SectionDesignOverride = custom.sections?.[activeSectionId] ?? {};
  const activeSectionBlocks = SECTION_BLOCKS_META[activeSectionId];
  const selectedBlockMeta = activeSectionBlocks.find((b) => b.id === selectedBlockId) ?? null;
  const selectedBlockTransform: BlockTransform = selectedBlockId
    ? (activeSectionOverride.blocks?.[selectedBlockId] ?? {})
    : {};

  const updateCustom = useCallback(
    (patch: Partial<NonNullable<ThemeTemplate['customDesign']>>, recordHistory = true) => {
      applyDraft(
        (prev) => ({
          ...prev,
          customDesign: {
            ...(prev.customDesign ?? {}),
            ...patch,
          },
        }),
        recordHistory
      );
    },
    [applyDraft]
  );

  const updateActiveSection = useCallback(
    (patch: Partial<SectionDesignOverride>, recordHistory = true) => {
      applyDraft((prev) => {
        const currSections = prev.customDesign?.sections ?? {};
        return {
          ...prev,
          customDesign: {
            ...(prev.customDesign ?? {}),
            sections: {
              ...currSections,
              [activeSectionId]: {
                ...(currSections[activeSectionId] ?? {}),
                ...patch,
              },
            },
          },
        };
      }, recordHistory);
    },
    [applyDraft, activeSectionId]
  );

  const updateBlock = useCallback(
    (blockId: string, patch: Partial<BlockTransform>, recordHistory = true) => {
      applyDraft((prev) => {
        const currSections = prev.customDesign?.sections ?? {};
        const currSec = currSections[activeSectionId] ?? {};
        const currBlocks = currSec.blocks ?? {};
        const nextBlock: BlockTransform = { ...(currBlocks[blockId] ?? {}), ...patch };
        return {
          ...prev,
          customDesign: {
            ...(prev.customDesign ?? {}),
            sections: {
              ...currSections,
              [activeSectionId]: {
                ...currSec,
                blocks: {
                  ...currBlocks,
                  [blockId]: nextBlock,
                },
              },
            },
          },
        };
      }, recordHistory);
    },
    [applyDraft, activeSectionId]
  );

  const resetBlock = (blockId: string) => {
    applyDraft((prev) => {
      const currSections = prev.customDesign?.sections ?? {};
      const currSec = currSections[activeSectionId] ?? {};
      const nextBlocks = { ...(currSec.blocks ?? {}) };
      delete nextBlocks[blockId];
      return {
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          sections: {
            ...currSections,
            [activeSectionId]: {
              ...currSec,
              blocks: nextBlocks,
            },
          },
        },
      };
    });
    showToast('Posisi blok dikembalikan ke awal.');
  };

  const resetAllSectionBlocks = () => {
    updateActiveSection({ blocks: {} });
    setSelectedBlockId('');
    showToast(`Semua posisi blok "${activeMeta.shortLabel}" direset.`);
  };

  const hideAllSectionBlocks = () => {
    const nextBlocks: Record<string, BlockTransform> = {};
    for (const b of activeSectionBlocks) {
      nextBlocks[b.id] = { ...(activeSectionOverride.blocks?.[b.id] ?? {}), hidden: true };
    }
    updateActiveSection({ blocks: nextBlocks });
    setSelectedBlockId('');
    showToast(`Isi bawaan "${activeMeta.shortLabel}" dikosongkan — bebas desain dari nol!`);
  };

  const duplicateBlockAsFreeElement = (blockId: string) => {
    const meta = activeSectionBlocks.find((b) => b.id === blockId);
    const tr = activeSectionOverride.blocks?.[blockId] ?? {};
    if (!meta) return;
    if (meta.supportsImage && (tr.imageUrl || defaultStationery.pavilionImg || effectiveInvitation?.heroPhoto)) {
      const imgUrl =
        tr.imageUrl?.trim() ||
        (blockId === 'groom'
          ? effectiveInvitation?.groom.photoUrl
          : blockId === 'bride'
            ? effectiveInvitation?.bride.photoUrl
            : defaultStationery.pavilionImg || effectiveInvitation?.heroPhoto) ||
        '';
      if (imgUrl) {
        handleAddElement('image', imgUrl, {
          width: 140,
          height: 160,
          borderRadius: tr.borderRadius ?? 16,
          borderColor: tr.borderColor ?? draft.palette.accent,
          borderWidth: tr.borderColor ? 2 : 0,
          opacity: tr.opacity ?? 1,
          rotation: tr.rotation ?? 0,
        });
        setSidebarTab('elements');
        return;
      }
    }
    const sampleText =
      tr.text?.trim() ||
      (blockId === 'coupleName'
        ? `${effectiveInvitation?.groom.nickname ?? 'Dimas'} & ${effectiveInvitation?.bride.nickname ?? 'Nadia'}`
        : blockId === 'button'
          ? custom.coverButtonLabel?.trim() || 'Buka Undangan'
          : meta.label);
    handleAddElement('text', sampleText, {
      fontSize: tr.fontSize ?? (blockId === 'coupleName' ? 28 : 14),
      fontFamily: tr.fontFamily ?? 'Cormorant Garamond, serif',
      fontWeight: tr.fontWeight ?? '600',
      italic: tr.italic ?? false,
      color: tr.color ?? (activeSectionOverride.textColor ?? draft.palette.text),
      bgColor: tr.bgColor,
      borderColor: tr.borderColor,
      borderRadius: tr.borderRadius,
      opacity: tr.opacity ?? 1,
      rotation: tr.rotation ?? 0,
      align: tr.align ?? 'center',
    });
    setSidebarTab('elements');
  };

  const moveBodySection = (secId: CanvasSectionId, dir: 'up' | 'down') => {
    const idx = bodyOrder.indexOf(secId);
    if (idx < 0) return;
    const swapIdx = dir === 'up' ? idx - 1 : idx + 1;
    if (swapIdx < 0 || swapIdx >= bodyOrder.length) return;
    const next = [...bodyOrder];
    const tmp = next[idx];
    next[idx] = next[swapIdx];
    next[swapIdx] = tmp;
    updateCustom({ sectionOrder: next });
    showToast('Urutan halaman undangan diperbarui.');
  };

  const resetActiveSection = () => {
    applyDraft((prev) => {
      const nextSections = { ...(prev.customDesign?.sections ?? {}) };
      delete nextSections[activeSectionId];
      return {
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          sections: nextSections,
        },
      };
    });
    showToast(`Gaya halaman "${activeMeta.label}" direset ke bawaan.`);
  };

  const updatePalette = (patch: Partial<ThemePalette>) => {
    applyDraft((prev) => {
      const nextPalette: ThemePalette = { ...prev.palette, ...patch };
      return {
        ...prev,
        palette: nextPalette,
        swatches: [nextPalette.bg, nextPalette.accent, nextPalette.text],
      };
    });
  };

  const updateSelectedElement = useCallback(
    (patch: Partial<CustomCanvasElement>, recordHistory = true) => {
      if (!selectedElementId) return;
      applyDraft(
        (prev) => {
          const list = prev.customDesign?.canvasElements ?? [];
          return {
            ...prev,
            customDesign: {
              ...(prev.customDesign ?? {}),
              canvasElements: list.map((el) => (el.id === selectedElementId ? { ...el, ...patch } : el)),
            },
          };
        },
        recordHistory
      );
    },
    [applyDraft, selectedElementId]
  );

  const handleDeleteElement = useCallback(
    (id: string) => {
      applyDraft((prev) => ({
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          canvasElements: (prev.customDesign?.canvasElements ?? []).filter((el) => el.id !== id),
        },
      }));
      if (selectedElementId === id) setSelectedElementId('');
      showToast('Elemen dihapus.');
    },
    [applyDraft, selectedElementId, showToast]
  );

  const handleDuplicateElement = (el: CustomCanvasElement) => {
    const clone: CustomCanvasElement = {
      ...structuredClone(el),
      id: `${el.type}-${Date.now()}`,
      x: Math.min(90, el.x + 4),
      y: Math.min(90, el.y + 4),
      locked: false,
      zIndex: (el.zIndex ?? 20) + 1,
    };
    updateCustom({ canvasElements: [...allElements, clone] });
    setSelectedElementId(clone.id);
    showToast('Elemen diduplikat.');
  };

  const moveElementLayer = (id: string, dir: 'up' | 'down') => {
    const idx = allElements.findIndex((e) => e.id === id);
    if (idx < 0) return;
    const secItems = allElements.filter((e) => e.sectionId === activeSectionId);
    const localIdx = secItems.findIndex((e) => e.id === id);
    if (localIdx < 0) return;
    const swapIdx = dir === 'up' ? localIdx + 1 : localIdx - 1;
    if (swapIdx < 0 || swapIdx >= secItems.length) return;
    const targetId = secItems[swapIdx].id;
    const next = [...allElements];
    const iA = next.findIndex((e) => e.id === id);
    const iB = next.findIndex((e) => e.id === targetId);
    const temp = next[iA];
    next[iA] = next[iB];
    next[iB] = temp;
    // Normalize zIndex inside section so order always reflects list
    let z = 21;
    const normalized = next.map((e) => (e.sectionId === activeSectionId ? { ...e, zIndex: z++ } : e));
    updateCustom({ canvasElements: normalized });
  };

  const handleAddElement = (
    type: CustomCanvasElement['type'],
    content: string,
    opts?: Partial<CustomCanvasElement>
  ) => {
    const maxZ = sectionElements.reduce((m, e) => Math.max(m, e.zIndex ?? 20), 20);
    const newEl: CustomCanvasElement = {
      id: `${type}-${Date.now()}`,
      sectionId: activeSectionId,
      type,
      content,
      x: 50,
      y: type === 'sticker' ? 22 : type === 'divider' ? 74 : type === 'shape' ? 50 : 38,
      fontSize: type === 'sticker' ? 26 : type === 'divider' ? 12 : 18,
      color:
        type === 'divider'
          ? (activeSectionOverride.accentColor ?? draft.palette.accent)
          : (activeSectionOverride.textColor ?? draft.palette.text),
      fontFamily: type === 'divider' ? 'JetBrains Mono, monospace' : 'Cormorant Garamond, serif',
      fontWeight: type === 'text' ? '600' : '400',
      align: 'center',
      opacity: 1,
      rotation: 0,
      zIndex: maxZ + 1,
      ...opts,
    };
    updateCustom({ canvasElements: [...allElements, newEl] });
    setSelectedElementId(newEl.id);
    showToast(`Elemen ditambahkan ke halaman "${activeMeta.shortLabel}".`);
  };

  const handleSwitchSection = (nextId: CanvasSectionId) => {
    setActiveSectionId(nextId);
    setSelectedElementId('');
    setSelectedBlockId('');
    if (viewMode === 'preview') {
      setPreviewCoverOpen(nextId !== 'cover');
    }
  };

  const handleBlockPointerDown = (blockId: string, e: React.PointerEvent<HTMLDivElement>) => {
    const curr = activeSectionOverride.blocks?.[blockId] ?? {};
    blockDragRef.current = {
      blockId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      startX: curr.x ?? 0,
      startY: curr.y ?? 0,
      snapshotTaken: false,
    };
    setSelectedBlockId(blockId);
    setSelectedElementId('');
    if (sidebarTab !== 'animation') {
      setSidebarTab('page');
    }
  };

  // Drag handler for both custom elements and built-in layout blocks
  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    // 1. Dragging a built-in layout block (pixel offset, zoom-adjusted)
    if (blockDragRef.current) {
      const drag = blockDragRef.current;
      const scaleFactor = zoom / 100;
      let nx = Math.round(drag.startX + (e.clientX - drag.startClientX) / scaleFactor);
      let ny = Math.round(drag.startY + (e.clientY - drag.startClientY) / scaleFactor);
      nx = Math.max(-180, Math.min(180, nx));
      ny = Math.max(-320, Math.min(320, ny));
      const nearX = Math.abs(nx) <= 6;
      if (nearX) nx = 0;
      setSnapGuideX(nearX);
      setSnapGuideY(false);

      if (!drag.snapshotTaken) {
        setHistoryPast((past) => [...past.slice(-24), structuredClone(draft)]);
        setHistoryFuture([]);
        drag.snapshotTaken = true;
      }

      updateBlock(drag.blockId, { x: nx, y: ny }, false);
      return;
    }

    // 2. Dragging a custom added canvas element (percentage position)
    if (!isDragging || !selectedElementId || !canvasRef.current) return;
    const el = allElements.find((item) => item.id === selectedElementId);
    if (!el || el.locked) return;
    const rect = canvasRef.current.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    let px = Math.max(4, Math.min(96, ((e.clientX - rect.left) / rect.width) * 100));
    let py = Math.max(4, Math.min(96, ((e.clientY - rect.top) / rect.height) * 100));
    const nearX = Math.abs(px - 50) < 2.2;
    const nearY = Math.abs(py - 50) < 2.2;
    if (nearX) px = 50;
    if (nearY) py = 50;
    setSnapGuideX(nearX);
    setSnapGuideY(nearY);

    if (!dragSnapshotTaken.current) {
      setHistoryPast((past) => [...past.slice(-24), structuredClone(draft)]);
      setHistoryFuture([]);
      dragSnapshotTaken.current = true;
    }

    updateCustom(
      {
        canvasElements: allElements.map((item) =>
          item.id === selectedElementId ? { ...item, x: Math.round(px), y: Math.round(py) } : item
        ),
      },
      false
    );
  };

  const stopDragging = () => {
    setIsDragging(false);
    blockDragRef.current = null;
    setSnapGuideX(false);
    setSnapGuideY(false);
    dragSnapshotTaken.current = false;
  };

  const computeFitZoom = useCallback(() => {
    const vp = stageViewportRef.current;
    if (!vp) return 85;
    const availW = Math.max(200, vp.clientWidth - 48);
    const availH = Math.max(240, vp.clientHeight - 48);
    const ratio = Math.min(availW / BASE_PHONE_W, availH / BASE_PHONE_H);
    return clampZoom(Math.min(100, Math.floor(ratio * 100)));
  }, []);

  const handleFitZoom = useCallback(() => {
    setZoom(computeFitZoom());
  }, [computeFitZoom]);

  // Fit artboard cleanly once when stage renders
  useEffect(() => {
    if (initialFitApplied.current) return;
    const vp = stageViewportRef.current;
    if (!vp) return;
    const raf = window.requestAnimationFrame(() => {
      if (!initialFitApplied.current) {
        initialFitApplied.current = true;
        setZoom(computeFitZoom());
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [computeFitZoom]);

  // Support Ctrl/Cmd + Scroll & trackpad pinch zoom directly on stage
  useEffect(() => {
    const vp = stageViewportRef.current;
    if (!vp) return;
    const onWheel = (e: WheelEvent) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const delta = e.deltaY < 0 ? 8 : -8;
      setZoom((prev) => clampZoom(prev + delta));
    };
    vp.addEventListener('wheel', onWheel, { passive: false });
    return () => vp.removeEventListener('wheel', onWheel);
  }, []);

  // Keyboard shortcuts: Ctrl+Z / Ctrl+Shift+Z / Ctrl +/-/0 / Delete / Escape / Arrow nudge (elements & built-in blocks)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const isInput =
        target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.tagName === 'SELECT');
      if (isInput) return;

      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
        return;
      }

      if ((e.metaKey || e.ctrlKey) && (e.key === '=' || e.key === '+')) {
        e.preventDefault();
        setZoom((z) => clampZoom(z + 10));
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === '-') {
        e.preventDefault();
        setZoom((z) => clampZoom(z - 10));
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key === '0') {
        e.preventDefault();
        setZoom(100);
        return;
      }

      if (e.key === 'Escape') {
        setSelectedElementId('');
        setSelectedBlockId('');
        return;
      }

      // Edit / delete / nudge selected built-in layout block
      if (selectedBlockId && !selectedElement) {
        if (e.key === 'Delete' || e.key === 'Backspace') {
          e.preventDefault();
          const label = activeSectionBlocks.find((b) => b.id === selectedBlockId)?.label ?? selectedBlockId;
          updateBlock(selectedBlockId, { hidden: true });
          setSelectedBlockId('');
          showToast(`"${label}" dihapus dari halaman (bisa dipulihkan kapan saja).`);
          return;
        }
        const curr = activeSectionOverride.blocks?.[selectedBlockId] ?? {};
        const step = e.shiftKey ? 10 : 2;
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          updateBlock(selectedBlockId, { x: Math.max(-180, (curr.x ?? 0) - step) });
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          updateBlock(selectedBlockId, { x: Math.min(180, (curr.x ?? 0) + step) });
        } else if (e.key === 'ArrowUp') {
          e.preventDefault();
          updateBlock(selectedBlockId, { y: Math.max(-320, (curr.y ?? 0) - step) });
        } else if (e.key === 'ArrowDown') {
          e.preventDefault();
          updateBlock(selectedBlockId, { y: Math.min(320, (curr.y ?? 0) + step) });
        }
        return;
      }

      if (!selectedElement || selectedElement.locked) return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        handleDeleteElement(selectedElement.id);
        return;
      }

      const step = e.shiftKey ? 5 : 1;
      if (e.key === 'ArrowLeft') {
        e.preventDefault();
        updateSelectedElement({ x: Math.max(4, selectedElement.x - step) });
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        updateSelectedElement({ x: Math.min(96, selectedElement.x + step) });
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        updateSelectedElement({ y: Math.max(4, selectedElement.y - step) });
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        updateSelectedElement({ y: Math.min(96, selectedElement.y + step) });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    handleUndo,
    handleRedo,
    handleDeleteElement,
    selectedElement,
    updateSelectedElement,
    selectedBlockId,
    activeSectionBlocks,
    activeSectionOverride.blocks,
    updateBlock,
    showToast,
  ]);

  const handleSave = () => {
    if (!draft.name.trim()) {
      showToast('Nama tema wajib diisi.');
      return;
    }
    const cleanSlug = invDraft?.slug.trim() || '';
    const cleanInv =
      invDraft && cleanSlug
        ? { ...invDraft, slug: cleanSlug, updatedAt: new Date().toISOString() }
        : null;
    const cleanTheme: ThemeTemplate = {
      ...draft,
      name: draft.name.trim(),
      sampleSlug: cleanInv?.slug || draft.sampleSlug,
      priceBasic: Math.max(0, Number(draft.priceBasic) || 0),
      priceExclusive: Math.max(0, Number(draft.priceExclusive) || 0),
      swatches: [draft.palette.bg, draft.palette.accent, draft.palette.text],
    };
    onSaveTheme(cleanTheme);
    if (cleanInv) {
      onSaveInvitation?.(cleanInv, originalInvSlug);
      setSelectedInvSlug(cleanInv.slug);
      setOriginalInvSlug(cleanInv.slug);
      setInvDraft(cleanInv);
      setDraft(cleanTheme);
    }
    showToast(
      cleanInv
        ? `Tema "${cleanTheme.name}" & undangan /${cleanInv.slug} tersimpan!`
        : `Seluruh desain tema "${cleanTheme.name}" tersimpan!`
    );
  };

  const handlePublishToHero = () => {
    if (!draft.name.trim()) {
      showToast('Nama tema wajib diisi.');
      return;
    }
    const cleanSlug = invDraft?.slug.trim() || '';
    const cleanInv =
      invDraft && cleanSlug
        ? { ...invDraft, slug: cleanSlug, updatedAt: new Date().toISOString() }
        : null;
    const cleanTheme: ThemeTemplate = {
      ...draft,
      name: draft.name.trim(),
      sampleSlug: cleanInv?.slug || draft.sampleSlug,
      priceBasic: Math.max(0, Number(draft.priceBasic) || 0),
      priceExclusive: Math.max(0, Number(draft.priceExclusive) || 0),
      swatches: [draft.palette.bg, draft.palette.accent, draft.palette.text],
      updatedAt: new Date().toISOString(),
    };
    if (cleanInv) {
      onSaveInvitation?.(cleanInv, originalInvSlug);
      setSelectedInvSlug(cleanInv.slug);
      setOriginalInvSlug(cleanInv.slug);
      setInvDraft(cleanInv);
    }
    setDraft(cleanTheme);
    onSetAsHeroMockup?.(cleanTheme);
    showToast(`Desain "${cleanTheme.name}" langsung ditampilkan di Hero utama!`);
  };

  const handleCreateFromScratch = (newTheme: ThemeTemplate, newInvitation: Invitation) => {
    onSaveTheme(newTheme);
    onSaveInvitation?.(newInvitation);
    setSelectedThemeId(newTheme.id);
    setDraft(structuredClone(newTheme));
    setHistoryPast([]);
    setHistoryFuture([]);
    setSelectedElementId('');
    setSelectedInvSlug(newInvitation.slug);
    setOriginalInvSlug(newInvitation.slug);
    setInvDraft(structuredClone(newInvitation));
    setActiveSectionId('cover');
    setSidebarTab('elements');
    setViewMode('editor');
    setPreviewCoverOpen(false);
    setShowCreateModal(false);
    onSelectCreatedTheme?.(newTheme.name);
    showToast(
      `Undangan "${newInvitation.groom.nickname} & ${newInvitation.bride.nickname}" dibuat dari nol!`
    );
  };

  const handleDuplicateAsNew = () => {
    const newId = `theme-custom-${Date.now()}`;
    const newName = `${draft.name.trim() || 'Tema Baru'} (Salinan)`;
    const cloned: ThemeTemplate = {
      ...structuredClone(draft),
      id: newId,
      name: newName,
    };
    onSaveTheme(cloned);
    setSelectedThemeId(newId);
    setDraft(cloned);
    setHistoryPast([]);
    setHistoryFuture([]);
    onSelectCreatedTheme?.(newName);
    showToast(`Tema baru "${newName}" dibuat!`);
  };

  const liveFrameStyle = custom.portraitFrameStyle || defaultStationery.portraitFrameStyle;
  const liveBtnRounded = custom.coverButtonRounded || defaultStationery.coverButtonRounded;
  const liveRsvpIvory =
    typeof custom.rsvpIvoryCard === 'boolean'
      ? custom.rsvpIvoryCard
      : Boolean(defaultStationery.rsvpIvoryCard);

  return (
    <div className="h-[calc(100vh-132px)] min-h-[720px] rounded-2xl overflow-hidden bg-[#18191b] text-white flex flex-col border border-[#2d2f34] shadow-xl select-none">
      {/* Top Studio Header Bar */}
      <header className="min-h-14 bg-[#0e1318] border-b border-[#2d2f34] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2.5 shrink-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="inline-flex items-center gap-2 shrink-0">
            <span className="w-7 h-7 rounded-lg bg-[#00c4cc] text-[#0e1318] flex items-center justify-center font-bold">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold tracking-wide text-white hidden sm:inline">
              Canva Studio
            </span>
          </div>

          <select
            value={selectedThemeId}
            onChange={(e) => handleSelectTheme(e.target.value)}
            className="max-w-[180px] sm:max-w-[230px] px-2.5 py-1.5 rounded-lg bg-[#1e2228] border border-[#353b44] text-xs font-medium text-white focus:outline-none focus:border-[#00c4cc] cursor-pointer"
            aria-label="Pilih tema untuk diedit"
          >
            {existingThemes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.category})
              </option>
            ))}
          </select>

          <div className="hidden md:flex items-center gap-1 pl-1 border-l border-[#2d323a]">
            <button
              type="button"
              onClick={handleUndo}
              disabled={historyPast.length === 0}
              className="p-1.5 rounded-lg text-[#c7cdd6] hover:bg-[#252a32] hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={historyFuture.length === 0}
              className="p-1.5 rounded-lg text-[#c7cdd6] hover:bg-[#252a32] hover:text-white disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
              title="Redo (Ctrl+Shift+Z)"
            >
              <Redo2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <div className="inline-flex p-0.5 rounded-lg bg-[#1e2228] border border-[#353b44]">
            <button
              type="button"
              onClick={() => setViewMode('editor')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'editor' ? 'bg-[#00c4cc] text-[#0e1318]' : 'text-[#b6bcc4] hover:text-white'
              }`}
            >
              <Layout className="w-3.5 h-3.5" /> Kanvas
            </button>
            <button
              type="button"
              onClick={() => {
                setViewMode('preview');
                setPreviewCoverOpen(activeSectionId !== 'cover');
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                viewMode === 'preview' ? 'bg-[#00c4cc] text-[#0e1318]' : 'text-[#b6bcc4] hover:text-white'
              }`}
            >
              <Eye className="w-3.5 h-3.5" /> Preview Penuh
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#1d3b3e] hover:bg-[#254d51] border border-[#00c4cc]/60 text-xs font-bold text-[#6df0f6] cursor-pointer whitespace-nowrap"
            title="Buat undangan digital baru dari nol"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Buat dari Nol</span>
          </button>

          <button
            type="button"
            onClick={handleDuplicateAsNew}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#252a32] hover:bg-[#313844] border border-[#3a414c] text-xs font-medium text-white cursor-pointer whitespace-nowrap"
            title="Duplikat menjadi tema baru"
          >
            <Copy className="w-3.5 h-3.5" />
            <span className="hidden lg:inline">Duplikat</span>
          </button>

          {onSetAsHeroMockup && (
            <button
              type="button"
              onClick={handlePublishToHero}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#252a32] hover:bg-[#313844] border border-[#00c4cc]/45 text-xs font-medium text-[#6df0f6] cursor-pointer whitespace-nowrap"
              title="Simpan & tampilkan desain ini sebagai Mockup Utama Hero beranda"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">Jadikan Hero</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#00c4cc] hover:bg-[#00d6df] text-[#0e1318] text-xs font-bold cursor-pointer whitespace-nowrap shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            Simpan
          </button>
        </div>
      </header>

      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#0e1318] border border-[#00c4cc] text-white text-xs font-medium shadow-2xl flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-[#00c4cc]" />
          {toastMessage}
        </div>
      )}

      {/* Workspace Body */}
      <div className="flex-1 flex flex-col lg:flex-row overflow-hidden min-h-0">
        {/* Left Icon Rail */}
        <aside className="flex lg:flex-col items-center lg:py-2.5 px-2 lg:px-0 gap-1 bg-[#141517] border-b lg:border-b-0 lg:border-r border-[#2d2f34] overflow-x-auto lg:w-[68px] shrink-0">
          {(
            [
              { id: 'page', label: 'Halaman', icon: FileEdit },
              { id: 'data', label: 'Data', icon: Users },
              { id: 'elements', label: 'Elemen', icon: Type },
              { id: 'layers', label: 'Layer', icon: Layers },
              { id: 'palette', label: 'Warna', icon: Palette },
              { id: 'media', label: 'Media', icon: ImageIcon },
              { id: 'layout', label: 'Desain', icon: Square },
              { id: 'animation', label: 'Animasi', icon: Zap },
              { id: 'info', label: 'Tema', icon: Layout },
            ] as Array<{ id: SidebarTab; label: string; icon: React.ComponentType<{ className?: string }> }>
          ).map((item) => {
            const Icon = item.icon;
            const active = sidebarTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSidebarTab(item.id)}
                className={`min-w-[54px] py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? 'bg-[#2a2e35] text-[#00c4cc]' : 'text-[#9ba1a6] hover:bg-[#202328] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[9.5px] font-medium whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}
        </aside>

        {/* Left Properties Drawer */}
        <div className="w-full lg:w-[320px] bg-[#1e2024] border-b lg:border-b-0 lg:border-r border-[#2d2f34] overflow-y-auto p-3.5 space-y-3.5 shrink-0 max-h-[320px] lg:max-h-none">
          {/* TAB DATA: EDIT ISI UNDANGAN LENGKAP */}
          {sidebarTab === 'data' && (
            <CanvasInvitationDataTab
              invitations={existingInvitations}
              draft={invDraft}
              onSelectInvitation={(slug) => {
                syncInvitationBySlug(slug);
                applyDraft((prev) => ({ ...prev, sampleSlug: slug }), false);
              }}
              onChange={(nextInv) => setInvDraft(nextInv)}
              onNotify={showToast}
            />
          )}

          {/* TAB 1: HALAMAN AKTIF (EDIT SETIAP SECTION!) */}
          {sidebarTab === 'page' && (
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wider text-[#00c4cc]">
                    {activeMeta.label}
                  </h3>
                  <p className="text-[10px] text-[#8f96a0] mt-0.5 leading-snug">
                    {activeMeta.description}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={resetActiveSection}
                  className="p-1.5 rounded-lg bg-[#26282c] hover:bg-[#32363e] text-[#b6bcc4] hover:text-white cursor-pointer shrink-0"
                  title="Reset halaman ini"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              {activeMeta.canHide && (
                <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#26282c] border border-[#353941] cursor-pointer">
                  <span className="text-[11px] font-medium text-[#e5e7eb]">
                    Tampilkan Halaman Ini
                  </span>
                  <input
                    type="checkbox"
                    checked={!activeSectionOverride.hidden}
                    onChange={(e) => updateActiveSection({ hidden: !e.target.checked })}
                    className="w-4 h-4 accent-[#00c4cc]"
                  />
                </label>
              )}

              {/* Page-level Background Image & Theme Ornament toggles */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    updateActiveSection({ hideBgImage: !activeSectionOverride.hideBgImage })
                  }
                  className={`px-2.5 py-2 rounded-lg border text-[10.5px] font-medium cursor-pointer transition-colors ${
                    activeSectionOverride.hideBgImage
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                      : 'bg-[#26282c] hover:bg-[#31353d] border-[#353941] text-[#e5e7eb]'
                  }`}
                >
                  {activeSectionOverride.hideBgImage ? 'Pulihkan Latar' : 'Hapus Gambar Latar'}
                </button>
                <button
                  type="button"
                  onClick={() =>
                    updateActiveSection({ hideOrnaments: !activeSectionOverride.hideOrnaments })
                  }
                  className={`px-2.5 py-2 rounded-lg border text-[10.5px] font-medium cursor-pointer transition-colors ${
                    activeSectionOverride.hideOrnaments
                      ? 'bg-rose-500/15 border-rose-500/40 text-rose-200'
                      : 'bg-[#26282c] hover:bg-[#31353d] border-[#353941] text-[#e5e7eb]'
                  }`}
                >
                  {activeSectionOverride.hideOrnaments ? 'Pulihkan Ornamen' : 'Hapus Ornamen Tema'}
                </button>
              </div>

              {/* Quick actions: Blank page from scratch OR reset all block positions */}
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={hideAllSectionBlocks}
                  className="px-2.5 py-2 rounded-lg bg-[#26282c] hover:bg-[#31353d] border border-[#353941] text-[10.5px] font-medium text-[#e5e7eb] cursor-pointer"
                  title="Hapus semua blok bawaan halaman ini untuk membuat desain dari nol"
                >
                  Hapus Semua Elemen
                </button>
                <button
                  type="button"
                  onClick={resetAllSectionBlocks}
                  className="px-2.5 py-2 rounded-lg bg-[#26282c] hover:bg-[#31353d] border border-[#353941] text-[10.5px] font-medium text-[#00c4cc] cursor-pointer"
                  title="Kembalikan semua posisi & visibilitas blok bawaan ke awal"
                >
                  Reset Tata Letak
                </button>
              </div>

              {/* Deleted built-in blocks restore bar */}
              {activeSectionBlocks.some((b) => activeSectionOverride.blocks?.[b.id]?.hidden) && (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/35 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-semibold text-amber-200">
                      Elemen Terhapus (Klik untuk Pulihkan)
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        const nextBlocks = { ...(activeSectionOverride.blocks ?? {}) };
                        for (const b of activeSectionBlocks) {
                          if (nextBlocks[b.id]?.hidden) {
                            nextBlocks[b.id] = { ...nextBlocks[b.id], hidden: false };
                          }
                        }
                        updateActiveSection({ blocks: nextBlocks });
                        showToast('Semua elemen terhapus dipulihkan.');
                      }}
                      className="text-[9.5px] font-semibold text-[#00c4cc] hover:underline cursor-pointer"
                    >
                      Pulihkan Semua
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {activeSectionBlocks
                      .filter((b) => activeSectionOverride.blocks?.[b.id]?.hidden)
                      .map((b) => (
                        <button
                          key={b.id}
                          type="button"
                          onClick={() => updateBlock(b.id, { hidden: false })}
                          className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#1e2024] border border-amber-500/40 text-[10px] text-amber-100 hover:border-[#00c4cc] hover:text-[#6df0f6] cursor-pointer"
                        >
                          <Plus className="w-2.5 h-2.5" /> {b.label}
                        </button>
                      ))}
                  </div>
                </div>
              )}

              {/* Built-in Block Inspector (full editing when clicking ANY existing theme element!) */}
              {selectedBlockMeta && (
                <div className="space-y-3 p-3 rounded-xl bg-[#0f2b2e] border border-[#00c4cc]/70 shadow-lg">
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[9.5px] font-mono-data uppercase tracking-wider text-[#6df0f6]">
                        Edit Elemen Tema Aktif
                      </p>
                      <p className="text-xs font-bold text-white truncate">{selectedBlockMeta.label}</p>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => updateBlock(selectedBlockId, { x: 0 })}
                        className="px-2 py-1 rounded bg-[#1d3b3e] hover:bg-[#275155] text-[10px] text-[#6df0f6] cursor-pointer"
                        title="Tengahkan horizontal (X=0)"
                      >
                        Tengah
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateBlockAsFreeElement(selectedBlockId)}
                        className="p-1 rounded bg-[#1d3b3e] hover:bg-[#275155] text-[#6df0f6] cursor-pointer"
                        title="Duplikat sebagai elemen bebas di kanvas"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => resetBlock(selectedBlockId)}
                        className="p-1 rounded bg-[#1d3b3e] hover:bg-[#275155] text-white cursor-pointer"
                        title="Reset semua perubahan blok ini"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          const label = selectedBlockMeta.label;
                          updateBlock(selectedBlockId, { hidden: true });
                          setSelectedBlockId('');
                          showToast(`"${label}" dihapus dari halaman.`);
                        }}
                        className="p-1 rounded bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 cursor-pointer"
                        title="Hapus elemen ini dari halaman (Delete)"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* 1. Direct Content Editing (Text / Subtext / Extra Fields / Button Label) */}
                  {selectedBlockMeta.supportsText && (
                    <div className="space-y-2 p-2 rounded-lg bg-[#132024] border border-[#23484d]">
                      {selectedBlockMeta.textLabel && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <label className="text-[10px] font-semibold text-[#9adfe3]">
                              {selectedBlockMeta.textLabel}
                            </label>
                            {selectedBlockTransform.text !== undefined && (
                              <button
                                type="button"
                                onClick={() => updateBlock(selectedBlockId, { text: undefined })}
                                className="text-[9.5px] text-[#6df0f6] hover:underline cursor-pointer"
                              >
                                Reset teks
                              </button>
                            )}
                          </div>
                          {selectedBlockId === 'text' || selectedBlockId === 'note' ? (
                            <textarea
                              rows={3}
                              value={selectedBlockTransform.text ?? ''}
                              onChange={(e) =>
                                updateBlock(selectedBlockId, {
                                  text: e.target.value.length > 0 ? e.target.value : undefined,
                                })
                              }
                              placeholder="Ketik teks baru untuk mengganti bawaan tema..."
                              className="w-full px-2.5 py-1.5 rounded-md bg-[#182226] border border-[#2c5459] text-xs text-white placeholder:text-[#6f868b] focus:outline-none focus:border-[#00c4cc] resize-none"
                            />
                          ) : (
                            <input
                              type="text"
                              value={selectedBlockTransform.text ?? ''}
                              onChange={(e) =>
                                updateBlock(selectedBlockId, {
                                  text: e.target.value.length > 0 ? e.target.value : undefined,
                                })
                              }
                              placeholder="Ketik teks pengganti bawaan tema..."
                              className="w-full px-2.5 py-1.5 rounded-md bg-[#182226] border border-[#2c5459] text-xs text-white placeholder:text-[#6f868b] focus:outline-none focus:border-[#00c4cc]"
                            />
                          )}
                        </div>
                      )}

                      {selectedBlockMeta.subtextLabel && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <label className="text-[10px] font-semibold text-[#9adfe3]">
                              {selectedBlockMeta.subtextLabel}
                            </label>
                            {selectedBlockTransform.subtext !== undefined && (
                              <button
                                type="button"
                                onClick={() => updateBlock(selectedBlockId, { subtext: undefined })}
                                className="text-[9.5px] text-[#6df0f6] hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                          {selectedBlockId === 'story' ? (
                            <textarea
                              rows={2}
                              value={selectedBlockTransform.subtext ?? ''}
                              onChange={(e) =>
                                updateBlock(selectedBlockId, {
                                  subtext: e.target.value.length > 0 ? e.target.value : undefined,
                                })
                              }
                              placeholder="Kosongkan untuk mengikuti bawaan tema..."
                              className="w-full px-2.5 py-1.5 rounded-md bg-[#182226] border border-[#2c5459] text-xs text-white placeholder:text-[#6f868b] focus:outline-none focus:border-[#00c4cc] resize-none"
                            />
                          ) : (
                            <input
                              type="text"
                              value={selectedBlockTransform.subtext ?? ''}
                              onChange={(e) =>
                                updateBlock(selectedBlockId, {
                                  subtext: e.target.value.length > 0 ? e.target.value : undefined,
                                })
                              }
                              placeholder="Kosongkan untuk mengikuti bawaan tema..."
                              className="w-full px-2.5 py-1.5 rounded-md bg-[#182226] border border-[#2c5459] text-xs text-white placeholder:text-[#6f868b] focus:outline-none focus:border-[#00c4cc]"
                            />
                          )}
                        </div>
                      )}

                      {selectedBlockMeta.extraTextLabel && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <label className="text-[10px] font-semibold text-[#9adfe3]">
                              {selectedBlockMeta.extraTextLabel}
                            </label>
                            {selectedBlockTransform.extraText !== undefined && (
                              <button
                                type="button"
                                onClick={() => updateBlock(selectedBlockId, { extraText: undefined })}
                                className="text-[9.5px] text-[#6df0f6] hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            value={selectedBlockTransform.extraText ?? ''}
                            onChange={(e) =>
                              updateBlock(selectedBlockId, {
                                extraText: e.target.value.length > 0 ? e.target.value : undefined,
                              })
                            }
                            placeholder="Kosongkan untuk mengikuti bawaan..."
                            className="w-full px-2.5 py-1.5 rounded-md bg-[#182226] border border-[#2c5459] text-xs text-white placeholder:text-[#6f868b] focus:outline-none focus:border-[#00c4cc]"
                          />
                        </div>
                      )}

                      {selectedBlockMeta.extraText2Label && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <label className="text-[10px] font-semibold text-[#9adfe3]">
                              {selectedBlockMeta.extraText2Label}
                            </label>
                            {selectedBlockTransform.extraText2 !== undefined && (
                              <button
                                type="button"
                                onClick={() => updateBlock(selectedBlockId, { extraText2: undefined })}
                                className="text-[9.5px] text-[#6df0f6] hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            value={selectedBlockTransform.extraText2 ?? ''}
                            onChange={(e) =>
                              updateBlock(selectedBlockId, {
                                extraText2: e.target.value.length > 0 ? e.target.value : undefined,
                              })
                            }
                            placeholder="Kosongkan untuk mengikuti bawaan..."
                            className="w-full px-2.5 py-1.5 rounded-md bg-[#182226] border border-[#2c5459] text-xs text-white placeholder:text-[#6f868b] focus:outline-none focus:border-[#00c4cc]"
                          />
                        </div>
                      )}

                      {selectedBlockMeta.buttonTextLabel && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-1">
                            <label className="text-[10px] font-semibold text-[#9adfe3]">
                              {selectedBlockMeta.buttonTextLabel}
                            </label>
                            {selectedBlockTransform.buttonText !== undefined && (
                              <button
                                type="button"
                                onClick={() => updateBlock(selectedBlockId, { buttonText: undefined })}
                                className="text-[9.5px] text-[#6df0f6] hover:underline cursor-pointer"
                              >
                                Reset
                              </button>
                            )}
                          </div>
                          <input
                            type="text"
                            value={selectedBlockTransform.buttonText ?? ''}
                            onChange={(e) =>
                              updateBlock(selectedBlockId, {
                                buttonText: e.target.value.length > 0 ? e.target.value : undefined,
                              })
                            }
                            placeholder="Ketik teks tombol baru..."
                            className="w-full px-2.5 py-1.5 rounded-md bg-[#182226] border border-[#2c5459] text-xs text-white placeholder:text-[#6f868b] focus:outline-none focus:border-[#00c4cc]"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* Gallery Multi-Photo Editor (add / replace / delete individual photos!) */}
                  {selectedBlockMeta.supportsGalleryPhotos && (() => {
                    const currentPhotos =
                      selectedBlockTransform.images !== undefined
                        ? selectedBlockTransform.images
                        : (effectiveInvitation?.galleryPhotos ?? []);
                    return (
                      <div className="space-y-2 p-2 rounded-lg bg-[#132024] border border-[#23484d]">
                        <div className="flex items-center justify-between">
                          <p className="text-[10px] font-semibold text-[#9adfe3]">
                            Foto Galeri ({currentPhotos.length})
                          </p>
                          {selectedBlockTransform.images !== undefined && (
                            <button
                              type="button"
                              onClick={() => updateBlock(selectedBlockId, { images: undefined })}
                              className="text-[9.5px] text-[#6df0f6] hover:underline cursor-pointer"
                            >
                              Reset galeri
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-1.5">
                          {currentPhotos.map((url, idx) => (
                            <div
                              key={`${idx}-${url.slice(0, 18)}`}
                              className="relative group rounded-lg overflow-hidden border border-[#2c5459] bg-[#182226] aspect-[3/4]"
                            >
                              <img src={url} alt={`Galeri ${idx + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                              <div className="absolute inset-x-0 bottom-0 p-1 bg-black/75 flex items-center justify-between gap-1">
                                <label className="text-[9px] text-[#6df0f6] font-semibold cursor-pointer px-1">
                                  Ganti
                                  <input
                                    type="file"
                                    accept="image/*"
                                    className="hidden"
                                    onChange={(e) => {
                                      const f = e.target.files?.[0];
                                      if (f) {
                                        readImageFile(
                                          f,
                                          (newUrl) => {
                                            const next = [...currentPhotos];
                                            next[idx] = newUrl;
                                            updateBlock(selectedBlockId, { images: next });
                                            showToast(`Foto galeri #${idx + 1} diperbarui.`);
                                          },
                                          showToast
                                        );
                                      }
                                      e.target.value = '';
                                    }}
                                  />
                                </label>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const next = currentPhotos.filter((_, i) => i !== idx);
                                    updateBlock(selectedBlockId, { images: next });
                                    showToast(`Foto galeri #${idx + 1} dihapus.`);
                                  }}
                                  className="p-0.5 text-rose-300 hover:text-rose-100 cursor-pointer"
                                  title="Hapus foto ini"
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>
                        <label className="flex items-center justify-center gap-1.5 w-full py-1.5 rounded-md bg-[#00c4cc]/15 hover:bg-[#00c4cc]/25 text-[#6df0f6] text-[10.5px] font-semibold cursor-pointer border border-[#00c4cc]/40">
                          <Upload className="w-3 h-3" /> Tambah Foto Galeri
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={(e) => {
                              const f = e.target.files?.[0];
                              if (f) {
                                readImageFile(
                                  f,
                                  (newUrl) => {
                                    updateBlock(selectedBlockId, { images: [...currentPhotos, newUrl] });
                                    showToast('Foto baru ditambahkan ke galeri.');
                                  },
                                  showToast
                                );
                              }
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>
                    );
                  })()}

                  {/* Icon / Decorative Ornament Toggle inside Block */}
                  {selectedBlockMeta.supportsToggleIcon && (
                    <label className="flex items-center justify-between p-2 rounded-lg bg-[#132024] border border-[#23484d] cursor-pointer">
                      <span className="text-[10.5px] text-[#c7cdd6]">
                        {selectedBlockMeta.iconToggleLabel || 'Sembunyikan Ikon / Hiasan'}
                      </span>
                      <input
                        type="checkbox"
                        checked={Boolean(selectedBlockTransform.hideIcon)}
                        onChange={(e) => updateBlock(selectedBlockId, { hideIcon: e.target.checked })}
                        className="w-3.5 h-3.5 accent-[#00c4cc]"
                      />
                    </label>
                  )}

                  {/* 2. Image & Frame Editing for portrait/pavilion/couple photo blocks */}
                  {selectedBlockMeta.supportsImage && (
                    <div className="space-y-2">
                      <ImageFieldControl
                        label={`Gambar / Foto (${selectedBlockMeta.label})`}
                        helper="Upload gambar baru atau tempel URL khusus untuk elemen ini."
                        value={selectedBlockTransform.imageUrl ?? ''}
                        onChange={(url) => updateBlock(selectedBlockId, { imageUrl: url })}
                        onReset={() => updateBlock(selectedBlockId, { imageUrl: undefined })}
                        onNotify={showToast}
                      />
                      {selectedBlockId === 'portrait' && (
                        <div className="space-y-1 p-2 rounded-lg bg-[#132024] border border-[#23484d]">
                          <p className="text-[10px] font-semibold text-[#9adfe3]">Bentuk Bingkai Foto</p>
                          <div className="grid grid-cols-2 gap-1">
                            {FRAME_OPTIONS.map((opt) => (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => updateCustom({ portraitFrameStyle: opt.id })}
                                className={`px-2 py-1.5 rounded text-[10px] text-left truncate border cursor-pointer ${
                                  liveFrameStyle === opt.id
                                    ? 'bg-[#00c4cc]/20 text-[#6df0f6] border-[#00c4cc]'
                                    : 'bg-[#182226] text-[#c7cdd6] border-[#28484d]'
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {/* 3. Typography & Text Color */}
                  <div className="space-y-2 p-2 rounded-lg bg-[#132024] border border-[#23484d]">
                    <div className="flex items-center justify-between">
                      <p className="text-[10px] font-semibold text-[#9adfe3]">Gaya Teks &amp; Warna</p>
                      {(selectedBlockTransform.fontFamily ||
                        selectedBlockTransform.fontSize ||
                        selectedBlockTransform.fontWeight ||
                        selectedBlockTransform.italic ||
                        selectedBlockTransform.color) && (
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(selectedBlockId, {
                              fontFamily: undefined,
                              fontSize: undefined,
                              fontWeight: undefined,
                              italic: undefined,
                              letterSpacing: undefined,
                              color: undefined,
                            })
                          }
                          className="text-[9.5px] text-[#6df0f6] hover:underline cursor-pointer"
                        >
                          Reset gaya
                        </button>
                      )}
                    </div>

                    <select
                      value={selectedBlockTransform.fontFamily ?? ''}
                      onChange={(e) =>
                        updateBlock(selectedBlockId, {
                          fontFamily: e.target.value || undefined,
                        })
                      }
                      className="w-full px-2 py-1.5 rounded-md bg-[#182226] border border-[#2c5459] text-[11px] text-white"
                    >
                      <option value="">Font Bawaan Tema</option>
                      {FONT_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>

                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        min={9}
                        max={64}
                        value={selectedBlockTransform.fontSize ?? ''}
                        placeholder="Auto"
                        onChange={(e) =>
                          updateBlock(selectedBlockId, {
                            fontSize: e.target.value ? Number(e.target.value) : undefined,
                          })
                        }
                        className="w-16 px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-xs text-white placeholder:text-[#6f868b]"
                        title="Ukuran huruf (px)"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateBlock(selectedBlockId, {
                            fontWeight: selectedBlockTransform.fontWeight === '700' ? '400' : '700',
                          })
                        }
                        className={`p-1.5 rounded cursor-pointer ${
                          selectedBlockTransform.fontWeight === '700'
                            ? 'bg-[#00c4cc] text-[#0e1318]'
                            : 'bg-[#182226] text-white border border-[#2c5459]'
                        }`}
                        title="Tebal (Bold)"
                      >
                        <Bold className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateBlock(selectedBlockId, { italic: !selectedBlockTransform.italic })
                        }
                        className={`p-1.5 rounded cursor-pointer ${
                          selectedBlockTransform.italic
                            ? 'bg-[#00c4cc] text-[#0e1318]'
                            : 'bg-[#182226] text-white border border-[#2c5459]'
                        }`}
                        title="Miring (Italic)"
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>

                      <div className="inline-flex rounded overflow-hidden border border-[#2c5459] ml-auto">
                        {(['left', 'center', 'right'] as const).map((al) => {
                          const Icon = al === 'left' ? AlignLeft : al === 'right' ? AlignRight : AlignCenter;
                          const active = (selectedBlockTransform.align ?? 'center') === al;
                          return (
                            <button
                              key={al}
                              type="button"
                              onClick={() => updateBlock(selectedBlockId, { align: al })}
                              className={`p-1.5 cursor-pointer ${
                                active ? 'bg-[#00c4cc] text-[#0e1318]' : 'bg-[#182226] text-[#c7cdd6] hover:text-white'
                              }`}
                              title={`Rata ${al}`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <ColorField
                      label="Warna Teks Blok"
                      value={selectedBlockTransform.color ?? (activeSectionOverride.textColor ?? draft.palette.text)}
                      onChange={(v) => updateBlock(selectedBlockId, { color: v })}
                      onClear={() => updateBlock(selectedBlockId, { color: undefined })}
                    />
                  </div>

                  {/* 4. Card / Button Surface & Radius */}
                  {selectedBlockMeta.supportsSurface && (
                    <div className="space-y-1.5 p-2 rounded-lg bg-[#132024] border border-[#23484d]">
                      <p className="text-[10px] font-semibold text-[#9adfe3]">Latar, Border &amp; Sudut</p>
                      <ColorField
                        label="Warna Latar / Tombol"
                        value={
                          selectedBlockTransform.bgColor ??
                          (selectedBlockMeta.kind === 'button'
                            ? (activeSectionOverride.accentColor ?? draft.palette.accent)
                            : (activeSectionOverride.cardBg ?? draft.palette.surface))
                        }
                        onChange={(v) => updateBlock(selectedBlockId, { bgColor: v })}
                        onClear={() => updateBlock(selectedBlockId, { bgColor: undefined })}
                      />
                      <ColorField
                        label="Warna Garis / Border"
                        value={
                          selectedBlockTransform.borderColor ??
                          (activeSectionOverride.cardBorderColor ?? draft.palette.border)
                        }
                        onChange={(v) => updateBlock(selectedBlockId, { borderColor: v })}
                        onClear={() => updateBlock(selectedBlockId, { borderColor: undefined })}
                      />
                      <label className="block space-y-1 text-[10px] text-[#c7cdd6] pt-1">
                        <div className="flex items-center justify-between">
                          <span>Kelengkungan Sudut ({selectedBlockTransform.borderRadius ?? 'Auto'}{typeof selectedBlockTransform.borderRadius === 'number' ? 'px' : ''})</span>
                          {typeof selectedBlockTransform.borderRadius === 'number' && (
                            <button
                              type="button"
                              onClick={() => updateBlock(selectedBlockId, { borderRadius: undefined })}
                              className="text-[9.5px] text-[#6df0f6] hover:underline cursor-pointer"
                            >
                              Reset
                            </button>
                          )}
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={48}
                          value={selectedBlockTransform.borderRadius ?? 12}
                          onChange={(e) =>
                            updateBlock(selectedBlockId, { borderRadius: Number(e.target.value) })
                          }
                          className="w-full accent-[#00c4cc]"
                        />
                      </label>
                    </div>
                  )}

                  {/* 5. Position, Scale, Rotation, Opacity */}
                  <div className="space-y-2 p-2 rounded-lg bg-[#132024] border border-[#23484d]">
                    <p className="text-[10px] font-semibold text-[#9adfe3]">Posisi, Skala, Rotasi &amp; Opasitas</p>
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <label className="space-y-1 text-[#c7cdd6]">
                        <span>Geser X ({selectedBlockTransform.x ?? 0}px)</span>
                        <input
                          type="range"
                          min={-160}
                          max={160}
                          value={selectedBlockTransform.x ?? 0}
                          onChange={(e) => updateBlock(selectedBlockId, { x: Number(e.target.value) })}
                          className="w-full accent-[#00c4cc]"
                        />
                      </label>
                      <label className="space-y-1 text-[#c7cdd6]">
                        <span>Geser Y ({selectedBlockTransform.y ?? 0}px)</span>
                        <input
                          type="range"
                          min={-280}
                          max={280}
                          value={selectedBlockTransform.y ?? 0}
                          onChange={(e) => updateBlock(selectedBlockId, { y: Number(e.target.value) })}
                          className="w-full accent-[#00c4cc]"
                        />
                      </label>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <label className="space-y-1 text-[#c7cdd6]">
                        <span>Skala ({Math.round((selectedBlockTransform.scale ?? 1) * 100)}%)</span>
                        <input
                          type="range"
                          min={50}
                          max={180}
                          step={5}
                          value={Math.round((selectedBlockTransform.scale ?? 1) * 100)}
                          onChange={(e) =>
                            updateBlock(selectedBlockId, { scale: Number(e.target.value) / 100 })
                          }
                          className="w-full accent-[#00c4cc]"
                        />
                      </label>
                      <label className="space-y-1 text-[#c7cdd6]">
                        <span>Rotasi ({selectedBlockTransform.rotation ?? 0}°)</span>
                        <input
                          type="range"
                          min={-180}
                          max={180}
                          step={1}
                          value={selectedBlockTransform.rotation ?? 0}
                          onChange={(e) =>
                            updateBlock(selectedBlockId, { rotation: Number(e.target.value) })
                          }
                          className="w-full accent-[#00c4cc]"
                        />
                      </label>
                    </div>

                    <label className="block space-y-1 text-[10px] text-[#c7cdd6]">
                      <span>Opasitas ({Math.round((selectedBlockTransform.opacity ?? 1) * 100)}%)</span>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        step={5}
                        value={Math.round((selectedBlockTransform.opacity ?? 1) * 100)}
                        onChange={(e) =>
                          updateBlock(selectedBlockId, { opacity: Number(e.target.value) / 100 })
                        }
                        className="w-full accent-[#00c4cc]"
                      />
                    </label>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => duplicateBlockAsFreeElement(selectedBlockId)}
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#163438] hover:bg-[#1f494e] border border-[#2a555a] text-[10.5px] font-medium text-[#6df0f6] cursor-pointer"
                    >
                      <Copy className="w-3 h-3" /> Duplikat Bebas
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        if (selectedBlockTransform.hidden) {
                          updateBlock(selectedBlockId, { hidden: false });
                          showToast(`"${selectedBlockMeta.label}" dipulihkan.`);
                        } else {
                          const label = selectedBlockMeta.label;
                          updateBlock(selectedBlockId, { hidden: true });
                          setSelectedBlockId('');
                          showToast(`"${label}" dihapus dari halaman.`);
                        }
                      }}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[10.5px] font-medium cursor-pointer ${
                        selectedBlockTransform.hidden
                          ? 'bg-emerald-600/30 text-emerald-200 border border-emerald-500/40'
                          : 'bg-rose-500/20 hover:bg-rose-500/30 text-rose-200 border border-rose-400/40'
                      }`}
                    >
                      {selectedBlockTransform.hidden ? (
                        <><Eye className="w-3 h-3" /> Pulihkan Elemen</>
                      ) : (
                        <><Trash2 className="w-3 h-3" /> Hapus Elemen</>
                      )}
                    </button>
                  </div>

                  {/* 6. Animation Controls for Built-in Block */}
                  <div className="space-y-1.5 p-2 rounded-lg bg-[#132024] border border-[#23484d]">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-semibold text-[#9adfe3] flex items-center gap-1">
                        <Zap className="w-3 h-3 text-[#00c4cc]" /> Efek Animasi Elemen
                      </p>
                      <div className="flex items-center gap-1.5">
                        {selectedBlockTransform.animation && selectedBlockTransform.animation !== 'none' && (
                          <button
                            type="button"
                            onClick={() => setAnimReplayKey((k) => k + 1)}
                            className="inline-flex items-center gap-0.5 text-[9.5px] text-[#6df0f6] hover:underline cursor-pointer"
                          >
                            <Play className="w-2.5 h-2.5" /> Putar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSidebarTab('animation')}
                          className="text-[9.5px] text-[#00c4cc] hover:underline cursor-pointer"
                        >
                          Tab Animasi
                        </button>
                      </div>
                    </div>
                    <select
                      value={selectedBlockTransform.animation ?? 'none'}
                      onChange={(e) => {
                        updateBlock(selectedBlockId, {
                          animation: e.target.value as ElementAnimationPreset,
                        });
                        setAnimReplayKey((k) => k + 1);
                      }}
                      className="w-full px-2 py-1.5 rounded-md bg-[#182226] border border-[#2c5459] text-[11px] text-white"
                    >
                      {ELEMENT_ANIMATION_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}{opt.category === 'terus' ? ' (Loop)' : opt.category === 'masuk' ? ' (Masuk)' : ''}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              )}

              {/* Quick Block Picker when no built-in block is selected yet */}
              {!selectedBlockMeta && (
                <div className="space-y-1.5 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#aeb4bc]">
                    Klik Elemen di Kanvas atau Pilih di Bawah
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {activeSectionBlocks.map((blk) => {
                      const tr = activeSectionOverride.blocks?.[blk.id];
                      const isEdited = hasBlockTransform(tr);
                      return (
                        <button
                          key={blk.id}
                          type="button"
                          onClick={() => {
                            setSelectedBlockId(blk.id);
                            setSelectedElementId('');
                          }}
                          className={`px-2 py-1 rounded-md text-[10px] border cursor-pointer transition-colors ${
                            isEdited
                              ? 'bg-[#00c4cc]/15 border-[#00c4cc]/60 text-[#6df0f6]'
                              : 'bg-[#1c1d20] border-[#353941] text-[#d1d5db] hover:border-[#00c4cc]/50'
                          } ${tr?.hidden ? 'line-through opacity-55' : ''}`}
                        >
                          {blk.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Texts specific to this section */}
              <div className="space-y-2 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#aeb4bc]">
                  Teks Halaman Ini
                </p>

                <div className="space-y-1">
                  <label className="text-[10px] text-[#9ba1a6]">Label Atas (Eyebrow)</label>
                  <input
                    type="text"
                    value={activeSectionOverride.eyebrow ?? ''}
                    onChange={(e) => updateActiveSection({ eyebrow: e.target.value })}
                    placeholder="(Ikuti bawaan tema)"
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                  />
                </div>

                {activeSectionId !== 'cover' && activeSectionId !== 'hero' && (
                  <div className="space-y-1">
                    <label className="text-[10px] text-[#9ba1a6]">
                      {activeSectionId === 'quote' ? 'Sumber Kutipan' : 'Judul Utama Halaman'}
                    </label>
                    <input
                      type="text"
                      value={activeSectionOverride.heading ?? ''}
                      onChange={(e) => updateActiveSection({ heading: e.target.value })}
                      placeholder="(Ikuti bawaan tema)"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                    />
                  </div>
                )}

                {['quote', 'couple', 'events', 'gallery', 'gift', 'footer'].includes(activeSectionId) && (
                  <div className="space-y-1">
                    <label className="text-[10px] text-[#9ba1a6]">
                      {activeSectionId === 'quote' ? 'Isi Kutipan / Doa' : 'Deskripsi / Catatan'}
                    </label>
                    <textarea
                      rows={3}
                      value={
                        activeSectionId === 'footer'
                          ? (custom.footerClosingNote ?? activeSectionOverride.description ?? '')
                          : (activeSectionOverride.description ?? '')
                      }
                      onChange={(e) =>
                        activeSectionId === 'footer'
                          ? updateCustom({ footerClosingNote: e.target.value })
                          : updateActiveSection({ description: e.target.value })
                      }
                      placeholder="(Ikuti bawaan tema)"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-xs text-white focus:outline-none focus:border-[#00c4cc] resize-none"
                    />
                  </div>
                )}

                {activeSectionId === 'cover' && (
                  <>
                    <div className="space-y-1">
                      <label className="text-[10px] text-[#9ba1a6]">Sapaan Tamu</label>
                      <input
                        type="text"
                        value={custom.coverGreetingLabel ?? ''}
                        onChange={(e) => updateCustom({ coverGreetingLabel: e.target.value })}
                        placeholder="Kepada Yth."
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] text-[#9ba1a6]">Teks Tombol Pembuka</label>
                      <input
                        type="text"
                        value={custom.coverButtonLabel ?? ''}
                        onChange={(e) => updateCustom({ coverButtonLabel: e.target.value })}
                        placeholder="Buka Undangan"
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                      />
                    </div>
                  </>
                )}

                {activeSectionId === 'footer' && (
                  <div className="space-y-1">
                    <label className="text-[10px] text-[#9ba1a6]">Teks Kredit / Brand Bawah</label>
                    <input
                      type="text"
                      value={custom.footerBrandText ?? ''}
                      onChange={(e) => updateCustom({ footerBrandText: e.target.value })}
                      placeholder="Undangan digital oleh YouthCreative"
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                    />
                  </div>
                )}
              </div>

              {/* Per-section background image + opacity */}
              <ImageFieldControl
                label={`Background ${activeMeta.shortLabel}`}
                helper="Opsional — ganti background khusus untuk halaman ini saja."
                value={activeSectionOverride.bgImageUrl ?? ''}
                onChange={(url) => updateActiveSection({ bgImageUrl: url })}
                onReset={() => updateActiveSection({ bgImageUrl: undefined })}
                onNotify={showToast}
              />

              <div className="space-y-1.5 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#d1d5db]">Opasitas Background</span>
                  <span className="font-mono-data text-[#00c4cc]">
                    {Math.round((activeSectionOverride.bgOpacity ?? (activeSectionId === 'cover' ? 1 : 0.35)) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={Math.round((activeSectionOverride.bgOpacity ?? (activeSectionId === 'cover' ? 1 : 0.35)) * 100)}
                  onChange={(e) => updateActiveSection({ bgOpacity: Number(e.target.value) / 100 })}
                  className="w-full accent-[#00c4cc] cursor-pointer"
                />
              </div>

              {/* Per-section color overrides */}
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#aeb4bc]">
                  Warna Khusus Halaman Ini
                </p>
                <ColorField
                  label="Latar Halaman"
                  value={activeSectionOverride.bgColor ?? draft.palette.bg}
                  onChange={(v) => updateActiveSection({ bgColor: v })}
                  onClear={() => updateActiveSection({ bgColor: undefined })}
                />
                <ColorField
                  label="Teks Utama"
                  value={activeSectionOverride.textColor ?? draft.palette.text}
                  onChange={(v) => updateActiveSection({ textColor: v })}
                  onClear={() => updateActiveSection({ textColor: undefined })}
                />
                <ColorField
                  label="Teks Redup"
                  value={activeSectionOverride.mutedColor ?? draft.palette.muted}
                  onChange={(v) => updateActiveSection({ mutedColor: v })}
                  onClear={() => updateActiveSection({ mutedColor: undefined })}
                />
                <ColorField
                  label="Warna Aksen"
                  value={activeSectionOverride.accentColor ?? draft.palette.accent}
                  onChange={(v) => updateActiveSection({ accentColor: v })}
                  onClear={() => updateActiveSection({ accentColor: undefined })}
                />
                {activeSectionId !== 'cover' && activeSectionId !== 'hero' && (
                  <>
                    <ColorField
                      label="Latar Kartu"
                      value={activeSectionOverride.cardBg ?? draft.palette.surface}
                      onChange={(v) => updateActiveSection({ cardBg: v })}
                      onClear={() => updateActiveSection({ cardBg: undefined })}
                    />
                    <ColorField
                      label="Border Kartu"
                      value={activeSectionOverride.cardBorderColor ?? draft.palette.border}
                      onChange={(v) => updateActiveSection({ cardBorderColor: v })}
                      onClear={() => updateActiveSection({ cardBorderColor: undefined })}
                    />
                  </>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: ELEMEN KANVAS (TEXT, SHAPE, IMAGE, STICKER, DIVIDER + FULL INSPECTOR) */}
          {sidebarTab === 'elements' && (
            <div className="space-y-3.5">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#00c4cc]">
                  Elemen · {activeMeta.shortLabel}
                </h3>
                <p className="text-[10px] text-[#8f96a0]">
                  Tambah elemen baru atau klik elemen tema di kanvas untuk langsung mengubahnya.
                </p>
              </div>

              {selectedBlockMeta && (
                <div className="p-2.5 rounded-xl bg-[#0f2b2e] border border-[#00c4cc]/60 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="text-[9.5px] font-mono-data uppercase tracking-wider text-[#6df0f6]">
                      Elemen Bawaan Terpilih
                    </p>
                    <p className="text-xs font-bold text-white truncate">{selectedBlockMeta.label}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSidebarTab('page')}
                    className="px-2.5 py-1.5 rounded-lg bg-[#00c4cc] text-[#0e1318] text-[10.5px] font-bold cursor-pointer shrink-0"
                  >
                    Edit Elemen
                  </button>
                </div>
              )}

              {/* Add Text */}
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#aeb4bc]">Teks</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleAddElement('text', 'Judul Baru', { fontSize: 22, fontWeight: '700' })}
                    className="p-2 rounded-lg bg-[#26282c] hover:bg-[#31343b] border border-[#353941] text-[11px] font-semibold text-white cursor-pointer"
                  >
                    + Judul
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddElement('text', 'Subjudul Elegan', { fontSize: 13, fontWeight: '500' })}
                    className="p-2 rounded-lg bg-[#26282c] hover:bg-[#31343b] border border-[#353941] text-[11px] text-white cursor-pointer"
                  >
                    + Subjudul
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleAddElement('text', 'SPECIAL DAY', {
                        fontSize: 10,
                        fontWeight: '600',
                        letterSpacing: 2,
                        bgColor: draft.palette.accent,
                        color: draft.palette.accentInk,
                        borderRadius: 999,
                      })
                    }
                    className="p-2 rounded-lg bg-[#26282c] hover:bg-[#31343b] border border-[#353941] text-[11px] text-white cursor-pointer"
                  >
                    + Label Badge
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddElement('text', '“Selamanya bersama”', { fontSize: 15, italic: true })}
                    className="p-2 rounded-lg bg-[#26282c] hover:bg-[#31343b] border border-[#353941] text-[11px] italic text-white cursor-pointer"
                  >
                    + Kutipan
                  </button>
                </div>
              </div>

              {/* Add Shapes */}
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#aeb4bc]">Bentuk &amp; Bingkai</p>
                <div className="grid grid-cols-3 gap-1.5">
                  {SHAPE_PRESETS.map((sh) => (
                    <button
                      key={sh.kind}
                      type="button"
                      onClick={() =>
                        handleAddElement('shape', '', {
                          shapeKind: sh.kind,
                          width: sh.kind === 'circle' ? 96 : sh.kind === 'outline' ? 210 : 160,
                          height: sh.kind === 'circle' ? 96 : sh.kind === 'outline' ? 240 : 90,
                          bgColor: sh.kind === 'outline' ? 'transparent' : `${draft.palette.accent}22`,
                          borderColor: draft.palette.accent,
                          borderWidth: sh.kind === 'outline' ? 2 : 1,
                          y: 50,
                        })
                      }
                      className="p-2 rounded-lg bg-[#26282c] hover:bg-[#31343b] border border-[#353941] text-[10px] text-[#e5e7eb] cursor-pointer"
                    >
                      {sh.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Add Image Element */}
              <div className="space-y-1.5 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#aeb4bc]">
                    Gambar / Ornamen PNG
                  </p>
                  <button
                    type="button"
                    onClick={() => imageElUploadRef.current?.click()}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#00c4cc]/15 text-[#00c4cc] text-[10px] font-semibold cursor-pointer"
                  >
                    <Upload className="w-3 h-3" /> Upload
                  </button>
                </div>
                <input
                  ref={imageElUploadRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      readImageFile(
                        file,
                        (url) =>
                          handleAddElement('image', url, {
                            width: 120,
                            height: 120,
                            y: 48,
                          }),
                        showToast
                      );
                    }
                    e.target.value = '';
                  }}
                />
                <div className="flex gap-1.5">
                  <input
                    type="text"
                    value={customImageUrlInput}
                    onChange={(e) => setCustomImageUrlInput(e.target.value)}
                    placeholder="Atau tempel URL gambar..."
                    className="flex-1 px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-[10px] text-white"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      if (!customImageUrlInput.trim()) return;
                      handleAddElement('image', customImageUrlInput.trim(), {
                        width: 120,
                        height: 120,
                        y: 48,
                      });
                      setCustomImageUrlInput('');
                    }}
                    className="px-2.5 py-1 rounded bg-[#00c4cc] text-[#0e1318] text-[10px] font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Stickers & Dividers */}
              <div className="space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#aeb4bc]">Ornamen Simbol</p>
                <div className="grid grid-cols-6 gap-1">
                  {STICKER_PRESETS.map((s, idx) => (
                    <button
                      key={`${s}-${idx}`}
                      type="button"
                      onClick={() => handleAddElement('sticker', s, { fontSize: 26, y: 24 })}
                      className="aspect-square rounded-lg bg-[#26282c] hover:bg-[#343840] border border-[#353941] text-sm cursor-pointer"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#aeb4bc]">Garis Pemisah</p>
                <div className="space-y-1">
                  {DIVIDER_PRESETS.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => handleAddElement('divider', d, { fontSize: 11, y: 74 })}
                      className="w-full py-1.5 rounded-lg bg-[#26282c] hover:bg-[#343840] border border-[#353941] text-[10px] font-mono-data text-[#d4af6a] cursor-pointer"
                    >
                      {d}
                    </button>
                  ))}
                </div>
              </div>

              {/* SELECTED ELEMENT FULL INSPECTOR */}
              {selectedElement && (
                <div className="pt-3 border-t border-[#32363e] space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#00c4cc] uppercase tracking-wider">
                      Edit Elemen
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDuplicateElement(selectedElement)}
                        className="p-1.5 rounded bg-[#26282c] hover:bg-[#343840] text-white cursor-pointer"
                        title="Duplikat elemen"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => updateSelectedElement({ locked: !selectedElement.locked })}
                        className={`p-1.5 rounded cursor-pointer ${
                          selectedElement.locked ? 'bg-amber-500/20 text-amber-300' : 'bg-[#26282c] text-white'
                        }`}
                        title={selectedElement.locked ? 'Buka kunci' : 'Kunci posisi'}
                      >
                        {selectedElement.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteElement(selectedElement.id)}
                        className="p-1.5 rounded bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 cursor-pointer"
                        title="Hapus elemen"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>

                  {/* Snap position buttons */}
                  <div className="grid grid-cols-6 gap-1">
                    {[
                      { label: 'Kiri', fn: () => updateSelectedElement({ x: 18 }) },
                      { label: 'Tgh X', fn: () => updateSelectedElement({ x: 50 }) },
                      { label: 'Kanan', fn: () => updateSelectedElement({ x: 82 }) },
                      { label: 'Atas', fn: () => updateSelectedElement({ y: 14 }) },
                      { label: 'Tgh Y', fn: () => updateSelectedElement({ y: 50 }) },
                      { label: 'Bawah', fn: () => updateSelectedElement({ y: 86 }) },
                    ].map((b) => (
                      <button
                        key={b.label}
                        type="button"
                        onClick={b.fn}
                        className="py-1 rounded bg-[#26282c] hover:bg-[#343840] border border-[#353941] text-[9px] text-[#d1d5db] cursor-pointer"
                      >
                        {b.label}
                      </button>
                    ))}
                  </div>

                  {(selectedElement.type === 'text' || selectedElement.type === 'sticker' || selectedElement.type === 'divider') && (
                    <>
                      <textarea
                        rows={selectedElement.type === 'text' ? 2 : 1}
                        value={selectedElement.content}
                        onChange={(e) => updateSelectedElement({ content: e.target.value })}
                        className="w-full px-2.5 py-1.5 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white resize-none focus:outline-none focus:border-[#00c4cc]"
                      />
                      <select
                        value={selectedElement.fontFamily ?? FONT_OPTIONS[0].value}
                        onChange={(e) => updateSelectedElement({ fontFamily: e.target.value })}
                        className="w-full px-2 py-1.5 rounded-lg bg-[#26282c] border border-[#353941] text-[11px] text-white"
                      >
                        {FONT_OPTIONS.map((f) => (
                          <option key={f.value} value={f.value}>
                            {f.label}
                          </option>
                        ))}
                      </select>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={8}
                          max={72}
                          value={selectedElement.fontSize ?? 16}
                          onChange={(e) => updateSelectedElement({ fontSize: Number(e.target.value) })}
                          className="w-14 px-2 py-1 rounded bg-[#26282c] border border-[#353941] text-xs text-white"
                          title="Ukuran font"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedElement({
                              fontWeight: selectedElement.fontWeight === '700' ? '400' : '700',
                            })
                          }
                          className={`p-1.5 rounded cursor-pointer ${
                            selectedElement.fontWeight === '700' ? 'bg-[#00c4cc] text-[#0e1318]' : 'bg-[#26282c] text-white'
                          }`}
                        >
                          <Bold className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => updateSelectedElement({ italic: !selectedElement.italic })}
                          className={`p-1.5 rounded cursor-pointer ${
                            selectedElement.italic ? 'bg-[#00c4cc] text-[#0e1318]' : 'bg-[#26282c] text-white'
                          }`}
                        >
                          <Italic className="w-3.5 h-3.5" />
                        </button>
                        {(['left', 'center', 'right'] as const).map((al) => {
                          const Icon = al === 'left' ? AlignLeft : al === 'center' ? AlignCenter : AlignRight;
                          return (
                            <button
                              key={al}
                              type="button"
                              onClick={() => updateSelectedElement({ align: al })}
                              className={`p-1.5 rounded cursor-pointer ${
                                (selectedElement.align ?? 'center') === al
                                  ? 'bg-[#00c4cc] text-[#0e1318]'
                                  : 'bg-[#26282c] text-[#b6bcc4]'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                            </button>
                          );
                        })}
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[10px]">
                        <label className="space-y-0.5 text-[#aeb4bc]">
                          <span>Spasi Huruf ({selectedElement.letterSpacing ?? 0}px)</span>
                          <input
                            type="range"
                            min={-2}
                            max={12}
                            step={0.5}
                            value={selectedElement.letterSpacing ?? 0}
                            onChange={(e) => updateSelectedElement({ letterSpacing: Number(e.target.value) })}
                            className="w-full accent-[#00c4cc]"
                          />
                        </label>
                        <label className="space-y-0.5 text-[#aeb4bc]">
                          <span>Tinggi Baris ({selectedElement.lineHeight ?? 1.25})</span>
                          <input
                            type="range"
                            min={0.9}
                            max={2.4}
                            step={0.05}
                            value={selectedElement.lineHeight ?? 1.25}
                            onChange={(e) => updateSelectedElement({ lineHeight: Number(e.target.value) })}
                            className="w-full accent-[#00c4cc]"
                          />
                        </label>
                      </div>

                      <ColorField
                        label="Warna Teks"
                        value={selectedElement.color ?? draft.palette.text}
                        onChange={(v) => updateSelectedElement({ color: v })}
                      />
                    </>
                  )}

                  {(selectedElement.type === 'shape' || selectedElement.type === 'image') && (
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <label className="space-y-0.5 text-[#aeb4bc]">
                        <span>Lebar (px)</span>
                        <input
                          type="number"
                          min={20}
                          max={360}
                          value={selectedElement.width ?? 120}
                          onChange={(e) => updateSelectedElement({ width: Number(e.target.value) })}
                          className="w-full px-2 py-1 rounded bg-[#26282c] border border-[#353941] text-white"
                        />
                      </label>
                      <label className="space-y-0.5 text-[#aeb4bc]">
                        <span>Tinggi (px)</span>
                        <input
                          type="number"
                          min={20}
                          max={640}
                          value={selectedElement.height ?? 100}
                          onChange={(e) => updateSelectedElement({ height: Number(e.target.value) })}
                          className="w-full px-2 py-1 rounded bg-[#26282c] border border-[#353941] text-white"
                        />
                      </label>
                    </div>
                  )}

                  <ColorField
                    label="Warna Latar Elemen"
                    value={selectedElement.bgColor ?? '#000000'}
                    onChange={(v) => updateSelectedElement({ bgColor: v })}
                    onClear={() => updateSelectedElement({ bgColor: undefined })}
                  />

                  <ColorField
                    label="Warna Border"
                    value={selectedElement.borderColor ?? draft.palette.accent}
                    onChange={(v) => updateSelectedElement({ borderColor: v })}
                  />

                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <label className="space-y-0.5 text-[#aeb4bc]">
                      <span>Tebal Border ({selectedElement.borderWidth ?? 0}px)</span>
                      <input
                        type="range"
                        min={0}
                        max={8}
                        value={selectedElement.borderWidth ?? 0}
                        onChange={(e) => updateSelectedElement({ borderWidth: Number(e.target.value) })}
                        className="w-full accent-[#00c4cc]"
                      />
                    </label>
                    <label className="space-y-0.5 text-[#aeb4bc]">
                      <span>Radius ({selectedElement.borderRadius ?? 8}px)</span>
                      <input
                        type="range"
                        min={0}
                        max={99}
                        value={selectedElement.borderRadius ?? 8}
                        onChange={(e) => updateSelectedElement({ borderRadius: Number(e.target.value) })}
                        className="w-full accent-[#00c4cc]"
                      />
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <label className="space-y-0.5 text-[#aeb4bc]">
                      <span>Opasitas ({Math.round((selectedElement.opacity ?? 1) * 100)}%)</span>
                      <input
                        type="range"
                        min={10}
                        max={100}
                        value={Math.round((selectedElement.opacity ?? 1) * 100)}
                        onChange={(e) => updateSelectedElement({ opacity: Number(e.target.value) / 100 })}
                        className="w-full accent-[#00c4cc]"
                      />
                    </label>
                    <label className="space-y-0.5 text-[#aeb4bc]">
                      <span>Rotasi ({selectedElement.rotation ?? 0}°)</span>
                      <input
                        type="range"
                        min={-180}
                        max={180}
                        value={selectedElement.rotation ?? 0}
                        onChange={(e) => updateSelectedElement({ rotation: Number(e.target.value) })}
                        className="w-full accent-[#00c4cc]"
                      />
                    </label>
                  </div>

                  {/* Per-element / Uploaded Image Animation Controls */}
                  <div className="space-y-2 p-2.5 rounded-lg bg-[#132024] border border-[#23484d]">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-semibold text-[#9adfe3] flex items-center gap-1">
                        <Zap className="w-3 h-3 text-[#00c4cc]" />
                        {selectedElement.type === 'image' ? 'Animasi Gambar Ini' : 'Animasi Elemen Ini'}
                      </p>
                      <div className="flex items-center gap-1.5">
                        {selectedElement.animation && selectedElement.animation !== 'none' && (
                          <button
                            type="button"
                            onClick={() => setAnimReplayKey((k) => k + 1)}
                            className="inline-flex items-center gap-0.5 text-[9.5px] text-[#6df0f6] hover:underline cursor-pointer"
                          >
                            <Play className="w-2.5 h-2.5" /> Putar
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSidebarTab('animation')}
                          className="text-[9.5px] text-[#00c4cc] hover:underline cursor-pointer"
                        >
                          Pengaturan Penuh
                        </button>
                      </div>
                    </div>

                    <select
                      value={selectedElement.animation ?? 'none'}
                      onChange={(e) => {
                        updateSelectedElement({ animation: e.target.value as ElementAnimationPreset });
                        setAnimReplayKey((k) => k + 1);
                      }}
                      className="w-full px-2 py-1.5 rounded-md bg-[#182226] border border-[#2c5459] text-[11px] text-white"
                    >
                      {ELEMENT_ANIMATION_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label}{opt.category === 'terus' ? ' (Terus)' : opt.category === 'masuk' ? ' (Masuk)' : ''}
                        </option>
                      ))}
                    </select>

                    {selectedElement.animation && selectedElement.animation !== 'none' && (
                      <div className="grid grid-cols-2 gap-2 text-[10px]">
                        <label className="space-y-0.5 text-[#c7cdd6]">
                          <span>Durasi ({(selectedElement.animationDuration ?? 1).toFixed(1)}s)</span>
                          <input
                            type="range"
                            min={0.4}
                            max={6}
                            step={0.1}
                            value={
                              selectedElement.animationDuration ??
                              (ELEMENT_ANIMATION_OPTIONS.find((o) => o.id === selectedElement.animation)?.defaultDuration ?? 1)
                            }
                            onChange={(e) => {
                              updateSelectedElement({ animationDuration: Number(e.target.value) });
                              setAnimReplayKey((k) => k + 1);
                            }}
                            className="w-full accent-[#00c4cc]"
                          />
                        </label>
                        <label className="space-y-0.5 text-[#c7cdd6]">
                          <span>Jeda ({(selectedElement.animationDelay ?? 0).toFixed(1)}s)</span>
                          <input
                            type="range"
                            min={0}
                            max={4}
                            step={0.2}
                            value={selectedElement.animationDelay ?? 0}
                            onChange={(e) => {
                              updateSelectedElement({ animationDelay: Number(e.target.value) });
                              setAnimReplayKey((k) => k + 1);
                            }}
                            className="w-full accent-[#00c4cc]"
                          />
                        </label>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: LAYERS PANEL */}
          {sidebarTab === 'layers' && (
            <div className="space-y-3.5">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#00c4cc]">
                  Layer · {activeMeta.shortLabel}
                </h3>
                <p className="text-[10px] text-[#8f96a0]">
                  Atur urutan tumpukan, kunci, sembunyikan, atau hapus elemen pada halaman ini.
                </p>
              </div>

              {sectionElements.length === 0 ? (
                <div className="p-4 rounded-xl bg-[#26282c] border border-dashed border-[#3b4048] text-center space-y-2">
                  <p className="text-[11px] text-[#9ba1a6]">Belum ada elemen di halaman ini.</p>
                  <button
                    type="button"
                    onClick={() => setSidebarTab('elements')}
                    className="px-3 py-1.5 rounded-lg bg-[#00c4cc]/15 text-[#00c4cc] text-[11px] font-semibold cursor-pointer"
                  >
                    + Tambah Elemen
                  </button>
                </div>
              ) : (
                <div className="space-y-1.5">
                  {[...sectionElements].reverse().map((el) => {
                    const isSel = el.id === selectedElementId;
                    const label =
                      el.type === 'shape'
                        ? `Bentuk (${el.shapeKind ?? 'rect'})`
                        : el.type === 'image'
                          ? 'Gambar Kustom'
                          : el.content || el.type;
                    return (
                      <div
                        key={el.id}
                        className={`flex items-center gap-1.5 p-2 rounded-lg border transition-colors ${
                          isSel
                            ? 'bg-[#00c4cc]/15 border-[#00c4cc]/60 text-white'
                            : 'bg-[#26282c] border-[#353941] text-[#d1d5db]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedElementId(el.id);
                            setSidebarTab('elements');
                          }}
                          className="flex-1 text-left text-[11px] truncate cursor-pointer"
                        >
                          {label}
                        </button>
                        <button
                          type="button"
                          onClick={() => moveElementLayer(el.id, 'up')}
                          className="p-1 hover:text-[#00c4cc] cursor-pointer"
                          title="Naik 1 layer"
                        >
                          <ArrowUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveElementLayer(el.id, 'down')}
                          className="p-1 hover:text-[#00c4cc] cursor-pointer"
                          title="Turun 1 layer"
                        >
                          <ArrowDown className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateCustom({
                              canvasElements: allElements.map((item) =>
                                item.id === el.id ? { ...item, locked: !item.locked } : item
                              ),
                            })
                          }
                          className={`p-1 cursor-pointer ${el.locked ? 'text-amber-300' : 'hover:text-white'}`}
                          title="Kunci posisi"
                        >
                          {el.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateCustom({
                              canvasElements: allElements.map((item) =>
                                item.id === el.id ? { ...item, hidden: !item.hidden } : item
                              ),
                            })
                          }
                          className={`p-1 cursor-pointer ${el.hidden ? 'text-rose-300' : 'hover:text-white'}`}
                          title="Tampilkan/Sembunyikan"
                        >
                          {el.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteElement(el.id)}
                          className="p-1 hover:text-rose-400 cursor-pointer"
                          title="Hapus"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Built-in Layout Blocks for Active Section */}
              <div className="pt-3 border-t border-[#32363e] space-y-1.5">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#aeb4bc]">
                    Tata Letak Bawaan ({activeMeta.shortLabel})
                  </p>
                  <button
                    type="button"
                    onClick={resetAllSectionBlocks}
                    className="text-[10px] text-[#00c4cc] hover:underline cursor-pointer"
                  >
                    Reset
                  </button>
                </div>
                <div className="space-y-1">
                  {activeSectionBlocks.map((blk) => {
                    const tr = activeSectionOverride.blocks?.[blk.id];
                    const isSel = selectedBlockId === blk.id;
                    const isMoved = hasBlockTransform(tr);
                    return (
                      <div
                        key={blk.id}
                        className={`flex items-center gap-1.5 p-2 rounded-lg border transition-colors ${
                          isSel
                            ? 'bg-[#00c4cc]/15 border-[#00c4cc]/60 text-white'
                            : 'bg-[#26282c] border-[#353941] text-[#d1d5db]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedBlockId(blk.id);
                            setSelectedElementId('');
                            setSidebarTab('page');
                          }}
                          className={`flex-1 text-left text-[11px] truncate cursor-pointer ${
                            tr?.hidden ? 'line-through opacity-55' : ''
                          }`}
                        >
                          {blk.label}
                          {isMoved && !tr?.hidden && (
                            <span className="ml-1.5 text-[9px] font-mono-data text-[#00c4cc]">
                              {(tr?.x ?? 0) !== 0 || (tr?.y ?? 0) !== 0 ? `(${tr?.x ?? 0},${tr?.y ?? 0})` : '· diubah'}
                            </span>
                          )}
                        </button>
                        {isMoved && (
                          <button
                            type="button"
                            onClick={() => resetBlock(blk.id)}
                            className="p-1 text-[#00c4cc] hover:text-white cursor-pointer"
                            title="Reset blok ini"
                          >
                            <RotateCcw className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            const nextHidden = !tr?.hidden;
                            updateBlock(blk.id, { hidden: nextHidden });
                            if (nextHidden && selectedBlockId === blk.id) setSelectedBlockId('');
                            showToast(nextHidden ? `"${blk.label}" dihapus dari halaman.` : `"${blk.label}" dipulihkan.`);
                          }}
                          className={`p-1 cursor-pointer ${tr?.hidden ? 'text-emerald-300 hover:text-emerald-200' : 'text-rose-300 hover:text-rose-200'}`}
                          title={tr?.hidden ? 'Pulihkan elemen' : 'Hapus elemen dari halaman'}
                        >
                          {tr?.hidden ? <Eye className="w-3 h-3" /> : <Trash2 className="w-3 h-3" />}
                        </button>
                      </div>
                    );
                  })}

                  {/* Background & Theme Ornament Layers for this page */}
                  <div className="pt-2 space-y-1">
                    <div className="flex items-center justify-between p-2 rounded-lg border bg-[#26282c] border-[#353941] text-[#d1d5db]">
                      <span className={`text-[11px] truncate ${activeSectionOverride.hideBgImage ? 'line-through opacity-55' : ''}`}>
                        Lapisan Gambar Background
                      </span>
                      <button
                        type="button"
                        onClick={() => updateActiveSection({ hideBgImage: !activeSectionOverride.hideBgImage })}
                        className={`p-1 cursor-pointer ${activeSectionOverride.hideBgImage ? 'text-emerald-300' : 'text-rose-300'}`}
                        title={activeSectionOverride.hideBgImage ? 'Pulihkan background' : 'Hapus gambar background'}
                      >
                        {activeSectionOverride.hideBgImage ? <Eye className="w-3 h-3" /> : <Trash2 className="w-3 h-3" />}
                      </button>
                    </div>
                    <div className="flex items-center justify-between p-2 rounded-lg border bg-[#26282c] border-[#353941] text-[#d1d5db]">
                      <span className={`text-[11px] truncate ${activeSectionOverride.hideOrnaments ? 'line-through opacity-55' : ''}`}>
                        Ornamen &amp; Bingkai Bawaan Tema
                      </span>
                      <button
                        type="button"
                        onClick={() => updateActiveSection({ hideOrnaments: !activeSectionOverride.hideOrnaments })}
                        className={`p-1 cursor-pointer ${activeSectionOverride.hideOrnaments ? 'text-emerald-300' : 'text-rose-300'}`}
                        title={activeSectionOverride.hideOrnaments ? 'Pulihkan ornamen tema' : 'Hapus ornamen tema'}
                      >
                        {activeSectionOverride.hideOrnaments ? <Eye className="w-3 h-3" /> : <Trash2 className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Reorderable Body Sections Flow */}
              <div className="pt-3 border-t border-[#32363e] space-y-1.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#aeb4bc]">
                  Urutan Halaman Undangan
                </p>
                <div className="space-y-1">
                  {orderedSectionMeta.map((sec) => {
                    const count = allElements.filter((e) => e.sectionId === sec.id).length;
                    const isHidden = Boolean(custom.sections?.[sec.id]?.hidden);
                    const bodyIdx = bodyOrder.indexOf(sec.id);
                    const isBody = bodyIdx >= 0;
                    return (
                      <div
                        key={sec.id}
                        className={`flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] ${
                          sec.id === activeSectionId
                            ? 'bg-[#00c4cc]/15 text-[#00c4cc]'
                            : 'bg-[#26282c] text-[#d1d5db]'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => handleSwitchSection(sec.id)}
                          className="flex-1 text-left truncate cursor-pointer"
                        >
                          <span className={isHidden ? 'line-through opacity-55' : ''}>{sec.label}</span>
                        </button>
                        {count > 0 && (
                          <span className="text-[9.5px] font-mono-data opacity-70 mr-1">{count}</span>
                        )}
                        {isBody && (
                          <>
                            <button
                              type="button"
                              disabled={bodyIdx === 0}
                              onClick={() => moveBodySection(sec.id, 'up')}
                              className="p-0.5 hover:text-[#00c4cc] disabled:opacity-25 cursor-pointer"
                              title="Geser halaman ke atas"
                            >
                              <ArrowUp className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              disabled={bodyIdx === bodyOrder.length - 1}
                              onClick={() => moveBodySection(sec.id, 'down')}
                              className="p-0.5 hover:text-[#00c4cc] disabled:opacity-25 cursor-pointer"
                              title="Geser halaman ke bawah"
                            >
                              <ArrowDown className="w-3 h-3" />
                            </button>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: PALET WARNA GLOBAL */}
          {sidebarTab === 'palette' && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#00c4cc]">
                Palet Warna Global
              </h3>
              <div className="grid grid-cols-2 gap-1.5">
                {QUICK_PALETTES.map((preset) => (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => {
                      updatePalette(preset.palette);
                      showToast(`Palet "${preset.label}" diterapkan.`);
                    }}
                    className="flex items-center gap-2 px-2.5 py-2 rounded-lg bg-[#26282c] hover:bg-[#31343b] border border-[#353941] text-[11px] text-white cursor-pointer"
                  >
                    <span className="flex -space-x-1 shrink-0">
                      <span className="w-3 h-3 rounded-full border border-white/30" style={{ backgroundColor: preset.palette.bg }} />
                      <span className="w-3 h-3 rounded-full border border-white/30" style={{ backgroundColor: preset.palette.accent }} />
                    </span>
                    <span className="truncate">{preset.label}</span>
                  </button>
                ))}
              </div>
              <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#26282c] border border-[#353941] cursor-pointer">
                <span className="text-[11px] text-[#e5e7eb]">Mode Latar Gelap</span>
                <input
                  type="checkbox"
                  checked={draft.palette.isDark}
                  onChange={(e) => updatePalette({ isDark: e.target.checked })}
                  className="w-4 h-4 accent-[#00c4cc]"
                />
              </label>
              <div className="space-y-1.5">
                <ColorField label="Latar Utama" value={draft.palette.bg} onChange={(v) => updatePalette({ bg: v })} />
                <ColorField label="Permukaan Kartu" value={draft.palette.surface} onChange={(v) => updatePalette({ surface: v })} />
                <ColorField label="Permukaan Alt" value={draft.palette.surfaceAlt} onChange={(v) => updatePalette({ surfaceAlt: v })} />
                <ColorField label="Teks Utama" value={draft.palette.text} onChange={(v) => updatePalette({ text: v })} />
                <ColorField label="Teks Redup" value={draft.palette.muted} onChange={(v) => updatePalette({ muted: v })} />
                <ColorField label="Aksen / Tombol" value={draft.palette.accent} onChange={(v) => updatePalette({ accent: v })} />
                <ColorField label="Teks Tombol" value={draft.palette.accentInk} onChange={(v) => updatePalette({ accentInk: v })} />
                <ColorField label="Garis / Border" value={draft.palette.border} onChange={(v) => updatePalette({ border: v })} />
              </div>
            </div>
          )}

          {/* TAB 5: MEDIA GLOBAL */}
          {sidebarTab === 'media' && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#00c4cc]">
                Mockup &amp; Ilustrasi Global
              </h3>
              <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#26282c] border border-[#353941] cursor-pointer">
                <span className="text-[11px] text-[#e5e7eb]">Kanvas Polos (Tanpa Ilustrasi Latar)</span>
                <input
                  type="checkbox"
                  checked={Boolean(custom.blankBackdrop)}
                  onChange={(e) => updateCustom({ blankBackdrop: e.target.checked })}
                  className="w-4 h-4 accent-[#00c4cc]"
                />
              </label>
              <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#26282c] border border-[#353941] cursor-pointer">
                <span className="text-[11px] text-[#e5e7eb]">Tanpa Ornamen &amp; Bingkai Adat/Tema</span>
                <input
                  type="checkbox"
                  checked={Boolean(custom.hideAllOrnaments)}
                  onChange={(e) => updateCustom({ hideAllOrnaments: e.target.checked })}
                  className="w-4 h-4 accent-[#00c4cc]"
                />
              </label>
              <ImageFieldControl
                label="Gambar Mockup Katalog"
                helper="Ditampilkan di halaman katalog depan (rasio 4:3)."
                value={custom.mockupImageUrl ?? ''}
                onChange={(url) => updateCustom({ mockupImageUrl: url })}
                onReset={() => updateCustom({ mockupImageUrl: undefined })}
                onNotify={showToast}
              />
              <ImageFieldControl
                label="Background Stationery"
                helper="Latar default sampul & seluruh isi undangan."
                value={custom.backdropImageUrl ?? defaultStationery.backdropImg}
                onChange={(url) => updateCustom({ backdropImageUrl: url })}
                onReset={() => updateCustom({ backdropImageUrl: undefined })}
                onNotify={showToast}
              />
              <ImageFieldControl
                label="Ilustrasi Rumah Adat / Pavilion"
                value={custom.pavilionImageUrl ?? defaultStationery.pavilionImg ?? ''}
                onChange={(url) => updateCustom({ pavilionImageUrl: url })}
                onReset={() => updateCustom({ pavilionImageUrl: '' })}
                onNotify={showToast}
              />
              <ImageFieldControl
                label="Thumbnail Tema"
                value={draft.thumbnail}
                onChange={(url) => applyDraft((prev) => ({ ...prev, thumbnail: url }))}
                onNotify={showToast}
              />
              <div className="space-y-1.5 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-[#d1d5db]">Opasitas Background Isi</span>
                  <span className="font-mono-data text-[#00c4cc]">
                    {Math.round((custom.backdropOpacity ?? defaultStationery.backdropOpacity) * 100)}%
                  </span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  step={5}
                  value={Math.round((custom.backdropOpacity ?? defaultStationery.backdropOpacity) * 100)}
                  onChange={(e) => updateCustom({ backdropOpacity: Number(e.target.value) / 100 })}
                  className="w-full accent-[#00c4cc] cursor-pointer"
                />
              </div>
            </div>
          )}

          {/* TAB 6: DESAIN GLOBAL */}
          {sidebarTab === 'layout' && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#00c4cc]">
                Desain Sampul &amp; RSVP
              </h3>
              <div className="space-y-1">
                <label className="text-[11px] text-[#aeb4bc]">Eyebrow Sampul Default</label>
                <input
                  type="text"
                  value={custom.coverEyebrow ?? defaultStationery.coverEyebrow}
                  onChange={(e) => updateCustom({ coverEyebrow: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] text-[#aeb4bc]">Gaya Bingkai Utama</label>
                <div className="grid grid-cols-1 gap-1.5">
                  {FRAME_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateCustom({ portraitFrameStyle: opt.id })}
                      className={`text-left px-3 py-2 rounded-lg text-xs border cursor-pointer ${
                        liveFrameStyle === opt.id
                          ? 'bg-[#00c4cc]/15 text-[#00c4cc] border-[#00c4cc]'
                          : 'bg-[#26282c] text-[#d1d5db] border-[#353941]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="text-[11px] text-[#aeb4bc]">Bentuk Tombol Sampul</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {BUTTON_ROUNDED_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => updateCustom({ coverButtonRounded: opt.id })}
                      className={`px-2 py-2 rounded-lg text-[11px] border cursor-pointer ${
                        liveBtnRounded === opt.id
                          ? 'bg-[#00c4cc]/15 text-[#00c4cc] border-[#00c4cc]'
                          : 'bg-[#26282c] text-[#d1d5db] border-[#353941]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#aeb4bc]">Gaya Tipografi Tema</label>
                <select
                  value={draft.typographyStyle}
                  onChange={(e) =>
                    applyDraft((prev) => ({
                      ...prev,
                      typographyStyle: e.target.value as ThemeTemplate['typographyStyle'],
                    }))
                  }
                  className="w-full px-3 py-2 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white"
                >
                  <option value="heritage">Heritage (Adat Klasik)</option>
                  <option value="serif-clean">Serif Clean (Botani Minimalis)</option>
                  <option value="serif-bold">Serif Bold (Sinematik)</option>
                  <option value="editorial-soft">Editorial Soft</option>
                </select>
              </div>
              <div className="pt-2 border-t border-[#32363e] space-y-2">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-[11px] font-semibold text-[#e5e7eb]">Kartu RSVP Gading Terang</span>
                  <input
                    type="checkbox"
                    checked={liveRsvpIvory}
                    onChange={(e) => updateCustom({ rsvpIvoryCard: e.target.checked })}
                    className="w-4 h-4 accent-[#00c4cc]"
                  />
                </label>
                {liveRsvpIvory && (
                  <div className="space-y-1.5">
                    <ColorField label="Latar RSVP" value={custom.rsvpCardBg ?? defaultStationery.rsvpCardBg ?? '#F9F5EC'} onChange={(v) => updateCustom({ rsvpCardBg: v })} />
                    <ColorField label="Teks RSVP" value={custom.rsvpCardTextColor ?? defaultStationery.rsvpCardTextColor ?? '#16243B'} onChange={(v) => updateCustom({ rsvpCardTextColor: v })} />
                    <ColorField label="Border RSVP" value={custom.rsvpCardBorderColor ?? defaultStationery.rsvpCardBorderColor ?? '#D4AF6A'} onChange={(v) => updateCustom({ rsvpCardBorderColor: v })} />
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 7: ANIMASI LENGKAP (ELEMEN & GAMBAR + LATAR + TRANSISI SCROLL) */}
          {sidebarTab === 'animation' && (() => {
            const targetIsCustom = Boolean(selectedElement);
            const targetIsBlock = !selectedElement && Boolean(selectedBlockMeta);
            const activeAnimValue = targetIsCustom
              ? (selectedElement?.animation ?? 'none')
              : targetIsBlock
                ? (selectedBlockTransform.animation ?? 'none')
                : 'none';
            const activeAnimMeta = ELEMENT_ANIMATION_OPTIONS.find((o) => o.id === activeAnimValue);
            const activeDuration = targetIsCustom
              ? (selectedElement?.animationDuration ?? activeAnimMeta?.defaultDuration ?? 1)
              : (selectedBlockTransform.animationDuration ?? activeAnimMeta?.defaultDuration ?? 1);
            const activeDelay = targetIsCustom
              ? (selectedElement?.animationDelay ?? 0)
              : (selectedBlockTransform.animationDelay ?? 0);
            const activeLoop = targetIsCustom
              ? (selectedElement?.animationLoop ?? 'auto')
              : (selectedBlockTransform.animationLoop ?? 'auto');

            const applyTargetAnim = (patch: {
              animation?: ElementAnimationPreset;
              animationDuration?: number;
              animationDelay?: number;
              animationLoop?: 'auto' | 'once' | 'infinite';
            }) => {
              if (targetIsCustom) {
                updateSelectedElement(patch);
              } else if (targetIsBlock && selectedBlockId) {
                updateBlock(selectedBlockId, patch);
              }
              setAnimReplayKey((k) => k + 1);
            };

            const entranceAnims = ELEMENT_ANIMATION_OPTIONS.filter((o) => o.category === 'masuk');
            const loopAnims = ELEMENT_ANIMATION_OPTIONS.filter((o) => o.category === 'terus');

            return (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#00c4cc]">
                      Studio Animasi
                    </h3>
                    <p className="text-[10px] text-[#8f96a0] mt-0.5 leading-snug">
                      Atur animasi gambar upload, elemen kanvas, partikel latar, dan transisi scroll.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAnimReplayKey((k) => k + 1)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#00c4cc]/15 hover:bg-[#00c4cc]/25 text-[#6df0f6] text-[10px] font-semibold cursor-pointer shrink-0"
                    title="Putar ulang seluruh animasi di kanvas"
                  >
                    <Play className="w-3 h-3" /> Putar
                  </button>
                </div>

                {/* 1. ANIMASI GAMBAR UPLOAD & ELEMEN TERPILIH */}
                <div className="space-y-2.5 p-2.5 rounded-xl bg-[#132024] border border-[#23484d]">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-[#6df0f6]">
                      Animasi Gambar &amp; Elemen
                    </p>
                    <button
                      type="button"
                      onClick={() => animTabImageUploadRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#00c4cc] hover:bg-[#00d6df] text-[#0e1318] text-[10px] font-bold cursor-pointer"
                    >
                      <Upload className="w-3 h-3" /> Upload Gambar
                    </button>
                    <input
                      ref={animTabImageUploadRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          readImageFile(
                            file,
                            (url) => {
                              handleAddElement('image', url, {
                                width: 130,
                                height: 130,
                                y: 46,
                                animation: 'float',
                              });
                              setAnimReplayKey((k) => k + 1);
                              showToast('Gambar diupload — pilih efek animasinya di bawah!');
                            },
                            showToast
                          );
                        }
                        e.target.value = '';
                      }}
                    />
                  </div>

                  {/* Active Target Badge or Quick Element Picker */}
                  {targetIsCustom || targetIsBlock ? (
                    <>
                      <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-[#0e171a] border border-[#00c4cc]/45">
                        <div className="min-w-0">
                          <p className="text-[9px] font-mono-data uppercase text-[#6df0f6]">
                            {targetIsCustom
                              ? selectedElement?.type === 'image'
                                ? 'Gambar Upload Terpilih'
                                : 'Elemen Kustom Terpilih'
                              : `Elemen Tema (${activeMeta.shortLabel})`}
                          </p>
                          <p className="text-[11px] font-semibold text-white truncate">
                            {targetIsCustom
                              ? selectedElement?.type === 'image'
                                ? 'Gambar / Stiker PNG'
                                : selectedElement?.type === 'shape'
                                  ? `Bentuk (${selectedElement.shapeKind ?? 'rect'})`
                                  : selectedElement?.content || selectedElement?.type
                              : selectedBlockMeta?.label}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedElementId('');
                            setSelectedBlockId('');
                          }}
                          className="text-[9.5px] text-[#9ba1a6] hover:text-white cursor-pointer shrink-0"
                        >
                          Ganti
                        </button>
                      </div>

                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[9.5px] font-semibold text-[#9adfe3]">Tanpa / Efek Masuk</span>
                          {activeAnimValue !== 'none' && (
                            <button
                              type="button"
                              onClick={() =>
                                applyTargetAnim({
                                  animation: 'none',
                                  animationDuration: undefined,
                                  animationDelay: undefined,
                                  animationLoop: undefined,
                                })
                              }
                              className="text-[9.5px] text-rose-300 hover:underline cursor-pointer"
                            >
                              Hapus Efek
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-2 gap-1">
                          <button
                            type="button"
                            onClick={() => applyTargetAnim({ animation: 'none' })}
                            className={`px-2 py-1.5 rounded-md text-[10px] border text-left cursor-pointer ${
                              activeAnimValue === 'none'
                                ? 'bg-[#00c4cc]/20 border-[#00c4cc] text-[#6df0f6] font-semibold'
                                : 'bg-[#182226] border-[#28484d] text-[#c7cdd6] hover:border-[#00c4cc]/50'
                            }`}
                          >
                            Tanpa Animasi
                          </button>
                          {entranceAnims.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => applyTargetAnim({ animation: opt.id })}
                              className={`px-2 py-1.5 rounded-md text-[10px] border text-left truncate cursor-pointer ${
                                activeAnimValue === opt.id
                                  ? 'bg-[#00c4cc]/20 border-[#00c4cc] text-[#6df0f6] font-semibold'
                                  : 'bg-[#182226] border-[#28484d] text-[#c7cdd6] hover:border-[#00c4cc]/50'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>

                        <p className="text-[9.5px] font-semibold text-[#9adfe3] pt-1">
                          Animasi Bergerak Terus (Loop)
                        </p>
                        <div className="grid grid-cols-2 gap-1">
                          {loopAnims.map((opt) => (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() => applyTargetAnim({ animation: opt.id })}
                              className={`px-2 py-1.5 rounded-md text-[10px] border text-left truncate cursor-pointer ${
                                activeAnimValue === opt.id
                                  ? 'bg-[#00c4cc]/20 border-[#00c4cc] text-[#6df0f6] font-semibold'
                                  : 'bg-[#182226] border-[#28484d] text-[#c7cdd6] hover:border-[#00c4cc]/50'
                              }`}
                            >
                              {opt.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      {activeAnimValue !== 'none' && (
                        <div className="space-y-2 pt-1.5 border-t border-[#23484d]">
                          <div className="grid grid-cols-2 gap-2 text-[10px]">
                            <label className="space-y-0.5 text-[#c7cdd6]">
                              <span>Durasi ({activeDuration.toFixed(1)}s)</span>
                              <input
                                type="range"
                                min={0.4}
                                max={8}
                                step={0.1}
                                value={activeDuration}
                                onChange={(e) =>
                                  applyTargetAnim({ animationDuration: Number(e.target.value) })
                                }
                                className="w-full accent-[#00c4cc]"
                              />
                            </label>
                            <label className="space-y-0.5 text-[#c7cdd6]">
                              <span>Jeda ({activeDelay.toFixed(1)}s)</span>
                              <input
                                type="range"
                                min={0}
                                max={4}
                                step={0.2}
                                value={activeDelay}
                                onChange={(e) =>
                                  applyTargetAnim({ animationDelay: Number(e.target.value) })
                                }
                                className="w-full accent-[#00c4cc]"
                              />
                            </label>
                          </div>

                          <div className="space-y-1">
                            <span className="text-[10px] text-[#c7cdd6]">Mode Putar</span>
                            <div className="grid grid-cols-3 gap-1">
                              {(
                                [
                                  { id: 'auto', label: 'Otomatis' },
                                  { id: 'once', label: '1x Masuk' },
                                  { id: 'infinite', label: 'Berulang' },
                                ] as const
                              ).map((m) => (
                                <button
                                  key={m.id}
                                  type="button"
                                  onClick={() => applyTargetAnim({ animationLoop: m.id })}
                                  className={`py-1 rounded text-[9.5px] border cursor-pointer ${
                                    activeLoop === m.id
                                      ? 'bg-[#00c4cc]/20 border-[#00c4cc] text-[#6df0f6] font-semibold'
                                      : 'bg-[#182226] border-[#28484d] text-[#c7cdd6]'
                                  }`}
                                >
                                  {m.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-[10px] text-[#9ba1a6] leading-snug">
                        Klik gambar/elemen langsung di kanvas atau pilih di bawah untuk memberi efek animasi:
                      </p>
                      {sectionElements.length > 0 && (
                        <div className="space-y-1">
                          <p className="text-[9.5px] font-semibold text-[#9adfe3]">
                            Elemen &amp; Gambar Upload ({activeMeta.shortLabel})
                          </p>
                          <div className="flex flex-wrap gap-1">
                            {sectionElements.map((el) => (
                              <button
                                key={el.id}
                                type="button"
                                onClick={() => {
                                  setSelectedElementId(el.id);
                                  setSelectedBlockId('');
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#182226] hover:border-[#00c4cc] border border-[#2c5459] text-[10px] text-white cursor-pointer"
                              >
                                <Zap className="w-2.5 h-2.5 text-[#00c4cc]" />
                                <span className="max-w-[115px] truncate">
                                  {el.type === 'image'
                                    ? 'Gambar Upload'
                                    : el.type === 'shape'
                                      ? `Bentuk (${el.shapeKind ?? 'rect'})`
                                      : el.content || el.type}
                                </span>
                                {el.animation && el.animation !== 'none' && (
                                  <span className="w-1.5 h-1.5 rounded-full bg-[#00c4cc]" />
                                )}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="space-y-1">
                        <p className="text-[9.5px] font-semibold text-[#9adfe3]">
                          Elemen Bawaan Halaman Ini
                        </p>
                        <div className="flex flex-wrap gap-1">
                          {activeSectionBlocks.map((b) => {
                            const hasAnim = Boolean(
                              activeSectionOverride.blocks?.[b.id]?.animation &&
                                activeSectionOverride.blocks?.[b.id]?.animation !== 'none'
                            );
                            return (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => {
                                  setSelectedBlockId(b.id);
                                  setSelectedElementId('');
                                }}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-[#1c1d20] hover:border-[#00c4cc] border border-[#353941] text-[10px] text-[#d1d5db] cursor-pointer"
                              >
                                <span>{b.label}</span>
                                {hasAnim && <span className="w-1.5 h-1.5 rounded-full bg-[#00c4cc]" />}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. EFEK ANIMASI LATAR (PARTIKEL AMBIEN) */}
                <div className="space-y-2 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
                  <div className="flex items-center justify-between">
                    <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-[#aeb4bc]">
                      Partikel Latar (Ambien)
                    </h4>
                    <label className="inline-flex items-center gap-1.5 text-[10px] text-[#c7cdd6] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={previewCanvasAmbient}
                        onChange={(e) => setPreviewCanvasAmbient(e.target.checked)}
                        className="w-3.5 h-3.5 accent-[#00c4cc]"
                      />
                      Preview
                    </label>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    {(Object.keys(ANIMATION_LABEL_MAP) as ThemeAnimationPreset[]).map((key) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() =>
                          applyDraft((prev) => ({
                            ...prev,
                            animationPreset: key,
                            animationLabel: ANIMATION_LABEL_MAP[key],
                          }))
                        }
                        className={`text-left px-2.5 py-1.5 rounded-lg text-[10.5px] border truncate cursor-pointer ${
                          (draft.animationPreset ?? 'none') === key
                            ? 'bg-[#00c4cc]/15 text-[#00c4cc] border-[#00c4cc] font-semibold'
                            : 'bg-[#1c1d20] text-[#d1d5db] border-[#353941] hover:border-[#00c4cc]/50'
                        }`}
                      >
                        {ANIMATION_LABEL_MAP[key]}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-1 pt-1">
                    <label className="text-[10px] text-[#aeb4bc]">Intensitas Gerak</label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {(['Tenang', 'Dinamis', 'Kaya Animasi'] as ThemeMotionLevel[]).map((lvl) => (
                        <button
                          key={lvl}
                          type="button"
                          onClick={() => applyDraft((prev) => ({ ...prev, motionLevel: lvl }))}
                          className={`px-2 py-1.5 rounded-lg text-[10px] border cursor-pointer ${
                            (draft.motionLevel ?? 'Dinamis') === lvl
                              ? 'bg-[#00c4cc]/15 text-[#00c4cc] border-[#00c4cc] font-semibold'
                              : 'bg-[#1c1d20] text-[#d1d5db] border-[#353941]'
                          }`}
                        >
                          {lvl}
                        </button>
                      ))}
                    </div>
                  </div>

                  <label className="flex items-center justify-between pt-1 cursor-pointer">
                    <span className="text-[10.5px] text-[#d1d5db]">Aktifkan Partikel di Sampul Awal</span>
                    <input
                      type="checkbox"
                      checked={Boolean(custom.enableAmbientOnCover)}
                      onChange={(e) => updateCustom({ enableAmbientOnCover: e.target.checked })}
                      className="w-3.5 h-3.5 accent-[#00c4cc]"
                    />
                  </label>
                </div>

                {/* 3. TRANSISI SCROLL & GERAK FOTO TEMA */}
                <div className="space-y-2.5 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
                  <div className="space-y-1">
                    <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-[#aeb4bc]">
                      Transisi Scroll Halaman
                    </h4>
                    <div className="grid grid-cols-1 gap-1">
                      {SECTION_SCROLL_TRANSITION_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() =>
                            updateCustom({ scrollTransition: opt.id as SectionScrollTransition })
                          }
                          className={`text-left px-2.5 py-1.5 rounded-lg border cursor-pointer ${
                            (custom.scrollTransition ?? 'luxury') === opt.id
                              ? 'bg-[#00c4cc]/15 border-[#00c4cc] text-[#6df0f6]'
                              : 'bg-[#1c1d20] border-[#353941] text-[#d1d5db]'
                          }`}
                        >
                          <p className="text-[10.5px] font-semibold">{opt.label}</p>
                          <p className="text-[9px] text-[#8f96a0] leading-tight">{opt.description}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="space-y-1 pt-1 border-t border-[#353941]">
                    <h4 className="text-[10.5px] font-bold uppercase tracking-wider text-[#aeb4bc]">
                      Efek Gerak Foto Bawaan Tema
                    </h4>
                    <div className="grid grid-cols-2 gap-1">
                      {PHOTO_MOTION_OPTIONS.map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            updateCustom({ photoMotion: opt.id as PhotoMotionPreset });
                            setAnimReplayKey((k) => k + 1);
                          }}
                          className={`px-2 py-1.5 rounded-lg text-[10px] border cursor-pointer ${
                            (custom.photoMotion ?? 'none') === opt.id
                              ? 'bg-[#00c4cc]/15 border-[#00c4cc] text-[#6df0f6] font-semibold'
                              : 'bg-[#1c1d20] border-[#353941] text-[#d1d5db]'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}

          {/* TAB 8: IDENTITAS & HARGA TEMA */}
          {sidebarTab === 'info' && (
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#00c4cc]">
                Identitas &amp; Harga Tema
              </h3>
              <div className="space-y-1">
                <label className="text-[11px] text-[#aeb4bc]">Nama Tema</label>
                <input
                  type="text"
                  value={draft.name}
                  onChange={(e) => applyDraft((prev) => ({ ...prev, name: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] text-[#aeb4bc]">Kategori</label>
                  <select
                    value={draft.category}
                    onChange={(e) => applyDraft((prev) => ({ ...prev, category: e.target.value as ThemeCategory }))}
                    className="w-full px-2 py-2 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white"
                  >
                    <option value="Adat">Adat</option>
                    <option value="Minimalis">Minimalis</option>
                    <option value="Animasi">Animasi</option>
                    <option value="Modern">Modern</option>
                    <option value="Luxury">Luxury</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#aeb4bc]">Sub-Kategori</label>
                  <input
                    type="text"
                    value={draft.regionLabel ?? ''}
                    onChange={(e) => applyDraft((prev) => ({ ...prev, regionLabel: e.target.value }))}
                    className="w-full px-2 py-2 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#aeb4bc]">Badge Katalog</label>
                <input
                  type="text"
                  value={custom.badgeLabel !== undefined ? custom.badgeLabel : 'Baru'}
                  onChange={(e) => updateCustom({ badgeLabel: e.target.value })}
                  placeholder="Kosongkan untuk sembunyi"
                  className="w-full px-3 py-2 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white"
                />
              </div>
              <div className="space-y-1">
                <label className="text-[11px] text-[#aeb4bc]">Deskripsi</label>
                <textarea
                  rows={3}
                  value={draft.description}
                  onChange={(e) => applyDraft((prev) => ({ ...prev, description: e.target.value }))}
                  className="w-full px-3 py-2 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white resize-none"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] text-[#aeb4bc]">Harga Basic</label>
                  <input
                    type="number"
                    min={0}
                    value={draft.priceBasic}
                    onChange={(e) => applyDraft((prev) => ({ ...prev, priceBasic: Number(e.target.value) }))}
                    className="w-full px-2 py-2 rounded-lg bg-[#26282c] border border-[#353941] text-xs font-mono-data text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[#aeb4bc]">Harga Eksklusif</label>
                  <input
                    type="number"
                    min={0}
                    value={draft.priceExclusive}
                    onChange={(e) => applyDraft((prev) => ({ ...prev, priceExclusive: Number(e.target.value) }))}
                    className="w-full px-2 py-2 rounded-lg bg-[#26282c] border border-[#353941] text-xs font-mono-data text-white"
                  />
                </div>
              </div>
              {existingInvitations.length > 0 && (
                <div className="space-y-1 pt-2 border-t border-[#32363e]">
                  <label className="text-[11px] text-[#aeb4bc]">Contoh Data Undangan</label>
                  <select
                    value={draft.sampleSlug}
                    onChange={(e) => {
                      const nextSlug = e.target.value;
                      applyDraft((prev) => ({ ...prev, sampleSlug: nextSlug }));
                      syncInvitationBySlug(nextSlug);
                    }}
                    className="w-full px-2 py-2 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white"
                  >
                    {existingInvitations.map((inv) => (
                      <option key={inv.id} value={inv.slug}>
                        /{inv.slug} — {inv.groom.nickname} &amp; {inv.bride.nickname}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Center Stage: Page Filmstrip + Toolbar + Interactive Phone Artboard */}
        <div className="flex-1 bg-[#14161a] flex flex-col min-w-0 min-h-0">
          {/* Canva-style Page Filmstrip across ALL 10 Invitation Sections */}
          <div className="bg-[#191b20] border-b border-[#272a31] px-3 py-2 flex items-center gap-1.5 overflow-x-auto shrink-0">
            <button
              type="button"
              disabled={activeSectionIdx <= 0}
              onClick={() => handleSwitchSection(orderedSectionMeta[activeSectionIdx - 1].id)}
              className="p-1.5 rounded-lg bg-[#24272e] text-[#c7cdd6] hover:text-white disabled:opacity-30 cursor-pointer shrink-0"
              title="Halaman sebelumnya"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto no-scrollbar">
              {orderedSectionMeta.map((sec, idx) => {
                const active = sec.id === activeSectionId;
                const elCount = allElements.filter((e) => e.sectionId === sec.id).length;
                const isHidden = Boolean(custom.sections?.[sec.id]?.hidden);
                return (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => handleSwitchSection(sec.id)}
                    className={`relative inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer shrink-0 ${
                      active
                        ? 'bg-[#00c4cc] text-[#0e1318] font-bold shadow-sm'
                        : 'bg-[#23262d] text-[#b6bcc4] hover:bg-[#2f333d] hover:text-white'
                    } ${isHidden ? 'opacity-50' : ''}`}
                  >
                    <span className="text-[9.5px] font-mono-data opacity-70">{idx + 1}</span>
                    <span className={isHidden ? 'line-through' : ''}>{sec.shortLabel}</span>
                    {elCount > 0 && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          active ? 'bg-[#0e1318]' : 'bg-[#00c4cc]'
                        }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              disabled={activeSectionIdx >= orderedSectionMeta.length - 1}
              onClick={() => handleSwitchSection(orderedSectionMeta[activeSectionIdx + 1].id)}
              className="p-1.5 rounded-lg bg-[#24272e] text-[#c7cdd6] hover:text-white disabled:opacity-30 cursor-pointer shrink-0"
              title="Halaman berikutnya"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Stage Utility Bar */}
          <div className="min-h-10 px-3 sm:px-4 py-1.5 border-b border-[#24272d] bg-[#16181d] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <p className="text-[11px] text-[#9ba1a6] truncate min-w-0 flex-1">
              {viewMode === 'editor'
                ? `Hal ${activeSectionIdx + 1}/${orderedSectionMeta.length} · ${activeMeta.label} — klik & drag blok/elemen.`
                : 'Preview Penuh — klik tab halaman di atas untuk melompat ke bagian tersebut.'}
            </p>
            <div className="flex items-center gap-1.5 shrink-0">
              {viewMode === 'preview' && (
                <button
                  type="button"
                  onClick={() => setPreviewCoverOpen((v) => !v)}
                  className="px-2.5 py-1 rounded bg-[#2a2e36] hover:bg-[#353b45] text-[11px] text-white cursor-pointer mr-1"
                >
                  {previewCoverOpen ? 'Lihat Sampul' : 'Buka Undangan'}
                </button>
              )}

              {/* Canva-style Zoom Out / Slider / Reset / Zoom In / Fit Screen (active in BOTH Canvas & Preview) */}
              <div className="inline-flex items-center gap-1 bg-[#1e2128] border border-[#2f343f] rounded-lg px-1.5 py-0.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => clampZoom(z - 10))}
                  disabled={zoom <= MIN_ZOOM}
                  className="p-1 rounded hover:bg-[#2d323d] text-[#c7cdd6] hover:text-white disabled:opacity-35 cursor-pointer"
                  title="Perkecil Kanvas (Zoom Out · Ctrl -)"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  min={MIN_ZOOM}
                  max={MAX_ZOOM}
                  step={5}
                  value={zoom}
                  onChange={(e) => setZoom(clampZoom(Number(e.target.value)))}
                  aria-label="Zoom kanvas"
                  className="hidden sm:block w-20 accent-[#00c4cc] cursor-pointer"
                />
                <button
                  type="button"
                  onClick={() => setZoom(100)}
                  className="text-[10.5px] font-mono-data text-[#e5e7eb] hover:text-[#00c4cc] w-10 text-center cursor-pointer"
                  title="Reset Zoom ke 100% (Ctrl 0)"
                >
                  {zoom}%
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => clampZoom(z + 10))}
                  disabled={zoom >= MAX_ZOOM}
                  className="p-1 rounded hover:bg-[#2d323d] text-[#c7cdd6] hover:text-white disabled:opacity-35 cursor-pointer"
                  title="Perbesar Kanvas (Zoom In · Ctrl +)"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleFitZoom}
                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-[#2d323d] text-[10px] text-[#00c4cc] font-semibold cursor-pointer border-l border-[#2f343f] ml-0.5 pl-2"
                  title="Sesuaikan ukuran kanvas agar pas di layar"
                >
                  <Maximize2 className="w-3 h-3" />
                  <span className="hidden md:inline">Pas</span>
                </button>
              </div>

              {viewMode === 'editor' && (
                <>
                  <button
                    type="button"
                    onClick={() => setAnimReplayKey((k) => k + 1)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#262930] text-[#6df0f6] hover:text-white text-[11px] cursor-pointer"
                    title="Putar ulang animasi pada halaman aktif"
                  >
                    <Play className="w-3 h-3" /> Putar Animasi
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowGrid((v) => !v)}
                    className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] cursor-pointer ${
                      showGrid ? 'bg-[#00c4cc]/20 text-[#00c4cc]' : 'bg-[#262930] text-[#b6bcc4] hover:text-white'
                    }`}
                  >
                    <Grid className="w-3 h-3" /> Grid
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Scroll-safe Zoomable White Phone Artboard */}
          <div ref={stageViewportRef} className="flex-1 overflow-auto p-6">
            <div className="min-w-full min-h-full flex">
              <div
                className="m-auto relative shrink-0 transition-[width,height] duration-150 ease-out"
                style={{
                  width: `${Math.round(BASE_PHONE_W * (zoom / 100))}px`,
                  height: `${Math.round(BASE_PHONE_H * (zoom / 100))}px`,
                }}
              >
                <div
                  style={{
                    width: `${BASE_PHONE_W}px`,
                    height: `${BASE_PHONE_H}px`,
                    transform: `scale(${zoom / 100})`,
                    transformOrigin: 'top left',
                    transition: 'transform 150ms ease-out',
                  }}
                  className="relative rounded-[42px] bg-[#FAF9F7] p-[9px] shadow-[0_24px_60px_rgba(0,0,0,0.45)] border border-white ring-1 ring-black/15"
                >
                  {viewMode === 'preview' && effectiveInvitation ? (
                    <div className="w-full h-full rounded-[33px] overflow-hidden relative bg-white">
                      <InvitationView
                        invitation={effectiveInvitation}
                        theme={draft}
                        guestName="Budi Santoso"
                        rsvps={[]}
                        onSubmitRsvp={() => showToast('Simulasi RSVP terkirim!')}
                        embedded
                        externalCoverOpen={previewCoverOpen}
                        onCoverOpenChange={setPreviewCoverOpen}
                        focusSectionId={activeSectionId}
                      />
                    </div>
                  ) : (
                    <div
                      ref={canvasRef}
                      onPointerDown={() => {
                        setSelectedElementId('');
                        setSelectedBlockId('');
                      }}
                      onPointerUp={stopDragging}
                      onPointerLeave={stopDragging}
                      onPointerMove={handleCanvasPointerMove}
                      className="relative w-full h-full rounded-[33px] overflow-hidden touch-none"
                      style={{ backgroundColor: activeSectionOverride.bgColor ?? draft.palette.bg }}
                    >
                      {/* Live accurate preview of ANY of the 10 invitation sections (all built-in blocks draggable & animated!) */}
                      <CanvasSectionPreview
                        sectionId={activeSectionId}
                        theme={draft}
                        invitation={effectiveInvitation}
                        interactive
                        selectedBlockId={selectedBlockId}
                        animReplayKey={animReplayKey}
                        onBlockPointerDown={handleBlockPointerDown}
                      />

                      {/* Live Ambient Particle Effect inside Kanvas Studio */}
                      {previewCanvasAmbient && (
                        <LuxuryAmbientLayer
                          embedded
                          accentColor={activeSectionOverride.accentColor ?? draft.palette.accent}
                          isDark={draft.palette.isDark}
                          animationPreset={draft.animationPreset ?? 'gold-dust'}
                          motionLevel={
                            draft.motionLevel ??
                            (draft.category === 'Animasi' ? 'Kaya Animasi' : 'Dinamis')
                          }
                        />
                      )}

                      {/* Grid overlay */}
                      {showGrid && (
                        <div className="pointer-events-none absolute inset-0 z-10 grid grid-cols-3 grid-rows-3 opacity-25">
                          {Array.from({ length: 9 }).map((_, idx) => (
                            <div key={idx} className="border border-[#00c4cc]" />
                          ))}
                        </div>
                      )}

                      {/* Magnetic Snap-to-Center Guides */}
                      {snapGuideX && (
                        <div className="pointer-events-none absolute inset-y-0 left-1/2 -translate-x-1/2 w-[1.5px] bg-[#00c4cc] z-50" />
                      )}
                      {snapGuideY && (
                        <div className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1.5px] bg-[#00c4cc] z-50" />
                      )}

                      {/* Interactive Draggable Elements for Active Section */}
                      {sectionElements.map((el) => (
                        <CanvasElementNode
                          key={`${el.id}-${el.animation || 'none'}-${el.animationDuration ?? ''}-${el.animationDelay ?? ''}-${el.animationLoop ?? ''}-${animReplayKey}`}
                          el={el}
                          fallbackTextColor={activeSectionOverride.textColor ?? draft.palette.text}
                          fallbackAccentColor={activeSectionOverride.accentColor ?? draft.palette.accent}
                          interactive
                          isSelected={el.id === selectedElementId}
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setSelectedBlockId('');
                            setSelectedElementId(el.id);
                            if (sidebarTab !== 'animation') {
                              setSidebarTab('elements');
                            }
                            if (!el.locked) setIsDragging(true);
                          }}
                        />
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showCreateModal && (
        <CreateFromScratchModal
          currentTheme={draft}
          existingSlugs={existingInvitations.map((inv) => inv.slug)}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateFromScratch}
        />
      )}
    </div>
  );
};
