import React, { useEffect, useRef, useState } from 'react';
import {
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  FilePlus2,
  Gift,
  Heart,
  Image as ImageIcon,
  Infinity as InfinityIcon,
  Layers,
  MapPin,
  MessageSquare,
  Music,
  Palette,
  Play,
  Plus,
  QrCode,
  RefreshCw,
  Share2,
  SmilePlus,
  Trash2,
  Upload,
  UserCog,
  Video,
} from 'lucide-react';
import { uploadStudioImageWithFallback } from '../lib/cloudinary';
import {
  DEFAULT_WISH_STICKERS,
  resolveInvitationFeatures,
} from '../lib/invitationFeatures';
import {
  copyTextToClipboard,
  generateClientAccessKey,
} from '../lib/storage';
import type {
  AutoScrollSpeed,
  BankAccount,
  CanvasSectionId,
  CustomCanvasElement,
  CustomFeatureItem,
  CustomFeaturePage,
  FeatureCatalogOverride,
  Invitation,
  InvitationFeaturesConfig,
  InvitationFeatureWidgetKind,
  LoveStoryItem,
  MusicPresetId,
  ThemePalette,
  ThemeTemplate,
} from '../types';
import { CANVAS_SECTION_META } from './CanvasElementRenderer';
import { FEATURE_WIDGET_CATALOG } from './FeatureWidgetView';

interface CanvasFeaturesTabProps {
  invitations: Invitation[];
  draft: Invitation | null;
  theme: ThemeTemplate;
  activeSectionId?: CanvasSectionId;
  onSelectInvitation: (slug: string) => void;
  onChangeInvitation: (next: Invitation) => void;
  onChangeTheme: (updater: (prev: ThemeTemplate) => ThemeTemplate) => void;
  onPlaceFeatureWidget?: (kind: InvitationFeatureWidgetKind, sectionId: CanvasSectionId) => void;
  onCreateFeaturePage?: (kind: InvitationFeatureWidgetKind) => void;
  onSelectCustomPage?: (pageId: string) => void;
  onMoveCustomPage?: (pageId: string, dir: 'up' | 'down') => void;
  onDeleteCustomPage?: (pageId: string) => void;
  onSelectPlacedWidget?: (el: CustomCanvasElement) => void;
  onMovePlacedWidget?: (elementId: string, targetSection: CanvasSectionId) => void;
  onDeletePlacedWidget?: (elementId: string) => void;
  onApplyFeaturesToAllInvitations?: (features: InvitationFeaturesConfig) => void;
  onAddCustomFeatureToCanvas?: (feature: CustomFeatureItem) => void;
  onOpenPaletteTab?: () => void;
  onFocusFeature?: (kind: string, sectionId: CanvasSectionId, anchorId?: string) => void;
  onNotify: (msg: string) => void;
}

type FeatureKey =
  | 'maps'
  | 'countdown'
  | 'music'
  | 'share'
  | 'rsvp'
  | 'reply'
  | 'story'
  | 'envelope'
  | 'gift'
  | 'autoscroll'
  | 'revisions'
  | 'gallery'
  | 'clientAdmin'
  | 'qr'
  | 'livestream'
  | 'fontColor';

const FEATURE_TARGET_SECTION_MAP: Record<
  FeatureKey,
  { sectionId: CanvasSectionId; anchorId?: string }
> = {
  maps: { sectionId: 'events', anchorId: 'maps' },
  countdown: { sectionId: 'countdown', anchorId: 'countdown' },
  music: { sectionId: 'hero', anchorId: 'hero' },
  share: { sectionId: 'hero', anchorId: 'hero' },
  rsvp: { sectionId: 'rsvp', anchorId: 'rsvp' },
  reply: { sectionId: 'rsvp', anchorId: 'rsvp' },
  story: { sectionId: 'gallery', anchorId: 'story' },
  envelope: { sectionId: 'gift', anchorId: 'gift' },
  gift: { sectionId: 'gift', anchorId: 'gift' },
  autoscroll: { sectionId: 'hero', anchorId: 'hero' },
  revisions: { sectionId: 'hero', anchorId: 'hero' },
  gallery: { sectionId: 'gallery', anchorId: 'gallery' },
  clientAdmin: { sectionId: 'hero', anchorId: 'hero' },
  qr: { sectionId: 'events', anchorId: 'qr' },
  livestream: { sectionId: 'events', anchorId: 'livestream' },
  fontColor: { sectionId: 'hero', anchorId: 'hero' },
};

function readLocalImageFile(
  file: File,
  onDone: (dataUrl: string) => void,
  onErr: (msg: string) => void
) {
  void uploadStudioImageWithFallback(file, {
    maxDimension: 2048,
    allowSvgLocal: false,
    scope: 'studio',
  }).then((res) => {
    if (res.url) {
      onDone(res.url);
    } else {
      onErr(res.error || 'Gagal mengunggah gambar.');
    }
  });
}

const InputField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  type?: 'text' | 'url' | 'date' | 'time' | 'number';
  mono?: boolean;
}> = ({ label, value, onChange, placeholder, type = 'text', mono }) => (
  <div className="space-y-0.5">
    <label className="text-[10px] text-[#9ba1a6] block">{label}</label>
    <input
      type={type}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className={`w-full px-2 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-[11px] text-white placeholder:text-[#666d78] focus:outline-none focus:border-[#00c4cc] ${
        mono ? 'font-mono-data' : ''
      }`}
    />
  </div>
);

const TextAreaField: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  rows?: number;
}> = ({ label, value, onChange, placeholder, rows = 2 }) => (
  <div className="space-y-0.5">
    <label className="text-[10px] text-[#9ba1a6] block">{label}</label>
    <textarea
      rows={rows}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="w-full px-2 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-[11px] text-white placeholder:text-[#666d78] focus:outline-none focus:border-[#00c4cc] resize-none"
    />
  </div>
);

const ToggleRow: React.FC<{
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}> = ({ label, checked, onChange }) => (
  <label className="flex items-center justify-between gap-2 px-2 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] cursor-pointer">
    <span className="text-[10.5px] text-[#e5e7eb] leading-snug">{label}</span>
    <input
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      className="w-3.5 h-3.5 accent-[#00c4cc] shrink-0"
    />
  </label>
);

