import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bold,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  FileEdit,
  FilePlus2,
  Grid,
  Image as ImageIcon,
  Italic,
  Layers,
  Layout,
  Lock,
  Maximize2,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Search,
  SlidersHorizontal,
  Sparkles,
  Square,
  Trash2,
  Type,
  Undo2,
  Unlock,
  Upload,
  Users,
  X,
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
  CustomFeaturePage,
  ElementAnimationLayer,
  Invitation,
  InvitationFeaturesConfig,
  InvitationFeatureWidgetKind,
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
  getAnimationLayersKey,
  hasBlockTransform,
  PHOTO_MOTION_OPTIONS,
  resolveAnimationLayers,
  resolveBodySectionOrder,
  SECTION_BLOCKS_META,
  SECTION_SCROLL_TRANSITION_OPTIONS,
} from './CanvasElementRenderer';
import { CanvasFeaturesTab } from './CanvasFeaturesTab';
import { CanvasInvitationDataTab } from './CanvasInvitationDataTab';
import { CanvasSectionPreview } from './CanvasSectionPreview';
import { CreateFromScratchModal } from './CreateFromScratchModal';
import {
  CUSTOM_FEATURE_PAGE_BLOCKS_META,
  CUSTOM_FEATURE_PAGE_PRESETS,
  CustomFeaturePageView,
} from './CustomFeaturePageView';
import { ElementAnimationEditor } from './ElementAnimationEditor';
import { FEATURE_WIDGET_CATALOG } from './FeatureWidgetView';
import { InvitationView } from './InvitationView';
import { LuxuryAmbientLayer } from './LuxuryAmbientLayer';
import { hasRealCanvasOverrides, isCoreThemeId } from './themes/themeRegistry';

interface ThemeDesignerStudioProps {
  existingThemes: ThemeTemplate[];
  existingInvitations?: Invitation[];
  onSaveTheme: (theme: ThemeTemplate) => boolean | void | Promise<boolean | void>;
  onSaveInvitation?: (inv: Invitation, previousSlug?: string) => boolean | void | Promise<boolean | void>;
  onSelectCreatedTheme?: (name: string) => void;
  onSetAsHeroMockup?: (theme: ThemeTemplate) => boolean | void | Promise<boolean | void>;
  fullViewport?: boolean;
  onBackToAdmin?: () => void;
  onNavigateHome?: () => void;
}

