import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { uploadStudioImageWithFallback } from '../lib/cloudinary';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Bold,
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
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
  Pencil,
  Play,
  Plus,
  Redo2,
  RotateCcw,
  Save,
  Search,
  ShieldCheck,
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
import { ANIMATION_LABEL_MAP, SEED_DATABASE } from '../data/seed';
import { resolveInvitationFeatures } from '../lib/invitationFeatures';
import { getDefaultThemeStationery } from '../lib/themeStationery';
import {
  applyThemeOverrideToTheme,
  approveInvitationPendingDraft,
  approveThemePendingDraft,
  buildInvitationWithPendingDraft,
  buildThemeWithPendingDraft,
  discardInvitationPendingDraft,
  discardThemePendingDraft,
  formatDraftTimestamp,
} from '../lib/studioDraftApproval';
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
  LiveNodeOverride,
  ThemePalette,
  ThemeTemplate,
} from '../types';
import {
  type CanvasHandleType,
  CANVAS_SECTION_META,
  CanvasElementNode,
  ELEMENT_ANIMATION_OPTIONS,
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
import type { LiveNodeDescriptor } from './LiveCoreThemeEditor';
import { LuxuryAmbientLayer } from './LuxuryAmbientLayer';
import { SimpleStudioWorkspace } from './SimpleStudioWorkspace';
import {
  CORE_THEMES,
  hasRealCanvasOverrides,
  isCoreThemeId,
  resolveCoreThemeId,
  syncThemesWithCore,
} from './themes/themeRegistry';
import { formatIndonesianDate, formatShortDate, slugify } from '../lib/storage';
import {
  parseOrderDraftFromCatatan,
} from '../lib/orderPayload';
import { extractOrderDisplayCode } from '../lib/orderCodes';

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
  incomingOrders?: any[];
  syncedOrder?: any | null;
  onSelectSyncedOrder?: (order: any | null) => void;
  adminAuthToken?: string;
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

const QUICK_PALETTES: Array<{ label: string; palette: ThemePalette }> = CORE_THEMES.map(
  (theme) => ({
    label: theme.name,
    palette: structuredClone(theme.palette),
  })
);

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
  void uploadStudioImageWithFallback(file, {
    maxDimension: 2048,
    allowSvgLocal: false,
    scope: 'studio',
  }).then((res) => {
    if (res.url) {
      onLoad(res.url);
    } else {
      onError(res.error || 'Gagal mengunggah gambar studio.');
    }
  });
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

export function convertOrderToInvitation(
  ord: any,
  syncedThemes: ThemeTemplate[]
): Invitation {
  const parsed = parseOrderDraftFromCatatan(ord.catatan);
  const draft = parsed?.draft;
  const parts = (ord.nama_klien || 'Mempelai').split('&').map((s: string) => s.trim());
  const fallbackGroom = parts[0] || 'Mempelai Pria';
  const fallbackBride = parts[1] || 'Mempelai Wanita';
  const orderDisplayCode = ord.order_code || extractOrderDisplayCode(ord) || undefined;

  const themeCandidate = draft?.temaPilihan || ord.tema_pilihan || '';
  const matchedTheme =
    syncedThemes.find((t) => t.id === draft?.themeId) ??
    syncedThemes.find(
      (t) => t.name.toLowerCase() === String(themeCandidate).toLowerCase()
    ) ??
    syncedThemes.find(
      (t) => t.id.toLowerCase() === String(themeCandidate).toLowerCase()
    ) ??
    syncedThemes[0];

  const cleanSlug =
    slugify(
      draft?.slug || ord.nama_klien || (orderDisplayCode ? `order-${orderDisplayCode}` : `order-${ord.id}`)
    ) || `order-${ord.id}`;

  const resolvedDate = draft?.akad?.date || ord.tanggal_acara || '2027-10-15';

  return {
    id: `order-inv-${ord.id}`,
    slug: cleanSlug,
    orderCode: orderDisplayCode,
    themeId: matchedTheme?.id || 'sora-minimal',
    packageTier: (draft?.packageTier || ord.paket_pilihan || 'Sora') as any,
    groom: {
      nickname: draft?.groom?.nickname || fallbackGroom,
      fullName: draft?.groom?.fullName || fallbackGroom,
      parentsLabel: draft?.groom?.parentsLabel || '',
      instagram: draft?.groom?.instagram || '',
      photoUrl: draft?.heroPhoto || '',
    },
    bride: {
      nickname: draft?.bride?.nickname || fallbackBride,
      fullName: draft?.bride?.fullName || fallbackBride,
      parentsLabel: draft?.bride?.parentsLabel || '',
      instagram: draft?.bride?.instagram || '',
      photoUrl: '',
    },
    akad: {
      label: draft?.akad?.label || 'Akad Nikah',
      date: draft?.akad?.date || resolvedDate,
      startTime: draft?.akad?.startTime || '08:00',
      endTime: draft?.akad?.endTime || '10:00',
      venue: draft?.akad?.venue || 'Gedung Acara',
      address: draft?.akad?.address || 'Alamat Acara',
      mapsUrl: draft?.akad?.mapsUrl || '',
    },
    resepsi: {
      label: draft?.resepsi?.label || 'Resepsi',
      date: draft?.resepsi?.date || resolvedDate,
      startTime: draft?.resepsi?.startTime || '11:00',
      endTime: draft?.resepsi?.endTime || '14:00',
      venue: draft?.resepsi?.venue || 'Gedung Acara',
      address: draft?.resepsi?.address || 'Alamat Acara',
      mapsUrl: draft?.resepsi?.mapsUrl || '',
    },
    heroPhoto: draft?.heroPhoto || '',
    galleryPhotos: draft?.galleryPhotos || [],
    liveStreamUrl: draft?.liveStreamUrl || '',
    quote: draft?.quote || { text: '', source: '' },
    music: draft?.music || { preset: 'romantic-piano', title: 'Romantic Piano', customUrl: '' },
    loveStory: draft?.loveStory || [],
    bankAccounts: draft?.bankAccounts || [],
    giftAddress: draft?.giftAddress || { recipient: '', phone: '', address: '' },
    guestList: [],
    isPublished: true,
    updatedAt: ord.updated_at || ord.created_at || new Date().toISOString(),
  };
}

export function buildDefaultThemeSampleInvitation(
  theme: ThemeTemplate,
  templateInv?: Invitation
): Invitation {
  const base = structuredClone(templateInv ?? SEED_DATABASE.invitations[0]);
  const sampleSlug = theme.sampleSlug?.trim() || `${theme.id}-demo`;
  return {
    ...base,
    id: `demo-${theme.id}`,
    slug: sampleSlug,
    themeId: theme.id,
    packageTier: theme.category,
    isPublished: true,
    updatedAt: base.updatedAt || new Date().toISOString(),
  };
}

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
  incomingOrders = [],
  syncedOrder,
  onSelectSyncedOrder,
  adminAuthToken,
}) => {
  const syncedThemes = useMemo(
    () => syncThemesWithCore(existingThemes),
    [existingThemes]
  );

  const [fetchedOrders, setFetchedOrders] = useState<any[]>([]);

  useEffect(() => {
    if ((incomingOrders && incomingOrders.length > 0) || !adminAuthToken) return;
    let cancelled = false;
    void (async () => {
      try {
        const res = await fetch('/api/admin/orders', {
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${adminAuthToken}`,
          },
        });
        const data = await res.json().catch(() => null);
        if (!cancelled && res.ok && data?.ok && Array.isArray(data.orders)) {
          setFetchedOrders(data.orders);
          try {
            localStorage.setItem('yc_cached_orders', JSON.stringify(data.orders));
          } catch {}
        }
      } catch {}
    })();
    return () => {
      cancelled = true;
    };
  }, [incomingOrders, adminAuthToken]);

  const availableOrders = useMemo(() => {
    if (incomingOrders && incomingOrders.length > 0) return incomingOrders;
    if (fetchedOrders.length > 0) return fetchedOrders;
    try {
      const cached = localStorage.getItem('yc_cached_orders');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {}
    return [];
  }, [incomingOrders, fetchedOrders]);

  const savedInvitationsPool = useMemo(() => {
    const map = new Map<string, Invitation>();
    for (const seedInv of SEED_DATABASE.invitations) {
      map.set(seedInv.slug.toLowerCase(), seedInv);
    }
    for (const inv of existingInvitations) {
      map.set(inv.slug.toLowerCase(), inv);
    }
    return Array.from(map.values());
  }, [existingInvitations]);

  const orderDerivedInvitations = useMemo(() => {
    if (!availableOrders || availableOrders.length === 0) return [];
    const savedBySlug = new Map(savedInvitationsPool.map((inv) => [inv.slug.toLowerCase(), inv]));
    return availableOrders.map((ord) => {
      const converted = convertOrderToInvitation(ord, syncedThemes);
      const existingSaved = savedBySlug.get(converted.slug.toLowerCase());
      if (existingSaved) {
        return {
          ...existingSaved,
          orderCode: converted.orderCode || existingSaved.orderCode,
        };
      }
      return converted;
    });
  }, [availableOrders, syncedThemes, savedInvitationsPool]);

  const themeDemoInvitations = useMemo(() => {
    const takenSlugs = new Set<string>([
      ...savedInvitationsPool.map((inv) => inv.slug.toLowerCase()),
      ...orderDerivedInvitations.map((inv) => inv.slug.toLowerCase()),
    ]);
    const templateInv = savedInvitationsPool[0] ?? SEED_DATABASE.invitations[0];
    const demos: Invitation[] = [];
    for (const theme of syncedThemes) {
      const slug = (theme.sampleSlug?.trim() || `${theme.id}-demo`).toLowerCase();
      if (takenSlugs.has(slug)) continue;
      takenSlugs.add(slug);
      demos.push(buildDefaultThemeSampleInvitation(theme, templateInv));
    }
    return demos;
  }, [syncedThemes, savedInvitationsPool, orderDerivedInvitations]);

  const clientOnlyInvitations = useMemo(() => {
    const orderSlugs = new Set(orderDerivedInvitations.map((o) => o.slug.toLowerCase()));
    return savedInvitationsPool.filter((inv) => !orderSlugs.has(inv.slug.toLowerCase()));
  }, [savedInvitationsPool, orderDerivedInvitations]);

  const previewInvitations = useMemo(() => {
    const combined: Invitation[] = [];
    const seen = new Set<string>();
    for (const inv of [...orderDerivedInvitations, ...savedInvitationsPool, ...themeDemoInvitations]) {
      const key = inv.slug.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(inv);
    }
    return combined;
  }, [orderDerivedInvitations, savedInvitationsPool, themeDemoInvitations]);
  const firstTheme = syncedThemes[0];
  const makeFallbackTheme = (): ThemeTemplate => ({
    id: `theme-custom-${Date.now()}`,
    name: 'Tema Kustom Baru',
    category: 'Sora',
    priceBasic: 150000,
    priceExclusive: 299000,
    description: '',
    thumbnail: CORE_THEMES[0].thumbnail,
    swatches: [...CORE_THEMES[0].swatches],
    palette: structuredClone(CORE_THEMES[0].palette),
    sampleSlug: previewInvitations[0]?.slug ?? 'dimas-nadia',
    typographyStyle: 'serif-clean',
    animationPreset: 'gold-dust',
    motionLevel: 'Dinamis',
  });

  const [selectedThemeId, setSelectedThemeId] = useState<string>(firstTheme?.id ?? '');
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>('page');
  const [studioMode, setStudioMode] = useState<'simple' | 'advanced'>('simple');
  const [drawerCollapsed, setDrawerCollapsed] = useState(false);
  const [activeSectionId, setActiveSectionId] = useState<CanvasSectionId>('cover');
  const [activeCustomPageId, setActiveCustomPageId] = useState<string>('');
  const [activeFeatureAnchor, setActiveFeatureAnchor] = useState<string>('');
  const [sectionFocusSeq, setSectionFocusSeq] = useState(0);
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
  const [approvalModalKind, setApprovalModalKind] = useState<
    null | 'approve-publish' | 'discard-draft' | 'publish-hero'
  >(null);
  const [isPublishingApproval, setIsPublishingApproval] = useState(false);

  const [draft, setDraft] = useState<ThemeTemplate>(() => {
    if (!firstTheme) return makeFallbackTheme();
    if (firstTheme.hasPendingApproval && firstTheme.pendingDraft?.theme) {
      return {
        ...structuredClone(firstTheme.pendingDraft.theme),
        id: firstTheme.id,
        hasPendingApproval: true,
        pendingDraft: structuredClone(firstTheme.pendingDraft),
      };
    }
    return structuredClone(firstTheme);
  });
  const [editorPreviewMode, setEditorPreviewMode] = useState<'live-theme' | 'canvas'>(() =>
    firstTheme && !firstTheme.id.startsWith('theme-scratch-')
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
  const [selectedLiveNode, setSelectedLiveNode] = useState<LiveNodeDescriptor | null>(null);
  const [liveInlineEditNodeId, setLiveInlineEditNodeId] = useState<string>('');
  const [inlineEditTarget, setInlineEditTarget] = useState<
    { kind: 'block'; blockId: string } | { kind: 'element'; elementId: string } | null
  >(null);
  const [stageQuickEditOpen, setStageQuickEditOpen] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const blockDragRef = useRef<{
    blockId: string;
    startClientX: number;
    startClientY: number;
    startX: number;
    startY: number;
    snapshotTaken: boolean;
  } | null>(null);
  const transformDragRef = useRef<{
    targetKind: 'element' | 'block';
    targetId: string;
    handle: CanvasHandleType;
    startClientX: number;
    startClientY: number;
    centerClientX: number;
    centerClientY: number;
    startWidth: number;
    startHeight: number;
    startFontSize: number;
    startScale: number;
    startRotation: number;
    snapshotTaken: boolean;
  } | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const imageElUploadRef = useRef<HTMLInputElement | null>(null);
  const animTabImageUploadRef = useRef<HTMLInputElement | null>(null);
  const customPageBgUploadRef = useRef<HTMLInputElement | null>(null);
  const stageBlockImageUploadRef = useRef<HTMLInputElement | null>(null);
  const stageBgImageUploadRef = useRef<HTMLInputElement | null>(null);
  const stageGalleryUploadRef = useRef<HTMLInputElement | null>(null);
  const [customImageUrlInput, setCustomImageUrlInput] = useState('');
  const [stageGalleryUrlInput, setStageGalleryUrlInput] = useState('');

  const [showCreateModal, setShowCreateModal] = useState(false);
  const initialMatchedInv =
    previewInvitations.find((inv) => inv.slug === (firstTheme?.sampleSlug ?? '')) ??
    previewInvitations[0] ??
    null;
  const [selectedInvSlug, setSelectedInvSlug] = useState<string>(initialMatchedInv?.slug ?? '');
  const [originalInvSlug, setOriginalInvSlug] = useState<string | undefined>(initialMatchedInv?.slug);
  const [invDraft, setInvDraft] = useState<Invitation | null>(() => {
    if (!initialMatchedInv) return null;
    if (initialMatchedInv.hasPendingApproval && initialMatchedInv.pendingDraft) {
      return {
        ...structuredClone(initialMatchedInv),
        ...structuredClone(initialMatchedInv.pendingDraft.invitation),
        id: initialMatchedInv.id,
        hasPendingApproval: true,
        pendingDraft: structuredClone(initialMatchedInv.pendingDraft),
      };
    }
    return structuredClone(initialMatchedInv);
  });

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

  const [activeSyncedOrder, setActiveSyncedOrder] = useState<any | null>(() => {
    if (syncedOrder) return syncedOrder;
    try {
      const raw = localStorage.getItem('yc_active_studio_order');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && (parsed.id || parsed.nama_klien)) return parsed;
      }
    } catch {}
    return null;
  });

  const isCatalogDemoSlug = useCallback(
    (slug?: string) => {
      const lower = String(slug ?? '').trim().toLowerCase();
      if (!lower) return true;
      const inSaved = savedInvitationsPool.some((inv) => inv.slug.toLowerCase() === lower);
      const inOrders = orderDerivedInvitations.some((inv) => inv.slug.toLowerCase() === lower);
      return !inSaved && !inOrders;
    },
    [savedInvitationsPool, orderDerivedInvitations]
  );

  const syncInvitationBySlug = useCallback(
    (slug?: string) => {
      const lower = String(slug ?? '').trim().toLowerCase();
      const matched =
        previewInvitations.find((inv) => inv.slug.toLowerCase() === lower) ??
        previewInvitations[0] ??
        null;
      setSelectedInvSlug(matched?.slug ?? '');
      setOriginalInvSlug(matched?.slug);
      if (!matched) {
        setInvDraft(null);
        return;
      }
      // Load pending draft if available so admin continues editing unapproved work
      if (matched.hasPendingApproval && matched.pendingDraft) {
        const mergedInv: Invitation = {
          ...structuredClone(matched),
          ...structuredClone(matched.pendingDraft.invitation),
          id: matched.id,
          hasPendingApproval: true,
          pendingDraft: structuredClone(matched.pendingDraft),
        };
        setInvDraft(mergedInv);
        if (matched.pendingDraft.themeOverride) {
          setDraft((prev) => applyThemeOverrideToTheme(prev, matched.pendingDraft!.themeOverride));
        }
      } else {
        setInvDraft(structuredClone(matched));
        if (matched.customThemeOverride && !isCatalogDemoSlug(matched.slug)) {
          setDraft((prev) => applyThemeOverrideToTheme(prev, matched.customThemeOverride));
        }
      }
    },
    [previewInvitations, isCatalogDemoSlug]
  );

  const handleSelectTheme = useCallback((themeId: string, shouldSyncInv = true) => {
    const target = syncedThemes.find((t) => t.id === themeId);
    if (!target) return;
    isDirtyRef.current = false;
    lastSyncedThemeSigRef.current = `${target.id}|${target.updatedAt ?? ''}|${target.name}`;
    setSelectedThemeId(target.id);
    const loadedTheme: ThemeTemplate =
      target.hasPendingApproval && target.pendingDraft?.theme
        ? {
            ...structuredClone(target.pendingDraft.theme),
            id: target.id,
            hasPendingApproval: true,
            pendingDraft: structuredClone(target.pendingDraft),
          }
        : structuredClone(target);
    setDraft(loadedTheme);
    setEditorPreviewMode(
      !target.id.startsWith('theme-scratch-') ? 'live-theme' : 'canvas'
    );
    setHistoryPast([]);
    setHistoryFuture([]);
    setSelectedElementId('');
    setSelectedBlockId('');
    setSelectedLiveNode(null);
    setLiveInlineEditNodeId('');
    setInlineEditTarget(null);
    setStageQuickEditOpen(false);
    setActiveCustomPageId('');
    setShowAddPageMenu(false);
    setPreviewCoverOpen(false);
    if (shouldSyncInv) {
      syncInvitationBySlug(target.sampleSlug);
    }
    showToast(
      target.hasPendingApproval
        ? `Draft "${target.name}" dimuat (menunggu persetujuan).`
        : `Tema "${target.name}" dimuat ke Studio.`
    );
  }, [syncedThemes, syncInvitationBySlug, showToast]);

  const syncStudioWithOrder = useCallback(
    (ord: any | null, showToastNotif = true) => {
      if (!ord) {
        setActiveSyncedOrder(null);
        try {
          localStorage.removeItem('yc_active_studio_order');
          localStorage.removeItem('yc_active_studio_order_id');
        } catch {}
        if (onSelectSyncedOrder) onSelectSyncedOrder(null);
        if (firstTheme?.sampleSlug) {
          syncInvitationBySlug(firstTheme.sampleSlug);
        }
        if (showToastNotif) {
          showToast('Sinkronisasi pesanan dilepas. Menampilkan data contoh default.');
        }
        return;
      }

      setActiveSyncedOrder(ord);
      try {
        localStorage.setItem('yc_active_studio_order', JSON.stringify(ord));
        localStorage.setItem('yc_active_studio_order_id', ord.id);
      } catch {}
      if (onSelectSyncedOrder) onSelectSyncedOrder(ord);

      // 1. Switch theme to match the client order
      const parsed = parseOrderDraftFromCatatan(ord.catatan);
      const themeCandidate = parsed?.draft?.temaPilihan || ord.tema_pilihan || '';
      const matchedTheme =
        syncedThemes.find((t) => t.id === parsed?.draft?.themeId) ??
        syncedThemes.find(
          (t) => t.name.toLowerCase() === String(themeCandidate).toLowerCase()
        ) ??
        syncedThemes.find(
          (t) => t.id.toLowerCase() === String(themeCandidate).toLowerCase()
        ) ??
        syncedThemes[0];

      if (matchedTheme) {
        handleSelectTheme(matchedTheme.id, false);
      }

      // 2. Load order's client invitation details (preferring saved pending draft if any)
      const orderInv = convertOrderToInvitation(ord, syncedThemes);
      const savedExisting = savedInvitationsPool.find(
        (s) => s.slug.toLowerCase() === orderInv.slug.toLowerCase()
      );
      if (savedExisting?.hasPendingApproval && savedExisting.pendingDraft) {
        setSelectedInvSlug(savedExisting.slug);
        setOriginalInvSlug(savedExisting.slug);
        setInvDraft({
          ...structuredClone(savedExisting),
          ...structuredClone(savedExisting.pendingDraft.invitation),
          id: savedExisting.id,
          hasPendingApproval: true,
          pendingDraft: structuredClone(savedExisting.pendingDraft),
        });
        if (savedExisting.pendingDraft.themeOverride) {
          setDraft((prev) => applyThemeOverrideToTheme(prev, savedExisting.pendingDraft!.themeOverride));
        }
      } else {
        const baseOrderInv = savedExisting ?? orderInv;
        setSelectedInvSlug(baseOrderInv.slug);
        setOriginalInvSlug(baseOrderInv.slug);
        setInvDraft(structuredClone(baseOrderInv));
        if (baseOrderInv.customThemeOverride) {
          setDraft((prev) => applyThemeOverrideToTheme(prev, baseOrderInv.customThemeOverride));
        }
      }

      if (showToastNotif) {
        showToast(
          `✨ Studio Desain tersinkron dengan pesanan ${ord.nama_klien || ord.id} (${matchedTheme?.name || 'Tema'})`
        );
      }
    },
    [syncedThemes, savedInvitationsPool, onSelectSyncedOrder, firstTheme?.sampleSlug, handleSelectTheme, syncInvitationBySlug, showToast]
  );

  const lastSyncedOrderIdRef = useRef<string | null>(null);
  useEffect(() => {
    const nextOrderId = syncedOrder?.id ? String(syncedOrder.id) : null;
    if (nextOrderId && nextOrderId !== lastSyncedOrderIdRef.current) {
      lastSyncedOrderIdRef.current = nextOrderId;
      syncStudioWithOrder(syncedOrder, false);
    } else if (!nextOrderId) {
      lastSyncedOrderIdRef.current = null;
    }
  }, [syncedOrder, syncStudioWithOrder]);

  const initialOrderSyncDoneRef = useRef(false);
  useEffect(() => {
    if (initialOrderSyncDoneRef.current) return;
    initialOrderSyncDoneRef.current = true;
    if (activeSyncedOrder) {
      syncStudioWithOrder(activeSyncedOrder, false);
    }
  }, [activeSyncedOrder, syncStudioWithOrder]);

  useEffect(() => {
    if (syncedThemes.length === 0) return;
    const matched = syncedThemes.find((t) => t.id === selectedThemeId);
    if (!matched) {
      const next = syncedThemes[0];
      isDirtyRef.current = false;
      lastSyncedThemeSigRef.current = `${next.id}|${next.updatedAt ?? ''}|${next.name}`;
      setSelectedThemeId(next.id);
      setDraft(structuredClone(next));
      setEditorPreviewMode(
        !next.id.startsWith('theme-scratch-') ? 'live-theme' : 'canvas'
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
    }
  }, [syncedThemes, selectedThemeId, syncInvitationBySlug]);

  useEffect(() => {
    if (isDirtyRef.current || !selectedInvSlug) return;
    const matchedInv = previewInvitations.find((inv) => inv.slug === selectedInvSlug);
    if (!matchedInv) return;
    if (invDraft && matchedInv.updatedAt && matchedInv.updatedAt !== invDraft.updatedAt) {
      setInvDraft(structuredClone(matchedInv));
    }
  }, [previewInvitations, selectedInvSlug, invDraft]);

  const activeInvitation = useMemo(
    () =>
      previewInvitations.find((inv) => inv.slug === (selectedInvSlug || draft.sampleSlug)) ??
      previewInvitations[0] ??
      null,
    [previewInvitations, selectedInvSlug, draft.sampleSlug]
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
    'countdown',
    'events',
    'gallery',
    'gift',
    'rsvp',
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
    setSelectedLiveNode(null);
    setLiveInlineEditNodeId('');
    setSelectedElementId(newEl.id);
    if (editorPreviewMode === 'live-theme') {
      setStageQuickEditOpen(true);
    }
    showToast(`Elemen ditambahkan ke halaman "${targetLabel}".`);
  };

  const handleSwitchSection = (nextId: CanvasSectionId) => {
    setActiveSectionId(nextId);
    setActiveCustomPageId('');
    setActiveFeatureAnchor('');
    setSectionFocusSeq((n) => n + 1);
    setShowAddPageMenu(false);
    setSelectedElementId('');
    setSelectedBlockId('');
    setSelectedLiveNode(null);
    setLiveInlineEditNodeId('');
    setInlineEditTarget(null);
    setPreviewCoverOpen(nextId !== 'cover');
  };

  const handleSelectCustomPage = (pageId: string) => {
    setActiveCustomPageId(pageId);
    setActiveFeatureAnchor('');
    setSectionFocusSeq((n) => n + 1);
    setEditorPreviewMode('canvas');
    setShowAddPageMenu(false);
    setSelectedElementId('');
    setSelectedBlockId('');
    setInlineEditTarget(null);
    setPreviewCoverOpen(true);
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

  const getBlockFieldLiveValues = useCallback(
    (secId: CanvasSectionId, blkId: string, cpPage?: CustomFeaturePage | null, trInput?: BlockTransform) => {
      const tr = trInput ?? (cpPage ? cpPage.blocks?.[blkId] : custom.sections?.[secId]?.blocks?.[blkId]) ?? {};
      const secOv = custom.sections?.[secId] ?? {};
      const feat = effectiveInvitation ? resolveInvitationFeatures(effectiveInvitation) : null;
      const gNick = effectiveInvitation?.groom.nickname ?? 'Dimas';
      const bNick = effectiveInvitation?.bride.nickname ?? 'Nadia';

      if (cpPage) {
        const preset = CUSTOM_FEATURE_PAGE_PRESETS[cpPage.featureKind];
        switch (blkId) {
          case 'eyebrow':
            return { text: tr.text ?? cpPage.eyebrow ?? preset?.eyebrow ?? '', subtext: tr.subtext ?? '', extraText: tr.extraText ?? '', extraText2: tr.extraText2 ?? '', buttonText: tr.buttonText ?? '', imageUrl: tr.imageUrl ?? '', images: tr.images };
          case 'heading':
            return { text: tr.text ?? cpPage.heading ?? preset?.heading ?? '', subtext: tr.subtext ?? '', extraText: tr.extraText ?? '', extraText2: tr.extraText2 ?? '', buttonText: tr.buttonText ?? '', imageUrl: tr.imageUrl ?? '', images: tr.images };
          case 'description':
            return { text: tr.text ?? cpPage.description ?? preset?.description ?? '', subtext: tr.subtext ?? '', extraText: tr.extraText ?? '', extraText2: tr.extraText2 ?? '', buttonText: tr.buttonText ?? '', imageUrl: tr.imageUrl ?? '', images: tr.images };
          case 'content':
            return { text: tr.text ?? '', subtext: tr.subtext ?? '', extraText: tr.extraText ?? '', extraText2: tr.extraText2 ?? '', buttonText: tr.buttonText ?? '', imageUrl: tr.imageUrl ?? '', images: tr.images };
        }
      }

      switch (secId) {
        case 'cover':
          if (blkId === 'eyebrow') return { text: tr.text ?? secOv.eyebrow ?? defaultStationery.coverEyebrow, subtext: tr.subtext ?? `${gNick[0] ?? 'D'} & ${bNick[0] ?? 'N'}`, extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'portrait') return { text: '', subtext: '', extraText: '', extraText2: '', buttonText: '', imageUrl: tr.imageUrl ?? effectiveInvitation?.heroPhoto ?? '', images: undefined };
          if (blkId === 'coupleName') return { text: tr.text ?? `${gNick} & ${bNick}`, subtext: tr.subtext ?? (effectiveInvitation ? formatShortDate(effectiveInvitation.akad.date) : ''), extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'guest') return { text: tr.text ?? custom.coverGreetingLabel ?? 'Kepada Yth.', subtext: tr.subtext ?? 'Budi Santoso', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'button') return { text: tr.text ?? custom.coverButtonLabel ?? 'Buka Undangan', subtext: '', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          break;
        case 'hero':
          if (blkId === 'eyebrow') return { text: tr.text ?? secOv.eyebrow ?? defaultStationery.coverEyebrow, subtext: '', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'portrait') return { text: '', subtext: '', extraText: '', extraText2: '', buttonText: '', imageUrl: tr.imageUrl ?? effectiveInvitation?.heroPhoto ?? '', images: undefined };
          if (blkId === 'coupleName') return { text: tr.text ?? `${gNick} & ${bNick}`, subtext: tr.subtext ?? '', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'date') return { text: tr.text ?? (effectiveInvitation ? formatIndonesianDate(effectiveInvitation.akad.date) : ''), subtext: tr.subtext ?? effectiveInvitation?.akad.venue ?? '', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'scrollHint') return { text: tr.text ?? 'Gulir', subtext: '', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          break;
        case 'quote':
          if (blkId === 'eyebrow') return { text: tr.text ?? secOv.eyebrow ?? 'Ayat & Doa', subtext: '', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'text') return { text: tr.text ?? secOv.description ?? effectiveInvitation?.quote.text ?? '', subtext: '', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'source') return { text: tr.text ?? secOv.heading ?? effectiveInvitation?.quote.source ?? '', subtext: '', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          break;
        case 'couple':
          if (blkId === 'header') return { text: tr.text ?? secOv.heading ?? 'Mempelai', subtext: tr.subtext ?? secOv.eyebrow ?? 'Dengan Memohon Rahmat Tuhan', extraText: tr.extraText ?? secOv.description ?? 'Kami bermaksud mengundang Bapak/Ibu/Saudara/i untuk menghadiri hari bahagia kami.', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'groom') return { text: tr.text ?? effectiveInvitation?.groom.fullName ?? '', subtext: tr.subtext ?? effectiveInvitation?.groom.parentsLabel ?? '', extraText: tr.extraText ?? 'Mempelai Pria', extraText2: tr.extraText2 ?? effectiveInvitation?.groom.instagram ?? '', buttonText: '', imageUrl: tr.imageUrl ?? effectiveInvitation?.groom.photoUrl ?? '', images: undefined };
          if (blkId === 'bride') return { text: tr.text ?? effectiveInvitation?.bride.fullName ?? '', subtext: tr.subtext ?? effectiveInvitation?.bride.parentsLabel ?? '', extraText: tr.extraText ?? 'Mempelai Wanita', extraText2: tr.extraText2 ?? effectiveInvitation?.bride.instagram ?? '', buttonText: '', imageUrl: tr.imageUrl ?? effectiveInvitation?.bride.photoUrl ?? '', images: undefined };
          break;
        case 'countdown':
          if (blkId === 'header') return { text: tr.text ?? secOv.heading ?? 'Menuju Hari Bahagia', subtext: tr.subtext ?? secOv.eyebrow ?? 'Menghitung Hari', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'pavilion') return { text: '', subtext: '', extraText: '', extraText2: '', buttonText: '', imageUrl: tr.imageUrl ?? defaultStationery.pavilionImg ?? effectiveInvitation?.heroPhoto ?? '', images: undefined };
          if (blkId === 'timer') return { text: tr.text ?? 'Hari, Jam, Menit, Detik', subtext: tr.subtext ?? 'Acara pernikahan telah berlangsung. Terima kasih atas doa dan kehadirannya.', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'actions') return { text: tr.text ?? feat?.calendarButtonLabel ?? 'Simpan ke Google Calendar', subtext: tr.subtext ?? feat?.icsButtonLabel ?? 'Unduh File Kalender (.ics)', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          break;
        case 'events':
          if (blkId === 'header') return { text: tr.text ?? secOv.heading ?? 'Waktu & Lokasi', subtext: tr.subtext ?? secOv.eyebrow ?? 'Rangkaian Acara', extraText: tr.extraText ?? secOv.description ?? '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'akad') return { text: tr.text ?? effectiveInvitation?.akad.label ?? 'Akad Nikah', subtext: tr.subtext ?? effectiveInvitation?.akad.venue ?? '', extraText: tr.extraText ?? (effectiveInvitation ? `Pukul ${effectiveInvitation.akad.startTime} – ${effectiveInvitation.akad.endTime} WIB` : ''), extraText2: tr.extraText2 ?? effectiveInvitation?.akad.address ?? '', buttonText: tr.buttonText ?? feat?.mapsButtonLabel ?? 'Buka Google Maps', imageUrl: '', images: undefined };
          if (blkId === 'resepsi') return { text: tr.text ?? effectiveInvitation?.resepsi.label ?? 'Resepsi', subtext: tr.subtext ?? effectiveInvitation?.resepsi.venue ?? '', extraText: tr.extraText ?? (effectiveInvitation ? `Pukul ${effectiveInvitation.resepsi.startTime} – ${effectiveInvitation.resepsi.endTime} WIB` : ''), extraText2: tr.extraText2 ?? effectiveInvitation?.resepsi.address ?? '', buttonText: tr.buttonText ?? feat?.mapsButtonLabel ?? 'Buka Google Maps', imageUrl: '', images: undefined };
          if (blkId === 'qr') return { text: tr.text ?? feat?.qrCheckinLabel ?? 'QR Check-in Tamu', subtext: tr.subtext ?? feat?.qrCheckinNote ?? 'Tunjukkan QR Code ini saat registrasi di lokasi acara.', extraText: '', extraText2: '', buttonText: tr.buttonText ?? feat?.liveStreamLabel ?? 'Tonton Live Streaming', imageUrl: '', images: undefined };
          break;
        case 'gallery': {
          const firstStory = effectiveInvitation?.loveStory?.[0];
          const basePhotos = tr.images ?? effectiveInvitation?.galleryPhotos ?? [];
          if (blkId === 'header') return { text: tr.text ?? secOv.heading ?? feat?.loveStoryHeading ?? 'Galeri Foto', subtext: tr.subtext ?? secOv.eyebrow ?? 'Kisah & Momen', extraText: tr.extraText ?? secOv.description ?? '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'story') return { text: tr.text ?? firstStory?.title ?? '', subtext: tr.subtext ?? firstStory?.story ?? '', extraText: tr.extraText ?? firstStory?.year ?? '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'grid') return { text: '', subtext: '', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: basePhotos };
          break;
        }
        case 'gift': {
          const firstBank = effectiveInvitation?.bankAccounts?.[0];
          if (blkId === 'header') return { text: tr.text ?? secOv.heading ?? feat?.envelopeHeading ?? 'Amplop Digital', subtext: tr.subtext ?? secOv.description ?? 'Doa restu Anda adalah karunia terbesar bagi kami. Apabila berkenan memberikan tanda kasih, dapat melalui tautan di bawah ini.', extraText: tr.extraText ?? secOv.eyebrow ?? 'Tanda Kasih', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'banks') return { text: tr.text ?? feat?.envelopeCopyLabel ?? 'Salin Nomor Rekening', subtext: tr.subtext ?? firstBank?.bankName ?? '', extraText: tr.extraText ?? firstBank?.accountNumber ?? '', extraText2: tr.extraText2 ?? firstBank?.accountHolder ?? '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'address') return { text: tr.text ?? feat?.giftRegistryHeading ?? 'Kirim Kado Fisik', subtext: tr.subtext ?? effectiveInvitation?.giftAddress.address ?? '', extraText: tr.extraText ?? (effectiveInvitation ? `${effectiveInvitation.giftAddress.recipient} · ${effectiveInvitation.giftAddress.phone}` : ''), extraText2: '', buttonText: tr.buttonText ?? feat?.giftCopyLabel ?? 'Salin Alamat Pengiriman', imageUrl: '', images: undefined };
          break;
        }
        case 'rsvp':
          if (blkId === 'header') return { text: tr.text ?? secOv.heading ?? feat?.rsvpHeading ?? 'Konfirmasi & Ucapan', subtext: tr.subtext ?? secOv.eyebrow ?? feat?.rsvpSubtitle ?? 'RSVP', extraText: tr.extraText ?? '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'form') return { text: tr.text ?? feat?.rsvpButtonLabel ?? 'Kirim Ucapan & Konfirmasi', subtext: tr.subtext ?? 'Nama Lengkap', extraText: tr.extraText ?? 'Kehadiran | Jumlah Tamu', extraText2: tr.extraText2 ?? 'Ucapan & Doa', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'wishes') return { text: tr.text ?? 'Ucapan & Doa Tamu', subtext: tr.subtext ?? 'Belum ada ucapan. Jadilah yang pertama memberikan doa terbaik.', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          break;
        case 'footer':
          if (blkId === 'monogram') return { text: tr.text ?? secOv.heading ?? `${gNick} & ${bNick}`, subtext: tr.subtext ?? '', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'note') return { text: tr.text ?? custom.footerClosingNote ?? secOv.description ?? 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.', subtext: '', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          if (blkId === 'brand') return { text: tr.text ?? custom.footerBrandText ?? 'Undangan digital oleh YouthCreative', subtext: tr.subtext ?? '', extraText: '', extraText2: '', buttonText: '', imageUrl: '', images: undefined };
          break;
      }

      return {
        text: tr.text ?? '',
        subtext: tr.subtext ?? '',
        extraText: tr.extraText ?? '',
        extraText2: tr.extraText2 ?? '',
        buttonText: tr.buttonText ?? '',
        imageUrl: tr.imageUrl ?? '',
        images: tr.images,
      };
    },
    [custom, effectiveInvitation, defaultStationery]
  );

  const SIMPLE_INLINE_BLOCK_IDS = new Set([
    'eyebrow',
    'button',
    'scrollHint',
    'text',
    'source',
    'note',
    'heading',
    'description',
  ]);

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
    setInlineEditTarget((prev) =>
      prev && prev.kind === 'block' && prev.blockId === blockId ? prev : null
    );
    if (sidebarTab !== 'animation') {
      setSidebarTab('page');
    }
  };

  const handleBlockDoubleClick = (blockId: string) => {
    const meta = activeSectionBlocks.find((b) => b.id === blockId);
    setSelectedBlockId(blockId);
    setSelectedElementId('');
    if (meta?.supportsText && SIMPLE_INLINE_BLOCK_IDS.has(blockId)) {
      setInlineEditTarget({ kind: 'block', blockId });
      setStageQuickEditOpen(false);
    } else {
      setInlineEditTarget(null);
      setStageQuickEditOpen(true);
    }
  };

  const handleBlockInlineCommit = (blockId: string, nextText: string) => {
    updateBlock(blockId, { text: nextText });
    setInlineEditTarget(null);
    showToast('Teks blok diperbarui langsung di kanvas.');
  };

  const handleBlockHandlePointerDown = (
    blockId: string,
    handle: CanvasHandleType,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.stopPropagation();
    const host = (e.currentTarget as HTMLElement).closest('[data-canvas-block]') as HTMLElement | null;
    const rect = host?.getBoundingClientRect();
    const centerClientX = rect ? rect.left + rect.width / 2 : e.clientX;
    const centerClientY = rect ? rect.top + rect.height / 2 : e.clientY;
    const curr = activeBlockMap[blockId] ?? {};
    transformDragRef.current = {
      targetKind: 'block',
      targetId: blockId,
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      centerClientX,
      centerClientY,
      startWidth: rect?.width ?? 160,
      startHeight: rect?.height ?? 80,
      startFontSize: curr.fontSize ?? 18,
      startScale: curr.scale ?? 1,
      startRotation: curr.rotation ?? 0,
      snapshotTaken: false,
    };
    setSelectedBlockId(blockId);
    setSelectedElementId('');
  };

  const handleElementDoubleClick = (el: CustomCanvasElement) => {
    setSelectedElementId(el.id);
    setSelectedBlockId('');
    if (el.type === 'text' || el.type === 'sticker' || el.type === 'divider') {
      setInlineEditTarget({ kind: 'element', elementId: el.id });
      setStageQuickEditOpen(false);
    } else {
      setInlineEditTarget(null);
      setStageQuickEditOpen(true);
    }
  };

  const handleElementHandlePointerDown = (
    el: CustomCanvasElement,
    handle: CanvasHandleType,
    e: React.PointerEvent<HTMLDivElement>
  ) => {
    e.stopPropagation();
    if (el.locked) return;
    const host = (e.currentTarget as HTMLElement).parentElement;
    const rect = host?.getBoundingClientRect();
    const centerClientX = rect ? rect.left + rect.width / 2 : e.clientX;
    const centerClientY = rect ? rect.top + rect.height / 2 : e.clientY;
    transformDragRef.current = {
      targetKind: 'element',
      targetId: el.id,
      handle,
      startClientX: e.clientX,
      startClientY: e.clientY,
      centerClientX,
      centerClientY,
      startWidth: el.width ?? 160,
      startHeight: el.height ?? 140,
      startFontSize: el.fontSize ?? 18,
      startScale: 1,
      startRotation: el.rotation ?? 0,
      snapshotTaken: false,
    };
    setSelectedElementId(el.id);
    setSelectedBlockId('');
  };

  const handleStudioSelectFromLivePreview = useCallback(
    (sectionId: CanvasSectionId, blockId: string, openCanvasOrQuick?: boolean) => {
      setActiveCustomPageId('');
      setActiveFeatureAnchor('');
      setActiveSectionId(sectionId);
      setSelectedBlockId(blockId);
      setSelectedElementId('');
      setPreviewCoverOpen(sectionId !== 'cover');
      if (openCanvasOrQuick) {
        setEditorPreviewMode('canvas');
        const targetMeta = SECTION_BLOCKS_META[sectionId]?.find((b) => b.id === blockId);
        if (targetMeta?.supportsText && SIMPLE_INLINE_BLOCK_IDS.has(blockId)) {
          setInlineEditTarget({ kind: 'block', blockId });
          setStageQuickEditOpen(false);
        } else {
          setInlineEditTarget(null);
          setStageQuickEditOpen(true);
        }
      } else {
        setInlineEditTarget(null);
        setStageQuickEditOpen(true);
      }
      if (sidebarTab !== 'animation') {
        setSidebarTab('page');
      }
    },
    [sidebarTab]
  );

  const handleStudioSelectCustomPageBlockFromLivePreview = useCallback(
    (pageId: string, blockId: string, openCanvasOrQuick?: boolean) => {
      setActiveCustomPageId(pageId);
      setActiveFeatureAnchor('');
      setSelectedBlockId(blockId);
      setSelectedElementId('');
      setSelectedLiveNode(null);
      setPreviewCoverOpen(true);
      if (openCanvasOrQuick) {
        setEditorPreviewMode('canvas');
      }
      setInlineEditTarget(null);
      setLiveInlineEditNodeId('');
      setStageQuickEditOpen(true);
      if (sidebarTab !== 'animation') {
        setSidebarTab('page');
      }
    },
    [sidebarTab]
  );

  const handleUpdateLiveNode = useCallback(
    (nodeId: string, patch: Partial<LiveNodeOverride>, recordHistory = true) => {
      applyDraft((prev) => {
        const currMap = prev.customDesign?.liveOverrides ?? {};
        const curr = currMap[nodeId] ?? {};
        return {
          ...prev,
          customDesign: {
            ...(prev.customDesign ?? {}),
            liveOverrides: {
              ...currMap,
              [nodeId]: { ...curr, ...patch },
            },
          },
        };
      }, recordHistory);
    },
    [applyDraft]
  );

  const handleResetLiveNode = useCallback(
    (nodeId: string) => {
      applyDraft((prev) => {
        const currMap = { ...(prev.customDesign?.liveOverrides ?? {}) };
        delete currMap[nodeId];
        return {
          ...prev,
          customDesign: {
            ...(prev.customDesign ?? {}),
            liveOverrides: currMap,
          },
        };
      }, true);
      showToast('Elemen dikembalikan ke desain asli.');
    },
    [applyDraft, showToast]
  );

  const handleResetAllLiveOverrides = useCallback(() => {
    applyDraft((prev) => ({
      ...prev,
      customDesign: {
        ...(prev.customDesign ?? {}),
        liveOverrides: {},
        globalFontFamily: undefined,
        globalBgColor: undefined,
        globalTextColor: undefined,
        globalMutedColor: undefined,
        globalCardBg: undefined,
        globalCardBorder: undefined,
        globalBorderRadius: undefined,
        hideAllOrnaments: false,
      },
    }), true);
    setSelectedLiveNode(null);
    setLiveInlineEditNodeId('');
    showToast('Seluruh kustomisasi desain dikembalikan ke Tema Asli.');
  }, [applyDraft, showToast]);

  const handleUpdateElementById = useCallback(
    (elId: string, patch: Partial<CustomCanvasElement>, recordHistory = true) => {
      applyDraft((prev) => ({
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          canvasElements: (prev.customDesign?.canvasElements ?? []).map((el) =>
            el.id === elId ? { ...el, ...patch } : el
          ),
        },
      }), recordHistory);
    },
    [applyDraft]
  );

  const liveOverridesMap = draft.customDesign?.liveOverrides ?? {};
  const activeLiveOverride: LiveNodeOverride = selectedLiveNode
    ? (liveOverridesMap[selectedLiveNode.id] ?? {})
    : {};
  const hiddenLiveNodeEntries = useMemo(
    () => Object.entries(liveOverridesMap).filter(([, ov]) => Boolean(ov?.hidden)),
    [liveOverridesMap]
  );
  const liveOverrideCount = Object.keys(liveOverridesMap).length;

  // Drag, resize & rotate handler for custom elements and built-in layout blocks
  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    // 0. Resizing or Rotating via corner/rotate handle
    if (transformDragRef.current) {
      const td = transformDragRef.current;
      if (!td.snapshotTaken) {
        setHistoryPast((past) => [...past.slice(-24), structuredClone(draft)]);
        setHistoryFuture([]);
        td.snapshotTaken = true;
      }

      if (td.handle === 'rotate') {
        const angleRad = Math.atan2(e.clientY - td.centerClientY, e.clientX - td.centerClientX);
        let deg = Math.round((angleRad * 180) / Math.PI + 90);
        if (deg > 180) deg -= 360;
        if (deg < -180) deg += 360;
        for (const snapDeg of [0, 90, -90, 180, -180]) {
          if (Math.abs(deg - snapDeg) <= 4) {
            deg = snapDeg === -180 ? 180 : snapDeg;
            break;
          }
        }
        if (td.targetKind === 'block') {
          updateBlock(td.targetId, { rotation: deg }, false);
        } else {
          updateCustom(
            {
              canvasElements: allElements.map((item) =>
                item.id === td.targetId ? { ...item, rotation: deg } : item
              ),
            },
            false
          );
        }
        return;
      }

      const startDist = Math.max(
        16,
        Math.hypot(td.startClientX - td.centerClientX, td.startClientY - td.centerClientY)
      );
      const currDist = Math.max(
        12,
        Math.hypot(e.clientX - td.centerClientX, e.clientY - td.centerClientY)
      );
      const ratio = currDist / startDist;

      if (td.targetKind === 'block') {
        const nextScale = Math.max(0.5, Math.min(1.6, Number((td.startScale * ratio).toFixed(2))));
        updateBlock(td.targetId, { scale: nextScale }, false);
        return;
      }

      const targetEl = allElements.find((item) => item.id === td.targetId);
      if (!targetEl) return;
      if (targetEl.type === 'image' || targetEl.type === 'shape' || targetEl.type === 'feature') {
        const nextW = Math.max(40, Math.min(340, Math.round(td.startWidth * ratio)));
        const nextH = Math.max(40, Math.min(480, Math.round(td.startHeight * ratio)));
        updateCustom(
          {
            canvasElements: allElements.map((item) =>
              item.id === td.targetId ? { ...item, width: nextW, height: nextH } : item
            ),
          },
          false
        );
      } else {
        const nextFont = Math.max(9, Math.min(96, Math.round(td.startFontSize * ratio)));
        updateCustom(
          {
            canvasElements: allElements.map((item) =>
              item.id === td.targetId ? { ...item, fontSize: nextFont } : item
            ),
          },
          false
        );
      }
      return;
    }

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
    transformDragRef.current = null;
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
        setInlineEditTarget(null);
        setLiveInlineEditNodeId('');
        setSelectedElementId('');
        setSelectedBlockId('');
        setSelectedLiveNode(null);
        setStageQuickEditOpen(false);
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

  const isEditingClientInvitation = Boolean(
    invDraft && invDraft.slug.trim() && !isCatalogDemoSlug(invDraft.slug)
  );
  const currentLiveInvRecord = useMemo(() => {
    if (!isEditingClientInvitation || !invDraft) return null;
    const lookupSlug = (originalInvSlug || invDraft.slug).trim().toLowerCase();
    return (
      existingInvitations.find(
        (i) => i.slug.toLowerCase() === lookupSlug || i.id === invDraft.id
      ) ?? null
    );
  }, [isEditingClientInvitation, invDraft, originalInvSlug, existingInvitations]);
  const currentLiveThemeRecord = useMemo(
    () => syncedThemes.find((t) => t.id === draft.id) ?? null,
    [syncedThemes, draft.id]
  );
  const currentPendingDraftTimestamp = isEditingClientInvitation
    ? currentLiveInvRecord?.pendingDraft?.savedAt || invDraft?.pendingDraft?.savedAt || ''
    : currentLiveThemeRecord?.pendingDraft?.savedAt || draft.pendingDraft?.savedAt || '';
  const currentHasPendingApproval = Boolean(
    isEditingClientInvitation
      ? currentLiveInvRecord?.hasPendingApproval || invDraft?.hasPendingApproval
      : currentLiveThemeRecord?.hasPendingApproval || draft.hasPendingApproval
  );

  const buildCleanThemeFromDraft = (): ThemeTemplate => ({
    ...draft,
    name: draft.name.trim(),
    sampleSlug: invDraft?.slug.trim() || draft.sampleSlug,
    priceBasic: Math.max(0, Number(draft.priceBasic) || 0),
    priceExclusive: Math.max(0, Number(draft.priceExclusive) || 0),
    swatches: [draft.palette.bg, draft.palette.accent, draft.palette.text],
    updatedAt: new Date().toISOString(),
  });

  // Save changes strictly as a PENDING DRAFT — NEVER publishes immediately to public website!
  const handleSave = () => {
    if (!draft.name.trim()) {
      showToast('Nama tema wajib diisi.');
      return;
    }
    const nowIso = new Date().toISOString();
    const cleanSlug = invDraft?.slug.trim() || '';
    const cleanTheme: ThemeTemplate = {
      ...buildCleanThemeFromDraft(),
      updatedAt: nowIso,
    };
    const isClientSave = Boolean(invDraft && cleanSlug && !isCatalogDemoSlug(cleanSlug));
    const cleanInv =
      isClientSave && invDraft
        ? { ...invDraft, slug: cleanSlug, updatedAt: nowIso }
        : null;

    isDirtyRef.current = false;
    void (async () => {
      try {
        if (cleanInv) {
          const existingLive =
            existingInvitations.find(
              (i) =>
                i.slug.toLowerCase() === (originalInvSlug || cleanSlug).toLowerCase() ||
                i.id === cleanInv.id
            ) ?? null;
          const pendingInv = buildInvitationWithPendingDraft({
            liveBase: existingLive ?? cleanInv,
            editedInvitation: cleanInv,
            editedTheme: cleanTheme,
            isBrandNewPublicRecord: !existingLive,
            nowIso,
          });
          await onSaveInvitation?.(pendingInv, originalInvSlug);
          setSelectedInvSlug(cleanInv.slug);
          setOriginalInvSlug(cleanInv.slug);
          setInvDraft({
            ...cleanInv,
            hasPendingApproval: true,
            approvalStatus: 'pending',
            pendingDraft: pendingInv.pendingDraft,
          });
          setDraft({
            ...cleanTheme,
            hasPendingApproval: true,
            pendingDraft: undefined,
          });
          showToast(
            `Draft /${cleanInv.slug} tersimpan! BELUM tayang ke website publik — menunggu persetujuan.`
          );
        } else {
          const liveTheme =
            syncedThemes.find((t) => t.id === cleanTheme.id) ?? cleanTheme;
          const pendingTheme = buildThemeWithPendingDraft({
            liveTheme,
            editedTheme: cleanTheme,
            nowIso,
          });
          lastSyncedThemeSigRef.current = `${pendingTheme.id}|${pendingTheme.updatedAt ?? ''}|${pendingTheme.name}`;
          await onSaveTheme(pendingTheme);
          setDraft({
            ...cleanTheme,
            hasPendingApproval: true,
            pendingDraft: pendingTheme.pendingDraft,
          });
          showToast(
            `Draft tema "${cleanTheme.name}" tersimpan! BELUM tayang ke website publik — menunggu persetujuan.`
          );
        }
      } catch (err) {
        isDirtyRef.current = true;
        showToast(
          `Gagal menyimpan draft: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    })();
  };

  // Explicit approval action: promotes draft changes live to the public website
  const handleConfirmApproveAndPublish = () => {
    if (!draft.name.trim()) {
      showToast('Nama tema wajib diisi.');
      return;
    }
    setIsPublishingApproval(true);
    const nowIso = new Date().toISOString();
    const cleanSlug = invDraft?.slug.trim() || '';
    const cleanTheme: ThemeTemplate = {
      ...buildCleanThemeFromDraft(),
      updatedAt: nowIso,
    };
    const isClientSave = Boolean(invDraft && cleanSlug && !isCatalogDemoSlug(cleanSlug));
    const cleanInv =
      isClientSave && invDraft
        ? { ...invDraft, slug: cleanSlug, updatedAt: nowIso }
        : null;

    isDirtyRef.current = false;
    void (async () => {
      try {
        if (cleanInv) {
          const existingLive =
            existingInvitations.find(
              (i) =>
                i.slug.toLowerCase() === (originalInvSlug || cleanSlug).toLowerCase() ||
                i.id === cleanInv.id
            ) ?? cleanInv;
          const pendingFirst = buildInvitationWithPendingDraft({
            liveBase: existingLive,
            editedInvitation: cleanInv,
            editedTheme: cleanTheme,
            isBrandNewPublicRecord: !existingInvitations.some(
              (i) => i.slug.toLowerCase() === cleanSlug.toLowerCase()
            ),
            nowIso,
          });
          const approvedInv = approveInvitationPendingDraft(pendingFirst, nowIso);
          await onSaveInvitation?.(approvedInv, originalInvSlug);
          setSelectedInvSlug(approvedInv.slug);
          setOriginalInvSlug(approvedInv.slug);
          setInvDraft(approvedInv);
          setDraft({ ...cleanTheme, hasPendingApproval: false, pendingDraft: undefined });
          setApprovalModalKind(null);
          showToast(
            `Disetujui! Undangan /${approvedInv.slug} sekarang tayang ke website publik.`
          );
        } else {
          const liveTheme =
            syncedThemes.find((t) => t.id === cleanTheme.id) ?? cleanTheme;
          const pendingFirst = buildThemeWithPendingDraft({
            liveTheme,
            editedTheme: cleanTheme,
            nowIso,
          });
          const approvedTheme = approveThemePendingDraft(pendingFirst, nowIso);
          lastSyncedThemeSigRef.current = `${approvedTheme.id}|${approvedTheme.updatedAt ?? ''}|${approvedTheme.name}`;
          await onSaveTheme(approvedTheme);
          setDraft(approvedTheme);
          setApprovalModalKind(null);
          showToast(
            `Disetujui! Tema "${approvedTheme.name}" sekarang tayang ke website publik.`
          );
        }
      } catch (err) {
        isDirtyRef.current = true;
        showToast(
          `Gagal menayangkan perubahan: ${err instanceof Error ? err.message : String(err)}`
        );
      } finally {
        setIsPublishingApproval(false);
      }
    })();
  };

  // Discards saved pending draft and reverts Studio editor to the live approved version
  const handleConfirmDiscardDraft = () => {
    setIsPublishingApproval(true);
    const nowIso = new Date().toISOString();
    isDirtyRef.current = false;
    void (async () => {
      try {
        if (isEditingClientInvitation && currentLiveInvRecord) {
          const revertedInv = discardInvitationPendingDraft(currentLiveInvRecord, nowIso);
          await onSaveInvitation?.(revertedInv, originalInvSlug);
          setInvDraft(structuredClone(revertedInv));
          const baseTheme = syncedThemes.find((t) => t.id === revertedInv.themeId) ?? draft;
          setDraft(
            revertedInv.customThemeOverride
              ? applyThemeOverrideToTheme(baseTheme, revertedInv.customThemeOverride)
              : structuredClone(baseTheme)
          );
          setApprovalModalKind(null);
          showToast(`Draft /${revertedInv.slug} dibatalkan. Kembali ke versi publik.`);
        } else if (currentLiveThemeRecord) {
          const revertedTheme = discardThemePendingDraft(currentLiveThemeRecord, nowIso);
          lastSyncedThemeSigRef.current = `${revertedTheme.id}|${revertedTheme.updatedAt ?? ''}|${revertedTheme.name}`;
          await onSaveTheme(revertedTheme);
          setDraft(structuredClone(revertedTheme));
          setApprovalModalKind(null);
          showToast(`Draft tema "${revertedTheme.name}" dibatalkan. Kembali ke versi publik.`);
        } else {
          setApprovalModalKind(null);
        }
      } catch (err) {
        showToast(
          `Gagal membatalkan draft: ${err instanceof Error ? err.message : String(err)}`
        );
      } finally {
        setIsPublishingApproval(false);
      }
    })();
  };

  const handlePublishToHero = () => {
    setApprovalModalKind('publish-hero');
  };

  const handleConfirmPublishToHero = () => {
    if (!draft.name.trim()) {
      showToast('Nama tema wajib diisi.');
      return;
    }
    setIsPublishingApproval(true);
    const nowIso = new Date().toISOString();
    const cleanSlug = invDraft?.slug.trim() || '';
    const cleanTheme: ThemeTemplate = {
      ...buildCleanThemeFromDraft(),
      hasPendingApproval: false,
      pendingDraft: undefined,
      approvedAt: nowIso,
      updatedAt: nowIso,
    };
    const isClientSave = Boolean(invDraft && cleanSlug && !isCatalogDemoSlug(cleanSlug));
    const cleanInv =
      isClientSave && invDraft
        ? { ...invDraft, slug: cleanSlug, isPublished: true, hasPendingApproval: false, approvalStatus: 'approved' as const, approvedAt: nowIso, updatedAt: nowIso }
        : null;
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
        setApprovalModalKind(null);
        showToast(`Disetujui! Desain "${cleanTheme.name}" sekarang tampil di Hero utama.`);
      } catch (err) {
        showToast(
          `Gagal memublikasikan Hero ke Supabase: ${err instanceof Error ? err.message : String(err)}`
        );
      } finally {
        setIsPublishingApproval(false);
      }
    })();
  };

  const handleCreateFromScratch = (newTheme: ThemeTemplate, newInvitation: Invitation) => {
    const nowIso = new Date().toISOString();
    const stampedTheme: ThemeTemplate = { ...newTheme, updatedAt: newTheme.updatedAt || nowIso };
    const draftInv = buildInvitationWithPendingDraft({
      liveBase: { ...newInvitation, isPublished: false, updatedAt: newInvitation.updatedAt || nowIso },
      editedInvitation: { ...newInvitation, isPublished: false, updatedAt: newInvitation.updatedAt || nowIso },
      editedTheme: stampedTheme,
      isBrandNewPublicRecord: true,
      nowIso,
    });
    isDirtyRef.current = false;
    lastSyncedThemeSigRef.current = `${stampedTheme.id}|${stampedTheme.updatedAt ?? ''}|${stampedTheme.name}`;
    setSelectedThemeId(stampedTheme.id);
    setDraft(structuredClone(stampedTheme));
    setEditorPreviewMode('canvas');
    setHistoryPast([]);
    setHistoryFuture([]);
    setSelectedElementId('');
    setSelectedInvSlug(draftInv.slug);
    setOriginalInvSlug(draftInv.slug);
    setInvDraft(structuredClone({ ...newInvitation, isPublished: false, hasPendingApproval: true, approvalStatus: 'pending', pendingDraft: draftInv.pendingDraft }));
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
        await onSaveInvitation?.(draftInv);
        showToast(
          `Draft undangan "${draftInv.groom.nickname} & ${draftInv.bride.nickname}" tersimpan (belum tayang ke publik — menunggu persetujuan).`
        );
      } catch (err) {
        showToast(
          `Gagal menyimpan draft: ${err instanceof Error ? err.message : String(err)}`
        );
      }
    })();
  };

  const handleDuplicateAsNew = () => {
    const nowIso = new Date().toISOString();
    const newId = `theme-custom-${Date.now()}`;
    const targetInvSlug = invDraft?.slug?.trim() || draft.sampleSlug;
    const coupleTag = invDraft
      ? `${invDraft.groom.nickname} & ${invDraft.bride.nickname}`
      : '';
    const newName =
      coupleTag && isCoreThemeId(draft.id)
        ? `${draft.name.trim()} · ${coupleTag}`
        : `${draft.name.trim() || 'Tema Baru'} (Salinan)`;
    const cloned: ThemeTemplate = {
      ...structuredClone(draft),
      id: newId,
      name: newName,
      sampleSlug: targetInvSlug,
      updatedAt: nowIso,
    };
    const nextInv = invDraft
      ? {
          ...invDraft,
          themeId: newId,
          packageTier: cloned.category,
          updatedAt: nowIso,
        }
      : null;
    isDirtyRef.current = false;
    lastSyncedThemeSigRef.current = `${cloned.id}|${cloned.updatedAt ?? ''}|${cloned.name}`;
    void Promise.resolve(onSaveTheme(cloned)).catch((err) => {
      showToast(`Gagal menyimpan salinan tema: ${err instanceof Error ? err.message : String(err)}`);
    });
    if (nextInv) {
      setInvDraft(nextInv);
      void Promise.resolve(onSaveInvitation?.(nextInv, originalInvSlug)).catch(() => {});
    }
    setSelectedThemeId(newId);
    setDraft(cloned);
    setEditorPreviewMode(
      !cloned.id.startsWith('theme-scratch-') ? 'live-theme' : 'canvas'
    );
    setHistoryPast([]);
    setHistoryFuture([]);
    onSelectCreatedTheme?.(newName);
    showToast(
      nextInv
        ? `Tema khusus "${newName}" dibuat & terhubung ke /${nextInv.slug}!`
        : `Tema baru "${newName}" dibuat!`
    );
  };

  const liveFrameStyle = custom.portraitFrameStyle || defaultStationery.portraitFrameStyle;
  const liveBtnRounded = custom.coverButtonRounded || defaultStationery.coverButtonRounded;
  const liveRsvpIvory =
    typeof custom.rsvpIvoryCard === 'boolean'
      ? custom.rsvpIvoryCard
      : Boolean(defaultStationery.rsvpIvoryCard);
  const hasDraftCanvasOverrides = hasRealCanvasOverrides(draft);
  const showSyncedLiveThemeInStage =
    Boolean(effectiveInvitation) &&
    (viewMode === 'preview' ||
      (viewMode === 'editor' &&
        editorPreviewMode === 'live-theme' &&
        !activeCustomPage));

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
            className="max-w-[165px] sm:max-w-[205px] px-2.5 py-1.5 rounded-lg bg-[#1e2228] border border-[#353b44] text-xs font-medium text-white focus:outline-none focus:border-[#00c4cc] cursor-pointer"
            aria-label="Pilih tema untuk diedit"
            title="Pilih tema undangan untuk dikustomisasi"
          >
            {syncedThemes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name} ({t.category})
              </option>
            ))}
          </select>

          {/* All Website Appearances & Invitations Selector (Orders + Client + Unordered Catalog Demos) */}
          <select
            value={effectiveInvitation?.slug ?? ''}
            onChange={(e) => {
              const chosenSlug = e.target.value;
              if (!chosenSlug) return;
              const matchedOrder = availableOrders.find((o: any) => {
                const c = convertOrderToInvitation(o, syncedThemes);
                return c.slug.toLowerCase() === chosenSlug.toLowerCase();
              });
              if (matchedOrder) {
                syncStudioWithOrder(matchedOrder);
                return;
              }
              const targetInv = previewInvitations.find(
                (inv) => inv.slug.toLowerCase() === chosenSlug.toLowerCase()
              );
              if (!targetInv) return;
              if (activeSyncedOrder) {
                setActiveSyncedOrder(null);
                onSelectSyncedOrder?.(null);
              }
              const matchedTheme =
                syncedThemes.find((t) => t.id === targetInv.themeId) ??
                syncedThemes.find((t) => t.sampleSlug?.toLowerCase() === targetInv.slug.toLowerCase()) ??
                syncedThemes.find((t) => t.id === resolveCoreThemeId(targetInv.themeId, targetInv.packageTier));
              if (matchedTheme && matchedTheme.id !== selectedThemeId) {
                handleSelectTheme(matchedTheme.id, false);
              }
              syncInvitationBySlug(targetInv.slug);
              showToast(`Membuka tampilan /${targetInv.slug} (${targetInv.groom.nickname} & ${targetInv.bride.nickname})`);
            }}
            className="max-w-[175px] sm:max-w-[235px] px-2.5 py-1.5 rounded-lg bg-[#182428] border border-[#00c4cc]/45 text-xs font-medium text-[#9ff3f7] focus:outline-none focus:border-[#00c4cc] cursor-pointer"
            aria-label="Pilih tampilan atau undangan website"
            title="Pilih undangan pesanan, undangan klien, atau tampilan tema katalog yang belum dipesan"
          >
            {orderDerivedInvitations.length > 0 && (
              <optgroup label={`Pesanan Masuk (${orderDerivedInvitations.length})`}>
                {orderDerivedInvitations.map((inv) => (
                  <option key={`ord-${inv.slug}`} value={inv.slug}>
                    📥 /{inv.slug} · {inv.groom.nickname} &amp; {inv.bride.nickname}
                  </option>
                ))}
              </optgroup>
            )}
            {clientOnlyInvitations.length > 0 && (
              <optgroup label={`Undangan Klien (${clientOnlyInvitations.length})`}>
                {clientOnlyInvitations.map((inv) => (
                  <option key={`cli-${inv.slug}`} value={inv.slug}>
                    💍 /{inv.slug} · {inv.groom.nickname} &amp; {inv.bride.nickname}
                  </option>
                ))}
              </optgroup>
            )}
            {themeDemoInvitations.length > 0 && (
              <optgroup label={`Tampilan Katalog / Belum Dipesan (${themeDemoInvitations.length})`}>
                {themeDemoInvitations.map((inv) => {
                  const th = syncedThemes.find((t) => t.id === inv.themeId);
                  return (
                    <option key={`demo-${inv.slug}`} value={inv.slug}>
                      🎨 {th?.name || inv.themeId} (/{inv.slug})
                    </option>
                  );
                })}
              </optgroup>
            )}
          </select>

          {activeSyncedOrder && (
            <button
              type="button"
              onClick={() => syncStudioWithOrder(null)}
              className="p-1.5 rounded-lg text-[#c7cdd6] hover:bg-[#252a32] hover:text-white cursor-pointer"
              title="Lepas sinkronisasi pesanan"
            >
              <X className="w-3.5 h-3.5 text-[#6df0f6]" />
            </button>
          )}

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
          {/* Mode Switcher: Simpel (default) vs Lanjutan */}
          <div className="inline-flex p-0.5 rounded-lg bg-[#1e2228] border border-[#353b44]">
            <button
              type="button"
              onClick={() => setStudioMode('simple')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                studioMode === 'simple' ? 'bg-[#00c4cc] text-[#0e1318]' : 'text-[#b6bcc4] hover:text-white'
              }`}
            >
              Simpel
            </button>
            <button
              type="button"
              onClick={() => setStudioMode('advanced')}
              className={`px-2.5 py-1.5 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                studioMode === 'advanced' ? 'bg-[#00c4cc] text-[#0e1318]' : 'text-[#b6bcc4] hover:text-white'
              }`}
            >
              Lanjutan
            </button>
          </div>

          {studioMode === 'advanced' && (
            <>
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
            </>
          )}

          <button
            type="button"
            onClick={handleSave}
            title="Simpan sebagai draft privat — belum tayang ke website publik sebelum disetujui"
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#00c4cc] hover:bg-[#00d6df] text-[#0e1318] text-xs font-bold cursor-pointer whitespace-nowrap shadow-sm"
          >
            <Save className="w-3.5 h-3.5" />
            Simpan Draft
          </button>

          {currentHasPendingApproval && (
            <button
              type="button"
              onClick={() => setApprovalModalKind('approve-publish')}
              title="Setujui draft dan tayangkan ke website publik"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#052e16] text-xs font-bold cursor-pointer whitespace-nowrap shadow-sm"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Setujui &amp; Tayangkan</span>
            </button>
          )}

          {studioMode === 'advanced' && onNavigateHome && (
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

      {/* Ambient Order Synchronization Banner */}
      {activeSyncedOrder && (
        <div className="bg-gradient-to-r from-[#00c4cc]/20 via-[#2352C4]/20 to-[#0e1318] border-b border-[#00c4cc]/35 px-3 sm:px-4 py-1.5 flex items-center justify-between text-xs text-[#6df0f6] shrink-0">
          <div className="flex items-center gap-2 truncate">
            <Sparkles className="w-3.5 h-3.5 text-[#00c4cc] shrink-0" />
            <span className="truncate">
              Tersinkron dengan pesanan:{' '}
              <strong className="text-white">{activeSyncedOrder.nama_klien}</strong> (Tema:{' '}
              <strong className="text-white">{activeSyncedOrder.tema_pilihan || draft.name}</strong> • Paket:{' '}
              <strong className="text-white">{activeSyncedOrder.paket_pilihan || 'Sora'}</strong>)
            </span>
          </div>
          <button
            type="button"
            onClick={() => syncStudioWithOrder(null)}
            className="text-[11px] text-[#c7cdd6] hover:text-white underline cursor-pointer shrink-0 ml-3"
          >
            Lepas Sinkron
          </button>
        </div>
      )}

      {/* Pending Approval Status Bar */}
      {currentHasPendingApproval && (
        <div className="bg-[#2a2112] border-b border-amber-500/40 px-3 sm:px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-100 shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <Clock className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">
              <strong className="text-amber-300">Menunggu Persetujuan:</strong>{' '}
              Draft {currentPendingDraftTimestamp ? `(${formatDraftTimestamp(currentPendingDraftTimestamp)}) ` : ''}
              belum tayang ke website publik.
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={`/${encodeURIComponent(isEditingClientInvitation && invDraft ? invDraft.slug : draft.sampleSlug)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/5 hover:bg-white/10 border border-white/15 text-[11px] text-amber-100 cursor-pointer"
            >
              <ExternalLink className="w-3 h-3" />
              Versi Publik
            </a>
            <button
              type="button"
              onClick={() => setApprovalModalKind('discard-draft')}
              className="px-2.5 py-1 rounded-md bg-red-500/15 hover:bg-red-500/25 border border-red-400/30 text-[11px] font-medium text-red-200 cursor-pointer"
            >
              Batalkan Draft
            </button>
            <button
              type="button"
              onClick={() => setApprovalModalKind('approve-publish')}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500 hover:bg-emerald-400 text-[11px] font-bold text-[#052e16] cursor-pointer"
            >
              <ShieldCheck className="w-3 h-3" />
              Setujui &amp; Tayangkan
            </button>
          </div>
        </div>
      )}

      {/* Toast */}
      {toastMessage && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-xl bg-[#0e1318] border border-[#00c4cc] text-white text-xs font-medium shadow-2xl flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-[#00c4cc]" />
          {toastMessage}
        </div>
      )}

      {/* Workspace Body */}
      {studioMode === 'simple' ? (
        <SimpleStudioWorkspace
          draft={draft}
          effectiveInvitation={effectiveInvitation}
          invDraft={invDraft}
          previewInvitations={previewInvitations}
          activeSectionId={activeSectionId}
          previewCoverOpen={previewCoverOpen}
          sectionFocusSeq={sectionFocusSeq}
          selectedLiveNode={selectedLiveNode}
          selectedElement={selectedElement}
          liveInlineEditNodeId={liveInlineEditNodeId}
          inlineEditingElementId={
            inlineEditTarget?.kind === 'element' ? inlineEditTarget.elementId : ''
          }
          zoom={zoom}
          fontOptions={ALL_FONT_OPTIONS}
          onSetZoom={(next) => setZoom(clampZoom(next))}
          onSetPreviewCoverOpen={setPreviewCoverOpen}
          onSwitchSection={handleSwitchSection}
          onSelectLiveNode={(node) => {
            setSelectedLiveNode(node);
            if (node) setActiveSectionId(node.sectionId);
          }}
          onUpdateLiveNode={handleUpdateLiveNode}
          onResetLiveNode={handleResetLiveNode}
          onResetAllLiveOverrides={handleResetAllLiveOverrides}
          onLiveNodeDoubleClick={(node) => {
            if (node.kind === 'text' || node.kind === 'button') {
              setLiveInlineEditNodeId(node.id);
            }
          }}
          onLiveInlineCommit={(nodeId, nextText) => {
            handleUpdateLiveNode(nodeId, {
              text: nextText,
              label: selectedLiveNode?.label,
            });
            setLiveInlineEditNodeId('');
            showToast('Teks diperbarui.');
          }}
          onLiveInlineCancel={() => setLiveInlineEditNodeId('')}
          onStartLiveInlineEdit={(nodeId) => setLiveInlineEditNodeId(nodeId)}
          onAddText={() => handleAddElement('text', 'Teks Baru')}
          onAddImage={(url) =>
            handleAddElement('image', url, { width: 170, height: 180, borderRadius: 14 })
          }
          onSelectElement={(el) => setSelectedElementId(el ? el.id : '')}
          onUpdateElement={handleUpdateElementById}
          onDuplicateElement={handleDuplicateElement}
          onDeleteElement={handleDeleteElement}
          onElementDoubleClick={handleElementDoubleClick}
          onElementInlineCommit={(elId, nextText) => {
            handleUpdateElementById(elId, { content: nextText });
            setInlineEditTarget(null);
            showToast('Teks diperbarui.');
          }}
          onElementInlineCancel={() => setInlineEditTarget(null)}
          onUpdateCustom={updateCustom}
          onUpdatePalette={updatePalette}
          onSelectInvitation={(slug) => {
            syncInvitationBySlug(slug);
            applyDraft((prev) => ({ ...prev, sampleSlug: slug }), false);
          }}
          onChangeInvDraft={(nextInv) => setInvDraft(nextInv)}
          onReadImageFile={(file, onDone) => readImageFile(file, onDone, showToast)}
          onToast={showToast}
        />
      ) : (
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
            <div className="space-y-3">
              {activeSyncedOrder && (
                <div className="p-3 rounded-xl bg-[#00c4cc]/10 border border-[#00c4cc]/35 text-xs text-[#6df0f6] space-y-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="font-semibold text-white flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5 text-[#00c4cc]" />
                      Pesanan Masuk Klien
                    </span>
                    <button
                      type="button"
                      onClick={() => syncStudioWithOrder(null)}
                      className="text-[10px] text-[#c7cdd6] hover:text-white underline cursor-pointer"
                    >
                      Lepas
                    </button>
                  </div>
                  <p className="text-[11px] text-[#c7cdd6] leading-snug">
                    Data klien <strong className="text-white">{activeSyncedOrder.nama_klien}</strong> ({activeSyncedOrder.tema_pilihan || 'Tema'}) otomatis disinkronkan ke kanvas & data formulir.
                  </p>
                </div>
              )}
              <CanvasInvitationDataTab
                invitations={previewInvitations}
                draft={invDraft}
                onSelectInvitation={(slug) => {
                  syncInvitationBySlug(slug);
                  applyDraft((prev) => ({ ...prev, sampleSlug: slug }), false);
                }}
                onChange={(nextInv) => setInvDraft(nextInv)}
                onFocusSection={(sectionId) => handleSwitchSection(sectionId)}
                onNotify={showToast}
              />
            </div>
          )}

          {/* TAB FITUR: 16 FITUR UNDANGAN LENGKAP */}
          {sidebarTab === 'features' && (
            <CanvasFeaturesTab
              invitations={previewInvitations}
              draft={invDraft}
              theme={draft}
              activeSectionId={activeSectionId}
              onSelectInvitation={(slug) => {
                syncInvitationBySlug(slug);
                applyDraft((prev) => ({ ...prev, sampleSlug: slug }), false);
              }}
              onChangeInvitation={(nextInv) => setInvDraft(nextInv)}
              onChangeTheme={(updater) => applyDraft(updater, true)}
              onFocusFeature={(_kind, sectionId, anchorId) => {
                setActiveCustomPageId('');
                setActiveSectionId(sectionId);
                setActiveFeatureAnchor(anchorId || sectionId);
                setSectionFocusSeq((n) => n + 1);
                setPreviewCoverOpen(sectionId !== 'cover');
              }}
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
              {previewInvitations.length > 0 && (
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
                    {previewInvitations.map((inv) => (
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
                  <div className="inline-flex p-0.5 rounded-lg bg-[#1e222a] border border-[#2f343f]">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveCustomPageId('');
                        setEditorPreviewMode('live-theme');
                      }}
                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium cursor-pointer transition-colors ${
                        editorPreviewMode === 'live-theme' && !activeCustomPage
                          ? 'bg-[#00c4cc] text-[#0e1318] font-bold'
                          : 'text-[#b6bcc4] hover:text-white'
                      }`}
                      title="Tampilkan desain Tema Asli penuh yang tersinkron dengan Katalog & Preview"
                    >
                      Tema Asli
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditorPreviewMode('canvas')}
                      className={`px-2 py-0.5 rounded-md text-[10.5px] font-medium cursor-pointer transition-colors ${
                        editorPreviewMode === 'canvas' || Boolean(activeCustomPage)
                          ? 'bg-[#00c4cc] text-[#0e1318] font-bold'
                          : 'text-[#b6bcc4] hover:text-white'
                      }`}
                      title="Edit posisi blok, ubah tata letak, dan tambahkan elemen bebas di Kanvas Bebas"
                    >
                      Kanvas Bebas
                    </button>
                  </div>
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

          {/* Hidden File Inputs for On-Stage Direct Upload */}
          <input
            ref={stageBlockImageUploadRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              readImageFile(
                file,
                (url) => {
                  if (selectedLiveNode?.kind === 'image') {
                    handleUpdateLiveNode(selectedLiveNode.id, { imageUrl: url, label: selectedLiveNode.label });
                    showToast('Foto pada desain asli langsung diperbarui!');
                  } else if (selectedElement?.type === 'image') {
                    updateSelectedElement({ content: url });
                    showToast('Foto elemen diperbarui langsung!');
                  } else if (selectedBlockMeta?.supportsImage) {
                    updateBlock(selectedBlockMeta.id, { imageUrl: url });
                    showToast(`Foto "${selectedBlockMeta.label}" diperbarui langsung!`);
                  } else {
                    handleAddElement('image', url, { width: 170, height: 180, borderRadius: 14 });
                    showToast('Foto baru ditambahkan ke kanvas!');
                  }
                },
                showToast
              );
            }}
          />
          <input
            ref={stageBgImageUploadRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              readImageFile(
                file,
                (url) => {
                  if (activeCustomPage) {
                    handleUpdateCustomPage(activeCustomPage.id, { bgImageUrl: url });
                  } else {
                    updateActiveSection({ bgImageUrl: url, hideBgImage: false });
                  }
                  showToast('Foto latar halaman diperbarui!');
                },
                showToast
              );
            }}
          />
          <input
            ref={stageGalleryUploadRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              e.target.value = '';
              if (!file) return;
              readImageFile(
                file,
                (url) => {
                  const basePhotos =
                    activeBlockMap.grid?.images !== undefined
                      ? activeBlockMap.grid.images
                      : (effectiveInvitation?.galleryPhotos ?? []);
                  updateBlock('grid', { images: [...basePhotos, url] });
                  showToast('Foto ditambahkan ke Galeri!');
                },
                showToast
              );
            }}
          />

          {/* Stage Area + On-Canvas Floating Controls & Popover Customizer */}
          <div
            className="flex-1 relative overflow-hidden flex"
            onPointerMove={handleCanvasPointerMove}
            onPointerUp={stopDragging}
          >
            {/* Scroll-safe Zoomable White Phone Artboard */}
            <div ref={stageViewportRef} className="flex-1 overflow-auto p-6 pb-24">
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
                            activeFeatureAnchor ||
                            activeSectionId
                          }
                          focusTrigger={sectionFocusSeq}
                          studioInteractive={viewMode === 'editor'}
                          studioSelectedSectionId={activeCustomPageId || activeSectionId}
                          studioSelectedBlockId={selectedBlockId}
                          studioSelectedElementId={selectedElementId}
                          studioSelectedLiveNodeId={selectedLiveNode?.id ?? ''}
                          studioInlineEditingLiveNodeId={liveInlineEditNodeId}
                          studioInlineEditingElementId={
                            inlineEditTarget?.kind === 'element' ? inlineEditTarget.elementId : ''
                          }
                          onStudioSelectBlock={handleStudioSelectFromLivePreview}
                          onStudioSelectElement={(el) => {
                            setSelectedLiveNode(null);
                            setLiveInlineEditNodeId('');
                            setSelectedBlockId('');
                            setSelectedElementId(el.id);
                            setStageQuickEditOpen(true);
                          }}
                          onStudioSelectCustomPageBlock={handleStudioSelectCustomPageBlockFromLivePreview}
                          onStudioSelectLiveNode={(node) => {
                            setSelectedLiveNode(node);
                            setSelectedElementId('');
                            setSelectedBlockId('');
                            setLiveInlineEditNodeId('');
                            setInlineEditTarget(null);
                            if (node) {
                              setActiveSectionId(node.sectionId);
                              setStageQuickEditOpen(true);
                            }
                          }}
                          onStudioUpdateLiveNode={handleUpdateLiveNode}
                          onStudioLiveNodeDoubleClick={(node) => {
                            setSelectedLiveNode(node);
                            setSelectedElementId('');
                            setSelectedBlockId('');
                            if (node.kind === 'image') {
                              setStageQuickEditOpen(true);
                              stageBlockImageUploadRef.current?.click();
                            } else if (node.kind === 'text' || node.kind === 'button') {
                              setLiveInlineEditNodeId(node.id);
                              setStageQuickEditOpen(true);
                            } else {
                              setStageQuickEditOpen(true);
                            }
                          }}
                          onStudioLiveInlineCommit={(nodeId, nextText) => {
                            handleUpdateLiveNode(nodeId, {
                              text: nextText,
                              label: selectedLiveNode?.label,
                            });
                            setLiveInlineEditNodeId('');
                            showToast('Teks diperbarui langsung pada desain!');
                          }}
                          onStudioLiveInlineCancel={() => setLiveInlineEditNodeId('')}
                          onStudioUpdateElement={handleUpdateElementById}
                          onStudioElementDoubleClick={handleElementDoubleClick}
                          onStudioElementInlineCommit={(elId, nextText) => {
                            handleUpdateElementById(elId, { content: nextText });
                            setInlineEditTarget(null);
                            showToast('Teks elemen diperbarui!');
                          }}
                          onStudioElementInlineCancel={() => setInlineEditTarget(null)}
                          onStudioSelectCustomPage={(pageId) => handleSelectCustomPage(pageId)}
                        />
                      </div>
                    ) : (
                      <div
                        ref={canvasRef}
                        onPointerDown={() => {
                          setSelectedElementId('');
                          setSelectedBlockId('');
                          setInlineEditTarget(null);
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
                              inlineEditingBlockId={inlineEditTarget?.kind === 'block' ? inlineEditTarget.blockId : ''}
                              inlineInitialText={
                                inlineEditTarget?.kind === 'block'
                                  ? getBlockFieldLiveValues(activeSectionId, inlineEditTarget.blockId, activeCustomPage).text
                                  : undefined
                              }
                              animReplayKey={animReplayKey}
                              onBlockPointerDown={handleBlockPointerDown}
                              onBlockDoubleClick={(blockId) => handleBlockDoubleClick(blockId)}
                              onBlockInlineCommit={handleBlockInlineCommit}
                              onBlockInlineCancel={() => setInlineEditTarget(null)}
                              onBlockHandlePointerDown={handleBlockHandlePointerDown}
                            />
                          </div>
                        ) : (
                          <CanvasSectionPreview
                            sectionId={activeSectionId}
                            theme={draft}
                            invitation={effectiveInvitation}
                            interactive
                            selectedBlockId={selectedBlockId}
                            inlineEditingBlockId={inlineEditTarget?.kind === 'block' ? inlineEditTarget.blockId : ''}
                            inlineInitialText={
                              inlineEditTarget?.kind === 'block'
                                ? getBlockFieldLiveValues(activeSectionId, inlineEditTarget.blockId, null).text
                                : undefined
                            }
                            animReplayKey={animReplayKey}
                            onBlockPointerDown={handleBlockPointerDown}
                            onBlockDoubleClick={(blockId) => handleBlockDoubleClick(blockId)}
                            onBlockInlineCommit={handleBlockInlineCommit}
                            onBlockInlineCancel={() => setInlineEditTarget(null)}
                            onBlockHandlePointerDown={handleBlockHandlePointerDown}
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

                        {/* Interactive Draggable, Resizable & Inline-Editable Elements */}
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
                          const isElInline =
                            inlineEditTarget?.kind === 'element' && inlineEditTarget.elementId === el.id;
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
                              isInlineEditing={isElInline}
                              invitation={effectiveInvitation}
                              theme={draft}
                              guestName="Budi Santoso"
                              onPointerDown={(e) => {
                                e.stopPropagation();
                                setSelectedBlockId('');
                                setSelectedElementId(el.id);
                                if (!isElInline) {
                                  setInlineEditTarget(null);
                                }
                                if (sidebarTab !== 'animation' && el.type !== 'feature') {
                                  setSidebarTab('elements');
                                }
                                if (!el.locked && !isElInline) setIsDragging(true);
                              }}
                              onDoubleClick={(e) => {
                                e.stopPropagation();
                                handleElementDoubleClick(el);
                              }}
                              onInlineCommit={(nextText) => {
                                updateCustom({
                                  canvasElements: allElements.map((item) =>
                                    item.id === el.id ? { ...item, content: nextText } : item
                                  ),
                                });
                                setInlineEditTarget(null);
                                showToast('Teks elemen diperbarui!');
                              }}
                              onInlineCancel={() => setInlineEditTarget(null)}
                              onHandlePointerDown={(handle, e) =>
                                handleElementHandlePointerDown(el, handle, e)
                              }
                            />
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom-Center Floating Canva Quick Action Pill */}
            {viewMode === 'editor' && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 z-30 max-w-[96%] flex justify-center">
                {selectedLiveNode && showSyncedLiveThemeInStage ? (
                  <div className="pointer-events-auto flex flex-wrap items-center gap-1 px-2.5 py-1.5 rounded-2xl bg-[#13161c]/95 backdrop-blur-md border border-[#00c4cc]/70 shadow-[0_10px_30px_rgba(0,0,0,0.6)] text-xs">
                    <span className="px-2 py-0.5 rounded-lg bg-[#00c4cc]/15 text-[#6df0f6] font-semibold text-[10.5px] max-w-[140px] truncate">
                      {selectedLiveNode.label}
                    </span>

                    {(selectedLiveNode.kind === 'text' || selectedLiveNode.kind === 'button') && (
                      <button
                        type="button"
                        onClick={() => setLiveInlineEditNodeId(selectedLiveNode.id)}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#00c4cc] text-[#0b131e] font-semibold text-[11px] hover:brightness-110 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" /> Edit Teks
                      </button>
                    )}

                    {selectedLiveNode.kind === 'image' && (
                      <button
                        type="button"
                        onClick={() => stageBlockImageUploadRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#00c4cc] text-[#0b131e] font-semibold text-[11px] hover:brightness-110 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" /> Ganti Foto
                      </button>
                    )}

                    {(selectedLiveNode.kind === 'text' || selectedLiveNode.kind === 'button') && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateLiveNode(selectedLiveNode.id, {
                              fontSize: Math.max(
                                10,
                                (activeLiveOverride.fontSize ?? selectedLiveNode.computedFontSize) - 2
                              ),
                              label: selectedLiveNode.label,
                            })
                          }
                          className="px-2 py-1 rounded-lg bg-[#232731] hover:bg-[#313644] text-white text-[11px] cursor-pointer"
                          title="Perkecil huruf"
                        >
                          A-
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateLiveNode(selectedLiveNode.id, {
                              fontSize: Math.min(
                                96,
                                (activeLiveOverride.fontSize ?? selectedLiveNode.computedFontSize) + 2
                              ),
                              label: selectedLiveNode.label,
                            })
                          }
                          className="px-2 py-1 rounded-lg bg-[#232731] hover:bg-[#313644] text-white text-[11px] cursor-pointer"
                          title="Perbesar huruf"
                        >
                          A+
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateLiveNode(selectedLiveNode.id, {
                              fontWeight: activeLiveOverride.fontWeight === '700' ? '400' : '700',
                              label: selectedLiveNode.label,
                            })
                          }
                          className={`px-2 py-1 rounded-lg text-[11px] font-bold cursor-pointer ${
                            activeLiveOverride.fontWeight === '700'
                              ? 'bg-[#00c4cc]/25 text-[#6df0f6]'
                              : 'bg-[#232731] hover:bg-[#313644] text-white'
                          }`}
                          title="Tebal / Normal"
                        >
                          B
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateLiveNode(selectedLiveNode.id, {
                              italic: !activeLiveOverride.italic,
                              label: selectedLiveNode.label,
                            })
                          }
                          className={`px-2 py-1 rounded-lg text-[11px] italic cursor-pointer ${
                            activeLiveOverride.italic
                              ? 'bg-[#00c4cc]/25 text-[#6df0f6]'
                              : 'bg-[#232731] hover:bg-[#313644] text-white'
                          }`}
                          title="Miring / Normal"
                        >
                          I
                        </button>
                      </>
                    )}

                    {(selectedLiveNode.kind === 'image' ||
                      selectedLiveNode.kind === 'card' ||
                      selectedLiveNode.kind === 'ornament') && (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateLiveNode(selectedLiveNode.id, {
                              scale: Math.max(0.3, Number(((activeLiveOverride.scale ?? 1) - 0.1).toFixed(2))),
                              label: selectedLiveNode.label,
                            })
                          }
                          className="px-2 py-1 rounded-lg bg-[#232731] hover:bg-[#313644] text-white text-[11px] cursor-pointer"
                          title="Perkecil"
                        >
                          −
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateLiveNode(selectedLiveNode.id, {
                              scale: Math.min(2.4, Number(((activeLiveOverride.scale ?? 1) + 0.1).toFixed(2))),
                              label: selectedLiveNode.label,
                            })
                          }
                          className="px-2 py-1 rounded-lg bg-[#232731] hover:bg-[#313644] text-white text-[11px] cursor-pointer"
                          title="Perbesar"
                        >
                          +
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      onClick={() => setStageQuickEditOpen((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                        stageQuickEditOpen
                          ? 'bg-white text-[#0b131e]'
                          : 'bg-[#232731] hover:bg-[#313644] text-white'
                      }`}
                    >
                      <SlidersHorizontal className="w-3 h-3" /> Properti
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        handleUpdateLiveNode(selectedLiveNode.id, {
                          hidden: !activeLiveOverride.hidden,
                          label: selectedLiveNode.label,
                        });
                        showToast(
                          activeLiveOverride.hidden
                            ? 'Elemen ditampilkan kembali.'
                            : 'Elemen disembunyikan (bisa dipulihkan dari panel Seluruh Tema).'
                        );
                      }}
                      className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 cursor-pointer"
                      title={activeLiveOverride.hidden ? 'Tampilkan kembali' : 'Sembunyikan elemen'}
                    >
                      {activeLiveOverride.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>

                    {liveOverridesMap[selectedLiveNode.id] && (
                      <button
                        type="button"
                        onClick={() => handleResetLiveNode(selectedLiveNode.id)}
                        className="p-1.5 rounded-lg bg-[#232731] hover:bg-[#313644] text-[#9be7ec] cursor-pointer"
                        title="Reset elemen ke desain asli"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedLiveNode(null);
                        setLiveInlineEditNodeId('');
                      }}
                      className="p-1.5 rounded-lg bg-[#232731] hover:bg-[#313644] text-[#9ba1a6] hover:text-white cursor-pointer"
                      title="Selesai memilih elemen"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : selectedElement ? (
                  <div className="pointer-events-auto flex flex-wrap items-center gap-1 px-2.5 py-1.5 rounded-2xl bg-[#13161c]/95 backdrop-blur-md border border-[#00c4cc]/60 shadow-[0_10px_30px_rgba(0,0,0,0.55)] text-xs">
                    <span className="px-2 py-0.5 rounded-lg bg-[#00c4cc]/15 text-[#6df0f6] font-semibold text-[10.5px]">
                      {selectedElement.type === 'text'
                        ? 'Teks Bebas'
                        : selectedElement.type === 'image'
                        ? 'Foto Bebas'
                        : selectedElement.type === 'shape'
                        ? 'Bentuk'
                        : selectedElement.type === 'sticker'
                        ? 'Stiker'
                        : selectedElement.type === 'divider'
                        ? 'Pembatas'
                        : 'Fitur Widget'}
                    </span>

                    {(selectedElement.type === 'text' ||
                      selectedElement.type === 'sticker' ||
                      selectedElement.type === 'divider') && (
                      <button
                        type="button"
                        onClick={() =>
                          setInlineEditTarget({ kind: 'element', elementId: selectedElement.id })
                        }
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#00c4cc] text-[#0b131e] font-semibold text-[11px] hover:brightness-110 cursor-pointer"
                      >
                        <Pencil className="w-3 h-3" /> Edit Teks
                      </button>
                    )}

                    {selectedElement.type === 'image' && (
                      <button
                        type="button"
                        onClick={() => stageBlockImageUploadRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#00c4cc] text-[#0b131e] font-semibold text-[11px] hover:brightness-110 cursor-pointer"
                      >
                        <Upload className="w-3 h-3" /> Ganti Foto
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        selectedElement.type === 'image' ||
                        selectedElement.type === 'shape' ||
                        selectedElement.type === 'feature'
                          ? updateSelectedElement({
                              width: Math.max(40, (selectedElement.width ?? 140) - 16),
                              height: Math.max(40, (selectedElement.height ?? 140) - 16),
                            })
                          : updateSelectedElement({
                              fontSize: Math.max(10, (selectedElement.fontSize ?? 18) - 2),
                            })
                      }
                      className="px-2 py-1 rounded-lg bg-[#232731] hover:bg-[#313644] text-white text-[11px] cursor-pointer"
                      title="Perkecil ukuran"
                    >
                      A-
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        selectedElement.type === 'image' ||
                        selectedElement.type === 'shape' ||
                        selectedElement.type === 'feature'
                          ? updateSelectedElement({
                              width: Math.min(340, (selectedElement.width ?? 140) + 16),
                              height: Math.min(480, (selectedElement.height ?? 140) + 16),
                            })
                          : updateSelectedElement({
                              fontSize: Math.min(96, (selectedElement.fontSize ?? 18) + 2),
                            })
                      }
                      className="px-2 py-1 rounded-lg bg-[#232731] hover:bg-[#313644] text-white text-[11px] cursor-pointer"
                      title="Perbesar ukuran"
                    >
                      A+
                    </button>

                    {(selectedElement.rotation ?? 0) !== 0 && (
                      <button
                        type="button"
                        onClick={() => updateSelectedElement({ rotation: 0 })}
                        className="px-2 py-1 rounded-lg bg-[#232731] hover:bg-[#313644] text-[#9be7ec] text-[10.5px] cursor-pointer"
                        title="Luruskan rotasi 0°"
                      >
                        0°
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => setStageQuickEditOpen((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                        stageQuickEditOpen
                          ? 'bg-white text-[#0b131e]'
                          : 'bg-[#232731] hover:bg-[#313644] text-white'
                      }`}
                    >
                      <SlidersHorizontal className="w-3 h-3" /> Properti
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDuplicateElement(selectedElement)}
                      className="p-1.5 rounded-lg bg-[#232731] hover:bg-[#313644] text-[#c7cdd6] hover:text-white cursor-pointer"
                      title="Duplikat elemen"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteElement(selectedElement.id)}
                      className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 cursor-pointer"
                      title="Hapus elemen"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : selectedBlockMeta ? (
                  <div className="pointer-events-auto flex flex-wrap items-center gap-1 px-2.5 py-1.5 rounded-2xl bg-[#13161c]/95 backdrop-blur-md border border-[#00c4cc]/60 shadow-[0_10px_30px_rgba(0,0,0,0.55)] text-xs">
                    <span className="px-2 py-0.5 rounded-lg bg-[#00c4cc]/15 text-[#6df0f6] font-semibold text-[10.5px] max-w-[130px] truncate">
                      {selectedBlockMeta.label}
                    </span>

                    {selectedBlockMeta.supportsText && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!showSyncedLiveThemeInStage && SIMPLE_INLINE_BLOCK_IDS.has(selectedBlockMeta.id)) {
                            setInlineEditTarget({ kind: 'block', blockId: selectedBlockMeta.id });
                          } else {
                            setStageQuickEditOpen(true);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#232731] hover:bg-[#313644] text-white text-[11px] cursor-pointer"
                      >
                        <Pencil className="w-3 h-3 text-[#00c4cc]" /> Edit Teks
                      </button>
                    )}

                    {selectedBlockMeta.supportsImage && (
                      <button
                        type="button"
                        onClick={() => stageBlockImageUploadRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#232731] hover:bg-[#313644] text-white text-[11px] cursor-pointer"
                      >
                        <Upload className="w-3 h-3 text-[#00c4cc]" /> Ganti Foto
                      </button>
                    )}

                    {selectedBlockMeta.supportsGalleryPhotos && (
                      <button
                        type="button"
                        onClick={() => stageGalleryUploadRef.current?.click()}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#232731] hover:bg-[#313644] text-white text-[11px] cursor-pointer"
                      >
                        <Upload className="w-3 h-3 text-[#00c4cc]" /> + Foto Galeri
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() =>
                        updateBlock(selectedBlockMeta.id, {
                          scale: Math.max(
                            0.5,
                            Number(((selectedBlockTransform.scale ?? 1) - 0.1).toFixed(2))
                          ),
                        })
                      }
                      className="px-2 py-1 rounded-lg bg-[#232731] hover:bg-[#313644] text-white text-[11px] cursor-pointer"
                      title="Perkecil skala blok"
                    >
                      −
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        updateBlock(selectedBlockMeta.id, {
                          scale: Math.min(
                            1.6,
                            Number(((selectedBlockTransform.scale ?? 1) + 0.1).toFixed(2))
                          ),
                        })
                      }
                      className="px-2 py-1 rounded-lg bg-[#232731] hover:bg-[#313644] text-white text-[11px] cursor-pointer"
                      title="Perbesar skala blok"
                    >
                      +
                    </button>

                    <button
                      type="button"
                      onClick={() => setStageQuickEditOpen((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium cursor-pointer ${
                        stageQuickEditOpen
                          ? 'bg-white text-[#0b131e]'
                          : 'bg-[#232731] hover:bg-[#313644] text-white'
                      }`}
                    >
                      <SlidersHorizontal className="w-3 h-3" /> Properti
                    </button>

                    {!activeCustomPage && (
                      <button
                        type="button"
                        onClick={() => duplicateBlockAsFreeElement(selectedBlockMeta.id)}
                        className="p-1.5 rounded-lg bg-[#232731] hover:bg-[#313644] text-[#c7cdd6] hover:text-white cursor-pointer"
                        title="Jadikan elemen bebas"
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        updateBlock(selectedBlockMeta.id, { hidden: true });
                        setSelectedBlockId('');
                        setStageQuickEditOpen(false);
                        showToast(`"${selectedBlockMeta.label}" disembunyikan.`);
                      }}
                      className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-300 cursor-pointer"
                      title="Sembunyikan blok"
                    >
                      <EyeOff className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ) : (
                  <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-[#13161c]/90 backdrop-blur-md border border-[#2f3542] shadow-xl text-[11px]">
                    <span className="hidden sm:inline text-[#9ba1a6] pr-1">
                      {showSyncedLiveThemeInStage
                        ? 'Klik teks/foto/kartu/tombol mana saja untuk edit langsung · Double-klik untuk ketik'
                        : 'Double-klik teks untuk ketik langsung · Tarik sudut/tuas untuk ubah ukuran & rotasi'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        handleAddElement('text', 'Teks Undangan Baru');
                        setStageQuickEditOpen(true);
                      }}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#232731] hover:bg-[#313644] text-white cursor-pointer"
                    >
                      <Type className="w-3 h-3 text-[#00c4cc]" /> + Teks
                    </button>
                    <button
                      type="button"
                      onClick={() => stageBlockImageUploadRef.current?.click()}
                      className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-[#232731] hover:bg-[#313644] text-white cursor-pointer"
                    >
                      <ImageIcon className="w-3 h-3 text-[#00c4cc]" /> + Foto
                    </button>
                    <button
                      type="button"
                      onClick={() => setStageQuickEditOpen((v) => !v)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg font-medium cursor-pointer ${
                        stageQuickEditOpen
                          ? 'bg-[#00c4cc] text-[#0b131e]'
                          : 'bg-[#232731] hover:bg-[#313644] text-[#6df0f6]'
                      }`}
                    >
                      <Palette className="w-3 h-3" /> Seluruh Tema
                      {liveOverrideCount > 0 ? ` (${liveOverrideCount})` : ''}
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Right-Docked Floating On-Canvas Quick Customizer Popover */}
            {viewMode === 'editor' && stageQuickEditOpen && (
              <div className="absolute top-3 right-3 bottom-16 z-40 w-[296px] sm:w-[322px] rounded-2xl bg-[#161920]/96 backdrop-blur-md border border-[#363d4a] shadow-[0_20px_55px_rgba(0,0,0,0.62)] flex flex-col overflow-hidden text-white">
                {/* Popover Header */}
                <div className="px-3.5 py-2.5 border-b border-[#2b303a] flex items-center justify-between gap-2 bg-[#101318]">
                  <div className="min-w-0">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-[#00c4cc] font-semibold truncate">
                      {selectedLiveNode && showSyncedLiveThemeInStage
                        ? 'Edit Desain Langsung'
                        : selectedElement
                        ? 'Custom Elemen Bebas'
                        : selectedBlockMeta
                        ? `Custom Blok · ${activePageLabel}`
                        : `Seluruh Tema · ${activePageLabel}`}
                    </p>
                    <h4 className="text-xs font-semibold text-white truncate">
                      {selectedLiveNode && showSyncedLiveThemeInStage
                        ? selectedLiveNode.label
                        : selectedElement
                        ? (selectedElement.type === 'text'
                            ? 'Teks Bebas'
                            : selectedElement.type === 'image'
                            ? 'Foto / Gambar'
                            : selectedElement.type === 'shape'
                            ? 'Bentuk / Kartu'
                            : selectedElement.type === 'sticker'
                            ? 'Stiker Ornamen'
                            : selectedElement.type === 'divider'
                            ? 'Garis Pembatas'
                            : 'Widget Fitur')
                        : selectedBlockMeta
                        ? selectedBlockMeta.label
                        : draft.name}
                    </h4>
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => setStageQuickEditOpen(false)}
                      className="p-1.5 rounded-lg text-[#9ba1a6] hover:text-white hover:bg-[#252932] cursor-pointer"
                      aria-label="Tutup panel custom langsung"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Popover Body */}
                <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
                  {selectedLiveNode && showSyncedLiveThemeInStage ? (
                    <>
                      {/* LIVE DESIGN NODE FULL CUSTOMIZER */}
                      {(selectedLiveNode.kind === 'text' || selectedLiveNode.kind === 'button') && (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-medium text-[#d1d5db]">Isi Teks</label>
                            <button
                              type="button"
                              onClick={() => setLiveInlineEditNodeId(selectedLiveNode.id)}
                              className="text-[10px] text-[#00c4cc] hover:underline cursor-pointer"
                            >
                              Ketik di Kanvas
                            </button>
                          </div>
                          <textarea
                            rows={2}
                            value={activeLiveOverride.text ?? selectedLiveNode.origText}
                            onChange={(e) =>
                              handleUpdateLiveNode(
                                selectedLiveNode.id,
                                { text: e.target.value, label: selectedLiveNode.label },
                                false
                              )
                            }
                            className="w-full px-2.5 py-2 rounded-lg bg-[#101216] border border-[#353b46] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                          />
                        </div>
                      )}

                      {selectedLiveNode.kind === 'image' && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-medium text-[#d1d5db]">Foto / Gambar</span>
                            <button
                              type="button"
                              onClick={() => stageBlockImageUploadRef.current?.click()}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00c4cc] text-[#0b131e] font-semibold text-[10.5px] cursor-pointer"
                            >
                              <Upload className="w-3 h-3" /> Upload Foto
                            </button>
                          </div>
                          <input
                            type="text"
                            placeholder="Atau tempel URL foto https://..."
                            value={activeLiveOverride.imageUrl ?? selectedLiveNode.origSrc}
                            onChange={(e) =>
                              handleUpdateLiveNode(selectedLiveNode.id, {
                                imageUrl: e.target.value,
                                label: selectedLiveNode.label,
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#101216] border border-[#353b46] text-[11px] text-white focus:outline-none focus:border-[#00c4cc]"
                          />
                        </div>
                      )}

                      {/* Colors: Text, Background, Border */}
                      <div className="grid grid-cols-3 gap-1.5">
                        <label className="space-y-1">
                          <span className="text-[10px] text-[#9ba1a6] block">Teks</span>
                          <input
                            type="color"
                            value={
                              /^#[0-9a-fA-F]{6}$/.test(activeLiveOverride.color ?? '')
                                ? activeLiveOverride.color
                                : draft.palette.text
                            }
                            onChange={(e) =>
                              handleUpdateLiveNode(selectedLiveNode.id, {
                                color: e.target.value,
                                label: selectedLiveNode.label,
                              })
                            }
                            className="w-full h-8 rounded-lg bg-[#101216] border border-[#353b46] cursor-pointer p-0.5"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[10px] text-[#9ba1a6] block">Latar</span>
                          <input
                            type="color"
                            value={
                              /^#[0-9a-fA-F]{6}$/.test(activeLiveOverride.bgColor ?? '')
                                ? activeLiveOverride.bgColor
                                : draft.palette.surface
                            }
                            onChange={(e) =>
                              handleUpdateLiveNode(selectedLiveNode.id, {
                                bgColor: e.target.value,
                                label: selectedLiveNode.label,
                              })
                            }
                            className="w-full h-8 rounded-lg bg-[#101216] border border-[#353b46] cursor-pointer p-0.5"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[10px] text-[#9ba1a6] block">Garis</span>
                          <input
                            type="color"
                            value={
                              /^#[0-9a-fA-F]{6}$/.test(activeLiveOverride.borderColor ?? '')
                                ? activeLiveOverride.borderColor
                                : draft.palette.border
                            }
                            onChange={(e) =>
                              handleUpdateLiveNode(selectedLiveNode.id, {
                                borderColor: e.target.value,
                                borderWidth: activeLiveOverride.borderWidth ?? 1,
                                label: selectedLiveNode.label,
                              })
                            }
                            className="w-full h-8 rounded-lg bg-[#101216] border border-[#353b46] cursor-pointer p-0.5"
                          />
                        </label>
                      </div>

                      {/* Typography Controls */}
                      {(selectedLiveNode.kind === 'text' || selectedLiveNode.kind === 'button') && (
                        <div className="space-y-2 pt-2 border-t border-[#2b303a]">
                          <span className="text-[10.5px] font-semibold text-[#6df0f6] uppercase tracking-wider block">
                            Tipografi
                          </span>
                          <select
                            value={activeLiveOverride.fontFamily ?? ''}
                            onChange={(e) =>
                              handleUpdateLiveNode(selectedLiveNode.id, {
                                fontFamily: e.target.value || undefined,
                                label: selectedLiveNode.label,
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#101216] border border-[#353b46] text-[11px] text-white focus:outline-none focus:border-[#00c4cc]"
                          >
                            <option value="">Font Bawaan Tema</option>
                            {ALL_FONT_OPTIONS.map((f) => (
                              <option key={f.value} value={f.value}>
                                {f.label}
                              </option>
                            ))}
                          </select>
                          <div className="grid grid-cols-2 gap-2">
                            <label className="space-y-0.5">
                              <span className="text-[10px] text-[#9ba1a6] flex justify-between">
                                <span>Ukuran</span>
                                <span>{activeLiveOverride.fontSize ?? selectedLiveNode.computedFontSize}px</span>
                              </span>
                              <input
                                type="range"
                                min={10}
                                max={84}
                                value={activeLiveOverride.fontSize ?? selectedLiveNode.computedFontSize}
                                onChange={(e) =>
                                  handleUpdateLiveNode(selectedLiveNode.id, {
                                    fontSize: Number(e.target.value),
                                    label: selectedLiveNode.label,
                                  })
                                }
                                className="w-full accent-[#00c4cc]"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <span className="text-[10px] text-[#9ba1a6] flex justify-between">
                                <span>Spasi</span>
                                <span>{(activeLiveOverride.letterSpacing ?? 0).toFixed(2)}em</span>
                              </span>
                              <input
                                type="range"
                                min={-0.05}
                                max={0.4}
                                step={0.01}
                                value={activeLiveOverride.letterSpacing ?? 0}
                                onChange={(e) =>
                                  handleUpdateLiveNode(selectedLiveNode.id, {
                                    letterSpacing: Number(e.target.value),
                                    label: selectedLiveNode.label,
                                  })
                                }
                                className="w-full accent-[#00c4cc]"
                              />
                            </label>
                          </div>
                          <div className="flex items-center gap-1">
                            {(['left', 'center', 'right'] as const).map((al) => (
                              <button
                                key={al}
                                type="button"
                                onClick={() =>
                                  handleUpdateLiveNode(selectedLiveNode.id, {
                                    textAlign: al,
                                    label: selectedLiveNode.label,
                                  })
                                }
                                className={`flex-1 py-1 rounded-lg text-[10.5px] font-medium cursor-pointer ${
                                  (activeLiveOverride.textAlign ?? selectedLiveNode.computedTextAlign) === al
                                    ? 'bg-[#00c4cc] text-[#0b131e]'
                                    : 'bg-[#232731] text-[#d1d5db] hover:bg-[#313644]'
                                }`}
                              >
                                {al === 'left' ? 'Kiri' : al === 'center' ? 'Tengah' : 'Kanan'}
                              </button>
                            ))}
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateLiveNode(selectedLiveNode.id, {
                                  fontWeight: activeLiveOverride.fontWeight === '700' ? '400' : '700',
                                  label: selectedLiveNode.label,
                                })
                              }
                              className={`px-2.5 py-1 rounded-lg text-[10.5px] font-bold cursor-pointer ${
                                activeLiveOverride.fontWeight === '700'
                                  ? 'bg-[#00c4cc] text-[#0b131e]'
                                  : 'bg-[#232731] text-white'
                              }`}
                            >
                              B
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                handleUpdateLiveNode(selectedLiveNode.id, {
                                  italic: !activeLiveOverride.italic,
                                  label: selectedLiveNode.label,
                                })
                              }
                              className={`px-2.5 py-1 rounded-lg text-[10.5px] italic cursor-pointer ${
                                activeLiveOverride.italic
                                  ? 'bg-[#00c4cc] text-[#0b131e]'
                                  : 'bg-[#232731] text-white'
                              }`}
                            >
                              I
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Transform, Shape & Effects */}
                      <div className="space-y-2 pt-2 border-t border-[#2b303a]">
                        <span className="text-[10.5px] font-semibold text-[#6df0f6] uppercase tracking-wider block">
                          Posisi, Ukuran &amp; Efek
                        </span>
                        <div className="grid grid-cols-2 gap-2">
                          <label className="space-y-0.5">
                            <span className="text-[10px] text-[#9ba1a6] flex justify-between">
                              <span>Geser X</span>
                              <span>{activeLiveOverride.x ?? 0}px</span>
                            </span>
                            <input
                              type="range"
                              min={-160}
                              max={160}
                              value={activeLiveOverride.x ?? 0}
                              onChange={(e) =>
                                handleUpdateLiveNode(selectedLiveNode.id, {
                                  x: Number(e.target.value),
                                  label: selectedLiveNode.label,
                                })
                              }
                              className="w-full accent-[#00c4cc]"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-[10px] text-[#9ba1a6] flex justify-between">
                              <span>Geser Y</span>
                              <span>{activeLiveOverride.y ?? 0}px</span>
                            </span>
                            <input
                              type="range"
                              min={-160}
                              max={160}
                              value={activeLiveOverride.y ?? 0}
                              onChange={(e) =>
                                handleUpdateLiveNode(selectedLiveNode.id, {
                                  y: Number(e.target.value),
                                  label: selectedLiveNode.label,
                                })
                              }
                              className="w-full accent-[#00c4cc]"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-[10px] text-[#9ba1a6] flex justify-between">
                              <span>Skala</span>
                              <span>{Math.round((activeLiveOverride.scale ?? 1) * 100)}%</span>
                            </span>
                            <input
                              type="range"
                              min={0.4}
                              max={2.2}
                              step={0.05}
                              value={activeLiveOverride.scale ?? 1}
                              onChange={(e) =>
                                handleUpdateLiveNode(selectedLiveNode.id, {
                                  scale: Number(e.target.value),
                                  label: selectedLiveNode.label,
                                })
                              }
                              className="w-full accent-[#00c4cc]"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-[10px] text-[#9ba1a6] flex justify-between">
                              <span>Rotasi</span>
                              <span>{activeLiveOverride.rotation ?? 0}°</span>
                            </span>
                            <input
                              type="range"
                              min={-180}
                              max={180}
                              value={activeLiveOverride.rotation ?? 0}
                              onChange={(e) =>
                                handleUpdateLiveNode(selectedLiveNode.id, {
                                  rotation: Number(e.target.value),
                                  label: selectedLiveNode.label,
                                })
                              }
                              className="w-full accent-[#00c4cc]"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-[10px] text-[#9ba1a6] flex justify-between">
                              <span>Radius</span>
                              <span>{activeLiveOverride.borderRadius ?? 0}px</span>
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={64}
                              value={activeLiveOverride.borderRadius ?? 0}
                              onChange={(e) =>
                                handleUpdateLiveNode(selectedLiveNode.id, {
                                  borderRadius: Number(e.target.value),
                                  label: selectedLiveNode.label,
                                })
                              }
                              className="w-full accent-[#00c4cc]"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-[10px] text-[#9ba1a6] flex justify-between">
                              <span>Opasitas</span>
                              <span>{Math.round((activeLiveOverride.opacity ?? 1) * 100)}%</span>
                            </span>
                            <input
                              type="range"
                              min={0.1}
                              max={1}
                              step={0.05}
                              value={activeLiveOverride.opacity ?? 1}
                              onChange={(e) =>
                                handleUpdateLiveNode(selectedLiveNode.id, {
                                  opacity: Number(e.target.value),
                                  label: selectedLiveNode.label,
                                })
                              }
                              className="w-full accent-[#00c4cc]"
                            />
                          </label>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          <label className="space-y-0.5">
                            <span className="text-[10px] text-[#9ba1a6] block">Padding ({activeLiveOverride.padding ?? 0}px)</span>
                            <input
                              type="range"
                              min={0}
                              max={40}
                              value={activeLiveOverride.padding ?? 0}
                              onChange={(e) =>
                                handleUpdateLiveNode(selectedLiveNode.id, {
                                  padding: Number(e.target.value),
                                  label: selectedLiveNode.label,
                                })
                              }
                              className="w-full accent-[#00c4cc]"
                            />
                          </label>
                          <label className="space-y-0.5">
                            <span className="text-[10px] text-[#9ba1a6] block">Animasi</span>
                            <select
                              value={activeLiveOverride.animation ?? 'none'}
                              onChange={(e) =>
                                handleUpdateLiveNode(selectedLiveNode.id, {
                                  animation: e.target.value,
                                  label: selectedLiveNode.label,
                                })
                              }
                              className="w-full px-2 py-1 rounded-lg bg-[#101216] border border-[#353b46] text-[10.5px] text-white"
                            >
                              {ELEMENT_ANIMATION_OPTIONS.map((opt) => (
                                <option key={opt.id} value={opt.id}>
                                  {opt.label}
                                </option>
                              ))}
                            </select>
                          </label>
                        </div>
                      </div>

                      {/* Node Action Buttons */}
                      <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[#2b303a]">
                        <button
                          type="button"
                          onClick={() =>
                            handleUpdateLiveNode(selectedLiveNode.id, {
                              hidden: !activeLiveOverride.hidden,
                              label: selectedLiveNode.label,
                            })
                          }
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 text-[11px] font-medium cursor-pointer"
                        >
                          {activeLiveOverride.hidden ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                          {activeLiveOverride.hidden ? 'Tampilkan' : 'Sembunyikan'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleResetLiveNode(selectedLiveNode.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#232731] hover:bg-[#313644] text-[#9be7ec] text-[11px] font-medium cursor-pointer"
                        >
                          <RotateCcw className="w-3.5 h-3.5" /> Reset Elemen
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setActiveSectionId(selectedLiveNode.sectionId);
                            setSelectedLiveNode(null);
                          }}
                          className="w-full py-1.5 rounded-lg bg-[#1e222b] border border-[#303642] text-[11px] text-[#d1d5db] hover:text-white cursor-pointer"
                        >
                          Atur Seluruh Tema &amp; Bagian →
                        </button>
                      </div>
                    </>
                  ) : selectedElement ? (
                    <>
                      {/* ELEMENT QUICK CUSTOMIZER */}
                      {(selectedElement.type === 'text' ||
                        selectedElement.type === 'sticker' ||
                        selectedElement.type === 'divider') && (
                        <div className="space-y-1.5">
                          <div className="flex items-center justify-between">
                            <label className="text-[11px] font-medium text-[#d1d5db]">Isi Teks</label>
                            <button
                              type="button"
                              onClick={() =>
                                setInlineEditTarget({ kind: 'element', elementId: selectedElement.id })
                              }
                              className="text-[10px] text-[#00c4cc] hover:underline cursor-pointer"
                            >
                              Ketik di Kanvas
                            </button>
                          </div>
                          <textarea
                            rows={2}
                            value={selectedElement.content}
                            onChange={(e) => updateSelectedElement({ content: e.target.value })}
                            className="w-full px-2.5 py-2 rounded-lg bg-[#101216] border border-[#353b46] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                          />
                        </div>
                      )}

                      {selectedElement.type === 'image' && (
                        <div className="space-y-2">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-medium text-[#d1d5db]">Foto Elemen</span>
                            <button
                              type="button"
                              onClick={() => stageBlockImageUploadRef.current?.click()}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00c4cc] text-[#0b131e] font-semibold text-[10.5px] cursor-pointer"
                            >
                              <Upload className="w-3 h-3" /> Upload Foto
                            </button>
                          </div>
                          <input
                            type="text"
                            value={selectedElement.content.startsWith('data:') ? '' : selectedElement.content}
                            onChange={(e) => updateSelectedElement({ content: e.target.value })}
                            placeholder={selectedElement.content.startsWith('data:') ? '(Foto upload lokal)' : 'URL gambar...'}
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#101216] border border-[#353b46] text-[11px] text-white"
                          />
                        </div>
                      )}

                      {selectedElement.type === 'shape' && (
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-medium text-[#d1d5db]">Bentuk</label>
                          <div className="grid grid-cols-3 gap-1">
                            {SHAPE_PRESETS.map((sp) => (
                              <button
                                key={sp.kind}
                                type="button"
                                onClick={() => updateSelectedElement({ shapeKind: sp.kind })}
                                className={`py-1 px-1.5 rounded border text-[10px] cursor-pointer ${
                                  (selectedElement.shapeKind ?? 'rounded') === sp.kind
                                    ? 'bg-[#00c4cc]/20 border-[#00c4cc] text-white'
                                    : 'bg-[#20242c] border-[#343a46] text-[#b6bcc4]'
                                }`}
                              >
                                {sp.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {selectedElement.type === 'feature' && (
                        <div className="space-y-1.5">
                          <label className="text-[11px] font-medium text-[#d1d5db]">Jenis Fitur</label>
                          <select
                            value={selectedElement.featureKind ?? 'countdown'}
                            onChange={(e) =>
                              updateSelectedElement({
                                featureKind: e.target.value as InvitationFeatureWidgetKind,
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#101216] border border-[#353b46] text-[11px] text-white"
                          >
                            {FEATURE_WIDGET_CATALOG.map((fw) => (
                              <option key={fw.kind} value={fw.kind}>
                                {fw.label}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div className="grid grid-cols-1 gap-2">
                        <ColorField
                          label={selectedElement.type === 'shape' ? 'Warna Isi' : 'Warna Teks'}
                          value={selectedElement.color || draft.palette.text}
                          onChange={(c) => updateSelectedElement({ color: c })}
                        />
                        <ColorField
                          label="Warna Latar / Border"
                          value={selectedElement.bgColor || draft.palette.surface}
                          onChange={(c) => updateSelectedElement({ bgColor: c })}
                          onClear={() => updateSelectedElement({ bgColor: undefined })}
                        />
                      </div>

                      {(selectedElement.type === 'text' ||
                        selectedElement.type === 'divider' ||
                        selectedElement.type === 'feature') && (
                        <>
                          <div className="space-y-1">
                            <label className="text-[11px] text-[#9ba1a6]">Font</label>
                            <select
                              value={selectedElement.fontFamily || 'Cormorant Garamond, serif'}
                              onChange={(e) => updateSelectedElement({ fontFamily: e.target.value })}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#101216] border border-[#353b46] text-[11px] text-white"
                            >
                              {ALL_FONT_OPTIONS.map((f) => (
                                <option key={f.value} value={f.value}>
                                  {f.label}
                                </option>
                              ))}
                            </select>
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                updateSelectedElement({
                                  fontWeight: selectedElement.fontWeight === '700' ? '400' : '700',
                                })
                              }
                              className={`p-1.5 rounded border cursor-pointer ${
                                selectedElement.fontWeight === '700'
                                  ? 'bg-[#00c4cc] text-[#0b131e] border-[#00c4cc]'
                                  : 'bg-[#20242c] border-[#343a46] text-white'
                              }`}
                            >
                              <Bold className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => updateSelectedElement({ italic: !selectedElement.italic })}
                              className={`p-1.5 rounded border cursor-pointer ${
                                selectedElement.italic
                                  ? 'bg-[#00c4cc] text-[#0b131e] border-[#00c4cc]'
                                  : 'bg-[#20242c] border-[#343a46] text-white'
                              }`}
                            >
                              <Italic className="w-3.5 h-3.5" />
                            </button>
                            {(['left', 'center', 'right'] as const).map((al) => (
                              <button
                                key={al}
                                type="button"
                                onClick={() => updateSelectedElement({ align: al })}
                                className={`p-1.5 rounded border cursor-pointer ${
                                  (selectedElement.align ?? 'center') === al
                                    ? 'bg-[#00c4cc]/20 border-[#00c4cc] text-[#6df0f6]'
                                    : 'bg-[#20242c] border-[#343a46] text-[#9ba1a6]'
                                }`}
                              >
                                {al === 'left' ? (
                                  <AlignLeft className="w-3.5 h-3.5" />
                                ) : al === 'center' ? (
                                  <AlignCenter className="w-3.5 h-3.5" />
                                ) : (
                                  <AlignRight className="w-3.5 h-3.5" />
                                )}
                              </button>
                            ))}
                          </div>
                        </>
                      )}

                      {(selectedElement.type === 'image' ||
                        selectedElement.type === 'shape' ||
                        selectedElement.type === 'feature') && (
                        <div className="grid grid-cols-2 gap-2">
                          <label className="space-y-1 text-[10.5px] text-[#9ba1a6]">
                            <span>Lebar ({selectedElement.width ?? 160}px)</span>
                            <input
                              type="range"
                              min={40}
                              max={330}
                              value={selectedElement.width ?? 160}
                              onChange={(e) =>
                                updateSelectedElement({ width: Number(e.target.value) })
                              }
                              className="w-full accent-[#00c4cc]"
                            />
                          </label>
                          <label className="space-y-1 text-[10.5px] text-[#9ba1a6]">
                            <span>Tinggi ({selectedElement.height ?? 140}px)</span>
                            <input
                              type="range"
                              min={40}
                              max={460}
                              value={selectedElement.height ?? 140}
                              onChange={(e) =>
                                updateSelectedElement({ height: Number(e.target.value) })
                              }
                              className="w-full accent-[#00c4cc]"
                            />
                          </label>
                        </div>
                      )}

                      <div className="space-y-2 p-2.5 rounded-xl bg-[#20242c] border border-[#303642]">
                        <label className="flex items-center justify-between text-[10.5px] text-[#d1d5db]">
                          <span>Ukuran Font ({selectedElement.fontSize ?? 18}px)</span>
                          <input
                            type="range"
                            min={10}
                            max={84}
                            value={selectedElement.fontSize ?? 18}
                            onChange={(e) =>
                              updateSelectedElement({ fontSize: Number(e.target.value) })
                            }
                            className="w-28 accent-[#00c4cc]"
                          />
                        </label>
                        <label className="flex items-center justify-between text-[10.5px] text-[#d1d5db]">
                          <span>Sudut ({selectedElement.borderRadius ?? 8}px)</span>
                          <input
                            type="range"
                            min={0}
                            max={80}
                            value={selectedElement.borderRadius ?? 8}
                            onChange={(e) =>
                              updateSelectedElement({ borderRadius: Number(e.target.value) })
                            }
                            className="w-28 accent-[#00c4cc]"
                          />
                        </label>
                        <label className="flex items-center justify-between text-[10.5px] text-[#d1d5db]">
                          <span>Opasitas ({Math.round((selectedElement.opacity ?? 1) * 100)}%)</span>
                          <input
                            type="range"
                            min={10}
                            max={100}
                            value={Math.round((selectedElement.opacity ?? 1) * 100)}
                            onChange={(e) =>
                              updateSelectedElement({ opacity: Number(e.target.value) / 100 })
                            }
                            className="w-28 accent-[#00c4cc]"
                          />
                        </label>
                        <label className="flex items-center justify-between text-[10.5px] text-[#d1d5db]">
                          <span>Rotasi ({selectedElement.rotation ?? 0}°)</span>
                          <input
                            type="range"
                            min={-180}
                            max={180}
                            value={selectedElement.rotation ?? 0}
                            onChange={(e) =>
                              updateSelectedElement({ rotation: Number(e.target.value) })
                            }
                            className="w-28 accent-[#00c4cc]"
                          />
                        </label>
                      </div>

                      <div className="flex flex-wrap gap-1.5 pt-1">
                        <button
                          type="button"
                          onClick={() => updateSelectedElement({ locked: !selectedElement.locked })}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#232731] hover:bg-[#313644] text-[11px] cursor-pointer"
                        >
                          {selectedElement.locked ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                          {selectedElement.locked ? 'Buka Kunci' : 'Kunci'}
                        </button>
                        <button
                          type="button"
                          onClick={() => moveElementLayer(selectedElement.id, 'up')}
                          className="p-1.5 rounded-lg bg-[#232731] hover:bg-[#313644] cursor-pointer"
                          title="Maju ke depan"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveElementLayer(selectedElement.id, 'down')}
                          className="p-1.5 rounded-lg bg-[#232731] hover:bg-[#313644] cursor-pointer"
                          title="Mundur ke belakang"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteElement(selectedElement.id)}
                          className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 text-[11px] cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" /> Hapus
                        </button>
                      </div>
                    </>
                  ) : selectedBlockMeta ? (
                    (() => {
                      const liveVals = getBlockFieldLiveValues(
                        activeSectionId,
                        selectedBlockMeta.id,
                        activeCustomPage,
                        selectedBlockTransform
                      );
                      return (
                        <>
                          {/* BLOCK QUICK CUSTOMIZER (BOTH TEMA ASLI & KANVAS BEBAS) */}
                          {selectedBlockMeta.supportsText && (
                            <div className="space-y-2">
                              {selectedBlockMeta.textLabel && (
                                <div className="space-y-1">
                                  <label className="text-[10.5px] font-medium text-[#d1d5db]">
                                    {selectedBlockMeta.textLabel}
                                  </label>
                                  <textarea
                                    rows={selectedBlockMeta.id === 'text' || selectedBlockMeta.id === 'note' ? 3 : 2}
                                    value={liveVals.text}
                                    onChange={(e) =>
                                      updateBlock(selectedBlockMeta.id, { text: e.target.value })
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#101216] border border-[#353b46] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                                  />
                                </div>
                              )}
                              {selectedBlockMeta.subtextLabel && (
                                <div className="space-y-1">
                                  <label className="text-[10.5px] font-medium text-[#d1d5db]">
                                    {selectedBlockMeta.subtextLabel}
                                  </label>
                                  <input
                                    type="text"
                                    value={liveVals.subtext}
                                    onChange={(e) =>
                                      updateBlock(selectedBlockMeta.id, { subtext: e.target.value })
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#101216] border border-[#353b46] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                                  />
                                </div>
                              )}
                              {selectedBlockMeta.extraTextLabel && (
                                <div className="space-y-1">
                                  <label className="text-[10.5px] font-medium text-[#d1d5db]">
                                    {selectedBlockMeta.extraTextLabel}
                                  </label>
                                  <input
                                    type="text"
                                    value={liveVals.extraText}
                                    onChange={(e) =>
                                      updateBlock(selectedBlockMeta.id, { extraText: e.target.value })
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#101216] border border-[#353b46] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                                  />
                                </div>
                              )}
                              {selectedBlockMeta.extraText2Label && (
                                <div className="space-y-1">
                                  <label className="text-[10.5px] font-medium text-[#d1d5db]">
                                    {selectedBlockMeta.extraText2Label}
                                  </label>
                                  <input
                                    type="text"
                                    value={liveVals.extraText2}
                                    onChange={(e) =>
                                      updateBlock(selectedBlockMeta.id, { extraText2: e.target.value })
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#101216] border border-[#353b46] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                                  />
                                </div>
                              )}
                              {selectedBlockMeta.buttonTextLabel && (
                                <div className="space-y-1">
                                  <label className="text-[10.5px] font-medium text-[#d1d5db]">
                                    {selectedBlockMeta.buttonTextLabel}
                                  </label>
                                  <input
                                    type="text"
                                    value={liveVals.buttonText}
                                    onChange={(e) =>
                                      updateBlock(selectedBlockMeta.id, { buttonText: e.target.value })
                                    }
                                    className="w-full px-2.5 py-1.5 rounded-lg bg-[#101216] border border-[#353b46] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
                                  />
                                </div>
                              )}
                            </div>
                          )}

                          {/* Block Image Upload & URL */}
                          {selectedBlockMeta.supportsImage && (
                            <div className="p-2.5 rounded-xl bg-[#20242c] border border-[#303642] space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-medium text-[#d1d5db]">Foto Blok</span>
                                <div className="flex items-center gap-1">
                                  <button
                                    type="button"
                                    onClick={() => stageBlockImageUploadRef.current?.click()}
                                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00c4cc] text-[#0b131e] font-semibold text-[10.5px] cursor-pointer"
                                  >
                                    <Upload className="w-3 h-3" /> Upload
                                  </button>
                                  {selectedBlockTransform.imageUrl && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        updateBlock(selectedBlockMeta.id, { imageUrl: undefined })
                                      }
                                      className="p-1 rounded bg-[#2d3340] text-[#9ba1a6] hover:text-white cursor-pointer"
                                      title="Kembalikan foto asli"
                                    >
                                      <RotateCcw className="w-3 h-3" />
                                    </button>
                                  )}
                                </div>
                              </div>
                              {liveVals.imageUrl && (
                                <div className="h-24 w-full rounded-lg overflow-hidden bg-[#101216] border border-[#343a46]">
                                  <img
                                    src={liveVals.imageUrl}
                                    alt={selectedBlockMeta.label}
                                    referrerPolicy="no-referrer"
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                              )}
                              <input
                                type="text"
                                value={
                                  (selectedBlockTransform.imageUrl ?? '').startsWith('data:')
                                    ? ''
                                    : (selectedBlockTransform.imageUrl ?? '')
                                }
                                onChange={(e) =>
                                  updateBlock(selectedBlockMeta.id, {
                                    imageUrl: e.target.value || undefined,
                                  })
                                }
                                placeholder="Tempel URL foto pengganti..."
                                className="w-full px-2 py-1.5 rounded-lg bg-[#101216] border border-[#353b46] text-[11px] text-white"
                              />
                            </div>
                          )}

                          {/* Gallery Photos Manager */}
                          {selectedBlockMeta.supportsGalleryPhotos && (
                            <div className="p-2.5 rounded-xl bg-[#20242c] border border-[#303642] space-y-2">
                              <div className="flex items-center justify-between">
                                <span className="text-[11px] font-medium text-[#d1d5db]">
                                  Foto Galeri ({(liveVals.images ?? []).length})
                                </span>
                                <button
                                  type="button"
                                  onClick={() => stageGalleryUploadRef.current?.click()}
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00c4cc] text-[#0b131e] font-semibold text-[10.5px] cursor-pointer"
                                >
                                  <Upload className="w-3 h-3" /> + Upload
                                </button>
                              </div>
                              <div className="grid grid-cols-4 gap-1.5">
                                {(liveVals.images ?? []).map((photoUrl, pIdx) => (
                                  <div
                                    key={`${photoUrl}-${pIdx}`}
                                    className="relative aspect-square rounded-lg overflow-hidden border border-[#39414f] bg-[#101216] group"
                                  >
                                    <img
                                      src={photoUrl}
                                      alt=""
                                      referrerPolicy="no-referrer"
                                      className="w-full h-full object-cover"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => {
                                        const nextList = (liveVals.images ?? []).filter(
                                          (_, idx) => idx !== pIdx
                                        );
                                        updateBlock('grid', { images: nextList });
                                      }}
                                      className="absolute top-0.5 right-0.5 p-0.5 rounded-full bg-black/75 text-white hover:bg-rose-600 cursor-pointer"
                                      title="Hapus foto ini"
                                    >
                                      <X className="w-2.5 h-2.5" />
                                    </button>
                                  </div>
                                ))}
                              </div>
                              <div className="flex gap-1">
                                <input
                                  type="text"
                                  value={stageGalleryUrlInput}
                                  onChange={(e) => setStageGalleryUrlInput(e.target.value)}
                                  placeholder="Tempel URL foto lalu +..."
                                  className="flex-1 px-2 py-1 rounded-lg bg-[#101216] border border-[#353b46] text-[10.5px] text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => {
                                    const url = stageGalleryUrlInput.trim();
                                    if (!url) return;
                                    updateBlock('grid', {
                                      images: [...(liveVals.images ?? []), url],
                                    });
                                    setStageGalleryUrlInput('');
                                  }}
                                  className="px-2 py-1 rounded-lg bg-[#00c4cc]/20 text-[#6df0f6] hover:bg-[#00c4cc]/35 cursor-pointer"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          )}

                          {/* Colors & Surface */}
                          <div className="space-y-1.5">
                            <ColorField
                              label="Warna Teks"
                              value={selectedBlockTransform.color || draft.palette.text}
                              onChange={(c) => updateBlock(selectedBlockMeta.id, { color: c })}
                              onClear={() => updateBlock(selectedBlockMeta.id, { color: undefined })}
                            />
                            {(selectedBlockMeta.supportsSurface || selectedBlockTransform.bgColor) && (
                              <ColorField
                                label="Latar Kartu"
                                value={selectedBlockTransform.bgColor || draft.palette.surface}
                                onChange={(c) => updateBlock(selectedBlockMeta.id, { bgColor: c })}
                                onClear={() =>
                                  updateBlock(selectedBlockMeta.id, { bgColor: undefined })
                                }
                              />
                            )}
                            <ColorField
                              label="Warna Bingkai / Border"
                              value={selectedBlockTransform.borderColor || draft.palette.border}
                              onChange={(c) => updateBlock(selectedBlockMeta.id, { borderColor: c })}
                              onClear={() =>
                                updateBlock(selectedBlockMeta.id, { borderColor: undefined })
                              }
                            />
                          </div>

                          {/* Typography */}
                          {selectedBlockMeta.supportsText && (
                            <div className="space-y-2 p-2.5 rounded-xl bg-[#20242c] border border-[#303642]">
                              <select
                                value={selectedBlockTransform.fontFamily || 'Cormorant Garamond, serif'}
                                onChange={(e) =>
                                  updateBlock(selectedBlockMeta.id, { fontFamily: e.target.value })
                                }
                                className="w-full px-2 py-1.5 rounded-lg bg-[#101216] border border-[#353b46] text-[11px] text-white"
                              >
                                {ALL_FONT_OPTIONS.map((f) => (
                                  <option key={f.value} value={f.value}>
                                    {f.label}
                                  </option>
                                ))}
                              </select>
                              <div className="flex items-center gap-1">
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(selectedBlockMeta.id, {
                                      fontWeight:
                                        selectedBlockTransform.fontWeight === '700' ? '400' : '700',
                                    })
                                  }
                                  className={`p-1.5 rounded border cursor-pointer ${
                                    selectedBlockTransform.fontWeight === '700'
                                      ? 'bg-[#00c4cc] text-[#0b131e] border-[#00c4cc]'
                                      : 'bg-[#161920] border-[#343a46]'
                                  }`}
                                >
                                  <Bold className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateBlock(selectedBlockMeta.id, {
                                      italic: !selectedBlockTransform.italic,
                                    })
                                  }
                                  className={`p-1.5 rounded border cursor-pointer ${
                                    selectedBlockTransform.italic
                                      ? 'bg-[#00c4cc] text-[#0b131e] border-[#00c4cc]'
                                      : 'bg-[#161920] border-[#343a46]'
                                  }`}
                                >
                                  <Italic className="w-3 h-3" />
                                </button>
                                {(['left', 'center', 'right'] as const).map((al) => (
                                  <button
                                    key={al}
                                    type="button"
                                    onClick={() =>
                                      updateBlock(selectedBlockMeta.id, { align: al })
                                    }
                                    className={`p-1.5 rounded border cursor-pointer ${
                                      (selectedBlockTransform.align ?? 'center') === al
                                        ? 'bg-[#00c4cc]/20 border-[#00c4cc] text-[#6df0f6]'
                                        : 'bg-[#161920] border-[#343a46] text-[#9ba1a6]'
                                    }`}
                                  >
                                    {al === 'left' ? (
                                      <AlignLeft className="w-3 h-3" />
                                    ) : al === 'center' ? (
                                      <AlignCenter className="w-3 h-3" />
                                    ) : (
                                      <AlignRight className="w-3 h-3" />
                                    )}
                                  </button>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Transform & Animation */}
                          <div className="space-y-2 p-2.5 rounded-xl bg-[#20242c] border border-[#303642]">
                            {selectedBlockMeta.supportsText && (
                              <label className="flex items-center justify-between text-[10.5px] text-[#d1d5db]">
                                <span>Font ({selectedBlockTransform.fontSize ?? 16}px)</span>
                                <input
                                  type="range"
                                  min={10}
                                  max={64}
                                  value={selectedBlockTransform.fontSize ?? 16}
                                  onChange={(e) =>
                                    updateBlock(selectedBlockMeta.id, {
                                      fontSize: Number(e.target.value),
                                    })
                                  }
                                  className="w-28 accent-[#00c4cc]"
                                />
                              </label>
                            )}
                            <label className="flex items-center justify-between text-[10.5px] text-[#d1d5db]">
                              <span>Skala ({Math.round((selectedBlockTransform.scale ?? 1) * 100)}%)</span>
                              <input
                                type="range"
                                min={50}
                                max={160}
                                value={Math.round((selectedBlockTransform.scale ?? 1) * 100)}
                                onChange={(e) =>
                                  updateBlock(selectedBlockMeta.id, {
                                    scale: Number(e.target.value) / 100,
                                  })
                                }
                                className="w-28 accent-[#00c4cc]"
                              />
                            </label>
                            <label className="flex items-center justify-between text-[10.5px] text-[#d1d5db]">
                              <span>Rotasi ({selectedBlockTransform.rotation ?? 0}°)</span>
                              <input
                                type="range"
                                min={-180}
                                max={180}
                                value={selectedBlockTransform.rotation ?? 0}
                                onChange={(e) =>
                                  updateBlock(selectedBlockMeta.id, {
                                    rotation: Number(e.target.value),
                                  })
                                }
                                className="w-28 accent-[#00c4cc]"
                              />
                            </label>
                            <label className="flex items-center justify-between text-[10.5px] text-[#d1d5db]">
                              <span>Sudut ({selectedBlockTransform.borderRadius ?? 12}px)</span>
                              <input
                                type="range"
                                min={0}
                                max={64}
                                value={selectedBlockTransform.borderRadius ?? 12}
                                onChange={(e) =>
                                  updateBlock(selectedBlockMeta.id, {
                                    borderRadius: Number(e.target.value),
                                  })
                                }
                                className="w-28 accent-[#00c4cc]"
                              />
                            </label>
                            <div className="space-y-1 pt-0.5">
                              <span className="text-[10.5px] text-[#9ba1a6]">Animasi Blok</span>
                              <select
                                value={selectedBlockTransform.animation ?? 'none'}
                                onChange={(e) =>
                                  updateBlock(selectedBlockMeta.id, {
                                    animation: e.target.value as BlockTransform['animation'],
                                  })
                                }
                                className="w-full px-2 py-1.5 rounded-lg bg-[#101216] border border-[#353b46] text-[11px] text-white"
                              >
                                {ELEMENT_ANIMATION_OPTIONS.map((opt) => (
                                  <option key={opt.id} value={opt.id}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                          </div>

                          {selectedBlockMeta.supportsToggleIcon && (
                            <label className="flex items-center justify-between p-2 rounded-xl bg-[#20242c] border border-[#303642] cursor-pointer">
                              <span className="text-[11px] text-[#d1d5db]">Sembunyikan Ikon / Ornamen</span>
                              <input
                                type="checkbox"
                                checked={Boolean(selectedBlockTransform.hideIcon)}
                                onChange={(e) =>
                                  updateBlock(selectedBlockMeta.id, { hideIcon: e.target.checked })
                                }
                                className="accent-[#00c4cc]"
                              />
                            </label>
                          )}

                          <div className="flex gap-1.5 pt-1">
                            <button
                              type="button"
                              onClick={() => resetBlock(selectedBlockMeta.id)}
                              className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-[#232731] hover:bg-[#313644] text-[11px] cursor-pointer"
                            >
                              <RotateCcw className="w-3 h-3" /> Reset Blok
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                updateBlock(selectedBlockMeta.id, { hidden: true });
                                setSelectedBlockId('');
                                setStageQuickEditOpen(false);
                              }}
                              className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 text-[11px] cursor-pointer"
                            >
                              <EyeOff className="w-3 h-3" /> Sembunyikan
                            </button>
                          </div>
                        </>
                      );
                    })()
                  ) : (
                    <>
                      {/* SECTION / PAGE QUICK CUSTOMIZER */}
                      <div className="space-y-2">
                        <ColorField
                          label="Latar Halaman Ini"
                          value={
                            activeCustomPage
                              ? (activeCustomPage.bgColor || draft.palette.bg)
                              : (activeSectionOverride.bgColor || draft.palette.bg)
                          }
                          onChange={(c) =>
                            activeCustomPage
                              ? handleUpdateCustomPage(activeCustomPage.id, { bgColor: c })
                              : updateActiveSection({ bgColor: c })
                          }
                          onClear={() =>
                            activeCustomPage
                              ? handleUpdateCustomPage(activeCustomPage.id, { bgColor: undefined })
                              : updateActiveSection({ bgColor: undefined })
                          }
                        />
                        <ColorField
                          label="Warna Teks Halaman"
                          value={
                            activeCustomPage
                              ? (activeCustomPage.textColor || draft.palette.text)
                              : (activeSectionOverride.textColor || draft.palette.text)
                          }
                          onChange={(c) =>
                            activeCustomPage
                              ? handleUpdateCustomPage(activeCustomPage.id, { textColor: c })
                              : updateActiveSection({ textColor: c })
                          }
                          onClear={() =>
                            activeCustomPage
                              ? handleUpdateCustomPage(activeCustomPage.id, { textColor: undefined })
                              : updateActiveSection({ textColor: undefined })
                          }
                        />
                        <ColorField
                          label="Warna Aksen"
                          value={
                            activeCustomPage
                              ? (activeCustomPage.accentColor || draft.palette.accent)
                              : (activeSectionOverride.accentColor || draft.palette.accent)
                          }
                          onChange={(c) =>
                            activeCustomPage
                              ? handleUpdateCustomPage(activeCustomPage.id, { accentColor: c })
                              : updateActiveSection({ accentColor: c })
                          }
                          onClear={() =>
                            activeCustomPage
                              ? handleUpdateCustomPage(activeCustomPage.id, { accentColor: undefined })
                              : updateActiveSection({ accentColor: undefined })
                          }
                        />
                      </div>

                      <div className="p-2.5 rounded-xl bg-[#20242c] border border-[#303642] space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-medium text-[#d1d5db]">Foto Latar Halaman</span>
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => stageBgImageUploadRef.current?.click()}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#00c4cc] text-[#0b131e] font-semibold text-[10.5px] cursor-pointer"
                            >
                              <Upload className="w-3 h-3" /> Upload
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                activeCustomPage
                                  ? handleUpdateCustomPage(activeCustomPage.id, { bgImageUrl: undefined })
                                  : updateActiveSection({ bgImageUrl: undefined, hideBgImage: true })
                              }
                              className="p-1 rounded bg-[#2d3340] text-[#9ba1a6] hover:text-white cursor-pointer"
                              title="Hapus foto latar"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        </div>
                        <label className="flex items-center justify-between text-[10.5px] text-[#9ba1a6]">
                          <span>
                            Opasitas Latar (
                            {Math.round(
                              ((activeCustomPage
                                ? activeCustomPage.bgOpacity
                                : activeSectionOverride.bgOpacity) ?? 0.35) * 100
                            )}
                            %)
                          </span>
                          <input
                            type="range"
                            min={0}
                            max={100}
                            value={Math.round(
                              ((activeCustomPage
                                ? activeCustomPage.bgOpacity
                                : activeSectionOverride.bgOpacity) ?? 0.35) * 100
                            )}
                            onChange={(e) => {
                              const nextOp = Number(e.target.value) / 100;
                              if (activeCustomPage) {
                                handleUpdateCustomPage(activeCustomPage.id, { bgOpacity: nextOp });
                              } else {
                                updateActiveSection({ bgOpacity: nextOp });
                              }
                            }}
                            className="w-28 accent-[#00c4cc]"
                          />
                        </label>
                      </div>

                      {/* Global Whole-Theme Design Controls */}
                      {showSyncedLiveThemeInStage && (
                        <div className="space-y-2.5 pt-2 border-t border-[#2b303a]">
                          <div className="flex items-center justify-between">
                            <span className="text-[10.5px] font-semibold text-[#6df0f6] uppercase tracking-wider">
                              Gaya Seluruh Tema
                            </span>
                            {(liveOverrideCount > 0 || custom.globalFontFamily || custom.globalBgColor || custom.globalCardBg || custom.hideAllOrnaments) && (
                              <button
                                type="button"
                                onClick={handleResetAllLiveOverrides}
                                className="text-[10px] text-rose-300 hover:underline cursor-pointer"
                              >
                                Reset Semua
                              </button>
                            )}
                          </div>

                          <label className="space-y-1 block">
                            <span className="text-[10px] text-[#9ba1a6] block">Font Utama Seluruh Undangan</span>
                            <select
                              value={custom.globalFontFamily ?? ''}
                              onChange={(e) =>
                                updateCustom({ globalFontFamily: e.target.value || undefined })
                              }
                              className="w-full px-2.5 py-1.5 rounded-lg bg-[#101216] border border-[#353b46] text-[11px] text-white"
                            >
                              <option value="">Font Bawaan Tema</option>
                              {ALL_FONT_OPTIONS.map((f) => (
                                <option key={f.value} value={f.value}>
                                  {f.label}
                                </option>
                              ))}
                            </select>
                          </label>

                          <div className="grid grid-cols-2 gap-2">
                            <label className="space-y-0.5">
                              <span className="text-[10px] text-[#9ba1a6] block">Latar Utama</span>
                              <input
                                type="color"
                                value={custom.globalBgColor ?? draft.palette.bg}
                                onChange={(e) => {
                                  updateCustom({ globalBgColor: e.target.value });
                                  updatePalette({ bg: e.target.value });
                                }}
                                className="w-full h-8 rounded-lg bg-[#101216] border border-[#353b46] cursor-pointer p-0.5"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <span className="text-[10px] text-[#9ba1a6] block">Warna Aksen</span>
                              <input
                                type="color"
                                value={draft.palette.accent}
                                onChange={(e) => updatePalette({ accent: e.target.value })}
                                className="w-full h-8 rounded-lg bg-[#101216] border border-[#353b46] cursor-pointer p-0.5"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <span className="text-[10px] text-[#9ba1a6] block">Warna Judul</span>
                              <input
                                type="color"
                                value={custom.globalTextColor ?? draft.palette.text}
                                onChange={(e) => {
                                  updateCustom({ globalTextColor: e.target.value });
                                  updatePalette({ text: e.target.value });
                                }}
                                className="w-full h-8 rounded-lg bg-[#101216] border border-[#353b46] cursor-pointer p-0.5"
                              />
                            </label>
                            <label className="space-y-0.5">
                              <span className="text-[10px] text-[#9ba1a6] block">Warna Kartu</span>
                              <input
                                type="color"
                                value={custom.globalCardBg ?? draft.palette.surface}
                                onChange={(e) => updateCustom({ globalCardBg: e.target.value })}
                                className="w-full h-8 rounded-lg bg-[#101216] border border-[#353b46] cursor-pointer p-0.5"
                              />
                            </label>
                          </div>

                          <label className="space-y-0.5 block">
                            <span className="text-[10px] text-[#9ba1a6] flex justify-between">
                              <span>Lengkungan Sudut Kartu</span>
                              <span>{custom.globalBorderRadius ?? 24}px</span>
                            </span>
                            <input
                              type="range"
                              min={0}
                              max={44}
                              value={custom.globalBorderRadius ?? 24}
                              onChange={(e) =>
                                updateCustom({ globalBorderRadius: Number(e.target.value) })
                              }
                              className="w-full accent-[#00c4cc]"
                            />
                          </label>

                          <button
                            type="button"
                            onClick={() => updateCustom({ hideAllOrnaments: !custom.hideAllOrnaments })}
                            className={`w-full py-1.5 rounded-lg text-[11px] font-medium cursor-pointer border ${
                              custom.hideAllOrnaments
                                ? 'bg-rose-500/20 border-rose-500/40 text-rose-200'
                                : 'bg-[#20242c] border-[#303642] text-[#d1d5db] hover:text-white'
                            }`}
                          >
                            {custom.hideAllOrnaments ? 'Tampilkan Semua Ornamen' : 'Sembunyikan Semua Ornamen'}
                          </button>

                          {hiddenLiveNodeEntries.length > 0 && (
                            <div className="space-y-1 pt-1">
                              <span className="text-[10.5px] font-medium text-amber-300 block">
                                Elemen Tersembunyi ({hiddenLiveNodeEntries.length})
                              </span>
                              {hiddenLiveNodeEntries.map(([nodeId, ov]) => (
                                <div
                                  key={nodeId}
                                  className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-[#20242c] border border-[#303642]"
                                >
                                  <span className="text-[10.5px] text-[#d1d5db] truncate">
                                    {ov.label || nodeId}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateLiveNode(nodeId, { hidden: false })}
                                    className="text-[10px] text-[#00c4cc] hover:underline shrink-0 cursor-pointer"
                                  >
                                    Pulihkan
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Quick Block Picker */}
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-medium text-[#d1d5db]">
                            Pilih Blok di Halaman Ini
                          </span>
                          {!activeCustomPage && (
                            <button
                              type="button"
                              onClick={resetAllSectionBlocks}
                              className="text-[10px] text-[#00c4cc] hover:underline cursor-pointer"
                            >
                              Pulihkan Semua
                            </button>
                          )}
                        </div>
                        <div className="grid grid-cols-1 gap-1">
                          {activeSectionBlocks.map((b) => {
                            const isHidden = Boolean(activeBlockMap[b.id]?.hidden);
                            return (
                              <div
                                key={b.id}
                                className="flex items-center justify-between gap-1 px-2.5 py-1.5 rounded-lg bg-[#20242c] border border-[#303642]"
                              >
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (isHidden) updateBlock(b.id, { hidden: false });
                                    setSelectedBlockId(b.id);
                                  }}
                                  className={`text-left text-[11px] flex-1 truncate cursor-pointer ${
                                    isHidden ? 'text-[#727882] line-through' : 'text-white hover:text-[#00c4cc]'
                                  }`}
                                >
                                  {b.label}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => updateBlock(b.id, { hidden: !isHidden })}
                                  className="p-1 text-[#9ba1a6] hover:text-white cursor-pointer"
                                  title={isHidden ? 'Tampilkan kembali' : 'Sembunyikan'}
                                >
                                  {isHidden ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      )}

      {showCreateModal && (
        <CreateFromScratchModal
          currentTheme={draft}
          existingSlugs={existingInvitations.map((inv) => inv.slug)}
          onClose={() => setShowCreateModal(false)}
          onCreate={handleCreateFromScratch}
        />
      )}

      {/* Confirmation Modal for Approving / Publishing / Discarding Draft */}
      {approvalModalKind && (
        <div className="fixed inset-0 z-[100] bg-black/70 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[#181b20] border border-[#353b44] shadow-2xl p-5 space-y-4 text-white">
            {approvalModalKind === 'approve-publish' && (
              <>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/35 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-white">
                      Setujui &amp; Tayangkan ke Publik?
                    </h3>
                    <p className="text-xs text-[#b6bcc4] leading-relaxed">
                      {isEditingClientInvitation && invDraft ? (
                        <>
                          Perubahan draft untuk undangan{' '}
                          <strong className="text-white">
                            {invDraft.groom.nickname} &amp; {invDraft.bride.nickname} (/{invDraft.slug})
                          </strong>{' '}
                          akan langsung tampil di website publik. Tema katalog dan undangan klien lain tetap aman tidak berubah.
                        </>
                      ) : (
                        <>
                          Perubahan draft tema{' '}
                          <strong className="text-white">{draft.name}</strong> akan langsung tampil di katalog website publik.
                        </>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#2b3038]">
                  <button
                    type="button"
                    disabled={isPublishingApproval}
                    onClick={() => setApprovalModalKind(null)}
                    className="px-3.5 py-2 rounded-lg bg-[#252a32] hover:bg-[#313844] text-xs font-medium text-[#d4d9e0] cursor-pointer disabled:opacity-50"
                  >
                    Belum, Tetap Draft
                  </button>
                  <button
                    type="button"
                    disabled={isPublishingApproval}
                    onClick={handleConfirmApproveAndPublish}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-[#052e16] text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {isPublishingApproval ? 'Menayangkan...' : 'Ya, Setujui & Tayangkan'}
                  </button>
                </div>
              </>
            )}

            {approvalModalKind === 'discard-draft' && (
              <>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-red-500/15 border border-red-400/35 flex items-center justify-center shrink-0">
                    <RotateCcw className="w-5 h-5 text-red-400" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-white">
                      Batalkan Draft yang Belum Disetujui?
                    </h3>
                    <p className="text-xs text-[#b6bcc4] leading-relaxed">
                      Semua perubahan draft yang belum ditayangkan akan dihapus dan Studio akan kembali menampilkan versi publik saat ini.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#2b3038]">
                  <button
                    type="button"
                    disabled={isPublishingApproval}
                    onClick={() => setApprovalModalKind(null)}
                    className="px-3.5 py-2 rounded-lg bg-[#252a32] hover:bg-[#313844] text-xs font-medium text-[#d4d9e0] cursor-pointer disabled:opacity-50"
                  >
                    Kembali
                  </button>
                  <button
                    type="button"
                    disabled={isPublishingApproval}
                    onClick={handleConfirmDiscardDraft}
                    className="px-4 py-2 rounded-lg bg-red-500 hover:bg-red-400 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    {isPublishingApproval ? 'Membatalkan...' : 'Ya, Batalkan Draft'}
                  </button>
                </div>
              </>
            )}

            {approvalModalKind === 'publish-hero' && (
              <>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#00c4cc]/15 border border-[#00c4cc]/35 flex items-center justify-center shrink-0">
                    <Sparkles className="w-5 h-5 text-[#00c4cc]" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-base font-bold text-white">
                      Tampilkan di Hero Beranda Publik?
                    </h3>
                    <p className="text-xs text-[#b6bcc4] leading-relaxed">
                      Desain <strong className="text-white">{draft.name}</strong> akan disetujui dan langsung ditampilkan pada bagian utama halaman depan website publik.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#2b3038]">
                  <button
                    type="button"
                    disabled={isPublishingApproval}
                    onClick={() => setApprovalModalKind(null)}
                    className="px-3.5 py-2 rounded-lg bg-[#252a32] hover:bg-[#313844] text-xs font-medium text-[#d4d9e0] cursor-pointer disabled:opacity-50"
                  >
                    Batal
                  </button>
                  <button
                    type="button"
                    disabled={isPublishingApproval}
                    onClick={handleConfirmPublishToHero}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00c4cc] hover:bg-[#00d6df] text-[#0e1318] text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    <Check className="w-3.5 h-3.5" />
                    {isPublishingApproval ? 'Menayangkan...' : 'Ya, Tayangkan di Hero'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