const ColorRow: React.FC<{
  label: string;
  value: string;
  onChange: (val: string) => void;
}> = ({ label, value, onChange }) => (
  <div className="flex items-center justify-between gap-2 px-2 py-1 rounded-lg bg-[#1c1d20] border border-[#353941]">
    <span className="text-[10px] text-[#aeb4bc] truncate">{label}</span>
    <div className="flex items-center gap-1.5 shrink-0">
      <input
        type="color"
        value={/^#[0-9a-fA-F]{6}$/.test(value) ? value : '#888888'}
        onChange={(e) => onChange(e.target.value)}
        className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="w-16 px-1.5 py-0.5 rounded bg-[#26282c] text-[10px] font-mono-data text-white border border-[#353941]"
      />
    </div>
  </div>
);

export const CanvasFeaturesTab: React.FC<CanvasFeaturesTabProps> = ({
  invitations,
  draft,
  theme,
  activeSectionId = 'events',
  onSelectInvitation,
  onChangeInvitation,
  onChangeTheme,
  onPlaceFeatureWidget,
  onCreateFeaturePage,
  onSelectCustomPage,
  onMoveCustomPage,
  onDeleteCustomPage,
  onSelectPlacedWidget,
  onMovePlacedWidget,
  onDeletePlacedWidget,
  onApplyFeaturesToAllInvitations,
  onAddCustomFeatureToCanvas,
  onOpenPaletteTab,
  onFocusFeature,
  onNotify,
}) => {
  const [openKey, setOpenKey] = useState<string>('maps');
  const [targetSection, setTargetSection] = useState<CanvasSectionId>(activeSectionId);
  const [showAddCustomForm, setShowAddCustomForm] = useState(false);
  const [showRestorePanel, setShowRestorePanel] = useState(false);
  const [newFeatTitle, setNewFeatTitle] = useState('');
  const [newFeatShort, setNewFeatShort] = useState('');
  const [newFeatDesc, setNewFeatDesc] = useState('');
  const [newFeatBtnLabel, setNewFeatBtnLabel] = useState('');
  const [newFeatBtnUrl, setNewFeatBtnUrl] = useState('');

  useEffect(() => {
    setTargetSection(activeSectionId);
  }, [activeSectionId]);
  const [newSticker, setNewSticker] = useState('');
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [copiedClientLink, setCopiedClientLink] = useState(false);
  const [copiedClientKey, setCopiedClientKey] = useState(false);
  const galleryInputRef = useRef<HTMLInputElement | null>(null);

  const placedWidgets = (theme.customDesign?.canvasElements ?? []).filter(
    (el) => el.type === 'feature'
  );
  const customPages: CustomFeaturePage[] = theme.customDesign?.customPages ?? [];
  const hiddenBuiltInFeatures: InvitationFeatureWidgetKind[] =
    theme.customDesign?.hiddenBuiltInFeatures ?? [];
  const featureOverrides = theme.customDesign?.featureCatalogOverrides ?? {};
  const customFeatures: CustomFeatureItem[] = theme.customDesign?.customFeatures ?? [];
  const sectionLabelMap = new Map(CANVAS_SECTION_META.map((s) => [s.id, s.shortLabel]));
  const featureLabelMap = new Map(
    FEATURE_WIDGET_CATALOG.map((w) => [
      w.kind,
      featureOverrides[w.kind]?.shortLabel?.trim() || w.shortLabel,
    ])
  );

  if (!draft) {
    return (
      <div className="p-4 rounded-xl bg-[#26282c] border border-dashed border-[#3a3f48] text-center space-y-2">
        <p className="text-xs text-[#aeb4bc]">
          Pilih atau buat undangan terlebih dahulu untuk mengatur semua 16 fitur undangan.
        </p>
      </div>
    );
  }

  const f = resolveInvitationFeatures(draft);

  const updateFeatures = (patch: Partial<InvitationFeaturesConfig>) => {
    onChangeInvitation({
      ...draft,
      features: {
        ...(draft.features ?? {}),
        ...patch,
      },
      updatedAt: new Date().toISOString(),
    });
  };

  const updatePalette = (patch: Partial<ThemePalette>) => {
    onChangeTheme((prev) => ({
      ...prev,
      palette: {
        ...prev.palette,
        ...patch,
      },
    }));
  };

  const updateStory = (idx: number, patch: Partial<LoveStoryItem>) => {
    onChangeInvitation({
      ...draft,
      loveStory: draft.loveStory.map((s, i) => (i === idx ? { ...s, ...patch } : s)),
      updatedAt: new Date().toISOString(),
    });
  };

  const updateBank = (idx: number, patch: Partial<BankAccount>) => {
    onChangeInvitation({
      ...draft,
      bankAccounts: draft.bankAccounts.map((b, i) => (i === idx ? { ...b, ...patch } : b)),
      updatedAt: new Date().toISOString(),
    });
  };

  const handleMultiGalleryUpload = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = Math.max(0, f.galleryLimit - draft.galleryPhotos.length);
    if (remaining === 0) {
      onNotify(`Batas galeri (${f.galleryLimit} foto) tercapai. Naikkan batas foto dulu.`);
      return;
    }
    const chosen = Array.from(files).slice(0, remaining);
    const collected: string[] = [];
    let finished = 0;

    chosen.forEach((file) => {
      readLocalImageFile(
        file,
        (dataUrl) => {
          collected.push(dataUrl);
          finished += 1;
          if (finished === chosen.length) {
            onChangeInvitation({
              ...draft,
              galleryPhotos: [...draft.galleryPhotos, ...collected],
              updatedAt: new Date().toISOString(),
            });
            onNotify(`${collected.length} foto HD ditambahkan ke galeri.`);
          }
        },
        (errMsg) => {
          finished += 1;
          onNotify(errMsg);
          if (finished === chosen.length && collected.length > 0) {
            onChangeInvitation({
              ...draft,
              galleryPhotos: [...draft.galleryPhotos, ...collected],
              updatedAt: new Date().toISOString(),
            });
          }
        }
      );
    });
  };

  const clientKey = draft.clientAccessKey || '';
  const clientDashboardPath = `/${encodeURIComponent(draft.slug)}/kelola?key=${encodeURIComponent(clientKey)}`;
  const clientDashboardUrl = `${window.location.origin}${clientDashboardPath}`;

  const DISABLE_FLAGS_BY_KIND: Record<InvitationFeatureWidgetKind, Partial<InvitationFeaturesConfig>> = {
    maps: { showMapsButton: false },
    countdown: { showCountdown: false, showSaveCalendar: false },
    music: { showMusic: false },
    share: { showShareButton: false },
    rsvp: { showRsvp: false },
    reply: { allowWishReply: false, allowWishStickers: false },
    story: { showLoveStory: false },
    envelope: { showDigitalEnvelope: false },
    gift: { showGiftRegistry: false },
    autoscroll: { enableAutoScroll: false },
    revisions: { unlimitedRevisions: false },
    gallery: { showGallery: false },
    clientAdmin: { enableClientDashboard: false },
    qr: { showQrCheckin: false },
    livestream: { showLiveStream: false, showPreweddingVideo: false },
    fontColor: {},
  };

  const handleHideBuiltInFeature = (key: FeatureKey, displayTitle: string) => {
    onChangeTheme((prev) => {
      const curr = prev.customDesign?.hiddenBuiltInFeatures ?? [];
      if (curr.includes(key)) return prev;
      return {
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          hiddenBuiltInFeatures: [...curr, key],
        },
      };
    });
    const disablePatch = DISABLE_FLAGS_BY_KIND[key];
    if (Object.keys(disablePatch).length > 0) {
      updateFeatures(disablePatch);
    }
    if (openKey === key) setOpenKey('');
    onNotify(`Fitur "${displayTitle}" dihapus dari daftar (bisa dipulihkan kapan saja).`);
  };

  const handleRestoreBuiltInFeature = (key: InvitationFeatureWidgetKind) => {
    onChangeTheme((prev) => ({
      ...prev,
      customDesign: {
        ...(prev.customDesign ?? {}),
        hiddenBuiltInFeatures: (prev.customDesign?.hiddenBuiltInFeatures ?? []).filter(
          (k) => k !== key
        ),
      },
    }));
    const meta = FEATURE_WIDGET_CATALOG.find((w) => w.kind === key);
    onNotify(`Fitur "${meta?.label ?? key}" dipulihkan kembali.`);
  };

  const handleRestoreAllBuiltInFeatures = () => {
    onChangeTheme((prev) => ({
      ...prev,
      customDesign: {
        ...(prev.customDesign ?? {}),
        hiddenBuiltInFeatures: [],
      },
    }));
    setShowRestorePanel(false);
    onNotify('Semua fitur bawaan dipulihkan.');
  };

  const handleUpdateFeatureOverride = (
    key: FeatureKey,
    patch: Partial<FeatureCatalogOverride>
  ) => {
    onChangeTheme((prev) => {
      const curr = prev.customDesign?.featureCatalogOverrides ?? {};
      return {
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          featureCatalogOverrides: {
            ...curr,
            [key]: {
              ...(curr[key] ?? {}),
              ...patch,
            },
          },
        },
      };
    });
  };

  const handleResetFeatureOverride = (key: FeatureKey) => {
    onChangeTheme((prev) => {
      const next = { ...(prev.customDesign?.featureCatalogOverrides ?? {}) };
      delete next[key];
      return {
        ...prev,
        customDesign: {
          ...(prev.customDesign ?? {}),
          featureCatalogOverrides: next,
        },
      };
    });
    onNotify('Nama & label fitur dikembalikan ke bawaan.');
  };

  const handleAddCustomFeature = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanTitle = newFeatTitle.trim();
    if (!cleanTitle) {
      onNotify('Isi nama fitur baru terlebih dahulu.');
      return;
    }
    const item: CustomFeatureItem = {
      id: `cfeat-${Date.now()}`,
      title: cleanTitle,
      shortLabel: newFeatShort.trim() || cleanTitle.slice(0, 14),
      description: newFeatDesc.trim() || undefined,
      buttonLabel: newFeatBtnLabel.trim() || undefined,
      buttonUrl: newFeatBtnUrl.trim() || undefined,
      enabled: true,
    };
    onChangeTheme((prev) => ({
      ...prev,
      customDesign: {
        ...(prev.customDesign ?? {}),
        customFeatures: [...(prev.customDesign?.customFeatures ?? []), item],
      },
    }));
    setNewFeatTitle('');
    setNewFeatShort('');
    setNewFeatDesc('');
    setNewFeatBtnLabel('');
    setNewFeatBtnUrl('');
    setShowAddCustomForm(false);
    setOpenKey(item.id);
    onNotify(`Fitur baru "${item.title}" ditambahkan!`);
  };

  const handleUpdateCustomFeature = (id: string, patch: Partial<CustomFeatureItem>) => {
    onChangeTheme((prev) => ({
      ...prev,
      customDesign: {
        ...(prev.customDesign ?? {}),
        customFeatures: (prev.customDesign?.customFeatures ?? []).map((cf) =>
          cf.id === id ? { ...cf, ...patch } : cf
        ),
      },
    }));
  };

  const handleDeleteCustomFeature = (id: string, title: string) => {
    onChangeTheme((prev) => ({
      ...prev,
      customDesign: {
        ...(prev.customDesign ?? {}),
        customFeatures: (prev.customDesign?.customFeatures ?? []).filter((cf) => cf.id !== id),
      },
    }));
    if (openKey === id) setOpenKey('');
    onNotify(`Fitur kustom "${title}" dihapus.`);
  };

  const jumpToFeatureView = (key: FeatureKey) => {
    const target = FEATURE_TARGET_SECTION_MAP[key];
    onFocusFeature?.(key, target.sectionId, target.anchorId);
  };

  const renderCard = (
    key: FeatureKey,
    number: number,
    defaultTitle: string,
    enabled: boolean,
    Icon: React.ComponentType<{ className?: string }>,
    children: React.ReactNode
  ) => {
    if (hiddenBuiltInFeatures.includes(key)) return null;
    const override = featureOverrides[key];
    const catalogMeta = FEATURE_WIDGET_CATALOG.find((w) => w.kind === key);
    const title = override?.title?.trim() || defaultTitle;
    const isOpen = openKey === key;
    return (
      <div
        key={key}
        className={`rounded-xl border transition-colors ${
          isOpen
            ? 'bg-[#26282c] border-[#00c4cc]/60'
            : 'bg-[#23252a] border-[#353941] hover:border-[#4b515c]'
        }`}
      >
        <div className="w-full px-2.5 py-2 flex items-center justify-between gap-1.5">
          <button
            type="button"
            onClick={() => {
              const nextOpen = !isOpen;
              setOpenKey(nextOpen ? key : '');
              if (nextOpen) {
                jumpToFeatureView(key);
              }
            }}
            className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer"
          >
            <span
              className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                enabled ? 'bg-[#00c4cc]/15 text-[#00c4cc]' : 'bg-[#1a1c20] text-[#6f7680]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-white truncate">
                {number}. {title}
              </p>
              <p className="text-[9.5px] text-[#8f96a0] truncate">
                {override?.description?.trim() || (enabled ? 'Aktif' : 'Nonaktif')}
              </p>
            </div>
          </button>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setOpenKey(key);
                jumpToFeatureView(key);
              }}
              className="p-1 rounded hover:bg-[#00c4cc]/20 text-[#9ba1a6] hover:text-[#6df0f6] cursor-pointer"
              title={`Lihat tampilan "${title}" di undangan`}
              aria-label={`Lihat tampilan ${title}`}
            >
              <Eye className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleHideBuiltInFeature(key, title);
              }}
              className="p-1 rounded hover:bg-rose-500/20 text-[#7d8592] hover:text-rose-300 cursor-pointer"
              title={`Hapus fitur bawaan "${title}"`}
              aria-label={`Hapus fitur ${title}`}
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => {
                const nextOpen = !isOpen;
                setOpenKey(nextOpen ? key : '');
                if (nextOpen) {
                  jumpToFeatureView(key);
                }
              }}
              className="p-0.5 cursor-pointer"
              aria-label={isOpen ? `Tutup ${title}` : `Buka ${title}`}
            >
              {isOpen ? (
                <ChevronUp className="w-3.5 h-3.5 text-[#00c4cc]" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-[#8f96a0]" />
              )}
            </button>
          </div>
        </div>
        {isOpen && (
          <div className="px-2.5 pb-2.5 pt-1 border-t border-[#32363f] space-y-2">
            {/* Ubah Nama / Label / Deskripsi Fitur (bebas ganti!) */}
            <div className="p-2 rounded-lg bg-[#1b1d22] border border-[#30343e] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[9.5px] font-bold uppercase tracking-wider text-[#6df0f6]">
                  Ubah Identitas Fitur
                </span>
                {(override?.title || override?.shortLabel || override?.description) && (
                  <button
                    type="button"
                    onClick={() => handleResetFeatureOverride(key)}
                    className="text-[9.5px] text-[#aeb4bc] hover:text-white cursor-pointer"
                  >
                    Reset Nama
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <InputField
                  label="Nama Fitur"
                  value={override?.title ?? ''}
                  onChange={(v) => handleUpdateFeatureOverride(key, { title: v || undefined })}
                  placeholder={defaultTitle}
                />
                <InputField
                  label="Label Pendek"
                  value={override?.shortLabel ?? ''}
                  onChange={(v) =>
                    handleUpdateFeatureOverride(key, { shortLabel: v || undefined })
                  }
                  placeholder={catalogMeta?.shortLabel ?? defaultTitle}
                />
              </div>
              <InputField
                label="Catatan / Deskripsi Singkat"
                value={override?.description ?? ''}
                onChange={(v) =>
                  handleUpdateFeatureOverride(key, { description: v || undefined })
                }
                placeholder="Opsional..."
              />
            </div>

            {children}

            {(onCreateFeaturePage || onPlaceFeatureWidget) && (
              <div className="pt-2 mt-1 border-t border-[#32363f] space-y-1.5">
                {onCreateFeaturePage && (
                  <button
                    type="button"
                    onClick={() => onCreateFeaturePage(key)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-[#00c4cc] text-[#0e1318] text-[10.5px] font-bold cursor-pointer hover:opacity-90 transition-opacity"
                  >
                    <FilePlus2 className="w-3.5 h-3.5" />
                    Buat Halaman Khusus Fitur Ini
                  </button>
                )}
                {onPlaceFeatureWidget && (
                  <>
                    <p className="text-[9.5px] font-semibold uppercase tracking-wider text-[#9ba1a6] flex items-center gap-1 pt-0.5">
                      <Layers className="w-3 h-3" />
                      Atau Tempel sebagai Widget
                    </p>
                    <div className="flex items-center gap-1.5">
                      <select
                        value={targetSection}
                        onChange={(e) => setTargetSection(e.target.value as CanvasSectionId)}
                        className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#1c1d20] border border-[#353941] text-[10.5px] text-white"
                      >
                        {CANVAS_SECTION_META.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            Halaman: {sec.shortLabel}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => onPlaceFeatureWidget(key, targetSection)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#2f343e] border border-[#444b59] text-white text-[10px] font-semibold whitespace-nowrap cursor-pointer hover:border-[#00c4cc]"
                      >
                        <Plus className="w-3 h-3" /> Taruh
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => handleHideBuiltInFeature(key, title)}
              className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-2.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-200 text-[10.5px] font-semibold cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              Hapus Fitur Bawaan Ini dari Daftar
            </button>
          </div>
        )}
      </div>
    );
  };

  const builtInStatusList: Array<[FeatureKey, boolean]> = [
    ['maps', f.showMapsButton],
    ['countdown', f.showCountdown || f.showSaveCalendar],
    ['music', f.showMusic],
    ['share', f.showShareButton],
    ['rsvp', f.showRsvp],
    ['reply', f.allowWishReply || f.allowWishStickers],
    ['story', f.showLoveStory],
    ['envelope', f.showDigitalEnvelope],
    ['gift', f.showGiftRegistry],
    ['autoscroll', f.enableAutoScroll],
    ['revisions', f.unlimitedRevisions],
    ['gallery', f.showGallery],
    ['clientAdmin', f.enableClientDashboard],
    ['qr', f.showQrCheckin],
    ['livestream', f.showLiveStream || f.showPreweddingVideo],
    ['fontColor', true],
  ];
  const visibleBuiltIn = builtInStatusList.filter(
    ([k]) => !hiddenBuiltInFeatures.includes(k)
  );
  const totalFeaturesCount = visibleBuiltIn.length + customFeatures.length;
  const activeCount =
    visibleBuiltIn.filter(([, on]) => on).length +
    customFeatures.filter((cf) => cf.enabled).length;

  return (
    <div className="space-y-3">
      <div>
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#00c4cc]">
            Fitur Undangan ({totalFeaturesCount})
          </h3>
          <span className="text-[10px] font-mono-data px-1.5 py-0.5 rounded bg-[#00c4cc]/15 text-[#00c4cc]">
            {activeCount}/{totalFeaturesCount} aktif
          </span>
        </div>
        <p className="text-[10px] text-[#8f96a0] mt-0.5 leading-snug">
          Bebas ubah nama/isi, hapus fitur bawaan yang tidak dipakai, atau tambah fitur kustom baru.
        </p>

        {/* Action Buttons: + Tambah Fitur Baru & Pulihkan Bawaan */}
        <div className="flex flex-wrap gap-1.5 mt-2">
          <button
            type="button"
            onClick={() => setShowAddCustomForm((v) => !v)}
            className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#00c4cc] hover:bg-[#00d4dd] text-[#0e1318] text-[10.5px] font-bold cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" /> Tambah Fitur Baru
          </button>
          {hiddenBuiltInFeatures.length > 0 && (
            <button
              type="button"
              onClick={() => setShowRestorePanel((v) => !v)}
              className="inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg bg-[#2a2f3a] hover:bg-[#363c4a] border border-[#444b59] text-[#e5e7eb] text-[10px] font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3 h-3 text-[#6df0f6]" />
              Pulihkan ({hiddenBuiltInFeatures.length})
            </button>
          )}
        </div>

        {/* Inline Add Custom Feature Form */}
        {showAddCustomForm && (
          <form
            onSubmit={handleAddCustomFeature}
            className="mt-2 p-2.5 rounded-xl bg-[#181c22] border border-[#00c4cc]/50 space-y-2"
          >
            <p className="text-[10.5px] font-bold text-[#6df0f6]">Buat Fitur Kustom Baru</p>
            <InputField
              label="Nama Fitur *"
              value={newFeatTitle}
              onChange={setNewFeatTitle}
              placeholder="Mis. Dresscode / Protokol Tamu / Parkir VIP"
            />
            <InputField
              label="Label Pendek (Opsional)"
              value={newFeatShort}
              onChange={setNewFeatShort}
              placeholder="Mis. Dresscode"
            />
            <TextAreaField
              label="Deskripsi / Isi (Opsional)"
              value={newFeatDesc}
              onChange={setNewFeatDesc}
              placeholder="Catatan atau panduan untuk tamu..."
              rows={2}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <InputField
                label="Label Tombol"
                value={newFeatBtnLabel}
                onChange={setNewFeatBtnLabel}
                placeholder="Lihat Detail"
              />
              <InputField
                label="Link Tombol"
                value={newFeatBtnUrl}
                onChange={setNewFeatBtnUrl}
                placeholder="https://..."
                type="url"
              />
            </div>
            <div className="flex gap-1.5 pt-0.5">
              <button
                type="submit"
                className="flex-1 py-1.5 rounded-lg bg-[#00c4cc] text-[#0e1318] text-[10.5px] font-bold cursor-pointer"
              >
                Simpan Fitur
              </button>
              <button
                type="button"
                onClick={() => setShowAddCustomForm(false)}
                className="px-3 py-1.5 rounded-lg bg-[#2a2f3a] text-[#d1d5db] text-[10.5px] cursor-pointer"
              >
                Batal
              </button>
            </div>
          </form>
        )}

        {/* Restore Deleted Built-in Features */}
        {showRestorePanel && hiddenBuiltInFeatures.length > 0 && (
          <div className="mt-2 p-2.5 rounded-xl bg-[#181c22] border border-[#3a404d] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-bold text-[#e5e7eb]">
                Fitur Bawaan Terhapus ({hiddenBuiltInFeatures.length})
              </span>
              <button
                type="button"
                onClick={handleRestoreAllBuiltInFeatures}
                className="text-[9.5px] font-semibold text-[#6df0f6] hover:underline cursor-pointer"
              >
                Pulihkan Semua
              </button>
            </div>
            <div className="flex flex-wrap gap-1">
              {hiddenBuiltInFeatures.map((kind) => {
                const meta = FEATURE_WIDGET_CATALOG.find((w) => w.kind === kind);
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => handleRestoreBuiltInFeature(kind)}
                    className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#262a33] hover:bg-[#1d3b3e] border border-[#3c4352] text-[10px] text-white cursor-pointer"
                  >
                    <Plus className="w-2.5 h-2.5 text-[#00c4cc]" />
                    {meta?.shortLabel ?? kind}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Active Invitation Selector */}
      <div className="space-y-1.5">
        <div className="space-y-1">
          <label className="text-[10px] text-[#aeb4bc]">Undangan Aktif</label>
          <select
            value={draft.slug}
            onChange={(e) => onSelectInvitation(e.target.value)}
            className="w-full px-2.5 py-1.5 rounded-lg bg-[#26282c] border border-[#353941] text-[11px] text-white focus:outline-none focus:border-[#00c4cc]"
          >
            {invitations.map((inv) => (
              <option key={inv.id} value={inv.slug}>
                /{inv.slug} — {inv.groom.nickname} &amp; {inv.bride.nickname}
              </option>
            ))}
          </select>
        </div>

        {onApplyFeaturesToAllInvitations && invitations.length > 0 && (
          <button
            type="button"
            onClick={() => onApplyFeaturesToAllInvitations(draft.features ?? {})}
            className="w-full py-1.5 px-2.5 rounded-lg bg-[#00c4cc]/15 border border-[#00c4cc]/40 text-[#00c4cc] text-[10.5px] font-semibold cursor-pointer hover:bg-[#00c4cc]/25 transition-colors"
          >
            Terapkan Fitur ke Semua Undangan ({invitations.length})
          </button>
        )}

        {onCreateFeaturePage && customPages.length > 0 && (
          <div className="p-2 rounded-xl bg-[#181a1f] border border-[#00c4cc]/35 space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold text-[#00c4cc]">
                Halaman Khusus Fitur
              </span>
              <span className="text-[9.5px] font-mono-data text-[#e5e7eb]">
                {customPages.length} hal
              </span>
            </div>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {customPages.map((cp, idx) => (
                <div
                  key={cp.id}
                  className="flex items-center justify-between gap-1 px-2 py-1 rounded-lg bg-[#26282c] border border-[#353941]"
                >
                  <button
                    type="button"
                    onClick={() => onSelectCustomPage?.(cp.id)}
                    className="flex-1 min-w-0 text-left cursor-pointer"
                    title="Buka & edit halaman ini"
                  >
                    <p className={`text-[10px] font-semibold text-white truncate ${cp.hidden ? 'line-through opacity-50' : ''}`}>
                      {cp.heading}
                    </p>
                    <p className="text-[9px] text-[#00c4cc] truncate">
                      Fitur: {featureLabelMap.get(cp.featureKind) ?? cp.featureKind}
                    </p>
                  </button>
                  <div className="flex items-center gap-0.5 shrink-0">
                    {onMoveCustomPage && (
                      <>
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => onMoveCustomPage(cp.id, 'up')}
                          className="p-0.5 text-[#aeb4bc] hover:text-white disabled:opacity-25 cursor-pointer"
                          title="Geser naik"
                        >
                          <ChevronUp className="w-3 h-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === customPages.length - 1}
                          onClick={() => onMoveCustomPage(cp.id, 'down')}
                          className="p-0.5 text-[#aeb4bc] hover:text-white disabled:opacity-25 cursor-pointer"
                          title="Geser turun"
                        >
                          <ChevronDown className="w-3 h-3" />
                        </button>
                      </>
                    )}
                    {onDeleteCustomPage && (
                      <button
                        type="button"
                        onClick={() => onDeleteCustomPage(cp.id)}
                        className="p-0.5 text-rose-300 hover:text-rose-200 cursor-pointer"
                        title="Hapus halaman"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {onPlaceFeatureWidget && (
          <div className="p-2 rounded-xl bg-[#181a1f] border border-[#30343c] space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] font-semibold text-[#e5e7eb]">
                Target Halaman Cepat
              </span>
              <span className="text-[9.5px] font-mono-data text-[#00c4cc]">
                {placedWidgets.length} widget terpasang
              </span>
            </div>
            <select
              value={targetSection}
              onChange={(e) => setTargetSection(e.target.value as CanvasSectionId)}
              className="w-full px-2 py-1 rounded-lg bg-[#26282c] border border-[#353941] text-[10.5px] text-white"
            >
              {CANVAS_SECTION_META.map((sec) => (
                <option key={sec.id} value={sec.id}>
                  {sec.label}
                </option>
              ))}
            </select>
            {placedWidgets.length > 0 && (
              <div className="space-y-1 pt-1 max-h-36 overflow-y-auto">
                {placedWidgets.map((w) => (
                  <div
                    key={w.id}
                    className="flex items-center justify-between gap-1.5 px-2 py-1 rounded-lg bg-[#26282c] border border-[#353941]"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectPlacedWidget?.(w)}
                      className="flex-1 min-w-0 text-left cursor-pointer"
                      title="Lihat & edit di kanvas"
                    >
                      <p className="text-[10px] font-semibold text-white truncate">
                        {featureLabelMap.get(w.featureKind ?? 'maps') ?? w.featureKind}
                      </p>
                      <p className="text-[9px] text-[#00c4cc] truncate">
                        Di: {sectionLabelMap.get(w.sectionId as CanvasSectionId) ?? w.sectionId}
                      </p>
                    </button>
                    {onMovePlacedWidget && (
                      <select
                        value={w.sectionId}
                        onChange={(e) =>
                          onMovePlacedWidget(w.id, e.target.value as CanvasSectionId)
                        }
                        className="w-16 px-1 py-0.5 rounded bg-[#1c1d20] border border-[#353941] text-[9px] text-[#e5e7eb]"
                        aria-label="Pindah halaman"
                      >
                        {CANVAS_SECTION_META.map((sec) => (
                          <option key={sec.id} value={sec.id}>
                            {sec.shortLabel}
                          </option>
                        ))}
                      </select>
                    )}
                    {onDeletePlacedWidget && (
                      <button
                        type="button"
                        onClick={() => onDeletePlacedWidget(w.id)}
                        className="p-1 text-rose-300 hover:text-rose-200 cursor-pointer shrink-0"
                        title="Hapus widget"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        {/* 1. Navigasi Maps */}
        {renderCard(
          'maps',
          1,
          'Navigasi Maps',
          f.showMapsButton,
          MapPin,
          <>
            <ToggleRow
              label="Tampilkan tombol Google Maps"
              checked={f.showMapsButton}
              onChange={(checked) => updateFeatures({ showMapsButton: checked })}
            />
            <InputField
              label="Teks Tombol Maps"
              value={f.mapsButtonLabel}
              onChange={(v) => updateFeatures({ mapsButtonLabel: v })}
              placeholder="Buka Google Maps"
            />
            <InputField
              label="Link Maps Akad"
              type="url"
              value={draft.akad.mapsUrl}
              onChange={(v) =>
                onChangeInvitation({
                  ...draft,
                  akad: { ...draft.akad, mapsUrl: v },
                  updatedAt: new Date().toISOString(),
                })
              }
              placeholder="https://maps.google.com/..."
            />
            <InputField
              label="Link Maps Resepsi"
              type="url"
              value={draft.resepsi.mapsUrl}
              onChange={(v) =>
                onChangeInvitation({
                  ...draft,
                  resepsi: { ...draft.resepsi, mapsUrl: v },
                  updatedAt: new Date().toISOString(),
                })
              }
              placeholder="https://maps.google.com/..."
            />
          </>
        )}

        {/* 2. Countdown & Save to Calendar */}
        {renderCard(
          'countdown',
          2,
          'Countdown & Save to Calendar',
          f.showCountdown || f.showSaveCalendar,
          CalendarPlus,
          <>
            <ToggleRow
              label="Tampilkan Hitung Mundur"
              checked={f.showCountdown}
              onChange={(checked) => updateFeatures({ showCountdown: checked })}
            />
            <ToggleRow
              label="Tampilkan Tombol Save to Calendar"
              checked={f.showSaveCalendar}
              onChange={(checked) => updateFeatures({ showSaveCalendar: checked })}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <InputField
                label="Tanggal Acara"
                type="date"
                value={draft.akad.date}
                onChange={(v) =>
                  onChangeInvitation({
                    ...draft,
                    akad: { ...draft.akad, date: v },
                    updatedAt: new Date().toISOString(),
                  })
                }
              />
              <InputField
                label="Jam Mulai"
                type="time"
                value={draft.akad.startTime}
                onChange={(v) =>
                  onChangeInvitation({
                    ...draft,
                    akad: { ...draft.akad, startTime: v },
                    updatedAt: new Date().toISOString(),
                  })
                }
              />
            </div>
            <InputField
              label="Teks Tombol Google Calendar"
              value={f.calendarButtonLabel}
              onChange={(v) => updateFeatures({ calendarButtonLabel: v })}
            />
            <InputField
              label="Teks Tombol File .ics"
              value={f.icsButtonLabel}
              onChange={(v) => updateFeatures({ icsButtonLabel: v })}
            />
          </>
        )}

        {/* 3. Musik Latar Custom */}
        {renderCard(
          'music',
          3,
          'Musik Latar Custom',
          f.showMusic,
          Music,
          <>
            <ToggleRow
              label="Aktifkan Pemutar Musik Latar"
              checked={f.showMusic}
              onChange={(checked) => updateFeatures({ showMusic: checked })}
            />
            <div className="space-y-0.5">
              <label className="text-[10px] text-[#9ba1a6] block">Preset Musik Bawaan</label>
              <select
                value={draft.music.preset}
                onChange={(e) =>
                  onChangeInvitation({
                    ...draft,
                    music: { ...draft.music, preset: e.target.value as MusicPresetId },
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full px-2 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-[11px] text-white"
              >
                <option value="romantic-piano">Piano Romantis</option>
                <option value="acoustic-harp">Harpa Akustik</option>
                <option value="classic-waltz">Waltz Klasik</option>
              </select>
            </div>
            <InputField
              label="Judul Lagu"
              value={draft.music.title}
              onChange={(v) =>
                onChangeInvitation({
                  ...draft,
                  music: { ...draft.music, title: v },
                  updatedAt: new Date().toISOString(),
                })
              }
              placeholder="Contoh: A Thousand Years (Instrumental)"
            />
            <InputField
              label="URL Audio Custom (MP3 / OGG / WAV)"
              type="url"
              value={draft.music.customUrl ?? ''}
              onChange={(v) =>
                onChangeInvitation({
                  ...draft,
                  music: { ...draft.music, customUrl: v },
                  updatedAt: new Date().toISOString(),
                })
              }
              placeholder="https://example.com/lagu.mp3"
            />
            <InputField
              label="Label Tombol Musik"
              value={f.musicLabel}
              onChange={(v) => updateFeatures({ musicLabel: v })}
            />
          </>
        )}

        {/* 4. Tombol Share Cepat */}
        {renderCard(
          'share',
          4,
          'Tombol Share Cepat',
          f.showShareButton,
          Share2,
          <>
            <ToggleRow
              label="Tampilkan Tombol Share Cepat"
              checked={f.showShareButton}
              onChange={(checked) => updateFeatures({ showShareButton: checked })}
            />
            <InputField
              label="Label Tombol Share"
              value={f.shareButtonLabel}
              onChange={(v) => updateFeatures({ shareButtonLabel: v })}
            />
            <TextAreaField
              label="Template Pesan Share ({groom}, {bride}, {url})"
              rows={3}
              value={f.shareMessageTemplate}
              onChange={(v) => updateFeatures({ shareMessageTemplate: v })}
            />
          </>
        )}

        {/* 5. RSVP & Buku Ucapan (Real-time) */}
        {renderCard(
          'rsvp',
          5,
          'RSVP & Buku Ucapan (Real-time)',
          f.showRsvp,
          MessageSquare,
          <>
            <ToggleRow
              label="Tampilkan Form RSVP & Buku Ucapan"
              checked={f.showRsvp}
              onChange={(checked) => updateFeatures({ showRsvp: checked })}
            />
            <InputField
              label="Subjudul / Eyebrow"
              value={f.rsvpSubtitle}
              onChange={(v) => updateFeatures({ rsvpSubtitle: v })}
            />
            <InputField
              label="Judul Bagian RSVP"
              value={f.rsvpHeading}
              onChange={(v) => updateFeatures({ rsvpHeading: v })}
            />
            <InputField
              label="Teks Tombol Kirim"
              value={f.rsvpButtonLabel}
              onChange={(v) => updateFeatures({ rsvpButtonLabel: v })}
            />
          </>
        )}

        {/* 6. Balas Ucapan & Stiker Ucapan */}
        {renderCard(
          'reply',
          6,
          'Balas Ucapan & Stiker Ucapan',
          f.allowWishReply || f.allowWishStickers,
          SmilePlus,
          <>
            <ToggleRow
              label="Izinkan Balas Ucapan"
              checked={f.allowWishReply}
              onChange={(checked) => updateFeatures({ allowWishReply: checked })}
            />
            <InputField
              label="Label Tombol Balas"
              value={f.replyButtonLabel}
              onChange={(v) => updateFeatures({ replyButtonLabel: v })}
            />
            <ToggleRow
              label="Aktifkan Stiker Ucapan"
              checked={f.allowWishStickers}
              onChange={(checked) => updateFeatures({ allowWishStickers: checked })}
            />
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[10px] text-[#9ba1a6]">Daftar Stiker ({f.wishStickers.length})</label>
                <button
                  type="button"
                  onClick={() => updateFeatures({ wishStickers: [...DEFAULT_WISH_STICKERS] })}
                  className="text-[9.5px] text-[#00c4cc] hover:underline cursor-pointer"
                >
                  Reset default
                </button>
              </div>
              <div className="flex flex-wrap gap-1">
                {f.wishStickers.map((stk, i) => (
                  <span
                    key={`${stk}-${i}`}
                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#1c1d20] border border-[#353941] text-sm"
                  >
                    <span>{stk}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateFeatures({
                          wishStickers: f.wishStickers.filter((_, idx) => idx !== i),
                        })
                      }
                      className="text-[10px] text-rose-300 hover:text-rose-200 cursor-pointer"
                      aria-label="Hapus stiker"
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
              <div className="flex gap-1.5 pt-0.5">
                <input
                  type="text"
                  value={newSticker}
                  onChange={(e) => setNewSticker(e.target.value)}
                  placeholder="Tambah emoji/stiker..."
                  className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#1c1d20] border border-[#353941] text-[11px] text-white"
                />
                <button
                  type="button"
                  onClick={() => {
                    const trimmed = newSticker.trim();
                    if (!trimmed) return;
                    updateFeatures({ wishStickers: [...f.wishStickers, trimmed] });
                    setNewSticker('');
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[#00c4cc] text-[#0e1318] text-[10px] font-bold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </>
        )}

        {/* 7. Love Story */}
        {renderCard(
          'story',
          7,
          'Love Story (Perjalanan Cinta)',
          f.showLoveStory,
          Heart,
          <>
            <ToggleRow
              label="Tampilkan Timeline Love Story"
              checked={f.showLoveStory}
              onChange={(checked) => updateFeatures({ showLoveStory: checked })}
            />
            <InputField
              label="Judul Bagian Love Story & Galeri"
              value={f.loveStoryHeading}
              onChange={(v) => updateFeatures({ loveStoryHeading: v })}
            />
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-[#00c4cc]">
                  Cerita ({draft.loveStory.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeInvitation({
                      ...draft,
                      loveStory: [
                        ...draft.loveStory,
                        { id: `story-${Date.now()}`, year: '2026', title: 'Babak Baru', story: '' },
                      ],
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#00c4cc]/15 text-[#00c4cc] text-[9.5px] font-semibold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Tambah
                </button>
              </div>
              {draft.loveStory.map((story, idx) => (
                <div key={story.id} className="space-y-1 p-2 rounded-lg bg-[#1c1d20] border border-[#353941]">
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={story.year}
                      onChange={(e) => updateStory(idx, { year: e.target.value })}
                      className="w-12 px-1.5 py-1 rounded bg-[#26282c] text-[10px] font-mono-data text-[#00c4cc]"
                    />
                    <input
                      type="text"
                      value={story.title}
                      onChange={(e) => updateStory(idx, { title: e.target.value })}
                      className="flex-1 min-w-0 px-1.5 py-1 rounded bg-[#26282c] text-[10.5px] text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChangeInvitation({
                          ...draft,
                          loveStory: draft.loveStory.filter((_, i) => i !== idx),
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className="p-1 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={story.story}
                    onChange={(e) => updateStory(idx, { story: e.target.value })}
                    placeholder="Isi cerita..."
                    className="w-full px-1.5 py-1 rounded bg-[#26282c] text-[10.5px] text-white resize-none"
                  />
                </div>
              ))}
            </div>
          </>
        )}

        {/* 8. Amplop Digital */}
        {renderCard(
          'envelope',
          8,
          'Amplop Digital (Cashless)',
          f.showDigitalEnvelope,
          CreditCard,
          <>
            <ToggleRow
              label="Tampilkan Rekening Digital"
              checked={f.showDigitalEnvelope}
              onChange={(checked) => updateFeatures({ showDigitalEnvelope: checked })}
            />
            <InputField
              label="Judul Bagian Amplop Digital"
              value={f.envelopeHeading}
              onChange={(v) => updateFeatures({ envelopeHeading: v })}
            />
            <InputField
              label="Teks Tombol Copy Rekening"
              value={f.envelopeCopyLabel}
              onChange={(v) => updateFeatures({ envelopeCopyLabel: v })}
            />
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-semibold text-[#00c4cc]">
                  Rekening ({draft.bankAccounts.length})
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onChangeInvitation({
                      ...draft,
                      bankAccounts: [
                        ...draft.bankAccounts,
                        { id: `bank-${Date.now()}`, bankName: 'BCA', accountNumber: '', accountHolder: '' },
                      ],
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#00c4cc]/15 text-[#00c4cc] text-[9.5px] font-semibold cursor-pointer"
                >
                  <Plus className="w-3 h-3" /> Tambah
                </button>
              </div>
              {draft.bankAccounts.map((b, idx) => (
                <div key={b.id} className="space-y-1 p-2 rounded-lg bg-[#1c1d20] border border-[#353941]">
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      value={b.bankName}
                      onChange={(e) => updateBank(idx, { bankName: e.target.value })}
                      placeholder="Bank"
                      className="w-20 px-1.5 py-1 rounded bg-[#26282c] text-[10.5px] text-white"
                    />
                    <input
                      type="text"
                      value={b.accountNumber}
                      onChange={(e) => updateBank(idx, { accountNumber: e.target.value })}
                      placeholder="No. Rekening"
                      className="flex-1 min-w-0 px-1.5 py-1 rounded bg-[#26282c] text-[10.5px] font-mono-data text-white"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onChangeInvitation({
                          ...draft,
                          bankAccounts: draft.bankAccounts.filter((_, i) => i !== idx),
                          updatedAt: new Date().toISOString(),
                        })
                      }
                      className="p-1 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                  <input
                    type="text"
                    value={b.accountHolder}
                    onChange={(e) => updateBank(idx, { accountHolder: e.target.value })}
                    placeholder="Atas Nama"
                    className="w-full px-1.5 py-1 rounded bg-[#26282c] text-[10.5px] text-white"
                  />
                </div>
              ))}
            </div>
          </>
        )}

        {/* 9. Kado Fisik (Gift Registry) */}
        {renderCard(
          'gift',
          9,
          'Kado Fisik (Gift Registry)',
          f.showGiftRegistry,
          Gift,
          <>
            <ToggleRow
              label="Tampilkan Alamat Kado Fisik"
              checked={f.showGiftRegistry}
              onChange={(checked) => updateFeatures({ showGiftRegistry: checked })}
            />
            <InputField
              label="Judul Kartu Kado"
              value={f.giftRegistryHeading}
              onChange={(v) => updateFeatures({ giftRegistryHeading: v })}
            />
            <InputField
              label="Teks Tombol Salin Alamat"
              value={f.giftCopyLabel}
              onChange={(v) => updateFeatures({ giftCopyLabel: v })}
            />
            <InputField
              label="Catatan Wishlist / Kado (opsional)"
              value={f.giftRegistryNote}
              onChange={(v) => updateFeatures({ giftRegistryNote: v })}
              placeholder="Contoh: Peralatan makan warna netral..."
            />
            <InputField
              label="Nama Penerima"
              value={draft.giftAddress.recipient}
              onChange={(v) =>
                onChangeInvitation({
                  ...draft,
                  giftAddress: { ...draft.giftAddress, recipient: v },
                  updatedAt: new Date().toISOString(),
                })
              }
            />
            <InputField
              label="No. Telepon Penerima"
              value={draft.giftAddress.phone}
              onChange={(v) =>
                onChangeInvitation({
                  ...draft,
                  giftAddress: { ...draft.giftAddress, phone: v },
                  updatedAt: new Date().toISOString(),
                })
              }
            />
            <TextAreaField
              label="Alamat Lengkap Pengiriman"
              value={draft.giftAddress.address}
              onChange={(v) =>
                onChangeInvitation({
                  ...draft,
                  giftAddress: { ...draft.giftAddress, address: v },
                  updatedAt: new Date().toISOString(),
                })
              }
            />
          </>
        )}

        {/* 10. Fitur Auto Scroll */}
        {renderCard(
          'autoscroll',
          10,
          'Fitur Auto Scroll',
          f.enableAutoScroll,
          Play,
          <>
            <ToggleRow
              label="Aktifkan Tombol Auto Scroll"
              checked={f.enableAutoScroll}
              onChange={(checked) => updateFeatures({ enableAutoScroll: checked })}
            />
            <InputField
              label="Label Tombol Auto Scroll"
              value={f.autoScrollLabel}
              onChange={(v) => updateFeatures({ autoScrollLabel: v })}
            />
            <div className="space-y-1">
              <label className="text-[10px] text-[#9ba1a6] block">Kecepatan Gulir</label>
              <div className="grid grid-cols-3 gap-1">
                {(['lambat', 'sedang', 'cepat'] as AutoScrollSpeed[]).map((spd) => (
                  <button
                    key={spd}
                    type="button"
                    onClick={() => updateFeatures({ autoScrollSpeed: spd })}
                    className={`py-1.5 rounded-lg text-[10px] font-medium capitalize cursor-pointer border ${
                      f.autoScrollSpeed === spd
                        ? 'bg-[#00c4cc] text-[#0e1318] border-[#00c4cc] font-bold'
                        : 'bg-[#1c1d20] text-[#aeb4bc] border-[#353941] hover:text-white'
                    }`}
                  >
                    {spd}
                  </button>
                ))}
              </div>
            </div>
          </>
        )}

        {/* 11. Revisi Tanpa Batas */}
        {renderCard(
          'revisions',
          11,
          'Revisi Tanpa Batas (hingga hari H)',
          f.unlimitedRevisions,
          InfinityIcon,
          <>
            <ToggleRow
              label="Aktifkan Revisi Tanpa Batas"
              checked={f.unlimitedRevisions}
              onChange={(checked) =>
                updateFeatures({
                  unlimitedRevisions: checked,
                  revisionsLabel: checked
                    ? 'Revisi Tanpa Batas (hingga hari H)'
                    : 'Revisi Maks. 2x (Teks/Jadwal)',
                })
              }
            />
            <InputField
              label="Label Kebijakan Revisi"
              value={f.revisionsLabel}
              onChange={(v) => updateFeatures({ revisionsLabel: v })}
            />
            <TextAreaField
              label="Catatan Revisi untuk Klien"
              value={f.revisionsNote}
              onChange={(v) => updateFeatures({ revisionsNote: v })}
            />
          </>
        )}

        {/* 12. Galeri Foto HD (20+ foto) */}
        {renderCard(
          'gallery',
          12,
          `Galeri Foto HD (${draft.galleryPhotos.length}/${f.galleryLimit})`,
          f.showGallery,
          ImageIcon,
          <>
            <ToggleRow
              label="Tampilkan Galeri Foto HD"
              checked={f.showGallery}
              onChange={(checked) => updateFeatures({ showGallery: checked })}
            />
            <div className="grid grid-cols-2 gap-1.5">
              <InputField
                label="Judul Galeri"
                value={f.galleryHeading}
                onChange={(v) => updateFeatures({ galleryHeading: v })}
              />
              <InputField
                label="Batas Maks. Foto"
                type="number"
                value={String(f.galleryLimit)}
                onChange={(v) =>
                  updateFeatures({
                    galleryLimit: Math.max(1, Math.min(50, Number(v) || 25)),
                  })
                }
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10px] text-[#aeb4bc]">
                Terpasang: {draft.galleryPhotos.length} / {f.galleryLimit} foto
              </span>
              <button
                type="button"
                onClick={() => galleryInputRef.current?.click()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#00c4cc]/15 text-[#00c4cc] text-[10px] font-semibold cursor-pointer"
              >
                <Upload className="w-3 h-3" /> Upload Banyak
              </button>
            </div>
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                handleMultiGalleryUpload(e.target.files);
                e.target.value = '';
              }}
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newGalleryUrl}
                onChange={(e) => setNewGalleryUrl(e.target.value)}
                placeholder="Tambah via URL foto HD..."
                className="flex-1 min-w-0 px-2 py-1 rounded-lg bg-[#1c1d20] border border-[#353941] text-[10.5px] text-white"
              />
              <button
                type="button"
                onClick={() => {
                  const url = newGalleryUrl.trim();
                  if (!url) return;
                  if (draft.galleryPhotos.length >= f.galleryLimit) {
                    onNotify(`Batas galeri (${f.galleryLimit} foto) tercapai.`);
                    return;
                  }
                  onChangeInvitation({
                    ...draft,
                    galleryPhotos: [...draft.galleryPhotos, url],
                    updatedAt: new Date().toISOString(),
                  });
                  setNewGalleryUrl('');
                }}
                className="px-2.5 py-1 rounded-lg bg-[#00c4cc] text-[#0e1318] text-[10px] font-bold cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="grid grid-cols-4 gap-1.5 pt-0.5 max-h-40 overflow-y-auto">
              {draft.galleryPhotos.map((url, idx) => (
                <div
                  key={`${idx}-${url.slice(-12)}`}
                  className="relative aspect-square rounded-md overflow-hidden border border-[#3a3f48] group"
                >
                  {url?.trim() && (
                    <img src={url.trim()} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onChangeInvitation({
                        ...draft,
                        galleryPhotos: draft.galleryPhotos.filter((_, i) => i !== idx),
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="absolute top-0.5 right-0.5 p-0.5 rounded bg-black/75 text-rose-300 opacity-0 group-hover:opacity-100 cursor-pointer"
                    title="Hapus foto"
                  >
                    <Trash2 className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
            </div>
          </>
        )}

        {/* 13. Panel Admin Mandiri (Self-Service) */}
        {renderCard(
          'clientAdmin',
          13,
          'Panel Admin Mandiri (Self-Service)',
          f.enableClientDashboard,
          UserCog,
          <>
            <ToggleRow
              label="Aktifkan Panel Mandiri Klien"
              checked={f.enableClientDashboard}
              onChange={(checked) => updateFeatures({ enableClientDashboard: checked })}
            />
            <div className="space-y-0.5">
              <div className="flex items-center justify-between">
                <label className="text-[10px] text-[#9ba1a6]">Kunci Akses Klien</label>
                <button
                  type="button"
                  onClick={() => {
                    const nextKey = generateClientAccessKey();
                    onChangeInvitation({
                      ...draft,
                      clientAccessKey: nextKey,
                      updatedAt: new Date().toISOString(),
                    });
                    onNotify('Kunci akses klien baru dibuat.');
                  }}
                  className="inline-flex items-center gap-1 text-[9.5px] text-[#00c4cc] hover:underline cursor-pointer"
                >
                  <RefreshCw className="w-2.5 h-2.5" /> Acak Baru
                </button>
              </div>
              <div className="flex gap-1.5">
                <input
                  type="text"
                  value={clientKey}
                  onChange={(e) =>
                    onChangeInvitation({
                      ...draft,
                      clientAccessKey: e.target.value.trim(),
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-[10.5px] font-mono-data text-[#00c4cc]"
                />
                <button
                  type="button"
                  onClick={async () => {
                    const ok = await copyTextToClipboard(clientKey);
                    if (ok) {
                      setCopiedClientKey(true);
                      onNotify('Kunci akses disalin.');
                      window.setTimeout(() => setCopiedClientKey(false), 1800);
                    }
                  }}
                  className="px-2 rounded-lg bg-[#1c1d20] border border-[#353941] text-white cursor-pointer"
                  title="Salin kunci"
                >
                  {copiedClientKey ? <Check className="w-3 h-3 text-[#00c4cc]" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
            </div>
            <div className="flex gap-1.5">
              <button
                type="button"
                onClick={async () => {
                  const ok = await copyTextToClipboard(clientDashboardUrl);
                  if (ok) {
                    setCopiedClientLink(true);
                    onNotify('Link panel klien disalin!');
                    window.setTimeout(() => setCopiedClientLink(false), 1800);
                  }
                }}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-[#00c4cc]/15 text-[#00c4cc] text-[10.5px] font-semibold cursor-pointer"
              >
                {copiedClientLink ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                Salin Link Panel Klien
              </button>
              <a
                href={clientDashboardPath}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-2.5 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-white hover:border-[#00c4cc]"
                title="Buka panel klien"
              >
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            </div>
            <TextAreaField
              label="Template Pesan WhatsApp Tamu"
              rows={3}
              value={draft.waTemplate ?? ''}
              onChange={(v) =>
                onChangeInvitation({
                  ...draft,
                  waTemplate: v,
                  updatedAt: new Date().toISOString(),
                })
              }
              placeholder="Halo {nama}, kami mengundang Anda..."
            />
          </>
        )}

        {/* 14. QR Check-in Tamu */}
        {renderCard(
          'qr',
          14,
          'QR Check-in Tamu',
          f.showQrCheckin,
          QrCode,
          <>
            <ToggleRow
              label="Tampilkan Kartu QR Check-in"
              checked={f.showQrCheckin}
              onChange={(checked) => updateFeatures({ showQrCheckin: checked })}
            />
            <InputField
              label="Judul Kartu QR Check-in"
              value={f.qrCheckinLabel}
              onChange={(v) => updateFeatures({ qrCheckinLabel: v })}
            />
            <TextAreaField
              label="Instruksi Meja Registrasi"
              value={f.qrCheckinNote}
              onChange={(v) => updateFeatures({ qrCheckinNote: v })}
            />
          </>
        )}

        {/* 15. Live Streaming & Video Pre-wedding */}
        {renderCard(
          'livestream',
          15,
          'Live Streaming & Video Pre-wedding',
          f.showLiveStream || f.showPreweddingVideo,
          Video,
          <>
            <ToggleRow
              label="Tampilkan Tautan Live Streaming"
              checked={f.showLiveStream}
              onChange={(checked) => updateFeatures({ showLiveStream: checked })}
            />
            <InputField
              label="Label Live Streaming"
              value={f.liveStreamLabel}
              onChange={(v) => updateFeatures({ liveStreamLabel: v })}
            />
            <InputField
              label="URL Live Streaming (YouTube / Zoom / IG)"
              type="url"
              value={draft.liveStreamUrl}
              onChange={(v) =>
                onChangeInvitation({
                  ...draft,
                  liveStreamUrl: v,
                  updatedAt: new Date().toISOString(),
                })
              }
              placeholder="https://youtube.com/live/..."
            />
            <div className="border-t border-[#32363f] pt-2 space-y-2">
              <ToggleRow
                label="Tampilkan Video Pre-wedding"
                checked={f.showPreweddingVideo}
                onChange={(checked) => updateFeatures({ showPreweddingVideo: checked })}
              />
              <InputField
                label="Label Video Pre-wedding"
                value={f.preweddingVideoLabel}
                onChange={(v) => updateFeatures({ preweddingVideoLabel: v })}
              />
              <InputField
                label="URL Video Pre-wedding (YouTube / Vimeo / Link)"
                type="url"
                value={f.preweddingVideoUrl}
                onChange={(v) => updateFeatures({ preweddingVideoUrl: v })}
                placeholder="https://youtu.be/..."
              />
            </div>
          </>
        )}

        {/* 16. Kustomisasi Gaya Font & Warna Tema */}
        {renderCard(
          'fontColor',
          16,
          'Gaya Font & Warna Tema',
          true,
          Palette,
          <>
            <div className="space-y-0.5">
              <label className="text-[10px] text-[#9ba1a6] block">Gaya Tipografi Tema</label>
              <select
                value={theme.typographyStyle}
                onChange={(e) =>
                  onChangeTheme((prev) => ({
                    ...prev,
                    typographyStyle: e.target.value as ThemeTemplate['typographyStyle'],
                  }))
                }
                className="w-full px-2 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-[11px] text-white"
              >
                <option value="serif-clean">Serif Clean (Elegan Bersih)</option>
                <option value="serif-bold">Serif Bold (Klasik Tegas)</option>
                <option value="editorial-soft">Editorial Soft (Romantis)</option>
                <option value="heritage">Heritage (Adat Tradisional)</option>
              </select>
            </div>
            <div className="space-y-1">
              <ColorRow
                label="Latar Utama"
                value={theme.palette.bg}
                onChange={(v) => updatePalette({ bg: v })}
              />
              <ColorRow
                label="Permukaan Kartu"
                value={theme.palette.surface}
                onChange={(v) => updatePalette({ surface: v })}
              />
              <ColorRow
                label="Teks Utama"
                value={theme.palette.text}
                onChange={(v) => updatePalette({ text: v })}
              />
              <ColorRow
                label="Teks Sekunder"
                value={theme.palette.muted}
                onChange={(v) => updatePalette({ muted: v })}
              />
              <ColorRow
                label="Warna Aksen"
                value={theme.palette.accent}
                onChange={(v) => updatePalette({ accent: v })}
              />
              <ColorRow
                label="Garis / Border"
                value={theme.palette.border}
                onChange={(v) => updatePalette({ border: v })}
              />
            </div>
            <ToggleRow
              label="Mode Tema Gelap (Dark Mode)"
              checked={theme.palette.isDark}
              onChange={(checked) => updatePalette({ isDark: checked })}
            />
            {onOpenPaletteTab && (
              <button
                type="button"
                onClick={onOpenPaletteTab}
                className="w-full py-1.5 rounded-lg bg-[#00c4cc]/15 text-[#00c4cc] text-[10.5px] font-semibold cursor-pointer hover:bg-[#00c4cc]/25"
              >
                Buka Palet Warna &amp; Preset Lengkap →
              </button>
            )}
          </>
        )}

        {/* Custom User-Added Features */}
        {customFeatures.map((cf, i) => {
          const isOpen = openKey === cf.id;
          const jumpToCustomFeatureView = () => {
            const matchedEl = (theme.customDesign?.canvasElements ?? []).find(
              (el) => el.content?.includes(cf.title)
            );
            const targetSec = (matchedEl?.sectionId as CanvasSectionId | undefined) ?? 'hero';
            onFocusFeature?.(cf.id, targetSec, targetSec);
          };
          return (
            <div
              key={cf.id}
              className={`rounded-xl border transition-colors ${
                isOpen
                  ? 'bg-[#212b2e] border-[#00c4cc]/70'
                  : 'bg-[#1e2528] border-[#314147] hover:border-[#00c4cc]/50'
              }`}
            >
              <div className="w-full px-2.5 py-2 flex items-center justify-between gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    const nextOpen = !isOpen;
                    setOpenKey(nextOpen ? cf.id : '');
                    if (nextOpen) {
                      jumpToCustomFeatureView();
                    }
                  }}
                  className="flex-1 min-w-0 flex items-center gap-2 text-left cursor-pointer"
                >
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                      cf.enabled ? 'bg-[#00c4cc]/20 text-[#6df0f6]' : 'bg-[#1a1c20] text-[#6f7680]'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] font-semibold text-white truncate">
                      {16 + i + 1}. {cf.title}
                    </p>
                    <p className="text-[9.5px] text-[#6df0f6] truncate">
                      Kustom · {cf.enabled ? 'Aktif' : 'Nonaktif'}
                    </p>
                  </div>
                </button>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenKey(cf.id);
                      jumpToCustomFeatureView();
                    }}
                    className="p-1 rounded hover:bg-[#00c4cc]/20 text-[#9ba1a6] hover:text-[#6df0f6] cursor-pointer"
                    title={`Lihat tampilan "${cf.title}" di undangan`}
                    aria-label={`Lihat tampilan ${cf.title}`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomFeature(cf.id, cf.title)}
                    className="p-1 rounded hover:bg-rose-500/20 text-[#9ba1a6] hover:text-rose-300 cursor-pointer"
                    title={`Hapus fitur "${cf.title}"`}
                    aria-label={`Hapus fitur kustom ${cf.title}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const nextOpen = !isOpen;
                      setOpenKey(nextOpen ? cf.id : '');
                      if (nextOpen) {
                        jumpToCustomFeatureView();
                      }
                    }}
                    className="p-0.5 cursor-pointer"
                  >
                    {isOpen ? (
                      <ChevronUp className="w-3.5 h-3.5 text-[#00c4cc]" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5 text-[#8f96a0]" />
                    )}
                  </button>
                </div>
              </div>
              {isOpen && (
                <div className="px-2.5 pb-2.5 pt-1 border-t border-[#314147] space-y-2">
                  <ToggleRow
                    label="Aktifkan Fitur Ini"
                    checked={cf.enabled}
                    onChange={(checked) => handleUpdateCustomFeature(cf.id, { enabled: checked })}
                  />
                  <InputField
                    label="Nama Fitur"
                    value={cf.title}
                    onChange={(v) => handleUpdateCustomFeature(cf.id, { title: v })}
                  />
                  <InputField
                    label="Label Pendek"
                    value={cf.shortLabel}
                    onChange={(v) => handleUpdateCustomFeature(cf.id, { shortLabel: v })}
                  />
                  <TextAreaField
                    label="Deskripsi / Isi"
                    value={cf.description ?? ''}
                    onChange={(v) => handleUpdateCustomFeature(cf.id, { description: v })}
                    rows={2}
                  />
                  <div className="grid grid-cols-2 gap-1.5">
                    <InputField
                      label="Label Tombol"
                      value={cf.buttonLabel ?? ''}
                      onChange={(v) => handleUpdateCustomFeature(cf.id, { buttonLabel: v })}
                      placeholder="Opsional"
                    />
                    <InputField
                      label="Link Tombol"
                      value={cf.buttonUrl ?? ''}
                      onChange={(v) => handleUpdateCustomFeature(cf.id, { buttonUrl: v })}
                      placeholder="https://..."
                      type="url"
                    />
                  </div>
                  {onAddCustomFeatureToCanvas && (
                    <button
                      type="button"
                      onClick={() => onAddCustomFeatureToCanvas(cf)}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-[#00c4cc] text-[#0e1318] text-[10.5px] font-bold cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> Taruh ke Halaman Aktif
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => handleDeleteCustomFeature(cf.id, cf.title)}
                    className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/35 text-rose-200 text-[10.5px] font-semibold cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" /> Hapus Fitur Kustom Ini
                  </button>
                </div>
              )}
            </div>
          );
        })}

        {totalFeaturesCount === 0 && (
          <div className="p-4 rounded-xl bg-[#20232a] border border-dashed border-[#3a404d] text-center space-y-2">
            <p className="text-[11px] text-[#aeb4bc]">
              Semua fitur telah dihapus. Kamu bebas menambahkan fitur baru atau memulihkan fitur bawaan.
            </p>
            <div className="flex flex-wrap justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setShowAddCustomForm(true)}
                className="px-2.5 py-1 rounded bg-[#00c4cc] text-[#0e1318] text-[10px] font-bold cursor-pointer"
              >
                + Tambah Fitur Baru
              </button>
              {hiddenBuiltInFeatures.length > 0 && (
                <button
                  type="button"
                  onClick={handleRestoreAllBuiltInFeatures}
                  className="px-2.5 py-1 rounded bg-[#2c313d] text-white text-[10px] font-semibold cursor-pointer"
                >
                  Pulihkan Bawaan
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