type SidebarTab =
  | 'page'
  | 'data'
  | 'features'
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
  { label: 'Great Vibes (Kaligrafi Sambung)', value: 'Great Vibes, cursive' },
  { label: 'Cinzel (Romawi Klasik Kerajaan)', value: 'Cinzel, serif' },
  { label: 'Lora (Serif Sastra Lembut)', value: 'Lora, serif' },
  { label: 'Dancing Script (Cursive Anggun)', value: 'Dancing Script, cursive' },
  { label: 'Pinyon Script (Kaligrafi Eksklusif)', value: 'Pinyon Script, cursive' },
  { label: 'Montserrat (Modern Geometris)', value: 'Montserrat, sans-serif' },
  { label: 'Plus Jakarta Sans (Sans Bersih)', value: 'Plus Jakarta Sans, sans-serif' },
  { label: 'Inter (Sans Pro Universal)', value: 'Inter, sans-serif' },
  { label: 'Aboreto (Display Estetik Unik)', value: 'Aboreto, cursive' },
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
  id: 'none' | 'oval-gold' | 'pavilion' | 'arch-floral' | 'arch-starlight';
  label: string;
}> = [
  { id: 'none', label: 'Tanpa Bingkai (Normal)' },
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

      {value.trim() && (
        <div className="relative h-16 w-full rounded-lg overflow-hidden border border-[#3a3f48] bg-[#18191b]">
          <img src={value.trim()} alt={label} referrerPolicy="no-referrer" className="w-full h-full object-contain" />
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
  fullViewport = false,
  onBackToAdmin,
  onNavigateHome,
}) => {
  const firstTheme = existingThemes[0];
  const makeFallbackTheme = (): ThemeTemplate => ({
    id: `theme-custom-${Date.now()}`,
    name: 'Tema Kustom Baru',
    category: 'Sora',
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
  const [drawerCollapsed, setDrawerCollapsed] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<CanvasSectionId>('cover');
  const [activeCustomPageId, setActiveCustomPageId] = useState<string>('');
  const [showAddPageMenu, setShowAddPageMenu] = useState(false);
  const [pageSearchQuery, setPageSearchQuery] = useState('');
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
  const [editorPreviewMode, setEditorPreviewMode] = useState<'live-theme' | 'canvas'>(() =>
    firstTheme &&
    !hasRealCanvasOverrides(firstTheme) &&
    !firstTheme.id.startsWith('theme-scratch-')
      ? 'live-theme'
      : 'canvas'
  );
  const isDirtyRef = useRef(false);
  const lastSyncedThemeSigRef = useRef<string>(
    firstTheme ? `${firstTheme.id}|${firstTheme.updatedAt ?? ''}|${firstTheme.name}` : ''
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
  const customPageBgUploadRef = useRef<HTMLInputElement | null>(null);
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
    isDirtyRef.current = true;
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
    isDirtyRef.current = false;
    lastSyncedThemeSigRef.current = `${target.id}|${target.updatedAt ?? ''}|${target.name}`;
    setSelectedThemeId(target.id);
    setDraft(structuredClone(target));
    setEditorPreviewMode(
      !hasRealCanvasOverrides(target) && !target.id.startsWith('theme-scratch-')
        ? 'live-theme'
        : 'canvas'
    );
    setHistoryPast([]);
    setHistoryFuture([]);
    setSelectedElementId('');
    setSelectedBlockId('');
    setActiveCustomPageId('');
    setShowAddPageMenu(false);
    setPreviewCoverOpen(false);
    syncInvitationBySlug(target.sampleSlug);
    showToast(`Tema "${target.name}" dimuat ke Studio.`);
  };

  useEffect(() => {
    if (existingThemes.length === 0) return;
    const matched = existingThemes.find((t) => t.id === selectedThemeId);
    if (!matched) {
      const next = existingThemes[0];
      isDirtyRef.current = false;
      lastSyncedThemeSigRef.current = `${next.id}|${next.updatedAt ?? ''}|${next.name}`;
      setSelectedThemeId(next.id);
      setDraft(structuredClone(next));
      setEditorPreviewMode(
        !hasRealCanvasOverrides(next) && !next.id.startsWith('theme-scratch-')
          ? 'live-theme'
          : 'canvas'
      );
      setHistoryPast([]);
      setHistoryFuture([]);
      syncInvitationBySlug(next.sampleSlug);
      return;
    }
    const nextSig = `${matched.id}|${matched.updatedAt ?? ''}|${matched.name}`;
    if (!isDirtyRef.current && nextSig !== lastSyncedThemeSigRef.current) {
      lastSyncedThemeSigRef.current = nextSig;
      setDraft(structuredClone(matched));
      setEditorPreviewMode(
        !hasRealCanvasOverrides(matched) && !matched.id.startsWith('theme-scratch-')
          ? 'live-theme'
          : 'canvas'
      );
    }
  }, [existingThemes, selectedThemeId, syncInvitationBySlug]);

  useEffect(() => {
    if (isDirtyRef.current || !selectedInvSlug) return;
    const matchedInv = existingInvitations.find((inv) => inv.slug === selectedInvSlug);
    if (!matchedInv) return;
    if (invDraft && matchedInv.updatedAt && matchedInv.updatedAt !== invDraft.updatedAt) {
      setInvDraft(structuredClone(matchedInv));
    }
  }, [existingInvitations, selectedInvSlug, invDraft]);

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
  const [manualFontInput, setManualFontInput] = useState('');
  const userCustomFonts = useMemo(() => custom.customFonts ?? [], [custom.customFonts]);
  const ALL_FONT_OPTIONS = useMemo(() => {
    const customOpts = userCustomFonts.map((name) => ({
      label: `${name} (Manual)`,
      value: `${name}, sans-serif`,
    }));
    return [...FONT_OPTIONS, ...customOpts];
  }, [userCustomFonts]);

  const handleAddManualFont = () => {
    const name = manualFontInput.trim();
    if (!name) return;
    const currentFonts = custom.customFonts ?? [];
    if (currentFonts.includes(name)) {
      showToast(`Font "${name}" sudah ada.`);
      return;
    }
    const linkId = `google-font-${name.toLowerCase().replace(/\s+/g, '-')}`;
    if (!document.getElementById(linkId)) {
      const link = document.createElement('link');
      link.id = linkId;
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css2?family=${encodeURIComponent(name)}:ital,wght@0,400;0,600;0,700;1,400&display=swap`;
      document.head.appendChild(link);
    }
    updateCustom({ customFonts: [...currentFonts, name] });
    setManualFontInput('');
    showToast(`Font manual "${name}" berhasil ditambahkan!`);
  };

  const customPages: CustomFeaturePage[] = custom.customPages ?? [];
  const activeCustomPage = useMemo(
    () => (activeCustomPageId ? customPages.find((cp) => cp.id === activeCustomPageId) ?? null : null),
    [customPages, activeCustomPageId]
  );
  const effectiveSectionKey: string = activeCustomPage ? activeCustomPage.id : activeSectionId;
  const allElements: CustomCanvasElement[] = custom.canvasElements ?? [];
  const sectionElements = useMemo(
    () => allElements.filter((el) => el.sectionId === effectiveSectionKey),
    [allElements, effectiveSectionKey]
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
  const filmstripItems = useMemo(() => {
    const items: Array<
      | { kind: 'builtin'; id: CanvasSectionId; label: string; shortLabel: string; hidden: boolean }
      | { kind: 'custom'; id: string; label: string; shortLabel: string; hidden: boolean; page: CustomFeaturePage }
    > = [];
    orderedSectionMeta.forEach((sec) => {
      if (sec.id === 'footer') {
        customPages.forEach((cp) => {
          const fallbackShort = CUSTOM_FEATURE_PAGE_PRESETS[cp.featureKind]?.shortLabel ?? cp.featureKind;
          const chipText = cp.heading?.trim() || fallbackShort;
          items.push({
            kind: 'custom',
            id: cp.id,
            label: chipText,
            shortLabel: chipText.length > 16 ? `${chipText.slice(0, 15)}…` : chipText,
            hidden: Boolean(cp.hidden),
            page: cp,
          });
        });
      }
      if (!custom.sections?.[sec.id]?.hidden) {
        items.push({
          kind: 'builtin',
          id: sec.id,
          label: sec.label,
          shortLabel: sec.shortLabel,
          hidden: false,
        });
      }
    });
    return items;
  }, [orderedSectionMeta, customPages, custom.sections]);
  const CORE_ADD_PAGE_IDS: CanvasSectionId[] = [
    'cover',
    'hero',
    'quote',
    'couple',
    'events',
    'footer',
  ];
  const OTHER_BUILTIN_IDS: CanvasSectionId[] = [];
  const activeMeta = CANVAS_SECTION_META.find((m) => m.id === activeSectionId) ?? CANVAS_SECTION_META[0];
  const activeFilmstripIdx = filmstripItems.findIndex((item) => item.id === effectiveSectionKey);
  const activePageLabel = activeCustomPage
    ? `Halaman Khusus · ${activeCustomPage.heading || CUSTOM_FEATURE_PAGE_PRESETS[activeCustomPage.featureKind]?.shortLabel || activeCustomPage.featureKind}`
    : activeMeta.label;
  const activeSectionOverride: SectionDesignOverride = custom.sections?.[activeSectionId] ?? {};
  const activeBlockMap: Record<string, BlockTransform> = activeCustomPage
    ? (activeCustomPage.blocks ?? {})
    : (activeSectionOverride.blocks ?? {});
  const activeSectionBlocks = activeCustomPage
    ? CUSTOM_FEATURE_PAGE_BLOCKS_META
    : SECTION_BLOCKS_META[activeSectionId];
  const selectedBlockMeta = activeSectionBlocks.find((b) => b.id === selectedBlockId) ?? null;
  const selectedBlockTransform: BlockTransform = selectedBlockId
    ? (activeBlockMap[selectedBlockId] ?? {})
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
      if (activeCustomPage) {
        const targetId = activeCustomPage.id;
        applyDraft((prev) => {
          const pages = prev.customDesign?.customPages ?? [];
          return {
            ...prev,
            customDesign: {
              ...(prev.customDesign ?? {}),
              customPages: pages.map((cp) => {
                if (cp.id !== targetId) return cp;
                const currBlocks = cp.blocks ?? {};
                const nextBlock: BlockTransform = { ...(currBlocks[blockId] ?? {}), ...patch };
                return {
                  ...cp,
                  blocks: {
                    ...currBlocks,
                    [blockId]: nextBlock,
                  },
                };
              }),
            },
          };
        }, recordHistory);
        return;
      }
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
    [applyDraft, activeSectionId, activeCustomPage]
  );

  const resetBlock = (blockId: string) => {
    if (activeCustomPage) {
      const targetId = activeCustomPage.id;
      applyDraft((prev) => {
        const pages = prev.customDesign?.customPages ?? [];
        return {
          ...prev,
          customDesign: {
            ...(prev.customDesign ?? {}),
            customPages: pages.map((cp) => {
              if (cp.id !== targetId) return cp;
              const nextBlocks = { ...(cp.blocks ?? {}) };
              delete nextBlocks[blockId];
              return { ...cp, blocks: nextBlocks };
            }),
          },
        };
      });
      showToast('Posisi blok dikembalikan ke awal.');
      return;
    }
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
    const tr = activeBlockMap[blockId] ?? {};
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
        customDesign:
          patch.accent !== undefined
            ? { ...(prev.customDesign ?? {}), accentColor: patch.accent }
            : prev.customDesign,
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
    const secItems = allElements.filter((e) => e.sectionId === effectiveSectionKey);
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
    const normalized = next.map((e) => (e.sectionId === effectiveSectionKey ? { ...e, zIndex: z++ } : e));
    updateCustom({ canvasElements: normalized });
  };

  const handleAddElement = (
    type: CustomCanvasElement['type'],
    content: string,
    opts?: Partial<CustomCanvasElement>
  ) => {
    const maxZ = sectionElements.reduce((m, e) => Math.max(m, e.zIndex ?? 20), 20);
    const targetLabel = activeCustomPage
      ? (activeCustomPage.heading || CUSTOM_FEATURE_PAGE_PRESETS[activeCustomPage.featureKind]?.shortLabel || 'Halaman Khusus')
      : activeMeta.shortLabel;
    const newEl: CustomCanvasElement = {
      id: `${type}-${Date.now()}`,
      sectionId: effectiveSectionKey,
      type,
      content,
      x: 50,
      y: type === 'sticker' ? 22 : type === 'divider' ? 74 : type === 'shape' ? 50 : 38,
      fontSize: type === 'sticker' ? 26 : type === 'divider' ? 12 : 18,
      color:
        type === 'divider'
          ? (activeCustomPage?.accentColor ?? activeSectionOverride.accentColor ?? draft.palette.accent)
          : (activeCustomPage?.textColor ?? activeSectionOverride.textColor ?? draft.palette.text),
      fontFamily: type === 'divider' ? 'JetBrains Mono, monospace' : 'Cormorant Garamond, serif',
      fontWeight: type === 'text' ? '600' : '400',
      align: 'center',
      opacity: 1,
      rotation: 0,
      zIndex: maxZ + 1,
      ...opts,
    };
    updateCustom({ canvasElements: [...allElements, newEl] });
    setEditorPreviewMode('canvas');
    setSelectedElementId(newEl.id);
    showToast(`Elemen ditambahkan ke halaman "${targetLabel}".`);
  };

  const handleSwitchSection = (nextId: CanvasSectionId) => {
    setActiveSectionId(nextId);
    setActiveCustomPageId('');
    setShowAddPageMenu(false);
    setSelectedElementId('');
    setSelectedBlockId('');
    if (viewMode === 'preview' || editorPreviewMode === 'live-theme') {
      setPreviewCoverOpen(nextId !== 'cover');
    }
  };

  const handleSelectCustomPage = (pageId: string) => {
    setActiveCustomPageId(pageId);
    setEditorPreviewMode('canvas');
    setShowAddPageMenu(false);
    setSelectedElementId('');
    setSelectedBlockId('');
    if (viewMode === 'preview') {
      setPreviewCoverOpen(true);
    }
  };

  const handleCreateFeaturePage = (kind: InvitationFeatureWidgetKind) => {
    const preset = CUSTOM_FEATURE_PAGE_PRESETS[kind];
    const existingCount = customPages.filter((cp) => cp.featureKind === kind).length;
    const newPage: CustomFeaturePage = {
      id: `page-${kind}-${Date.now()}`,
      featureKind: kind,
      eyebrow: preset.eyebrow,
      heading: existingCount > 0 ? `${preset.heading} ${existingCount + 1}` : preset.heading,
      description: preset.description,
      bgOpacity: 0.25,
    };
    applyDraft(
      (prev) => ({
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          customPages: [...(prev.customDesign?.customPages ?? []), newPage],
        },
      }),
      true
    );
    setActiveCustomPageId(newPage.id);
    setShowAddPageMenu(false);
    setSelectedElementId('');
    setSelectedBlockId('');
    setSidebarTab('page');
    setViewMode('editor');
    showToast(`Halaman khusus "${newPage.heading}" berhasil dibuat!`);
  };

  const handleUpdateCustomPage = (pageId: string, patch: Partial<CustomFeaturePage>) => {
    applyDraft(
      (prev) => ({
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          customPages: (prev.customDesign?.customPages ?? []).map((cp) =>
            cp.id === pageId ? { ...cp, ...patch } : cp
          ),
        },
      }),
      true
    );
  };

  const handleMoveCustomPage = (pageId: string, dir: 'up' | 'down') => {
    applyDraft((prev) => {
      const list = [...(prev.customDesign?.customPages ?? [])];
      const idx = list.findIndex((cp) => cp.id === pageId);
      if (idx < 0) return prev;
      const targetIdx = dir === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= list.length) return prev;
      const [moved] = list.splice(idx, 1);
      list.splice(targetIdx, 0, moved);
      return {
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          customPages: list,
        },
      };
    }, true);
  };

  const handleDeleteCustomPage = (pageId: string) => {
    const target = customPages.find((cp) => cp.id === pageId);
    const remainingPages = customPages.filter((cp) => cp.id !== pageId);
    applyDraft(
      (prev) => ({
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          customPages: (prev.customDesign?.customPages ?? []).filter((cp) => cp.id !== pageId),
          canvasElements: (prev.customDesign?.canvasElements ?? []).filter(
            (el) => el.sectionId !== pageId
          ),
        },
      }),
      true
    );
    if (activeCustomPageId === pageId) {
      if (remainingPages.length > 0) {
        setActiveCustomPageId(remainingPages[remainingPages.length - 1].id);
      } else {
        setActiveCustomPageId('');
        const firstVisible = orderedSectionMeta.find((s) => !custom.sections?.[s.id]?.hidden);
        if (firstVisible) setActiveSectionId(firstVisible.id);
      }
    }
    setSelectedElementId('');
    showToast(`Halaman khusus "${target?.heading ?? ''}" dihapus.`);
  };

  const handleHideAnimationPreset = (presetId: string) => {
    applyDraft((prev) => {
      const curr = prev.customDesign?.hiddenAnimationPresets ?? [];
      if (curr.includes(presetId)) return prev;
      return {
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          hiddenAnimationPresets: [...curr, presetId],
        },
      };
    }, true);
    showToast('Efek dihapus dari daftar. Klik "Pulihkan" jika ingin memunculkannya lagi.');
  };

  const handleRestoreAllAnimationPresets = () => {
    applyDraft(
      (prev) => ({
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          hiddenAnimationPresets: [],
        },
      }),
      true
    );
    showToast('Semua daftar efek animasi bawaan dipulihkan.');
  };

  const handleSaveCustomAnimationPreset = (layer: ElementAnimationLayer) => {
    applyDraft(
      (prev) => ({
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          customAnimationPresets: [...(prev.customDesign?.customAnimationPresets ?? []), layer],
        },
      }),
      true
    );
  };

  const handleDeleteCustomAnimationPreset = (presetId: string) => {
    applyDraft(
      (prev) => ({
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          customAnimationPresets: (prev.customDesign?.customAnimationPresets ?? []).filter(
            (p) => p.id !== presetId
          ),
        },
      }),
      true
    );
    showToast('Preset animasi manual dihapus dari daftar.');
  };

  const handleDeleteAllCustomPages = () => {
    const removedIds = new Set(customPages.map((cp) => cp.id));
    if (removedIds.size === 0) return;
    applyDraft(
      (prev) => ({
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          customPages: [],
          canvasElements: (prev.customDesign?.canvasElements ?? []).filter(
            (el) => !removedIds.has(el.sectionId)
          ),
        },
      }),
      true
    );
    if (activeCustomPageId) {
      setActiveCustomPageId('');
      const firstVisible = orderedSectionMeta.find((s) => !custom.sections?.[s.id]?.hidden);
      if (firstVisible) setActiveSectionId(firstVisible.id);
    }
    setSelectedElementId('');
    showToast(`Semua (${removedIds.size}) halaman khusus fitur telah dihapus.`);
  };

  const handleHideBuiltInSection = (secId: CanvasSectionId) => {
    const remainingItems = filmstripItems.filter((item) => item.id !== secId);
    if (remainingItems.length === 0) {
      showToast('Minimal 1 halaman harus tetap tampil di undangan.');
      return;
    }
    const meta = CANVAS_SECTION_META.find((m) => m.id === secId);
    applyDraft(
      (prev) => ({
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          sections: {
            ...(prev.customDesign?.sections ?? {}),
            [secId]: {
              ...(prev.customDesign?.sections?.[secId] ?? {}),
              hidden: true,
            },
          },
        },
      }),
      true
    );
    if (!activeCustomPageId && activeSectionId === secId) {
      const next = remainingItems[0];
      if (next.kind === 'custom') {
        setActiveCustomPageId(next.id);
      } else {
        setActiveCustomPageId('');
        setActiveSectionId(next.id);
      }
      setSelectedElementId('');
      setSelectedBlockId('');
    }
    showToast(
      `Halaman "${meta?.shortLabel ?? secId}" dihapus. Tambahkan lagi kapan saja lewat "+ Halaman".`
    );
  };

  const handleRestoreOrOpenBuiltInSection = (secId: CanvasSectionId) => {
    const wasHidden = Boolean(custom.sections?.[secId]?.hidden);
    const meta = CANVAS_SECTION_META.find((m) => m.id === secId);
    if (wasHidden) {
      applyDraft(
        (prev) => ({
          ...prev,
          customDesign: {
            ...(prev.customDesign ?? {}),
            sections: {
              ...(prev.customDesign?.sections ?? {}),
              [secId]: {
                ...(prev.customDesign?.sections?.[secId] ?? {}),
                hidden: false,
              },
            },
          },
        }),
        true
      );
    }
    setActiveCustomPageId('');
    setActiveSectionId(secId);
    setSelectedElementId('');
    setSelectedBlockId('');
    setShowAddPageMenu(false);
    setSidebarTab('page');
    setViewMode('editor');
    if (wasHidden) {
      showToast(`Halaman "${meta?.shortLabel ?? secId}" ditambahkan kembali!`);
    } else {
      showToast(`Membuka halaman "${meta?.shortLabel ?? secId}".`);
    }
  };

  const handleBlockPointerDown = (blockId: string, e: React.PointerEvent<HTMLDivElement>) => {
    const curr = activeBlockMap[blockId] ?? {};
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
        const curr = activeBlockMap[selectedBlockId] ?? {};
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
    const nowIso = new Date().toISOString();
    const cleanSlug = invDraft?.slug.trim() || '';
    const cleanInv =
      invDraft && cleanSlug
        ? { ...invDraft, slug: cleanSlug, updatedAt: nowIso }
        : null;
    const cleanTheme: ThemeTemplate = {
      ...draft,
      name: draft.name.trim(),
      sampleSlug: cleanInv?.slug || draft.sampleSlug,
      priceBasic: Math.max(0, Number(draft.priceBasic) || 0),
      priceExclusive: Math.max(0, Number(draft.priceExclusive) || 0),
      swatches: [draft.palette.bg, draft.palette.accent, draft.palette.text],
      updatedAt: nowIso,
    };
    isDirtyRef.current = false;
    lastSyncedThemeSigRef.current = `${cleanTheme.id}|${cleanTheme.updatedAt ?? ''}|${cleanTheme.name}`;
    void (async () => {
      try {
        await onSaveTheme(cleanTheme);
        setDraft(cleanTheme);
        if (cleanInv) {
          await onSaveInvitation?.(cleanInv, originalInvSlug);
          setSelectedInvSlug(cleanInv.slug);
          setOriginalInvSlug(cleanInv.slug);
          setInvDraft(cleanInv);
        }
        showToast(
          cleanInv
            ? `Tema "${cleanTheme.name}" & undangan /${cleanInv.slug} tersimpan ke database!`
            : `Seluruh desain tema "${cleanTheme.name}" tersimpan ke database!`
        );
      } catch (err) {
        isDirtyRef.current = true;
        showToast(
          `Gagal menyimpan ke Supabase: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    })();
  };

  const handlePublishToHero = () => {
    if (!draft.name.trim()) {
      showToast('Nama tema wajib diisi.');
      return;
    }
    const nowIso = new Date().toISOString();
    const cleanSlug = invDraft?.slug.trim() || '';
    const cleanInv =
      invDraft && cleanSlug
        ? { ...invDraft, slug: cleanSlug, updatedAt: nowIso }
        : null;
    const cleanTheme: ThemeTemplate = {
      ...draft,
      name: draft.name.trim(),
      sampleSlug: cleanInv?.slug || draft.sampleSlug,
      priceBasic: Math.max(0, Number(draft.priceBasic) || 0),
      priceExclusive: Math.max(0, Number(draft.priceExclusive) || 0),
      swatches: [draft.palette.bg, draft.palette.accent, draft.palette.text],
      updatedAt: nowIso,
    };
    isDirtyRef.current = false;
    lastSyncedThemeSigRef.current = `${cleanTheme.id}|${cleanTheme.updatedAt ?? ''}|${cleanTheme.name}`;
    void (async () => {
      try {
        if (cleanInv) {
          await onSaveInvitation?.(cleanInv, originalInvSlug);
          setSelectedInvSlug(cleanInv.slug);
          setOriginalInvSlug(cleanInv.slug);
          setInvDraft(cleanInv);
        }
        setDraft(cleanTheme);
        await onSetAsHeroMockup?.(cleanTheme);
        showToast(`Desain "${cleanTheme.name}" langsung ditampilkan di Hero utama!`);
      } catch (err) {
        showToast(
          `Gagal memublikasikan Hero ke Supabase: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    })();
  };

  const handleCreateFromScratch = (newTheme: ThemeTemplate, newInvitation: Invitation) => {
    const nowIso = new Date().toISOString();
    const stampedTheme: ThemeTemplate = { ...newTheme, updatedAt: newTheme.updatedAt || nowIso };
    const stampedInv: Invitation = { ...newInvitation, updatedAt: newInvitation.updatedAt || nowIso };
    isDirtyRef.current = false;
    lastSyncedThemeSigRef.current = `${stampedTheme.id}|${stampedTheme.updatedAt ?? ''}|${stampedTheme.name}`;
    setSelectedThemeId(stampedTheme.id);
    setDraft(structuredClone(stampedTheme));
    setEditorPreviewMode('canvas');
    setHistoryPast([]);
    setHistoryFuture([]);
    setSelectedElementId('');
    setSelectedInvSlug(stampedInv.slug);
    setOriginalInvSlug(stampedInv.slug);
    setInvDraft(structuredClone(stampedInv));
    setActiveSectionId('cover');
    setActiveCustomPageId('');
    setShowAddPageMenu(false);
    setSidebarTab('elements');
    setViewMode('editor');
    setPreviewCoverOpen(false);
    setShowCreateModal(false);
    onSelectCreatedTheme?.(stampedTheme.name);
    void (async () => {
      try {
        await onSaveTheme(stampedTheme);
        await onSaveInvitation?.(stampedInv);
        showToast(
          `Undangan "${stampedInv.groom.nickname} & ${stampedInv.bride.nickname}" dibuat dan disimpan!`
        );
      } catch (err) {
        showToast(
          `Gagal menyimpan ke Supabase: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    })();
  };

  const handleDuplicateAsNew = () => {
    const nowIso = new Date().toISOString();
    const newId = `theme-custom-${Date.now()}`;
    const newName = `${draft.name.trim() || 'Tema Baru'} (Salinan)`;
    const cloned: ThemeTemplate = {
      ...structuredClone(draft),
      id: newId,
      name: newName,
      updatedAt: nowIso,
    };
    isDirtyRef.current = false;
    lastSyncedThemeSigRef.current = `${cloned.id}|${cloned.updatedAt ?? ''}|${cloned.name}`;
    void Promise.resolve(onSaveTheme(cloned)).catch((err) => {
      showToast(`Gagal menyimpan salinan tema: ${err instanceof Error ? err.message : String(err)}`);
    });
    setSelectedThemeId(newId);
    setDraft(cloned);
    setEditorPreviewMode(
      !hasRealCanvasOverrides(cloned) && !cloned.id.startsWith('theme-scratch-')
        ? 'live-theme'
        : 'canvas'
    );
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
  const hasDraftCanvasOverrides = hasRealCanvasOverrides(draft);
  const isDraftScratch = draft.id.startsWith('theme-scratch-');
  const isDraftCoreSynced =
    !hasDraftCanvasOverrides && !isDraftScratch && (isCoreThemeId(draft.id) || Boolean(draft.id));
  const showSyncedLiveThemeInStage =
    Boolean(effectiveInvitation) &&
    (viewMode === 'preview' ||
      (viewMode === 'editor' &&
        editorPreviewMode === 'live-theme' &&
        !activeCustomPage &&
        isDraftCoreSynced));

  return (
    <div
      className={
        fullViewport
          ? 'h-screen w-full overflow-hidden bg-[#18191b] text-white flex flex-col select-none'
          : 'h-[calc(100vh-132px)] min-h-[720px] rounded-2xl overflow-hidden bg-[#18191b] text-white flex flex-col border border-[#2d2f34] shadow-xl select-none'
      }
    >
      {/* Top Studio Header Bar */}
      <header className="min-h-14 bg-[#0e1318] border-b border-[#2d2f34] px-3 sm:px-4 py-2 flex flex-wrap items-center justify-between gap-2.5 shrink-0 z-30">
        <div className="flex items-center gap-2.5 min-w-0">
          {onBackToAdmin && (
            <button
              type="button"
              onClick={onBackToAdmin}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1e2228] hover:bg-[#2a3038] border border-[#353b44] text-xs font-medium text-[#e5e7eb] hover:text-white transition-colors cursor-pointer shrink-0"
              title="Kembali ke Panel Admin (/admin)"
            >
              <ArrowLeft className="w-3.5 h-3.5 text-[#00c4cc]" />
              <span className="hidden sm:inline">Kembali ke Admin</span>
            </button>
          )}

          <div className="inline-flex items-center gap-2 shrink-0">
            <span className="w-7 h-7 rounded-lg bg-[#00c4cc] text-[#0e1318] flex items-center justify-center font-bold">
              <Sparkles className="w-4 h-4" />
            </span>
            <span className="text-xs font-bold tracking-wide text-white hidden sm:inline">
              Studio Desain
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
                setPreviewCoverOpen(Boolean(activeCustomPage) || activeSectionId !== 'cover');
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

          {onNavigateHome && (
            <button
              type="button"
              onClick={onNavigateHome}
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#1e2228] hover:bg-[#2a3038] border border-[#353b44] text-xs font-medium text-[#c7cdd6] hover:text-white cursor-pointer whitespace-nowrap"
              title="Lihat Website Publik"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#00c4cc]" />
              <span className="hidden xl:inline">Katalog</span>
            </button>
          )}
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
              { id: 'features', label: 'Fitur', icon: SlidersHorizontal },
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
            const active = !drawerCollapsed && sidebarTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  if (sidebarTab === item.id) {
                    setDrawerCollapsed((prev) => !prev);
                  } else {
                    setSidebarTab(item.id);
                    setDrawerCollapsed(false);
                  }
                }}
                className={`min-w-[54px] py-2 px-1 rounded-xl flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                  active ? 'bg-[#2a2e35] text-[#00c4cc]' : 'text-[#9ba1a6] hover:bg-[#202328] hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span className="text-[9.5px] font-medium whitespace-nowrap">{item.label}</span>
              </button>
            );
          })}

          <div className="hidden lg:flex mt-auto pt-2 border-t border-[#272a31] w-full justify-center">
            <button
              type="button"
              onClick={() => setDrawerCollapsed((v) => !v)}
              className="p-2 rounded-xl text-[#9ba1a6] hover:bg-[#202328] hover:text-white cursor-pointer"
              title={drawerCollapsed ? 'Tampilkan Panel Pengaturan' : 'Sembunyikan Panel agar Kanvas Lebih Luas'}
            >
              {drawerCollapsed ? <PanelLeftOpen className="w-4 h-4 text-[#00c4cc]" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          </div>
        </aside>

        {/* Left Properties Drawer */}
        {!drawerCollapsed && (
          <div className="w-full lg:w-[390px] bg-[#1e2024] border-b lg:border-b-0 lg:border-r border-[#2d2f34] overflow-y-auto p-4 space-y-4 shrink-0 max-h-[360px] lg:max-h-none">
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

          {/* TAB FITUR: 16 FITUR UNDANGAN LENGKAP */}
          {sidebarTab === 'features' && (
            <CanvasFeaturesTab
              invitations={existingInvitations}
              draft={invDraft}
              theme={draft}
              activeSectionId={activeSectionId}
              onSelectInvitation={(slug) => {
                syncInvitationBySlug(slug);
                applyDraft((prev) => ({ ...prev, sampleSlug: slug }), false);
              }}
              onChangeInvitation={(nextInv) => setInvDraft(nextInv)}
              onChangeTheme={(updater) => applyDraft(updater, true)}
              onPlaceFeatureWidget={(kind: InvitationFeatureWidgetKind, sectionId: CanvasSectionId) => {
                const meta = FEATURE_WIDGET_CATALOG.find((w) => w.kind === kind);
                const newEl: CustomCanvasElement = {
                  id: `feat-${kind}-${Date.now()}`,
                  sectionId,
                  type: 'feature',
                  featureKind: kind,
                  content: '',
                  x: 50,
                  y: meta?.defaultY ?? 76,
                  width: meta?.defaultWidth ?? 215,
                  borderRadius: 14,
                  opacity: 1,
                  rotation: 0,
                  zIndex: 28,
                };
                applyDraft(
                  (prev) => ({
                    ...prev,
                    customDesign: {
                      ...(prev.customDesign ?? {}),
                      canvasElements: [...(prev.customDesign?.canvasElements ?? []), newEl],
                    },
                  }),
                  true
                );
                setActiveSectionId(sectionId);
                setActiveCustomPageId('');
                setSelectedBlockId('');
                setSelectedElementId(newEl.id);
                setViewMode('editor');
                const secLabel = CANVAS_SECTION_META.find((s) => s.id === sectionId)?.shortLabel ?? sectionId;
                showToast(`Widget "${meta?.shortLabel ?? kind}" ditambahkan ke halaman ${secLabel}!`);
              }}
              onCreateFeaturePage={handleCreateFeaturePage}
              onSelectCustomPage={(pageId) => {
                handleSelectCustomPage(pageId);
                setSidebarTab('page');
                setViewMode('editor');
              }}
              onMoveCustomPage={handleMoveCustomPage}
              onDeleteCustomPage={handleDeleteCustomPage}
              onSelectPlacedWidget={(el) => {
                const isCustom = customPages.some((cp) => cp.id === el.sectionId);
                if (isCustom) {
                  setActiveCustomPageId(el.sectionId);
                } else {
                  setActiveCustomPageId('');
                  setActiveSectionId(el.sectionId as CanvasSectionId);
                }
                setSelectedBlockId('');
                setSelectedElementId(el.id);
                setViewMode('editor');
              }}
              onMovePlacedWidget={(elementId, targetSection) => {
                applyDraft(
                  (prev) => ({
                    ...prev,
                    customDesign: {
                      ...(prev.customDesign ?? {}),
                      canvasElements: (prev.customDesign?.canvasElements ?? []).map((el) =>
                        el.id === elementId ? { ...el, sectionId: targetSection } : el
                      ),
                    },
                  }),
                  true
                );
                setActiveCustomPageId('');
                setActiveSectionId(targetSection);
                setSelectedElementId(elementId);
                const secLabel = CANVAS_SECTION_META.find((s) => s.id === targetSection)?.shortLabel ?? targetSection;
                showToast(`Widget dipindahkan ke halaman ${secLabel}.`);
              }}
              onDeletePlacedWidget={(elementId) => {
                applyDraft(
                  (prev) => ({
                    ...prev,
                    customDesign: {
                      ...(prev.customDesign ?? {}),
                      canvasElements: (prev.customDesign?.canvasElements ?? []).filter(
                        (el) => el.id !== elementId
                      ),
                    },
                  }),
                  true
                );
                if (selectedElementId === elementId) setSelectedElementId('');
                showToast('Widget fitur dihapus dari kanvas.');
              }}
              onAddCustomFeatureToCanvas={(cf) => {
                const label = [cf.title, cf.description, cf.buttonLabel]
                  .filter(Boolean)
                  .join('\n');
                handleAddElement('text', label || cf.title, {
                  fontSize: 13,
                  fontWeight: '600',
                  bgColor: activeCustomPage?.cardBg ?? activeSectionOverride.cardBg ?? draft.palette.surface,
                  borderColor: activeCustomPage?.accentColor ?? activeSectionOverride.accentColor ?? draft.palette.accent,
                  borderWidth: 1,
                  borderRadius: 12,
                  padding: 12,
                  width: 220,
                  align: 'center',
                });
                setSidebarTab('elements');
                setViewMode('editor');
              }}
              onApplyFeaturesToAllInvitations={(features: InvitationFeaturesConfig) => {
                const now = new Date().toISOString();
                void (async () => {
                  try {
                    for (const inv of existingInvitations) {
                      const updated: Invitation = {
                        ...inv,
                        features: {
                          ...(inv.features ?? {}),
                          ...features,
                        },
                        updatedAt: now,
                      };
                      await onSaveInvitation?.(updated, inv.slug);
                    }
                    if (invDraft) {
                      setInvDraft({
                        ...invDraft,
                        features: { ...(invDraft.features ?? {}), ...features },
                        updatedAt: now,
                      });
                    }
                    showToast(`Pengaturan 16 fitur diterapkan ke semua (${existingInvitations.length}) undangan!`);
                  } catch (err) {
                    showToast(
                      `Gagal menyimpan fitur ke Supabase: ${err instanceof Error ? err.message : String(err)}`
                    );
                  }
                })();
              }}
              onOpenPaletteTab={() => setSidebarTab('palette')}
              onNotify={showToast}
            />
          )}

          {/* TAB 1: HALAMAN AKTIF (EDIT SETIAP SECTION & HALAMAN KHUSUS FITUR!) */}
          {sidebarTab === 'page' && activeCustomPage && (() => {
            const pageIdx = customPages.findIndex((cp) => cp.id === activeCustomPage.id);
            const featureMeta = FEATURE_WIDGET_CATALOG.find(
              (w) => w.kind === activeCustomPage.featureKind
            );
            return (
              <div className="space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#00c4cc]/15 text-[#6df0f6] text-[9.5px] font-bold uppercase tracking-wider mb-1">
                      <Sparkles className="w-3 h-3" /> Halaman Khusus Fitur
                    </span>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white truncate">
                      {activeCustomPage.heading || CUSTOM_FEATURE_PAGE_PRESETS[activeCustomPage.featureKind]?.shortLabel}
                    </h3>
                    <p className="text-[10px] text-[#8f96a0] mt-0.5 leading-snug">
                      {featureMeta?.label ?? activeCustomPage.featureKind} — tampil sebagai halaman terpisah tepat sebelum Penutup.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomPage(activeCustomPage.id)}
                    className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 cursor-pointer shrink-0"
                    title="Hapus halaman khusus ini"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                {/* Urutan & Tampilkan */}
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    disabled={pageIdx <= 0}
                    onClick={() => handleMoveCustomPage(activeCustomPage.id, 'up')}
                    className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-[#26282c] hover:bg-[#32363e] border border-[#353941] text-[10.5px] text-[#e5e7eb] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowUp className="w-3 h-3" /> Geser Kiri
                  </button>
                  <button
                    type="button"
                    disabled={pageIdx < 0 || pageIdx >= customPages.length - 1}
                    onClick={() => handleMoveCustomPage(activeCustomPage.id, 'down')}
                    className="inline-flex items-center justify-center gap-1 px-2 py-1.5 rounded-lg bg-[#26282c] hover:bg-[#32363e] border border-[#353941] text-[10.5px] text-[#e5e7eb] disabled:opacity-35 cursor-pointer"
                  >
                    <ArrowDown className="w-3 h-3" /> Geser Kanan
                  </button>
                </div>

                <label className="flex items-center justify-between p-2.5 rounded-lg bg-[#26282c] border border-[#353941] cursor-pointer">
                  <span className="text-[11px] font-medium text-[#e5e7eb]">
                    Tampilkan Halaman Ini
                  </span>
                  <input
                    type="checkbox"
                    checked={!activeCustomPage.hidden}
                    onChange={(e) =>
                      handleUpdateCustomPage(activeCustomPage.id, { hidden: !e.target.checked })
                    }
                    className="w-4 h-4 accent-[#00c4cc]"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setSidebarTab('features')}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1d3b3e] hover:bg-[#254d51] border border-[#00c4cc]/50 text-[11px] font-bold text-[#6df0f6] cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" /> Edit Isi Data Fitur di Tab Fitur
                </button>

                {/* Blok Aktif yang Diklik di Kanvas (Ubah / Geser / Animasi / Hapus) */}
                {selectedBlockMeta && (
                  <div className="p-2.5 rounded-xl bg-[#182226] border border-[#00c4cc]/60 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[9.5px] font-bold uppercase tracking-wider text-[#6df0f6]">
                          Blok Aktif Terpilih
                        </p>
                        <p className="text-xs font-bold text-white truncate">
                          {selectedBlockMeta.label}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedBlockId('')}
                        className="p-1 rounded hover:bg-[#2b343c] text-[#9ba1a6] hover:text-white cursor-pointer"
                        title="Tutup editor blok"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {selectedBlockMeta.supportsText && (
                      <div className="space-y-1">
                        <label className="text-[10px] text-[#aeb4bc]">
                          {selectedBlockMeta.textLabel ?? 'Teks Blok'}
                        </label>
                        {selectedBlockId === 'description' ? (
                          <textarea
                            rows={2}
                            value={selectedBlockTransform.text ?? activeCustomPage.description ?? ''}
                            onChange={(e) =>
                              updateBlock(selectedBlockId, { text: e.target.value })
                            }
                            className="w-full px-2 py-1.5 rounded-lg bg-[#232830] border border-[#353a46] text-xs text-white resize-none"
                          />
                        ) : (
                          <input
                            type="text"
                            value={
                              selectedBlockTransform.text ??
                              (selectedBlockId === 'eyebrow'
                                ? (activeCustomPage.eyebrow ?? '')
                                : (activeCustomPage.heading ?? ''))
                            }
                            onChange={(e) =>
                              updateBlock(selectedBlockId, { text: e.target.value })
                            }
                            className="w-full px-2 py-1.5 rounded-lg bg-[#232830] border border-[#353a46] text-xs text-white"
                          />
                        )}
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-1.5">
                      <div className="space-y-0.5">
                        <label className="text-[9.5px] text-[#9ba1a6]">Geser X (px)</label>
                        <input
                          type="number"
                          value={selectedBlockTransform.x ?? 0}
                          onChange={(e) =>
                            updateBlock(selectedBlockId, { x: Number(e.target.value) || 0 })
                          }
                          className="w-full px-2 py-1 rounded bg-[#232830] border border-[#353a46] text-[11px] font-mono-data text-white"
                        />
                      </div>
                      <div className="space-y-0.5">
                        <label className="text-[9.5px] text-[#9ba1a6]">Geser Y (px)</label>
                        <input
                          type="number"
                          value={selectedBlockTransform.y ?? 0}
                          onChange={(e) =>
                            updateBlock(selectedBlockId, { y: Number(e.target.value) || 0 })
                          }
                          className="w-full px-2 py-1 rounded bg-[#232830] border border-[#353a46] text-[11px] font-mono-data text-white"
                        />
                      </div>
                      <div className="space-y-0.5">
                        <label className="text-[9.5px] text-[#9ba1a6]">Skala</label>
                        <input
                          type="number"
                          step="0.05"
                          min="0.4"
                          max="2"
                          value={selectedBlockTransform.scale ?? 1}
                          onChange={(e) =>
                            updateBlock(selectedBlockId, {
                              scale: Math.max(0.4, Math.min(2, Number(e.target.value) || 1)),
                            })
                          }
                          className="w-full px-2 py-1 rounded bg-[#232830] border border-[#353a46] text-[11px] font-mono-data text-white"
                        />
                      </div>
                      <div className="space-y-0.5">
                        <label className="text-[9.5px] text-[#9ba1a6]">Opasitas (%)</label>
                        <input
                          type="number"
                          min="10"
                          max="100"
                          value={Math.round((selectedBlockTransform.opacity ?? 1) * 100)}
                          onChange={(e) =>
                            updateBlock(selectedBlockId, {
                              opacity: Math.max(0.1, Math.min(1, (Number(e.target.value) || 100) / 100)),
                            })
                          }
                          className="w-full px-2 py-1 rounded bg-[#232830] border border-[#353a46] text-[11px] font-mono-data text-white"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        onClick={() => setSidebarTab('animation')}
                        className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#26323a] hover:bg-[#31414b] text-[10.5px] font-semibold text-[#6df0f6] cursor-pointer"
                      >
                        <Zap className="w-3 h-3" /> Animasi
                      </button>
                      <button
                        type="button"
                        onClick={() => duplicateBlockAsFreeElement(selectedBlockId)}
                        className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#2a2f3a] hover:bg-[#373d4c] text-[10.5px] text-white cursor-pointer"
                        title="Duplikat jadi elemen bebas"
                      >
                        <Copy className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => resetBlock(selectedBlockId)}
                        className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#2a2f3a] hover:bg-[#373d4c] text-[10.5px] text-white cursor-pointer"
                        title="Reset posisi & gaya blok"
                      >
                        <RotateCcw className="w-3 h-3" />
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        const lbl = selectedBlockMeta.label;
                        updateBlock(selectedBlockId, { hidden: true });
                        setSelectedBlockId('');
                        showToast(`"${lbl}" dihapus dari halaman ini (bisa ditambah lagi kapan saja).`);
                      }}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 border border-rose-500/40 text-rose-200 text-[10.5px] font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> Hapus Blok "{selectedBlockMeta.label}"
                    </button>
                  </div>
                )}

                {/* Daftar Blok Bawaan Halaman Ini (Klik, Hapus, atau Tambah Kembali) */}
                <div className="space-y-1.5 pt-2 border-t border-[#32363e]">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#aeb4bc]">
                    Blok Bawaan Halaman Ini
                  </p>
                  <div className="space-y-1">
                    {CUSTOM_FEATURE_PAGE_BLOCKS_META.map((bm) => {
                      const tr = activeCustomPage.blocks?.[bm.id] ?? {};
                      const isHidden =
                        Boolean(tr.hidden) ||
                        (bm.id === 'content'
                          ? Boolean(activeCustomPage.hideCard)
                          : Boolean(activeCustomPage.hideHeader));
                      const isSelected = selectedBlockId === bm.id;
                      return (
                        <div
                          key={bm.id}
                          className={`flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg border ${
                            isSelected
                              ? 'bg-[#1d3338] border-[#00c4cc]'
                              : isHidden
                                ? 'bg-[#251f21] border-rose-500/30'
                                : 'bg-[#26282c] border-[#353941]'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              if (isHidden) {
                                if (bm.id === 'content') {
                                  handleUpdateCustomPage(activeCustomPage.id, { hideCard: false });
                                } else {
                                  handleUpdateCustomPage(activeCustomPage.id, { hideHeader: false });
                                }
                                updateBlock(bm.id, { hidden: false });
                              }
                              setSelectedBlockId(bm.id);
                              setSelectedElementId('');
                            }}
                            className="flex-1 min-w-0 text-left cursor-pointer"
                          >
                            <p
                              className={`text-[10.5px] font-medium truncate ${
                                isHidden ? 'text-rose-200 line-through opacity-75' : 'text-white'
                              }`}
                            >
                              {bm.label}
                            </p>
                          </button>
                          {isHidden ? (
                            <button
                              type="button"
                              onClick={() => {
                                if (bm.id === 'content') {
                                  handleUpdateCustomPage(activeCustomPage.id, { hideCard: false });
                                } else {
                                  handleUpdateCustomPage(activeCustomPage.id, { hideHeader: false });
                                }
                                updateBlock(bm.id, { hidden: false });
                                showToast(`"${bm.label}" ditambahkan kembali.`);
                              }}
                              className="px-1.5 py-0.5 rounded bg-[#00c4cc] text-[#0e1318] text-[9.5px] font-bold cursor-pointer shrink-0"
                            >
                              + Tambah
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                updateBlock(bm.id, { hidden: true });
                                if (selectedBlockId === bm.id) setSelectedBlockId('');
                                showToast(`"${bm.label}" dihapus dari halaman.`);
                              }}
                              className="p-1 rounded hover:bg-rose-500/20 text-[#8f96a0] hover:text-rose-300 cursor-pointer shrink-0"
                              title={`Hapus ${bm.label}`}
                              aria-label={`Hapus blok ${bm.label}`}
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Tambah Elemen Bebas Langsung ke Halaman Ini */}
                <div className="space-y-1.5 pt-2 border-t border-[#32363e]">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#aeb4bc]">
                    Tambah Elemen Bebas
                  </p>
                  <div className="grid grid-cols-4 gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        handleAddElement('text', 'Teks Bebas', { fontSize: 18, fontWeight: '600' })
                      }
                      className="flex flex-col items-center justify-center gap-1 py-2 rounded-lg bg-[#26282c] hover:bg-[#32363e] border border-[#353941] text-[9.5px] text-[#e5e7eb] cursor-pointer"
                    >
                      <Type className="w-3.5 h-3.5 text-[#00c4cc]" />
                      Teks
                    </button>
                    <button
                      type="button"
                      onClick={() => setSidebarTab('elements')}
                      className="flex flex-col items-center justify-center gap-1 py-2 rounded-lg bg-[#26282c] hover:bg-[#32363e] border border-[#353941] text-[9.5px] text-[#e5e7eb] cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-[#00c4cc]" />
                      Foto
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleAddElement('shape', '', {
                          shapeKind: 'rounded',
                          width: 140,
                          height: 60,
                          bgColor: activeCustomPage.cardBg ?? draft.palette.surface,
                          borderColor: activeCustomPage.accentColor ?? draft.palette.accent,
                          borderWidth: 1,
                          borderRadius: 12,
                        })
                      }
                      className="flex flex-col items-center justify-center gap-1 py-2 rounded-lg bg-[#26282c] hover:bg-[#32363e] border border-[#353941] text-[9.5px] text-[#e5e7eb] cursor-pointer"
                    >
                      <Square className="w-3.5 h-3.5 text-[#00c4cc]" />
                      Bentuk
                    </button>
                    <button
                      type="button"
                      onClick={() => handleAddElement('sticker', '✦', { fontSize: 28 })}
                      className="flex flex-col items-center justify-center gap-1 py-2 rounded-lg bg-[#26282c] hover:bg-[#32363e] border border-[#353941] text-[9.5px] text-[#e5e7eb] cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-[#00c4cc]" />
                      Stiker
                    </button>
                  </div>
                </div>

                {/* Kontrol Mode Kanvas (Bisa dikosongkan total seperti Canva!) */}
                <div className="space-y-1.5 pt-2 border-t border-[#32363e]">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#aeb4bc]">
                    Visibilitas Bagian Halaman
                  </p>
                  <label className="flex items-center justify-between p-2 rounded-lg bg-[#26282c] border border-[#353941] cursor-pointer">
                    <span className="text-[10.5px] text-[#e5e7eb]">Tampilkan Header &amp; Judul</span>
                    <input
                      type="checkbox"
                      checked={!activeCustomPage.hideHeader}
                      onChange={(e) =>
                        handleUpdateCustomPage(activeCustomPage.id, { hideHeader: !e.target.checked })
                      }
                      className="w-3.5 h-3.5 accent-[#00c4cc]"
                    />
                  </label>
                  <label className="flex items-center justify-between p-2 rounded-lg bg-[#26282c] border border-[#353941] cursor-pointer">
                    <span className="text-[10.5px] text-[#e5e7eb]">Tampilkan Kartu Fitur</span>
                    <input
                      type="checkbox"
                      checked={!activeCustomPage.hideCard}
                      onChange={(e) =>
                        handleUpdateCustomPage(activeCustomPage.id, { hideCard: !e.target.checked })
                      }
                      className="w-3.5 h-3.5 accent-[#00c4cc]"
                    />
                  </label>
                  <label className="flex items-center justify-between p-2 rounded-lg bg-[#26282c] border border-[#353941] cursor-pointer">
                    <span className="text-[10.5px] text-[#e5e7eb]">Tampilkan Foto Latar</span>
                    <input
                      type="checkbox"
                      checked={!activeCustomPage.hideBgImage}
                      onChange={(e) =>
                        handleUpdateCustomPage(activeCustomPage.id, { hideBgImage: !e.target.checked })
                      }
                      className="w-3.5 h-3.5 accent-[#00c4cc]"
                    />
                  </label>
                </div>

                {/* Teks Utama Halaman */}
                <div className="space-y-2 pt-2 border-t border-[#32363e]">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#aeb4bc]">
                    Teks Halaman Khusus
                  </p>
                  <div className="space-y-1">
                    <label className="text-[10px] text-[#9ba1a6]">Eyebrow / Sub-label Atas</label>
                    <input
                      type="text"
                      value={activeCustomPage.eyebrow ?? ''}
                      onChange={(e) =>
                        handleUpdateCustomPage(activeCustomPage.id, { eyebrow: e.target.value })
                      }
                      placeholder={CUSTOM_FEATURE_PAGE_PRESETS[activeCustomPage.featureKind].eyebrow}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-[#9ba1a6]">Judul Utama Halaman</label>
                    <input
                      type="text"
                      value={activeCustomPage.heading ?? ''}
                      onChange={(e) =>
                        handleUpdateCustomPage(activeCustomPage.id, { heading: e.target.value })
                      }
                      placeholder={CUSTOM_FEATURE_PAGE_PRESETS[activeCustomPage.featureKind].heading}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-[#9ba1a6]">Deskripsi / Catatan</label>
                    <textarea
                      rows={3}
                      value={activeCustomPage.description ?? ''}
                      onChange={(e) =>
                        handleUpdateCustomPage(activeCustomPage.id, { description: e.target.value })
                      }
                      placeholder={CUSTOM_FEATURE_PAGE_PRESETS[activeCustomPage.featureKind].description}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white resize-none"
                    />
                  </div>
                </div>

                {/* Tipografi & Bentuk Kartu */}
                <div className="space-y-2 pt-2 border-t border-[#32363e]">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#aeb4bc]">
                    Font, Ukuran &amp; Bentuk
                  </p>
                  <div className="space-y-1">
                    <label className="text-[10px] text-[#9ba1a6]">Jenis Huruf Halaman</label>
                    <select
                      value={activeCustomPage.fontFamily ?? ''}
                      onChange={(e) =>
                        handleUpdateCustomPage(activeCustomPage.id, {
                          fontFamily: e.target.value || undefined,
                        })
                      }
                      className="w-full px-2 py-1.5 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white"
                    >
                      <option value="">Ikuti Font Tema</option>
                      {ALL_FONT_OPTIONS.map((f) => (
                        <option key={f.value} value={f.value}>
                          {f.label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    <div className="space-y-1">
                      <label className="text-[9.5px] text-[#9ba1a6]">Judul (px)</label>
                      <input
                        type="number"
                        min={14}
                        max={56}
                        value={activeCustomPage.headingSize ?? 24}
                        onChange={(e) =>
                          handleUpdateCustomPage(activeCustomPage.id, {
                            headingSize: Math.max(14, Math.min(56, Number(e.target.value) || 24)),
                          })
                        }
                        className="w-full px-2 py-1 rounded-lg bg-[#26282c] border border-[#353941] text-[11px] font-mono-data text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9.5px] text-[#9ba1a6]">Radius (px)</label>
                      <input
                        type="number"
                        min={0}
                        max={40}
                        value={activeCustomPage.borderRadius ?? 16}
                        onChange={(e) =>
                          handleUpdateCustomPage(activeCustomPage.id, {
                            borderRadius: Math.max(0, Math.min(40, Number(e.target.value) || 0)),
                          })
                        }
                        className="w-full px-2 py-1 rounded-lg bg-[#26282c] border border-[#353941] text-[11px] font-mono-data text-white"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9.5px] text-[#9ba1a6]">Padding (px)</label>
                      <input
                        type="number"
                        min={0}
                        max={64}
                        value={activeCustomPage.padding ?? 20}
                        onChange={(e) =>
                          handleUpdateCustomPage(activeCustomPage.id, {
                            padding: Math.max(0, Math.min(64, Number(e.target.value) || 0)),
                          })
                        }
                        className="w-full px-2 py-1 rounded-lg bg-[#26282c] border border-[#353941] text-[11px] font-mono-data text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Foto Latar Khusus */}
                <div className="space-y-2 pt-2 border-t border-[#32363e]">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#aeb4bc]">
                    Latar Belakang Halaman
                  </p>
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={customPageBgUploadRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        readImageFile(
                          file,
                          (dataUrl) => {
                            handleUpdateCustomPage(activeCustomPage.id, {
                              bgImageUrl: dataUrl,
                              hideBgImage: false,
                            });
                            showToast('Foto latar halaman diperbarui.');
                          },
                          (msg) => showToast(msg)
                        );
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => customPageBgUploadRef.current?.click()}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#26282c] hover:bg-[#32363e] border border-[#353941] text-[11px] text-[#e5e7eb] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#00c4cc]" /> Upload Foto Latar
                    </button>
                    {activeCustomPage.bgImageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateCustomPage(activeCustomPage.id, { bgImageUrl: undefined })
                        }
                        className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 cursor-pointer"
                        title="Hapus foto latar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="space-y-1">
                    <label className="text-[10px] text-[#9ba1a6]">URL Foto Latar (Opsional)</label>
                    <input
                      type="text"
                      value={activeCustomPage.bgImageUrl ?? ''}
                      onChange={(e) =>
                        handleUpdateCustomPage(activeCustomPage.id, {
                          bgImageUrl: e.target.value.trim() || undefined,
                          hideBgImage: false,
                        })
                      }
                      placeholder="https://..."
                      className="w-full px-2.5 py-1.5 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white"
                    />
                  </div>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[10px] text-[#9ba1a6]">
                      <span>Opasitas Foto Latar</span>
                      <span className="font-mono-data">
                        {Math.round((activeCustomPage.bgOpacity ?? 0.25) * 100)}%
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round((activeCustomPage.bgOpacity ?? 0.25) * 100)}
                      onChange={(e) =>
                        handleUpdateCustomPage(activeCustomPage.id, {
                          bgOpacity: Number(e.target.value) / 100,
                        })
                      }
                      className="w-full accent-[#00c4cc]"
                    />
                  </div>
                </div>

                {/* Warna Khusus Halaman */}
                <div className="space-y-2 pt-2 border-t border-[#32363e]">
                  <p className="text-[10.5px] font-bold uppercase tracking-wider text-[#aeb4bc]">
                    Warna Halaman Ini
                  </p>
                  <ColorField
                    label="Latar Belakang"
                    value={activeCustomPage.bgColor ?? draft.palette.bg}
                    onChange={(v) => handleUpdateCustomPage(activeCustomPage.id, { bgColor: v })}
                    onClear={() => handleUpdateCustomPage(activeCustomPage.id, { bgColor: undefined })}
                  />
                  <ColorField
                    label="Latar Kartu"
                    value={activeCustomPage.cardBg ?? draft.palette.surface}
                    onChange={(v) => handleUpdateCustomPage(activeCustomPage.id, { cardBg: v })}
                    onClear={() => handleUpdateCustomPage(activeCustomPage.id, { cardBg: undefined })}
                  />
                  <ColorField
                    label="Garis / Border Kartu"
                    value={activeCustomPage.cardBorderColor ?? draft.palette.border}
                    onChange={(v) =>
                      handleUpdateCustomPage(activeCustomPage.id, { cardBorderColor: v })
                    }
                    onClear={() =>
                      handleUpdateCustomPage(activeCustomPage.id, { cardBorderColor: undefined })
                    }
                  />
                  <ColorField
                    label="Warna Teks"
                    value={activeCustomPage.textColor ?? draft.palette.text}
                    onChange={(v) => handleUpdateCustomPage(activeCustomPage.id, { textColor: v })}
                    onClear={() => handleUpdateCustomPage(activeCustomPage.id, { textColor: undefined })}
                  />
                  <ColorField
                    label="Warna Muted"
                    value={activeCustomPage.mutedColor ?? draft.palette.muted}
                    onChange={(v) => handleUpdateCustomPage(activeCustomPage.id, { mutedColor: v })}
                    onClear={() => handleUpdateCustomPage(activeCustomPage.id, { mutedColor: undefined })}
                  />
                  <ColorField
                    label="Warna Aksen"
                    value={activeCustomPage.accentColor ?? draft.palette.accent}
                    onChange={(v) => handleUpdateCustomPage(activeCustomPage.id, { accentColor: v })}
                    onClear={() => handleUpdateCustomPage(activeCustomPage.id, { accentColor: undefined })}
                  />
                </div>
              </div>
            );
          })()}

          {sidebarTab === 'page' && !activeCustomPage && (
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
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={resetActiveSection}
                    className="p-1.5 rounded-lg bg-[#26282c] hover:bg-[#32363e] text-[#b6bcc4] hover:text-white cursor-pointer"
                    title="Reset halaman ini"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={filmstripItems.length <= 1}
                    onClick={() => handleHideBuiltInSection(activeSectionId)}
                    className="p-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 disabled:opacity-35 cursor-pointer"
                    title="Hapus halaman ini dari undangan (bisa ditambahkan lagi lewat + Halaman)"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <button
                type="button"
                disabled={filmstripItems.length <= 1}
                onClick={() => handleHideBuiltInSection(activeSectionId)}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/30 text-[11px] font-semibold text-rose-200 disabled:opacity-35 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Hapus Halaman Ini
              </button>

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
                              {url?.trim() && (
                                <img src={url.trim()} alt={`Galeri ${idx + 1}`} referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                              )}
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
                      {ALL_FONT_OPTIONS.map((f) => (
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

                  {/* 5. Position, Scale, Rotation, Opacity, Padding & Shadow (Full Manual Control) */}
                  <div className="space-y-2 p-2 rounded-lg bg-[#132024] border border-[#23484d]">
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-[10px] font-semibold text-[#9adfe3]">
                        Posisi, Skala, Rotasi &amp; Manual Style
                      </p>
                      <button
                        type="button"
                        onClick={() =>
                          updateBlock(selectedBlockId, {
                            x: undefined,
                            y: undefined,
                            scale: undefined,
                            rotation: undefined,
                            opacity: undefined,
                            padding: undefined,
                            borderWidth: undefined,
                            borderRadius: undefined,
                            lineHeight: undefined,
                            boxShadow: undefined,
                          })
                        }
                        className="text-[9.5px] text-rose-300 hover:underline cursor-pointer"
                      >
                        Kosongkan
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <label className="space-y-0.5 text-[#c7cdd6]">
                        <span>Geser X (px)</span>
                        <input
                          type="number"
                          value={selectedBlockTransform.x ?? 0}
                          onChange={(e) => updateBlock(selectedBlockId, { x: Number(e.target.value) || 0 })}
                          className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10.5px]"
                        />
                      </label>
                      <label className="space-y-0.5 text-[#c7cdd6]">
                        <span>Geser Y (px)</span>
                        <input
                          type="number"
                          value={selectedBlockTransform.y ?? 0}
                          onChange={(e) => updateBlock(selectedBlockId, { y: Number(e.target.value) || 0 })}
                          className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10.5px]"
                        />
                      </label>
                      <label className="space-y-0.5 text-[#c7cdd6]">
                        <span>Skala (%)</span>
                        <input
                          type="number"
                          min={5}
                          max={400}
                          step={5}
                          value={Math.round((selectedBlockTransform.scale ?? 1) * 100)}
                          onChange={(e) =>
                            updateBlock(selectedBlockId, {
                              scale: Math.max(0.05, (Number(e.target.value) || 100) / 100),
                            })
                          }
                          className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10.5px]"
                        />
                      </label>
                      <label className="space-y-0.5 text-[#c7cdd6]">
                        <span>Rotasi (°)</span>
                        <input
                          type="number"
                          min={-360}
                          max={360}
                          value={selectedBlockTransform.rotation ?? 0}
                          onChange={(e) =>
                            updateBlock(selectedBlockId, { rotation: Number(e.target.value) || 0 })
                          }
                          className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10.5px]"
                        />
                      </label>
                      <label className="space-y-0.5 text-[#c7cdd6]">
                        <span>Opasitas (%)</span>
                        <input
                          type="number"
                          min={0}
                          max={100}
                          value={Math.round((selectedBlockTransform.opacity ?? 1) * 100)}
                          onChange={(e) =>
                            updateBlock(selectedBlockId, {
                              opacity: Math.max(0, Math.min(100, Number(e.target.value) || 0)) / 100,
                            })
                          }
                          className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10.5px]"
                        />
                      </label>
                      <label className="space-y-0.5 text-[#c7cdd6]">
                        <span>Padding (px)</span>
                        <input
                          type="number"
                          min={0}
                          max={120}
                          placeholder="Auto"
                          value={selectedBlockTransform.padding ?? ''}
                          onChange={(e) =>
                            updateBlock(selectedBlockId, {
                              padding: e.target.value === '' ? undefined : Number(e.target.value),
                            })
                          }
                          className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10.5px] placeholder:text-[#6f868b]"
                        />
                      </label>
                      <label className="space-y-0.5 text-[#c7cdd6]">
                        <span>Spasi Huruf (px)</span>
                        <input
                          type="number"
                          step={0.5}
                          placeholder="Auto"
                          value={selectedBlockTransform.letterSpacing ?? ''}
                          onChange={(e) =>
                            updateBlock(selectedBlockId, {
                              letterSpacing: e.target.value === '' ? undefined : Number(e.target.value),
                            })
                          }
                          className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10.5px] placeholder:text-[#6f868b]"
                        />
                      </label>
                      <label className="space-y-0.5 text-[#c7cdd6]">
                        <span>Tinggi Baris</span>
                        <input
                          type="number"
                          step={0.05}
                          min={0.6}
                          max={4}
                          placeholder="Auto"
                          value={selectedBlockTransform.lineHeight ?? ''}
                          onChange={(e) =>
                            updateBlock(selectedBlockId, {
                              lineHeight: e.target.value === '' ? undefined : Number(e.target.value),
                            })
                          }
                          className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white font-mono-data text-[10.5px] placeholder:text-[#6f868b]"
                        />
                      </label>
                    </div>
                    <div className="space-y-1 text-[10px]">
                      <div className="flex items-center justify-between">
                        <span className="text-[#c7cdd6]">Bayangan Manual (CSS Shadow)</span>
                        {selectedBlockTransform.boxShadow && (
                          <button
                            type="button"
                            onClick={() => updateBlock(selectedBlockId, { boxShadow: undefined })}
                            className="text-[9px] text-rose-300 hover:underline cursor-pointer"
                          >
                            Hapus
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        placeholder="Contoh: 0 8px 24px rgba(0,0,0,0.25)"
                        value={selectedBlockTransform.boxShadow ?? ''}
                        onChange={(e) =>
                          updateBlock(selectedBlockId, {
                            boxShadow: e.target.value || undefined,
                          })
                        }
                        className="w-full px-2 py-1 rounded bg-[#182226] border border-[#2c5459] text-white text-[10px] placeholder:text-[#6f868b]"
                      />
                    </div>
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

                  {/* 6. Full Manual & Stackable Animation Controls for Built-in Block */}
                  <ElementAnimationEditor
                    title="Efek Animasi Elemen"
                    layers={resolveAnimationLayers({
                      animations: selectedBlockTransform.animations,
                      animation: selectedBlockTransform.animation,
                      animationDuration: selectedBlockTransform.animationDuration,
                      animationDelay: selectedBlockTransform.animationDelay,
                      animationLoop: selectedBlockTransform.animationLoop,
                    })}
                    hiddenPresets={custom.hiddenAnimationPresets ?? []}
                    customPresets={custom.customAnimationPresets ?? []}
                    onChangeLayers={(nextLayers) => {
                      updateBlock(selectedBlockId, {
                        animations: nextLayers,
                        animation: nextLayers[0]?.preset === 'custom' ? 'none' : (nextLayers[0]?.preset ?? 'none'),
                      });
                    }}
                    onHidePreset={handleHideAnimationPreset}
                    onRestoreAllPresets={handleRestoreAllAnimationPresets}
                    onSaveCustomPreset={handleSaveCustomAnimationPreset}
                    onDeleteCustomPreset={handleDeleteCustomAnimationPreset}
                    onReplay={() => setAnimReplayKey((k) => k + 1)}
                    onOpenAnimationTab={() => setSidebarTab('animation')}
                    onNotify={showToast}
                  />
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
                  Elemen · {activeCustomPage ? (activeCustomPage.heading || CUSTOM_FEATURE_PAGE_PRESETS[activeCustomPage.featureKind]?.shortLabel) : activeMeta.shortLabel}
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
                        value={selectedElement.fontFamily ?? ALL_FONT_OPTIONS[0].value}
                        onChange={(e) => updateSelectedElement({ fontFamily: e.target.value })}
                        className="w-full px-2 py-1.5 rounded-lg bg-[#26282c] border border-[#353941] text-[11px] text-white"
                      >
                        {ALL_FONT_OPTIONS.map((f) => (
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
                    onClear={() => updateSelectedElement({ borderColor: undefined, borderWidth: 0 })}
                  />

                  {/* Manual Numeric Controls — Zero Forced Ranges */}
                  <div className="grid grid-cols-2 gap-2 text-[10px]">
                    <label className="space-y-0.5 text-[#aeb4bc]">
                      <span>Posisi X (%)</span>
                      <input
                        type="number"
                        step={0.5}
                        value={Math.round((selectedElement.x ?? 50) * 10) / 10}
                        onChange={(e) => updateSelectedElement({ x: Number(e.target.value) || 0 })}
                        className="w-full px-2 py-1 rounded bg-[#26282c] border border-[#353941] text-white font-mono-data"
                      />
                    </label>
                    <label className="space-y-0.5 text-[#aeb4bc]">
                      <span>Posisi Y (%)</span>
                      <input
                        type="number"
                        step={0.5}
                        value={Math.round((selectedElement.y ?? 50) * 10) / 10}
                        onChange={(e) => updateSelectedElement({ y: Number(e.target.value) || 0 })}
                        className="w-full px-2 py-1 rounded bg-[#26282c] border border-[#353941] text-white font-mono-data"
                      />
                    </label>
                    <label className="space-y-0.5 text-[#aeb4bc]">
                      <span>Tebal Border (px)</span>
                      <input
                        type="number"
                        min={0}
                        max={40}
                        value={selectedElement.borderWidth ?? 0}
                        onChange={(e) =>
                          updateSelectedElement({ borderWidth: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="w-full px-2 py-1 rounded bg-[#26282c] border border-[#353941] text-white font-mono-data"
                      />
                    </label>
                    <label className="space-y-0.5 text-[#aeb4bc]">
                      <span>Radius (px)</span>
                      <input
                        type="number"
                        min={0}
                        max={300}
                        value={selectedElement.borderRadius ?? 8}
                        onChange={(e) =>
                          updateSelectedElement({ borderRadius: Math.max(0, Number(e.target.value) || 0) })
                        }
                        className="w-full px-2 py-1 rounded bg-[#26282c] border border-[#353941] text-white font-mono-data"
                      />
                    </label>
                    <label className="space-y-0.5 text-[#aeb4bc]">
                      <span>Padding (px)</span>
                      <input
                        type="number"
                        min={0}
                        max={120}
                        placeholder="Auto"
                        value={selectedElement.padding ?? ''}
                        onChange={(e) =>
                          updateSelectedElement({
                            padding: e.target.value === '' ? undefined : Math.max(0, Number(e.target.value)),
                          })
                        }
                        className="w-full px-2 py-1 rounded bg-[#26282c] border border-[#353941] text-white font-mono-data placeholder:text-[#6f7782]"
                      />
                    </label>
                    <label className="space-y-0.5 text-[#aeb4bc]">
                      <span>Opasitas (%)</span>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={Math.round((selectedElement.opacity ?? 1) * 100)}
                        onChange={(e) =>
                          updateSelectedElement({
                            opacity: Math.max(0, Math.min(100, Number(e.target.value) || 0)) / 100,
                          })
                        }
                        className="w-full px-2 py-1 rounded bg-[#26282c] border border-[#353941] text-white font-mono-data"
                      />
                    </label>
                    <label className="space-y-0.5 text-[#aeb4bc]">
                      <span>Rotasi (°)</span>
                      <input
                        type="number"
                        min={-360}
                        max={360}
                        value={selectedElement.rotation ?? 0}
                        onChange={(e) => updateSelectedElement({ rotation: Number(e.target.value) || 0 })}
                        className="w-full px-2 py-1 rounded bg-[#26282c] border border-[#353941] text-white font-mono-data"
                      />
                    </label>
                    <label className="space-y-0.5 text-[#aeb4bc]">
                      <span>Urutan Layer (Z)</span>
                      <input
                        type="number"
                        min={0}
                        max={999}
                        value={selectedElement.zIndex ?? 20}
                        onChange={(e) => updateSelectedElement({ zIndex: Number(e.target.value) || 0 })}
                        className="w-full px-2 py-1 rounded bg-[#26282c] border border-[#353941] text-white font-mono-data"
                      />
                    </label>
                  </div>

                  {/* Manual Box Shadow */}
                  <div className="space-y-1 text-[10px]">
                    <div className="flex items-center justify-between">
                      <span className="text-[#aeb4bc]">Bayangan Manual (CSS Shadow)</span>
                      {selectedElement.boxShadow && (
                        <button
                          type="button"
                          onClick={() => updateSelectedElement({ boxShadow: undefined })}
                          className="text-[9px] text-rose-300 hover:underline cursor-pointer"
                        >
                          Hapus
                        </button>
                      )}
                    </div>
                    <input
                      type="text"
                      placeholder="Contoh: 0 10px 24px rgba(0,0,0,0.3)"
                      value={selectedElement.boxShadow ?? ''}
                      onChange={(e) =>
                        updateSelectedElement({ boxShadow: e.target.value || undefined })
                      }
                      className="w-full px-2 py-1 rounded bg-[#26282c] border border-[#353941] text-white text-[10px] placeholder:text-[#6f7782]"
                    />
                  </div>

                  {/* Quick Clear Individual Style Properties */}
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    {selectedElement.bgColor && (
                      <button
                        type="button"
                        onClick={() => updateSelectedElement({ bgColor: undefined })}
                        className="px-1.5 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-[9px] cursor-pointer"
                      >
                        Hapus Latar
                      </button>
                    )}
                    {(selectedElement.borderWidth ?? 0) > 0 && (
                      <button
                        type="button"
                        onClick={() => updateSelectedElement({ borderWidth: 0, borderColor: undefined })}
                        className="px-1.5 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-[9px] cursor-pointer"
                      >
                        Hapus Border
                      </button>
                    )}
                    {(selectedElement.rotation ?? 0) !== 0 && (
                      <button
                        type="button"
                        onClick={() => updateSelectedElement({ rotation: 0 })}
                        className="px-1.5 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-[9px] cursor-pointer"
                      >
                        Reset Rotasi
                      </button>
                    )}
                    {typeof selectedElement.padding === 'number' && (
                      <button
                        type="button"
                        onClick={() => updateSelectedElement({ padding: undefined })}
                        className="px-1.5 py-0.5 rounded bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 text-[9px] cursor-pointer"
                      >
                        Hapus Padding
                      </button>
                    )}
                  </div>

                  {/* Per-element / Uploaded Image Full Stack & Manual Animation Controls */}
                  <ElementAnimationEditor
                    title={selectedElement.type === 'image' ? 'Efek Animasi Gambar' : 'Efek Animasi Elemen'}
                    layers={resolveAnimationLayers({
                      animations: selectedElement.animations,
                      animation: selectedElement.animation,
                      animationDuration: selectedElement.animationDuration,
                      animationDelay: selectedElement.animationDelay,
                      animationLoop: selectedElement.animationLoop,
                    })}
                    hiddenPresets={custom.hiddenAnimationPresets ?? []}
                    customPresets={custom.customAnimationPresets ?? []}
                    onChangeLayers={(nextLayers) => {
                      updateSelectedElement({
                        animations: nextLayers,
                        animation: nextLayers[0]?.preset === 'custom' ? 'none' : (nextLayers[0]?.preset ?? 'none'),
                      });
                    }}
                    onHidePreset={handleHideAnimationPreset}
                    onRestoreAllPresets={handleRestoreAllAnimationPresets}
                    onSaveCustomPreset={handleSaveCustomAnimationPreset}
                    onDeleteCustomPreset={handleDeleteCustomAnimationPreset}
                    onReplay={() => setAnimReplayKey((k) => k + 1)}
                    onOpenAnimationTab={() => setSidebarTab('animation')}
                    onNotify={showToast}
                  />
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
            const activeLayers = targetIsCustom
              ? resolveAnimationLayers({
                  animations: selectedElement?.animations,
                  animation: selectedElement?.animation,
                  animationDuration: selectedElement?.animationDuration,
                  animationDelay: selectedElement?.animationDelay,
                  animationLoop: selectedElement?.animationLoop,
                })
              : targetIsBlock
                ? resolveAnimationLayers({
                    animations: selectedBlockTransform.animations,
                    animation: selectedBlockTransform.animation,
                    animationDuration: selectedBlockTransform.animationDuration,
                    animationDelay: selectedBlockTransform.animationDelay,
                    animationLoop: selectedBlockTransform.animationLoop,
                  })
                : [];

            const handleApplyLayers = (nextLayers: ElementAnimationLayer[]) => {
              const firstPreset =
                nextLayers[0]?.preset === 'custom' ? 'none' : (nextLayers[0]?.preset ?? 'none');
              if (targetIsCustom) {
                updateSelectedElement({ animations: nextLayers, animation: firstPreset });
              } else if (targetIsBlock && selectedBlockId) {
                updateBlock(selectedBlockId, { animations: nextLayers, animation: firstPreset });
              }
              setAnimReplayKey((k) => k + 1);
            };

            return (
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-[#00c4cc]">
                      Studio Animasi
                    </h3>
                    <p className="text-[10px] text-[#8f96a0] mt-0.5 leading-snug">
                      Tambah, hapus, gabung banyak efek, atau buat animasi manual bebas tanpa batas.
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
                              });
                              setAnimReplayKey((k) => k + 1);
                              showToast('Gambar diupload — atur atau tambah efek animasinya sesuka hati!');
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

                      <ElementAnimationEditor
                        title="Efek Animasi Elemen"
                        layers={activeLayers}
                        hiddenPresets={custom.hiddenAnimationPresets ?? []}
                        customPresets={custom.customAnimationPresets ?? []}
                        onChangeLayers={handleApplyLayers}
                        onHidePreset={handleHideAnimationPreset}
                        onRestoreAllPresets={handleRestoreAllAnimationPresets}
                        onSaveCustomPreset={handleSaveCustomAnimationPreset}
                        onDeleteCustomPreset={handleDeleteCustomAnimationPreset}
                        onReplay={() => setAnimReplayKey((k) => k + 1)}
                        onNotify={showToast}
                      />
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
                    <option value="Sora">Sora</option>
                    <option value="Dalkom">Dalkom</option>
                    <option value="Kintsugi">Kintsugi</option>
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

              <div className="space-y-1.5 pt-3 border-t border-[#32363e]">
                <label className="text-[11px] font-bold text-[#00c4cc]">Tambah Font Manual (Google Fonts)</label>
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={manualFontInput}
                    onChange={(e) => setManualFontInput(e.target.value)}
                    placeholder="Cth: Sacramento, Poppins, Playfair Display..."
                    className="flex-1 px-2.5 py-1.5 rounded-lg bg-[#26282c] border border-[#353941] text-xs text-white placeholder:text-[#666]"
                  />
                  <button
                    type="button"
                    onClick={handleAddManualFont}
                    className="px-3 py-1.5 rounded-lg bg-[#00c4cc] text-[#0e1318] text-xs font-bold cursor-pointer whitespace-nowrap"
                  >
                    + Tambah
                  </button>
                </div>
                {custom.customFonts && custom.customFonts.length > 0 && (
                  <div className="flex flex-wrap gap-1 pt-1">
                    {custom.customFonts.map((fn) => (
                      <span key={fn} className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#26282c] border border-[#353941] text-[10px] text-white">
                        {fn}
                        <button
                          type="button"
                          onClick={() => updateCustom({ customFonts: custom.customFonts?.filter((x) => x !== fn) })}
                          className="text-rose-300 hover:text-rose-100 cursor-pointer ml-1"
                        >
                          ×
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
          </div>
        )}

        {/* Center Stage: Page Filmstrip + Toolbar + Interactive Phone Artboard */}
        <div className="flex-1 bg-[#14161a] flex flex-col min-w-0 min-h-0">
          {/* Canva-style Page Filmstrip across ALL Built-in + Custom Feature Pages */}
          <div className="relative bg-[#191b20] border-b border-[#272a31] px-3 py-2 flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              disabled={activeFilmstripIdx <= 0}
              onClick={() => {
                const prevItem = filmstripItems[activeFilmstripIdx - 1];
                if (!prevItem) return;
                if (prevItem.kind === 'custom') handleSelectCustomPage(prevItem.id);
                else handleSwitchSection(prevItem.id);
              }}
              className="p-1.5 rounded-lg bg-[#24272e] text-[#c7cdd6] hover:text-white disabled:opacity-30 cursor-pointer shrink-0"
              title="Halaman sebelumnya"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>

            <div className="flex items-center gap-1.5 min-w-0 flex-1 overflow-x-auto no-scrollbar">
              {filmstripItems.map((item, idx) => {
                const active = item.id === effectiveSectionKey;
                const elCount = allElements.filter((e) => e.sectionId === item.id).length;
                const isCustom = item.kind === 'custom';
                const canRemove = filmstripItems.length > 1;
                return (
                  <div
                    key={item.id}
                    className={`group relative inline-flex items-center rounded-lg text-[11px] font-medium whitespace-nowrap transition-colors shrink-0 ${
                      active
                        ? 'bg-[#00c4cc] text-[#0e1318] font-bold shadow-sm'
                        : isCustom
                        ? 'bg-[#1d3b3e] text-[#6df0f6] border border-[#00c4cc]/40 hover:bg-[#254d51] hover:text-white'
                        : 'bg-[#23262d] text-[#b6bcc4] hover:bg-[#2f333d] hover:text-white'
                    } ${item.hidden ? 'opacity-50' : ''}`}
                    title={isCustom ? `Halaman khusus fitur: ${item.label}` : item.label}
                  >
                    <button
                      type="button"
                      onClick={() =>
                        isCustom ? handleSelectCustomPage(item.id) : handleSwitchSection(item.id)
                      }
                      className="inline-flex items-center gap-1.5 pl-2.5 pr-1.5 py-1.5 cursor-pointer"
                    >
                      <span className="text-[9.5px] font-mono-data opacity-70">{idx + 1}</span>
                      {isCustom && <Sparkles className="w-2.5 h-2.5 shrink-0" />}
                      <span className={item.hidden ? 'line-through' : ''}>{item.shortLabel}</span>
                      {elCount > 0 && (
                        <span
                          className={`w-1.5 h-1.5 rounded-full ${
                            active ? 'bg-[#0e1318]' : 'bg-[#00c4cc]'
                          }`}
                        />
                      )}
                    </button>
                    {canRemove && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (isCustom) handleDeleteCustomPage(item.id);
                          else handleHideBuiltInSection(item.id);
                        }}
                        className={`mr-1 p-0.5 rounded transition-opacity cursor-pointer ${
                          active
                            ? 'text-[#0e1318]/70 hover:text-[#0e1318] hover:bg-black/15 opacity-90'
                            : isCustom
                            ? 'text-rose-300/80 hover:text-rose-100 hover:bg-rose-500/25 opacity-80 group-hover:opacity-100'
                            : 'text-[#9ba1a6] hover:text-rose-200 hover:bg-rose-500/25 opacity-0 group-hover:opacity-100'
                        }`}
                        title={
                          isCustom
                            ? `Hapus halaman fitur "${item.label}"`
                            : `Hapus halaman "${item.shortLabel}" (bisa ditambahkan lagi lewat + Halaman)`
                        }
                        aria-label={`Hapus halaman ${item.shortLabel}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>

            <button
              type="button"
              disabled={activeFilmstripIdx < 0 || activeFilmstripIdx >= filmstripItems.length - 1}
              onClick={() => {
                const nextItem = filmstripItems[activeFilmstripIdx + 1];
                if (!nextItem) return;
                if (nextItem.kind === 'custom') handleSelectCustomPage(nextItem.id);
                else handleSwitchSection(nextItem.id);
              }}
              className="p-1.5 rounded-lg bg-[#24272e] text-[#c7cdd6] hover:text-white disabled:opacity-30 cursor-pointer shrink-0"
              title="Halaman berikutnya"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={() => setShowAddPageMenu((v) => !v)}
              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer shrink-0 border transition-colors ${
                showAddPageMenu
                  ? 'bg-[#00c4cc] text-[#0e1318] border-[#00c4cc]'
                  : 'bg-[#1d3b3e] hover:bg-[#254d51] text-[#6df0f6] border-[#00c4cc]/50'
              }`}
              title="Tambah atau hapus halaman utama (Sampul, Hero, Kutipan, Mempelai, Acara, Penutup) & 16 fitur undangan"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>+ Halaman</span>
            </button>

            {showAddPageMenu && (() => {
              const q = pageSearchQuery.trim().toLowerCase();
              const hiddenFeats = custom.hiddenBuiltInFeatures ?? [];
              const featOverrides = custom.featureCatalogOverrides ?? {};
              const unifiedCatalog: Array<
                | { uid: string; isBuiltin: true; secId: CanvasSectionId; title: string; subtitle: string }
                | { uid: string; isBuiltin: false; kind: InvitationFeatureWidgetKind; title: string; subtitle: string }
              > = [
                ...[...CORE_ADD_PAGE_IDS, ...OTHER_BUILTIN_IDS]
                  .map((secId) => {
                    const meta = CANVAS_SECTION_META.find((m) => m.id === secId);
                    if (!meta) return null;
                    return {
                      uid: `builtin:${secId}`,
                      isBuiltin: true as const,
                      secId,
                      title: meta.shortLabel,
                      subtitle: meta.label,
                    };
                  })
                  .filter((x): x is NonNullable<typeof x> => Boolean(x)),
                ...FEATURE_WIDGET_CATALOG.filter((item) => !hiddenFeats.includes(item.kind)).map(
                  (item) => {
                    const ov = featOverrides[item.kind];
                    return {
                      uid: `feature:${item.kind}`,
                      isBuiltin: false as const,
                      kind: item.kind,
                      title: ov?.shortLabel?.trim() || item.shortLabel,
                      subtitle: ov?.title?.trim() || item.label,
                    };
                  }
                ),
              ].filter((entry) =>
                !q
                  ? true
                  : entry.title.toLowerCase().includes(q) || entry.subtitle.toLowerCase().includes(q)
              );

              return (
                <div className="absolute right-3 top-full mt-1.5 z-50 w-[330px] sm:w-[440px] max-h-[72vh] overflow-y-auto rounded-xl bg-[#1c1f26] border border-[#00c4cc]/50 shadow-[0_18px_48px_rgba(0,0,0,0.65)] p-3 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#2e333e]">
                    <div>
                      <p className="text-[11px] font-bold text-[#6df0f6]">
                        Tambah &amp; Kelola Semua Halaman
                      </p>
                      <p className="text-[9.5px] text-[#9ba1a6]">
                        Satu daftar terpadu untuk semua halaman undangan &amp; fitur.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddPageMenu(false)}
                      className="px-2 py-0.5 rounded bg-[#2a2e38] hover:bg-[#353b47] text-[10px] text-[#d1d5db] cursor-pointer"
                    >
                      Tutup
                    </button>
                  </div>

                  {/* Pencarian Terpadu */}
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 text-[#7f8794] absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={pageSearchQuery}
                      onChange={(e) => setPageSearchQuery(e.target.value)}
                      placeholder="Cari halaman (Sampul, Acara, Maps, QR Tamu, RSVP)..."
                      className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#242832] border border-[#343946] text-[11px] text-white focus:border-[#00c4cc] outline-none"
                    />
                  </div>

                  {/* SATU GRID TERPADU */}
                  <div className="grid grid-cols-2 gap-1.5">
                    {unifiedCatalog.length === 0 ? (
                      <p className="col-span-2 text-center text-[11px] text-[#8f96a0] py-4">
                        Tidak ada halaman yang cocok dengan "{pageSearchQuery}".
                      </p>
                    ) : (
                      unifiedCatalog.map((entry) => {
                        if (entry.isBuiltin) {
                          const isHidden = Boolean(custom.sections?.[entry.secId]?.hidden);
                          return (
                            <div
                              key={entry.uid}
                              className={`flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg border transition-colors ${
                                isHidden
                                  ? 'bg-[#2a2224] border-rose-500/35'
                                  : 'bg-[#242832] hover:bg-[#1d3b3e] border-[#343946] hover:border-[#00c4cc]/60'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => handleRestoreOrOpenBuiltInSection(entry.secId)}
                                className="min-w-0 flex-1 text-left cursor-pointer"
                                title={
                                  isHidden
                                    ? `Tambahkan kembali halaman ${entry.title}`
                                    : `Buka halaman ${entry.title}`
                                }
                              >
                                <p className="text-[10.5px] font-semibold text-white truncate">
                                  {entry.title}
                                </p>
                                <p
                                  className={`text-[9px] truncate ${
                                    isHidden ? 'text-emerald-300 font-medium' : 'text-[#9ba1a6]'
                                  }`}
                                >
                                  {isHidden ? '+ Tambah lagi' : 'Aktif · Buka'}
                                </p>
                              </button>
                              {isHidden ? (
                                <button
                                  type="button"
                                  onClick={() => handleRestoreOrOpenBuiltInSection(entry.secId)}
                                  className="px-1.5 py-0.5 rounded bg-[#00c4cc] text-[#0e1318] text-[9px] font-bold cursor-pointer shrink-0"
                                >
                                  + Add
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={filmstripItems.length <= 1}
                                  onClick={() => handleHideBuiltInSection(entry.secId)}
                                  className="p-1 rounded hover:bg-rose-500/20 text-[#9ba1a6] hover:text-rose-300 disabled:opacity-30 cursor-pointer shrink-0"
                                  title={`Hapus halaman ${entry.title}`}
                                  aria-label={`Hapus ${entry.title}`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          );
                        }

                        const matching = customPages.filter((cp) => cp.featureKind === entry.kind);
                        const existing = matching.length;
                        return (
                          <div
                            key={entry.uid}
                            className="flex items-center justify-between gap-1 px-2 py-1.5 rounded-lg bg-[#242832] hover:bg-[#1d3b3e] border border-[#343946] hover:border-[#00c4cc]/60 transition-colors"
                          >
                            <button
                              type="button"
                              onClick={() => handleCreateFeaturePage(entry.kind)}
                              className="min-w-0 flex-1 text-left cursor-pointer"
                              title={`Tambahkan halaman ${entry.title}`}
                            >
                              <p className="text-[10.5px] font-semibold text-white truncate">
                                {entry.title}
                              </p>
                              <p className="text-[9px] text-[#9ba1a6] truncate">
                                {entry.subtitle}
                              </p>
                            </button>
                            <div className="flex items-center gap-1 shrink-0">
                              {existing > 0 && (
                                <span className="px-1.5 py-0.5 rounded bg-[#00c4cc]/20 text-[#6df0f6] text-[9px] font-mono-data">
                                  {existing}
                                </span>
                              )}
                              {existing > 0 ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDeleteCustomPage(matching[matching.length - 1].id)
                                  }
                                  className="p-1 rounded bg-rose-500/15 hover:bg-rose-500/30 text-rose-300 cursor-pointer"
                                  title={`Hapus halaman ${entry.title} yang berlebih`}
                                  aria-label={`Hapus fitur ${entry.title}`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    updateCustom({
                                      hiddenBuiltInFeatures: [...hiddenFeats, entry.kind],
                                    });
                                    showToast(`Fitur bawaan "${entry.title}" dihapus dari daftar.`);
                                  }}
                                  className="p-1 rounded hover:bg-rose-500/20 text-[#7d8592] hover:text-rose-300 cursor-pointer"
                                  title={`Hapus fitur bawaan "${entry.title}" dari daftar`}
                                  aria-label={`Hapus fitur bawaan ${entry.title}`}
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Pulihkan Fitur Bawaan yang Dihapus */}
                  {hiddenFeats.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-[#2e333e]">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#aeb4bc]">
                          Fitur Terhapus ({hiddenFeats.length})
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            updateCustom({ hiddenBuiltInFeatures: [] });
                            showToast('Semua fitur bawaan dipulihkan.');
                          }}
                          className="text-[9.5px] font-semibold text-[#6df0f6] hover:underline cursor-pointer"
                        >
                          Pulihkan Semua
                        </button>
                      </div>
                      <div className="flex flex-wrap gap-1">
                        {hiddenFeats.map((kind) => {
                          const meta = FEATURE_WIDGET_CATALOG.find((w) => w.kind === kind);
                          return (
                            <button
                              key={kind}
                              type="button"
                              onClick={() => {
                                updateCustom({
                                  hiddenBuiltInFeatures: hiddenFeats.filter((k) => k !== kind),
                                });
                                showToast(`Fitur "${meta?.shortLabel ?? kind}" dipulihkan.`);
                              }}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#262a33] hover:bg-[#1d3b3e] border border-[#3a404d] text-[9.5px] text-white cursor-pointer"
                            >
                              <Plus className="w-2.5 h-2.5 text-[#00c4cc]" />
                              {meta?.shortLabel ?? kind}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Daftar Halaman Ekstra Aktif (mudah hapus yang kelebihan) */}
                  {customPages.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-[#2e333e]">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-[10px] font-bold uppercase tracking-wider text-[#6df0f6]">
                          Halaman Ekstra Aktif ({customPages.length})
                        </p>
                        {customPages.length > 1 && (
                          <button
                            type="button"
                            onClick={handleDeleteAllCustomPages}
                            className="text-[9.5px] font-semibold text-rose-300 hover:text-rose-200 cursor-pointer"
                          >
                            Hapus Semua
                          </button>
                        )}
                      </div>
                      <div className="space-y-1 max-h-32 overflow-y-auto pr-0.5">
                        {customPages.map((cp) => (
                          <div
                            key={cp.id}
                            className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-[#1d2b2e] border border-[#00c4cc]/30"
                          >
                            <button
                              type="button"
                              onClick={() => {
                                handleSelectCustomPage(cp.id);
                                setSidebarTab('page');
                                setViewMode('editor');
                              }}
                              className="min-w-0 flex-1 text-left cursor-pointer"
                            >
                              <p className="text-[10.5px] font-medium text-white truncate">
                                {cp.heading}
                              </p>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteCustomPage(cp.id)}
                              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 text-[9.5px] font-semibold cursor-pointer shrink-0"
                              title={`Hapus "${cp.heading}"`}
                            >
                              <Trash2 className="w-2.5 h-2.5" /> Hapus
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Canva-style Contextual Top Toolbar + Stage Utility Bar */}
          <div className="min-h-11 px-3 sm:px-4 py-1.5 border-b border-[#24272d] bg-[#16181d] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
              {viewMode === 'editor' && selectedElement ? (
                <div
                  data-testid="canva-context-toolbar"
                  className="flex flex-wrap items-center gap-1 bg-[#1e222a] border border-[#00c4cc]/40 rounded-lg px-2 py-1"
                >
                  <span className="text-[10px] font-bold text-[#6df0f6] uppercase tracking-wider px-1 hidden xl:inline">
                    {selectedElement.type}
                  </span>
                  <input
                    type="color"
                    aria-label="Warna elemen cepat"
                    value={
                      /^#[0-9a-fA-F]{6}$/.test(selectedElement.color ?? '')
                        ? selectedElement.color!
                        : draft.palette.text
                    }
                    onChange={(e) => updateSelectedElement({ color: e.target.value })}
                    className="w-6 h-6 rounded border border-white/20 bg-transparent cursor-pointer shrink-0"
                    title="Ubah warna elemen"
                  />
                  {selectedElement.type !== 'image' && selectedElement.type !== 'shape' && (
                    <>
                      <div className="inline-flex items-center border border-[#323744] rounded bg-[#14171d]">
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedElement({
                              fontSize: Math.max(8, (selectedElement.fontSize ?? 18) - 1),
                            })
                          }
                          className="px-1.5 py-0.5 text-[11px] text-[#d1d5db] hover:text-white cursor-pointer"
                          title="Perkecil ukuran teks"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min={8}
                          max={96}
                          aria-label="Ukuran font elemen"
                          value={selectedElement.fontSize ?? 18}
                          onChange={(e) =>
                            updateSelectedElement({
                              fontSize: Math.max(8, Math.min(96, Number(e.target.value) || 18)),
                            })
                          }
                          className="w-9 text-center bg-transparent text-[10.5px] font-mono-data text-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateSelectedElement({
                              fontSize: Math.min(96, (selectedElement.fontSize ?? 18) + 1),
                            })
                          }
                          className="px-1.5 py-0.5 text-[11px] text-[#d1d5db] hover:text-white cursor-pointer"
                          title="Perbesar ukuran teks"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedElement({
                            fontWeight: selectedElement.fontWeight === '700' ? '400' : '700',
                          })
                        }
                        className={`p-1 rounded cursor-pointer ${
                          selectedElement.fontWeight === '700'
                            ? 'bg-[#00c4cc] text-[#0e1318]'
                            : 'text-[#c7cdd6] hover:bg-[#2c313d]'
                        }`}
                        title="Tebal (Bold)"
                      >
                        <Bold className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateSelectedElement({ italic: !selectedElement.italic })
                        }
                        className={`p-1 rounded cursor-pointer ${
                          selectedElement.italic
                            ? 'bg-[#00c4cc] text-[#0e1318]'
                            : 'text-[#c7cdd6] hover:bg-[#2c313d]'
                        }`}
                        title="Miring (Italic)"
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>
                      <div className="inline-flex items-center border-l border-[#323744] pl-1 gap-0.5">
                        {(['left', 'center', 'right'] as const).map((al) => {
                          const Icon =
                            al === 'left' ? AlignLeft : al === 'right' ? AlignRight : AlignCenter;
                          return (
                            <button
                              key={al}
                              type="button"
                              onClick={() => updateSelectedElement({ align: al })}
                              className={`p-1 rounded cursor-pointer ${
                                (selectedElement.align ?? 'center') === al
                                  ? 'bg-[#00c4cc]/25 text-[#6df0f6]'
                                  : 'text-[#9ba1a6] hover:text-white'
                              }`}
                              title={`Rata ${al}`}
                            >
                              <Icon className="w-3 h-3" />
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                  <label className="hidden md:inline-flex items-center gap-1 border-l border-[#323744] pl-1.5 text-[10px] text-[#aeb4bc]">
                    <span>Opas</span>
                    <input
                      type="number"
                      min={10}
                      max={100}
                      value={Math.round((selectedElement.opacity ?? 1) * 100)}
                      onChange={(e) =>
                        updateSelectedElement({
                          opacity: Math.max(0.1, Math.min(1, (Number(e.target.value) || 100) / 100)),
                        })
                      }
                      className="w-10 px-1 py-0.5 rounded bg-[#14171d] border border-[#323744] text-[10px] font-mono-data text-white"
                    />
                  </label>
                  <button
                    type="button"
                    onClick={() => setSidebarTab('animation')}
                    className="inline-flex items-center gap-1 px-1.5 py-1 rounded bg-[#292d38] hover:bg-[#353b4a] text-[10px] font-semibold text-[#6df0f6] cursor-pointer"
                    title="Atur animasi elemen ini"
                  >
                    <Zap className="w-3 h-3" /> Animasi
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDuplicateElement(selectedElement)}
                    className="p-1 rounded hover:bg-[#2c313d] text-[#c7cdd6] hover:text-white cursor-pointer"
                    title="Duplikat elemen"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteElement(selectedElement.id)}
                    className="p-1 rounded hover:bg-rose-500/25 text-rose-300 cursor-pointer"
                    title="Hapus elemen"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : viewMode === 'editor' && selectedBlockMeta ? (
                <div
                  data-testid="canva-context-toolbar"
                  className="flex flex-wrap items-center gap-1 bg-[#1e222a] border border-[#00c4cc]/40 rounded-lg px-2 py-1"
                >
                  <span className="text-[10px] font-bold text-[#6df0f6] px-1 max-w-[110px] truncate">
                    {selectedBlockMeta.label}
                  </span>
                  <input
                    type="color"
                    aria-label="Warna blok cepat"
                    value={
                      /^#[0-9a-fA-F]{6}$/.test(selectedBlockTransform.color ?? '')
                        ? selectedBlockTransform.color!
                        : (activeSectionOverride.textColor ?? draft.palette.text)
                    }
                    onChange={(e) => updateBlock(selectedBlockId, { color: e.target.value })}
                    className="w-6 h-6 rounded border border-white/20 bg-transparent cursor-pointer shrink-0"
                    title="Ubah warna teks blok"
                  />
                  {selectedBlockMeta.supportsText && (
                    <>
                      <div className="inline-flex items-center border border-[#323744] rounded bg-[#14171d]">
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(selectedBlockId, {
                              fontSize: Math.max(8, (selectedBlockTransform.fontSize ?? 16) - 1),
                            })
                          }
                          className="px-1.5 py-0.5 text-[11px] text-[#d1d5db] hover:text-white cursor-pointer"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          min={8}
                          max={96}
                          aria-label="Ukuran font blok"
                          value={selectedBlockTransform.fontSize ?? 16}
                          onChange={(e) =>
                            updateBlock(selectedBlockId, {
                              fontSize: Math.max(8, Math.min(96, Number(e.target.value) || 16)),
                            })
                          }
                          className="w-9 text-center bg-transparent text-[10.5px] font-mono-data text-white outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateBlock(selectedBlockId, {
                              fontSize: Math.min(96, (selectedBlockTransform.fontSize ?? 16) + 1),
                            })
                          }
                          className="px-1.5 py-0.5 text-[11px] text-[#d1d5db] hover:text-white cursor-pointer"
                        >
                          +
                        </button>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          updateBlock(selectedBlockId, {
                            fontWeight: selectedBlockTransform.fontWeight === '700' ? '400' : '700',
                          })
                        }
                        className={`p-1 rounded cursor-pointer ${
                          selectedBlockTransform.fontWeight === '700'
                            ? 'bg-[#00c4cc] text-[#0e1318]'
                            : 'text-[#c7cdd6] hover:bg-[#2c313d]'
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
                        className={`p-1 rounded cursor-pointer ${
                          selectedBlockTransform.italic
                            ? 'bg-[#00c4cc] text-[#0e1318]'
                            : 'text-[#c7cdd6] hover:bg-[#2c313d]'
                        }`}
                        title="Miring (Italic)"
                      >
                        <Italic className="w-3.5 h-3.5" />
                      </button>
                      <div className="inline-flex items-center border-l border-[#323744] pl-1 gap-0.5">
                        {(['left', 'center', 'right'] as const).map((al) => {
                          const Icon =
                            al === 'left' ? AlignLeft : al === 'right' ? AlignRight : AlignCenter;
                          return (
                            <button
                              key={al}
                              type="button"
                              onClick={() => updateBlock(selectedBlockId, { align: al })}
                              className={`p-1 rounded cursor-pointer ${
                                (selectedBlockTransform.align ?? 'center') === al
                                  ? 'bg-[#00c4cc]/25 text-[#6df0f6]'
                                  : 'text-[#9ba1a6] hover:text-white'
                              }`}
                              title={`Rata ${al}`}
                            >
                              <Icon className="w-3 h-3" />
                            </button>
                          );
                        })}
                      </div>
                    </>
                  )}
                  <button
                    type="button"
                    onClick={() => setSidebarTab('animation')}
                    className="inline-flex items-center gap-1 px-1.5 py-1 rounded bg-[#292d38] hover:bg-[#353b4a] text-[10px] font-semibold text-[#6df0f6] cursor-pointer"
                    title="Atur animasi blok ini"
                  >
                    <Zap className="w-3 h-3" /> Animasi
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateBlockAsFreeElement(selectedBlockId)}
                    className="p-1 rounded hover:bg-[#2c313d] text-[#c7cdd6] hover:text-white cursor-pointer"
                    title="Duplikat blok jadi elemen bebas"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateBlock(selectedBlockId, { hidden: true });
                      setSelectedBlockId('');
                      showToast('Blok disembunyikan dari halaman ini.');
                    }}
                    className="p-1 rounded hover:bg-rose-500/25 text-rose-300 cursor-pointer"
                    title="Sembunyikan/hapus blok dari halaman"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : viewMode === 'editor' ? (
                <div
                  data-testid="canva-quick-toolbar"
                  className="flex flex-wrap items-center gap-1.5"
                >
                  {isDraftCoreSynced && !activeCustomPage && (
                    <div className="inline-flex p-0.5 rounded-lg bg-[#1e222a] border border-[#2f343f]">
                      <button
                        type="button"
                        onClick={() => setEditorPreviewMode('live-theme')}
                        className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium cursor-pointer transition-colors ${
                          editorPreviewMode === 'live-theme'
                            ? 'bg-[#00c4cc] text-[#0e1318]'
                            : 'text-[#b6bcc4] hover:text-white'
                        }`}
                        title="Tampilkan desain tema asli yang tersinkron dengan Katalog & Preview"
                      >
                        Tema Asli
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditorPreviewMode('canvas')}
                        className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium cursor-pointer transition-colors ${
                          editorPreviewMode === 'canvas'
                            ? 'bg-[#00c4cc] text-[#0e1318]'
                            : 'text-[#b6bcc4] hover:text-white'
                        }`}
                        title="Edit posisi blok dan tambahkan elemen bebas di kanvas"
                      >
                        Kanvas Bebas
                      </button>
                    </div>
                  )}
                  <label
                    className="inline-flex items-center gap-1.5 px-2 py-1 rounded-lg bg-[#1e222a] border border-[#2f343f] text-[10.5px] text-[#e5e7eb] cursor-pointer"
                    title="Ubah warna latar halaman aktif"
                  >
                    <input
                      type="color"
                      aria-label="Warna latar kanvas aktif"
                      value={
                        /^#[0-9a-fA-F]{6}$/.test(
                          activeCustomPage
                            ? (activeCustomPage.bgColor ?? draft.palette.bg)
                            : (activeSectionOverride.bgColor ?? draft.palette.bg)
                        )
                          ? activeCustomPage
                            ? (activeCustomPage.bgColor ?? draft.palette.bg)
                            : (activeSectionOverride.bgColor ?? draft.palette.bg)
                          : '#FFFFFF'
                      }
                      onChange={(e) => {
                        const v = e.target.value;
                        if (activeCustomPage) {
                          handleUpdateCustomPage(activeCustomPage.id, { bgColor: v });
                        } else {
                          updateActiveSection({ bgColor: v });
                        }
                      }}
                      className="w-4 h-4 rounded border border-white/25 bg-transparent cursor-pointer"
                    />
                    <span className="hidden sm:inline">Latar</span>
                  </label>
                  <button
                    type="button"
                    onClick={() =>
                      handleAddElement('text', 'Teks Baru', { fontSize: 18, fontWeight: '600' })
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#1e222a] hover:bg-[#2a303c] border border-[#2f343f] text-[10.5px] text-[#e5e7eb] cursor-pointer"
                    title="Tambah teks bebas ke halaman ini"
                  >
                    <Type className="w-3 h-3 text-[#00c4cc]" /> + Teks
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleAddElement('shape', '', {
                        shapeKind: 'rounded',
                        width: 120,
                        height: 54,
                        bgColor: activeCustomPage?.cardBg ?? activeSectionOverride.cardBg ?? draft.palette.surface,
                        borderColor: activeCustomPage?.accentColor ?? activeSectionOverride.accentColor ?? draft.palette.accent,
                        borderWidth: 1,
                        borderRadius: 12,
                      })
                    }
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#1e222a] hover:bg-[#2a303c] border border-[#2f343f] text-[10.5px] text-[#e5e7eb] cursor-pointer"
                    title="Tambah bentuk/kotak ke halaman ini"
                  >
                    <Square className="w-3 h-3 text-[#00c4cc]" /> + Bentuk
                  </button>
                  <button
                    type="button"
                    onClick={() => handleAddElement('sticker', '✦', { fontSize: 28 })}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#1e222a] hover:bg-[#2a303c] border border-[#2f343f] text-[10.5px] text-[#e5e7eb] cursor-pointer"
                    title="Tambah stiker ke halaman ini"
                  >
                    <Sparkles className="w-3 h-3 text-[#00c4cc]" /> + Stiker
                  </button>
                  <span className="hidden lg:inline text-[10.5px] text-[#7f8794] truncate pl-1">
                    Hal {Math.max(activeFilmstripIdx + 1, 1)}/{filmstripItems.length} · {activePageLabel}
                  </span>
                </div>
              ) : (
                <p className="text-[11px] text-[#9ba1a6] truncate">
                  Preview Penuh — klik tab halaman di atas untuk melompat ke bagian tersebut.
                </p>
              )}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              {(viewMode === 'preview' || showSyncedLiveThemeInStage) && (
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
                  {showSyncedLiveThemeInStage && effectiveInvitation ? (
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
                        focusSectionId={
                          activeCustomPageId ||
                          (hasDraftCanvasOverrides || isDraftScratch ? activeSectionId : undefined)
                        }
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
                      style={{
                        backgroundColor: activeCustomPage
                          ? (activeCustomPage.bgColor ?? draft.palette.bg)
                          : (activeSectionOverride.bgColor ?? draft.palette.bg),
                      }}
                    >
                      {/* Live accurate preview of ANY built-in section OR dedicated Custom Feature Page */}
                      {activeCustomPage ? (
                        <div className="w-full h-full overflow-y-auto no-scrollbar">
                          <CustomFeaturePageView
                            page={activeCustomPage}
                            invitation={effectiveInvitation}
                            theme={draft}
                            guestName="Budi Santoso"
                            embedded
                            interactiveCanvas
                            selectedBlockId={selectedBlockId}
                            animReplayKey={animReplayKey}
                            onBlockPointerDown={handleBlockPointerDown}
                          />
                        </div>
                      ) : (
                        <CanvasSectionPreview
                          sectionId={activeSectionId}
                          theme={draft}
                          invitation={effectiveInvitation}
                          interactive
                          selectedBlockId={selectedBlockId}
                          animReplayKey={animReplayKey}
                          onBlockPointerDown={handleBlockPointerDown}
                        />
                      )}

                      {/* Live Ambient Particle Effect inside Kanvas Studio */}
                      {previewCanvasAmbient && (
                        <LuxuryAmbientLayer
                          embedded
                          accentColor={
                            activeCustomPage?.accentColor ??
                            activeSectionOverride.accentColor ??
                            draft.palette.accent
                          }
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
                      {sectionElements.map((el) => {
                        const elAnimKey = getAnimationLayersKey(
                          resolveAnimationLayers({
                            animations: el.animations,
                            animation: el.animation,
                            animationDuration: el.animationDuration,
                            animationDelay: el.animationDelay,
                            animationLoop: el.animationLoop,
                          })
                        );
                        return (
                        <CanvasElementNode
                          key={`${el.id}-${elAnimKey}-${animReplayKey}`}
                          el={el}
                          fallbackTextColor={
                            activeCustomPage?.textColor ??
                            activeSectionOverride.textColor ??
                            draft.palette.text
                          }
                          fallbackAccentColor={
                            activeCustomPage?.accentColor ??
                            activeSectionOverride.accentColor ??
                            draft.palette.accent
                          }
                          interactive
                          isSelected={el.id === selectedElementId}
                          invitation={effectiveInvitation}
                          theme={draft}
                          guestName="Budi Santoso"
                          onPointerDown={(e) => {
                            e.stopPropagation();
                            setSelectedBlockId('');
                            setSelectedElementId(el.id);
                            if (sidebarTab !== 'animation' && el.type !== 'feature') {
                              setSidebarTab('elements');
                            }
                            if (!el.locked) setIsDragging(true);
                          }}
                        />
                        );
                      })}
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
