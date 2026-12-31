import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  CreditCard,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Megaphone,
  Palette,
  Plus,
  RotateCcw,
  Save,
  RefreshCw,
  Sparkles,
  Tag,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  ANIMATION_LABEL_MAP,
  ASSET_IMAGES,
  DEFAULT_PAYMENT_METHODS,
  DEFAULT_SITE_CONTENT,
  deriveFeaturesFromComparisonRows,
  IMAGE_PRESET_OPTIONS,
  isComparisonCellChecked,
  LAYOUT_ARCHETYPE_LABELS,
} from '../data/seed';
import { uploadStudioImageWithFallback } from '../lib/cloudinary';
import { slugify } from '../lib/storage';
import {
  applyPackageManualPromoPrice,
  applyPackageNormalPriceAndDiscount,
  clampDiscountPercent,
  formatRupiahPlain,
  isPackageSlotActive,
  parseRupiahAmount,
  resolvePackagePricing,
  resolveThemePricing,
  togglePackagePromo,
  updatePricingSlotTitle,
  type PackageSlotKey,
} from '../lib/packages';
import type {
  AdatRegionKey,
  ComparisonFeatureRow,
  HeroCtaAction,
  Invitation,
  SiteAppearance,
  SiteContent,
  SitePaymentMethodItem,
  ThemeAnimationPreset,
  ThemeCategory,
  ThemeCoverVariant,
  ThemeLayoutArchetype,
  ThemeMotionLevel,
  ThemeOrnamentStyle,
  ThemePatternStyle,
  ThemeTemplate,
} from '../types';
import { ADAT_REGION_OPTIONS } from './AdatOrnamentLayer';
import { ResilientImage } from './ResilientImage';
import {
  HeroLatestMockupShowcase,
  resolveHeroMockupTheme,
  resolveThemeInvitation,
} from './ThemeMockupSpread';

interface SiteContentEditorProps {
  siteContent: SiteContent;
  themes: ThemeTemplate[];
  invitations: Invitation[];
  onSaveSiteContent: (content: SiteContent) => boolean | void | Promise<boolean | void>;
  onSaveTheme: (theme: ThemeTemplate) => boolean | void | Promise<boolean | void>;
  onDeleteTheme: (themeId: string) => boolean | void | Promise<boolean | void>;
  onPreviewHome: () => void;
  onNotify: (message: string, type?: 'success' | 'error' | 'info') => void;
  mode?: 'full' | 'website-only' | 'themes-only';
}

type EditorSection = 'brand' | 'hero' | 'catalog' | 'pricing' | 'guide' | 'footer';

const THEME_CATEGORIES: ThemeCategory[] = ['Sora', 'Dalkom', 'Kintsugi'];
const MOTION_LEVELS: ThemeMotionLevel[] = ['Tenang', 'Dinamis', 'Kaya Animasi'];
const COVER_VARIANTS: ThemeCoverVariant[] = [
  'arch', 'oval', 'double-frame', 'minimal-line', 'heritage-gate',
  'diamond', 'editorial-band', 'corner-bracket', 'layered-card', 'ribbon-crest',
];
const ORNAMENT_STYLES: ThemeOrnamentStyle[] = [
  'none', 'lotus', 'gunungan', 'botanical', 'starburst', 'sakura',
  'songket', 'lantern', 'waves', 'butterflies', 'monogram-ring', 'crescent',
];
const PATTERN_STYLES: ThemePatternStyle[] = [
  'plain', 'linen', 'batik-diamond', 'stripes', 'dots',
  'starfield', 'grid-fine', 'radial-glow', 'diagonal-weave', 'arched-lines',
];

const HERO_ACTION_OPTIONS: Array<{ value: HeroCtaAction; label: string }> = [
  { value: 'katalog', label: 'Gulir ke Katalog Tema' },
  { value: 'harga', label: 'Gulir ke Paket Harga' },
  { value: 'demo', label: 'Buka Contoh Undangan (Demo)' },
  { value: 'order', label: 'Buka Formulir Pemesanan' },
  { value: 'whatsapp', label: 'Chat WhatsApp Langsung' },
];

const APPEARANCE_PRESETS: Array<{ name: string; palette: SiteAppearance }> = [
  {
    name: 'YouthCreative Blue (Default)',
    palette: {
      bgColor: '#F8FAFC',
      altBgColor: '#EEF3FB',
      surfaceColor: '#FFFFFF',
      textColor: '#0F1B3D',
      mutedColor: '#52607D',
      accentColor: '#192D73',
      highlightColor: '#2352C4',
    },
  },
  {
    name: 'Warm Ivory',
    palette: {
      bgColor: '#FAF9F6',
      altBgColor: '#F5F3EE',
      surfaceColor: '#FFFFFF',
      textColor: '#181715',
      mutedColor: '#57524A',
      accentColor: '#8F713D',
      highlightColor: '#C5A880',
    },
  },
  {
    name: 'Champagne Blush',
    palette: {
      bgColor: '#FDF8F7',
      altBgColor: '#F7ECEA',
      surfaceColor: '#FFFFFF',
      textColor: '#24191B',
      mutedColor: '#69575B',
      accentColor: '#A1686B',
      highlightColor: '#D4A8AA',
    },
  },
  {
    name: 'Botanical Sage',
    palette: {
      bgColor: '#F7F9F6',
      altBgColor: '#EDF2EC',
      surfaceColor: '#FFFFFF',
      textColor: '#162019',
      mutedColor: '#4E5D52',
      accentColor: '#4E7058',
      highlightColor: '#9BB5A2',
    },
  },
  {
    name: 'Sandstone Classic',
    palette: {
      bgColor: '#F9F6F0',
      altBgColor: '#EFE9DD',
      surfaceColor: '#FFFDF9',
      textColor: '#201B14',
      mutedColor: '#63594A',
      accentColor: '#9A6B38',
      highlightColor: '#D4B475',
    },
  },
];

function readHeroImageFile(
  file: File,
  onLoad: (dataUrl: string) => void,
  onError: (msg: string) => void
) {
  void uploadStudioImageWithFallback(file, {
    maxDimension: 1600,
    allowSvgLocal: false,
    scope: 'studio',
  }).then((res) => {
    if (res.url) {
      onLoad(res.url);
    } else {
      onError(res.error || 'Gagal mengunggah gambar hero.');
    }
  });
}

function readLogoImageFile(
  file: File,
  onLoad: (dataUrl: string) => void,
  onError: (msg: string) => void
) {
  void uploadStudioImageWithFallback(file, {
    maxDimension: 512,
    allowSvgLocal: true,
    scope: 'studio',
  }).then((res) => {
    if (res.url) {
      onLoad(res.url);
    } else {
      onError(res.error || 'Gagal mengunggah gambar logo.');
    }
  });
}

export const SiteContentEditor: React.FC<SiteContentEditorProps> = ({
  siteContent,
  themes,
  invitations,
  onSaveSiteContent,
  onSaveTheme,
  onDeleteTheme,
  onPreviewHome,
  onNotify,
  mode = 'full',
}) => {
  const [section, setSection] = useState<EditorSection>('brand');
  const [draft, setDraft] = useState<SiteContent>(() => structuredClone(siteContent));
  const [editingTheme, setEditingTheme] = useState<ThemeTemplate | null>(null);
  const [isNewTheme, setIsNewTheme] = useState(false);
  const [bulkThemePromo, setBulkThemePromo] = useState<string>('');
  const [logoPreviewFailed, setLogoPreviewFailed] = useState(false);
  const heroUploadRef = useRef<HTMLInputElement | null>(null);
  const logoUploadRef = useRef<HTMLInputElement | null>(null);

  const lastSyncedSiteContentJsonRef = useRef<string>(JSON.stringify(siteContent));

  useEffect(() => {
    const incomingJson = JSON.stringify(siteContent);
    if (incomingJson === lastSyncedSiteContentJsonRef.current) return;
    setDraft((prevDraft) => {
      // If user has no unsaved edits relative to previous synced prop, accept fresh remote update
      if (JSON.stringify(prevDraft) === lastSyncedSiteContentJsonRef.current) {
        lastSyncedSiteContentJsonRef.current = incomingJson;
        return structuredClone(siteContent);
      }
      lastSyncedSiteContentJsonRef.current = incomingJson;
      return prevDraft;
    });
  }, [siteContent]);

  useEffect(() => {
    setLogoPreviewFailed(false);
  }, [draft.studioLogoUrl]);

  const heroVisualMode = draft.hero.visualMode === 'latest-mockup' ? 'latest-mockup' : 'image';
  const heroMockupTheme = resolveHeroMockupTheme(themes, draft.hero.mockupThemeId);
  const heroMockupInvitation = resolveThemeInvitation(heroMockupTheme, invitations);

  const [isSavingContent, setIsSavingContent] = useState(false);

  const hasUnsavedChanges =
    JSON.stringify(draft) !== JSON.stringify(siteContent);

  const handleSaveContent = async (): Promise<boolean> => {
    const cleaned: SiteContent = {
      ...draft,
      studioName: draft.studioName.trim() || DEFAULT_SITE_CONTENT.studioName,
      navTagline: draft.navTagline?.trim() ?? DEFAULT_SITE_CONTENT.navTagline,
      studioLogoUrl: (draft.studioLogoUrl ?? '').trim(),
      whatsappNumber: draft.whatsappNumber.trim() || DEFAULT_SITE_CONTENT.whatsappNumber,
      featuredInvitationSlug: draft.featuredInvitationSlug || invitations[0]?.slug,
      hero: {
        ...draft.hero,
        imageUrl: draft.hero.imageUrl.trim() || ASSET_IMAGES.heroEditorial,
        stats: draft.hero.stats.filter((s) => s.value.trim() || s.label.trim()),
      },
      catalog: {
        ...draft.catalog,
        filterCategories:
          Array.isArray(draft.catalog.filterCategories) && draft.catalog.filterCategories.length > 0
            ? draft.catalog.filterCategories
            : DEFAULT_SITE_CONTENT.catalog.filterCategories,
      },
      pricing: {
        ...draft.pricing,
        sora: {
          ...draft.pricing.sora,
          features: draft.pricing.sora.features.map((f) => f.trim()).filter(Boolean),
        },
        dalkom: {
          ...draft.pricing.dalkom,
          features: draft.pricing.dalkom.features.map((f) => f.trim()).filter(Boolean),
        },
        kintsugi: {
          ...draft.pricing.kintsugi,
          features: draft.pricing.kintsugi.features.map((f) => f.trim()).filter(Boolean),
        },
        comparisonRows: draft.pricing.comparisonRows.filter((r) => r.label.trim()),
      },
      clientGuide: draft.clientGuide
        ? {
            ...draft.clientGuide,
            steps: draft.clientGuide.steps.filter((s) => s.title.trim() || s.desc.trim()),
          }
        : DEFAULT_SITE_CONTENT.clientGuide,
      orderForm: draft.orderForm
        ? {
            ...draft.orderForm,
            inquiryQuickPrompts: (draft.orderForm.inquiryQuickPrompts ?? [])
              .map((p) => p.trim())
              .filter(Boolean),
          }
        : DEFAULT_SITE_CONTENT.orderForm,
    };

    setIsSavingContent(true);
    try {
      const savedOk = await onSaveSiteContent(cleaned);
      if (savedOk === false) {
        onNotify('Gagal menyimpan perubahan ke database Supabase.', 'error');
        return false;
      }
      setDraft(cleaned);
      onNotify('Perubahan website berhasil disimpan ke database Supabase dan langsung aktif!', 'success');
      return true;
    } catch (err) {
      onNotify('Gagal menyimpan ke database: ' + (err instanceof Error ? err.message : String(err)), 'error');
      return false;
    } finally {
      setIsSavingContent(false);
    }
  };

  const handleResetDefault = async () => {
    const fresh = structuredClone(DEFAULT_SITE_CONTENT);
    setIsSavingContent(true);
    try {
      const savedOk = await onSaveSiteContent(fresh);
      if (savedOk === false) {
        onNotify('Gagal mereset ke pengaturan awal.', 'error');
        return;
      }
      setDraft(fresh);
      onNotify('Konten website dikembalikan ke bawaan awal dan disimpan ke database.', 'info');
    } catch {
      onNotify('Gagal mereset data.', 'error');
    } finally {
      setIsSavingContent(false);
    }
  };

  const handleStartNewTheme = () => {
    const uid = `tema-${Date.now()}`;
    setIsNewTheme(true);
    setEditingTheme({
      id: uid,
      name: '',
      category: 'Modern',
      priceBasic: 89000,
      priceExclusive: 179000,
      description: '',
      thumbnail: ASSET_IMAGES.modernMinimalis,
      swatches: ['#FAF9F6', '#181715', '#B5945B', '#E5DFD5'],
      palette: {
        bg: '#FAF9F6',
        surface: '#FFFFFF',
        surfaceAlt: '#F3EFE7',
        text: '#181715',
        muted: '#665F55',
        accent: '#9A7B45',
        accentInk: '#FAF9F6',
        border: '#E5DFD5',
        coverOverlay: 'rgba(24, 23, 21, 0.56)',
        isDark: false,
      },
      sampleSlug: invitations[0]?.slug ?? 'dimas-nadia',
      typographyStyle: 'serif-clean',
      animationPreset: 'gold-dust',
      motionLevel: 'Dinamis',
      animationLabel: ANIMATION_LABEL_MAP['gold-dust'],
    });
  };

  const handleSaveThemeForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTheme) return;
    if (!editingTheme.name.trim()) {
      onNotify('Nama tema wajib diisi.', 'error');
      return;
    }
    const cleanId = isNewTheme
      ? slugify(editingTheme.name) || editingTheme.id
      : editingTheme.id;
    const filteredSwatches = editingTheme.swatches.filter((hex) => hex.trim()).slice(0, 5);
    const saved: ThemeTemplate = {
      ...editingTheme,
      id: isNewTheme && themes.some((t) => t.id === cleanId) ? `${cleanId}-${Date.now().toString().slice(-4)}` : cleanId,
      name: editingTheme.name.trim(),
      description: editingTheme.description.trim() || 'Desain undangan digital siap pakai.',
      thumbnail: editingTheme.thumbnail.trim() || ASSET_IMAGES.modernMinimalis,
      swatches:
        filteredSwatches.length > 0
          ? filteredSwatches
          : [editingTheme.palette.bg, editingTheme.palette.accent, editingTheme.palette.text],
    };
    try {
      const ok = await onSaveTheme(saved);
      if (ok === false) {
        onNotify(`Gagal menyimpan tema "${saved.name}" ke Supabase.`, 'error');
        return;
      }
      setEditingTheme(null);
      setIsNewTheme(false);
      onNotify(`Tema "${saved.name}" berhasil disimpan ke database Supabase.`);
    } catch (err) {
      onNotify(
        `Gagal menyimpan tema: ${err instanceof Error ? err.message : String(err)}`,
        'error'
      );
    }
  };

  const addStat = () => {
    setDraft((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        stats: [
          ...prev.hero.stats,
          { id: `stat-${Date.now()}`, value: 'Baru', label: 'Deskripsi singkat keunggulan' },
        ],
      },
    }));
  };

  const addComparisonRow = () => {
    const newLabel = 'Fitur baru';
    const row: ComparisonFeatureRow = {
      id: `cmp-${Date.now()}`,
      label: newLabel,
      sora: 'Tidak',
      dalkom: 'Ya',
      kintsugi: 'Ya',
    };
    setDraft((prev) => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        comparisonRows: [...prev.pricing.comparisonRows, row],
        dalkom: {
          ...prev.pricing.dalkom,
          features: prev.pricing.dalkom.features.includes(newLabel)
            ? prev.pricing.dalkom.features
            : [...prev.pricing.dalkom.features, newLabel],
        },
        kintsugi: {
          ...prev.pricing.kintsugi,
          features: prev.pricing.kintsugi.features.includes(newLabel)
            ? prev.pricing.kintsugi.features
            : [...prev.pricing.kintsugi.features, newLabel],
        },
      },
    }));
  };

  const isThemesOnly = mode === 'themes-only';
  const isWebsiteOnly = mode === 'website-only';

  return (
    <div className="space-y-6">
      {!isThemesOnly && (
        <>
          {/* Header bar */}
          <div className="bg-white rounded-xl border border-[#DCE5F4] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 text-[#0F1B3D] shadow-xs">
            <div className="space-y-1">
              <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0F1B3D]">
                Edit Seluruh Website Publik
              </h2>
              <p className="text-xs text-[#52607D]">
                Ubah nama brand, palet warna, visual hero, teks katalog, harga paket, form pemesanan, hingga footer.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {hasUnsavedChanges ? (
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-amber-50 border border-amber-200 text-[11px] font-medium text-amber-800">
                  Belum disimpan
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 border border-emerald-200 text-[11px] font-medium text-emerald-700">
                  <Check className="w-3 h-3" />
                  Tersimpan
                </span>
              )}
              <button
                type="button"
                onClick={handleResetDefault}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs font-medium text-[#52607D] hover:bg-[#EEF3FB] cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset Default
              </button>
              <button
                type="button"
                disabled={isSavingContent}
                onClick={async () => {
                  if (hasUnsavedChanges) {
                    const ok = await handleSaveContent();
                    if (!ok) return;
                  }
                  onPreviewHome();
                }}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-medium text-[#0F1B3D] hover:bg-[#EEF3FB] cursor-pointer transition-colors disabled:opacity-60"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#2352C4]" />
                {hasUnsavedChanges ? 'Simpan & Lihat Beranda' : 'Lihat Beranda'}
              </button>
              <button
                type="button"
                disabled={isSavingContent}
                onClick={handleSaveContent}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg yc-brand-btn text-white text-xs font-semibold hover:opacity-95 cursor-pointer shadow-sm disabled:opacity-60"
              >
                {isSavingContent ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                {isSavingContent ? 'Menyimpan...' : 'Simpan Website'}
              </button>
            </div>
          </div>

          {/* Section tabs */}
          <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-[#EEF3FB] border border-[#DCE5F4] w-fit max-w-full">
            {(
              [
                { id: 'brand', label: 'Brand, Menu & Warna', icon: Globe },
                { id: 'hero', label: 'Hero & Keunggulan', icon: LayoutTemplate },
                {
                  id: 'catalog',
                  label: isWebsiteOnly ? 'Katalog (Teks & Filter)' : `Katalog & Tema (${themes.length})`,
                  icon: Layers,
                },
                { id: 'pricing', label: 'Harga & Promo', icon: Tag },
                { id: 'guide', label: 'Panduan Klien', icon: BookOpen },
                { id: 'footer', label: 'Form Order & Footer', icon: Type },
              ] as const
            ).map((tab) => {
              const Icon = tab.icon;
              const active = section === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSection(tab.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-white text-[#0F1B3D] font-semibold shadow-xs border border-[#DCE5F4]'
                      : 'text-[#52607D] hover:text-[#0F1B3D]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5 text-[#2352C4]" />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </>
      )}

      {/* SECTION 1: BRAND, NAVIGATION & APPEARANCE */}
      {!isThemesOnly && section === 'brand' && (
        <section className="bg-white rounded-xl border border-[#DCE5F4] p-6 space-y-6">
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#52607D]">
                Nama Studio / Brand
              </label>
              <input
                type="text"
                value={draft.studioName}
                onChange={(e) => setDraft({ ...draft, studioName: e.target.value })}
                placeholder="Contoh: YouthCreative"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] text-sm focus:outline-none focus:border-[#2352C4]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#52607D]">
                Tagline Navbar (bawah Logo)
              </label>
              <input
                type="text"
                value={draft.navTagline ?? ''}
                onChange={(e) => setDraft({ ...draft, navTagline: e.target.value })}
                placeholder="Digital Wedding Invitation Studio"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] text-sm focus:outline-none focus:border-[#2352C4]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#52607D]">
                Nomor WhatsApp Bisnis
              </label>
              <input
                type="tel"
                value={draft.whatsappNumber}
                onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
                placeholder="6281234567890"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] text-sm font-mono-data focus:outline-none focus:border-[#2352C4]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#52607D]">
                Undangan untuk Tombol Demo
              </label>
              <select
                value={draft.featuredInvitationSlug || invitations[0]?.slug || ''}
                onChange={(e) => setDraft({ ...draft, featuredInvitationSlug: e.target.value })}
                className="w-full px-3 py-2.5 rounded-lg border border-[#DCE5F4] text-sm bg-white focus:outline-none focus:border-[#2352C4]"
              >
                {invitations.map((inv) => (
                  <option key={inv.id} value={inv.slug}>
                    /{inv.slug} ({inv.groom.nickname} &amp; {inv.bride.nickname})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Studio Logo Upload & Live Navbar Preview */}
          <div className="pt-5 border-t border-[#DCE5F4] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">Logo Brand Website (Navbar Atas)</h3>
                <p className="text-xs text-[#52607D] mt-0.5">
                  Tampil di samping teks <span className="font-medium">{draft.studioName || 'YouthCreative'}</span> pada navbar atas &amp; footer website. Disarankan PNG/SVG transparan.
                </p>
              </div>
              {draft.studioLogoUrl && (
                <button
                  type="button"
                  onClick={() => setDraft({ ...draft, studioLogoUrl: '' })}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-rose-200 text-rose-700 text-xs font-medium hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  Hapus Logo
                </button>
              )}
            </div>

            <div className="grid md:grid-cols-12 gap-4 items-center">
              {/* Live Mini Navbar Preview */}
              <div className="md:col-span-5 rounded-xl border border-[#DCE5F4] bg-[#EEF3FB] p-4 space-y-2">
                <p className="text-[11px] text-[#52607D]">Pratinjau Navbar Atas</p>
                <div className="h-12 px-3.5 rounded-lg bg-white border border-[#DCE5F4] flex items-center gap-2.5 overflow-hidden">
                  {draft.studioLogoUrl?.trim() && !logoPreviewFailed ? (
                    <img
                      src={draft.studioLogoUrl.trim()}
                      alt={`Logo ${draft.studioName}`}
                      referrerPolicy="no-referrer"
                      onError={() => setLogoPreviewFailed(true)}
                      className="h-8 w-auto max-w-[72px] object-contain shrink-0"
                    />
                  ) : (
                    <span className="w-8 h-8 rounded-md border border-dashed border-[#DCE5F4] bg-[#EEF3FB] flex items-center justify-center text-[#9A9284] shrink-0">
                      <ImageIcon className="w-4 h-4" />
                    </span>
                  )}
                  <span className="font-display text-xl font-semibold tracking-tight text-[#0F1B3D] truncate">
                    {draft.studioName || DEFAULT_SITE_CONTENT.studioName}
                  </span>
                </div>
              </div>

              {/* Upload & URL Controls */}
              <div className="md:col-span-7 space-y-2.5">
                <input
                  ref={logoUploadRef}
                  type="file"
                  accept="image/*,.svg"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      readLogoImageFile(
                        file,
                        (dataUrl) => {
                          setDraft((prev) => ({
                            ...prev,
                            studioLogoUrl: dataUrl,
                          }));
                          onNotify('Logo brand berhasil diunggah. Klik "Simpan Website" untuk menerapkan.');
                        },
                        onNotify
                      );
                    }
                    e.target.value = '';
                  }}
                />

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => logoUploadRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg yc-brand-btn text-white text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer shadow-xs"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {draft.studioLogoUrl ? 'Ganti Logo Sendiri' : 'Upload Logo Sendiri'}
                  </button>
                  <span className="text-[11px] text-[#52607D]">
                    PNG transparan, SVG, WebP, atau JPG (maks. 5 MB)
                  </span>
                </div>

                <input
                  type="text"
                  value={
                    (draft.studioLogoUrl ?? '').startsWith('data:image/')
                      ? ''
                      : (draft.studioLogoUrl ?? '')
                  }
                  onChange={(e) =>
                    setDraft({ ...draft, studioLogoUrl: e.target.value })
                  }
                  placeholder={
                    (draft.studioLogoUrl ?? '').startsWith('data:image/')
                      ? 'Logo terunggah dari perangkat (atau tempel URL logo baru di sini)'
                      : 'Atau tempel URL gambar logo (https://...)'
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-xs font-mono-data focus:outline-none focus:border-[#2352C4]"
                />
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-[#DCE5F4] space-y-3">
            <h3 className="text-sm font-semibold">Label Menu Navigasi Atas</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {(
                [
                  { key: 'catalogLabel', label: 'Menu Katalog' },
                  { key: 'pricingLabel', label: 'Menu Harga' },
                  { key: 'demoLabel', label: 'Menu Contoh' },
                  { key: 'portalLabel', label: 'Link Portal Klien' },
                  { key: 'ctaLabel', label: 'Tombol CTA Header' },
                ] as const
              ).map((field) => (
                <div key={field.key} className="space-y-1">
                  <label className="block text-[11px] text-[#52607D]">{field.label}</label>
                  <input
                    type="text"
                    value={
                      draft.nav[field.key] ??
                      (field.key === 'portalLabel' ? 'Portal Klien' : '')
                    }
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        nav: { ...draft.nav, [field.key]: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-sm focus:outline-none focus:border-[#2352C4]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Promo Announcement Banner */}
          <div className="pt-5 border-t border-[#DCE5F4] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#2352C4]" />
                <div>
                  <h3 className="text-sm font-semibold">Banner Promo Atas (Pengumuman / Diskon)</h3>
                  <p className="text-xs text-[#52607D]">
                    Tampil memanjang di paling atas halaman publik untuk info promo, diskon, atau pengumuman terbatas.
                  </p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#52607D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(draft.promoBanner?.enabled)}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      promoBanner: {
                        ...(draft.promoBanner ?? DEFAULT_SITE_CONTENT.promoBanner!),
                        enabled: e.target.checked,
                      },
                    })
                  }
                  className="accent-[#192D73]"
                />
                Aktifkan Banner Promo
              </label>
            </div>

            <div className="grid sm:grid-cols-12 gap-3 p-4 rounded-xl border border-[#DCE5F4] bg-[#EEF3FB]/55">
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-[11px] text-[#52607D]">Badge Singkat</label>
                <input
                  type="text"
                  value={draft.promoBanner?.badge ?? ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      promoBanner: {
                        ...(draft.promoBanner ?? DEFAULT_SITE_CONTENT.promoBanner!),
                        badge: e.target.value,
                      },
                    })
                  }
                  placeholder="PROMO"
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-semibold uppercase"
                />
              </div>
              <div className="sm:col-span-5 space-y-1">
                <label className="block text-[11px] text-[#52607D]">Teks Pengumuman Promo</label>
                <input
                  type="text"
                  value={draft.promoBanner?.text ?? ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      promoBanner: {
                        ...(draft.promoBanner ?? DEFAULT_SITE_CONTENT.promoBanner!),
                        text: e.target.value,
                      },
                    })
                  }
                  placeholder="Diskon spesial hingga 35% untuk pemesanan bulan ini!"
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs"
                />
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-[11px] text-[#52607D]">Teks Tombol</label>
                <input
                  type="text"
                  value={draft.promoBanner?.ctaLabel ?? ''}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      promoBanner: {
                        ...(draft.promoBanner ?? DEFAULT_SITE_CONTENT.promoBanner!),
                        ctaLabel: e.target.value,
                      },
                    })
                  }
                  placeholder="Lihat Paket"
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs"
                />
              </div>
              <div className="sm:col-span-3 space-y-1">
                <label className="block text-[11px] text-[#52607D]">Aksi Tombol</label>
                <select
                  value={draft.promoBanner?.ctaAction ?? 'harga'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      promoBanner: {
                        ...(draft.promoBanner ?? DEFAULT_SITE_CONTENT.promoBanner!),
                        ctaAction: e.target.value as HeroCtaAction,
                      },
                    })
                  }
                  className="w-full px-2.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs"
                >
                  {HERO_ACTION_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-[#DCE5F4] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#8F713D]" />
                <div>
                  <h3 className="text-sm font-semibold">Tema Warna Website Publik</h3>
                  <p className="text-xs text-[#52607D]">
                    Ubah warna latar, permukaan kartu, teks, dan aksen halaman depan secara langsung.
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {APPEARANCE_PRESETS.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        appearance: { ...preset.palette },
                      })
                    }
                    className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB] text-[11px] font-medium hover:bg-[#EEF3FB] cursor-pointer"
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/15"
                      style={{ backgroundColor: preset.palette.accentColor }}
                    />
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              {(
                [
                  { key: 'bgColor', label: 'Latar Utama' },
                  { key: 'altBgColor', label: 'Latar Katalog' },
                  { key: 'surfaceColor', label: 'Warna Kartu' },
                  { key: 'textColor', label: 'Teks Utama' },
                  { key: 'mutedColor', label: 'Teks Sekunder' },
                  { key: 'accentColor', label: 'Aksen Emas' },
                  { key: 'highlightColor', label: 'Sorotan Luxury' },
                ] as const
              ).map((colorField) => {
                const currentVal =
                  draft.appearance?.[colorField.key] ??
                  DEFAULT_SITE_CONTENT.appearance![colorField.key];
                return (
                  <div
                    key={colorField.key}
                    className="p-2.5 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB] space-y-1.5"
                  >
                    <label className="block text-[11px] font-medium text-[#52607D] truncate">
                      {colorField.label}
                    </label>
                    <div className="flex items-center gap-2">
                      <input
                        type="color"
                        value={currentVal}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            appearance: {
                              ...(draft.appearance ?? DEFAULT_SITE_CONTENT.appearance!),
                              [colorField.key]: e.target.value,
                            },
                          })
                        }
                        className="w-8 h-8 rounded border border-[#DCE5F4] cursor-pointer bg-white p-0.5 shrink-0"
                      />
                      <input
                        type="text"
                        value={currentVal}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            appearance: {
                              ...(draft.appearance ?? DEFAULT_SITE_CONTENT.appearance!),
                              [colorField.key]: e.target.value,
                            },
                          })
                        }
                        className="w-full min-w-0 px-1.5 py-1 rounded border border-[#DCE5F4] bg-white text-[11px] font-mono-data"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Payment Methods & Studio Accounts */}
          <div className="pt-5 border-t border-[#DCE5F4] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#2352C4]" />
                <div>
                  <h3 className="text-sm font-semibold">Metode Pembayaran &amp; Nomor Rekening Studio</h3>
                  <p className="text-xs text-[#52607D]">
                    Kelola metode bayar (QRIS, Bank, E-Wallet). Nama tampil di Halaman Publik; nomor rekening hanya muncul di Client Admin &amp; Owner Dashboard.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const currentList =
                    draft.paymentMethods?.length
                      ? draft.paymentMethods
                      : structuredClone(DEFAULT_PAYMENT_METHODS);
                  const nextItem: SitePaymentMethodItem = {
                    id: `pm-${Date.now()}`,
                    name: 'BRI',
                    category: 'Transfer Bank',
                    accountNumber: '',
                    accountHolder: draft.studioName || 'YouthCreative Studio',
                    active: true,
                  };
                  setDraft({ ...draft, paymentMethods: [...currentList, nextItem] });
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2352C4]/30 bg-[#EEF3FB] hover:bg-[#DCE5F4]/60 text-xs font-semibold text-[#192D73] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Metode</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {(draft.paymentMethods?.length ? draft.paymentMethods : DEFAULT_PAYMENT_METHODS).map(
                (pm, idx) => {
                  const currentList = draft.paymentMethods?.length
                    ? draft.paymentMethods
                    : structuredClone(DEFAULT_PAYMENT_METHODS);
                  const updatePm = (patch: Partial<SitePaymentMethodItem>) => {
                    const next = currentList.map((item, i) =>
                      i === idx ? { ...item, ...patch } : item
                    );
                    setDraft({ ...draft, paymentMethods: next });
                  };
                  return (
                    <div
                      key={pm.id || idx}
                      className={`p-3 rounded-xl border grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center ${
                        pm.active !== false
                          ? 'bg-[#EEF3FB]/50 border-[#DCE5F4]'
                          : 'bg-[#F8FAFC] border-[#DCE5F4] opacity-65'
                      }`}
                    >
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-[#52607D] mb-0.5">Nama Metode</label>
                        <input
                          type="text"
                          value={pm.name}
                          onChange={(e) => updatePm({ name: e.target.value })}
                          placeholder="BCA / QRIS / BRI"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs font-semibold text-[#0F1B3D]"
                        />
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-[10px] text-[#52607D] mb-0.5">Kategori</label>
                        <select
                          value={pm.category}
                          onChange={(e) =>
                            updatePm({
                              category: e.target.value as SitePaymentMethodItem['category'],
                            })
                          }
                          className="w-full px-2 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#0F1B3D]"
                        >
                          <option value="QRIS">QRIS</option>
                          <option value="Transfer Bank">Transfer Bank</option>
                          <option value="E-Wallet">E-Wallet</option>
                          <option value="Lainnya">Lainnya</option>
                        </select>
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[10px] text-[#52607D] mb-0.5">
                          No. Rekening / HP / Kode
                        </label>
                        <input
                          type="text"
                          value={pm.accountNumber}
                          onChange={(e) => updatePm({ accountNumber: e.target.value })}
                          placeholder="5420 1889 9000"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data text-[#0F1B3D]"
                        />
                      </div>
                      <div className="sm:col-span-3">
                        <label className="block text-[10px] text-[#52607D] mb-0.5">Atas Nama</label>
                        <input
                          type="text"
                          value={pm.accountHolder}
                          onChange={(e) => updatePm({ accountHolder: e.target.value })}
                          placeholder="YouthCreative Studio"
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#0F1B3D]"
                        />
                      </div>
                      <div className="sm:col-span-2 flex items-end justify-end gap-1.5 pt-3 sm:pt-0">
                        <button
                          type="button"
                          onClick={() => updatePm({ active: pm.active === false })}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                            pm.active !== false
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-white text-[#52607D] border-[#DCE5F4]'
                          }`}
                        >
                          {pm.active !== false ? 'Aktif' : 'Nonaktif'}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const next = currentList.filter((_, i) => i !== idx);
                            setDraft({ ...draft, paymentMethods: next });
                          }}
                          className="p-1.5 rounded-lg border border-[#DCE5F4] bg-white hover:bg-rose-50 text-rose-600 cursor-pointer"
                          title="Hapus metode"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: HERO & STATS */}
      {!isThemesOnly && section === 'hero' && (
        <section className="bg-white rounded-xl border border-[#DCE5F4] p-6 space-y-6">
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#52607D]">
                  Teks Kecil Atas (Eyebrow)
                </label>
                <input
                  type="text"
                  value={draft.hero.eyebrow}
                  onChange={(e) =>
                    setDraft({ ...draft, hero: { ...draft.hero, eyebrow: e.target.value } })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#52607D]">
                  Judul Utama (Headline)
                </label>
                <textarea
                  rows={2}
                  value={draft.hero.headline}
                  onChange={(e) =>
                    setDraft({ ...draft, hero: { ...draft.hero, headline: e.target.value } })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] text-sm font-display text-lg resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#52607D]">
                  Deskripsi Pendamping
                </label>
                <textarea
                  rows={3}
                  value={draft.hero.subheadline}
                  onChange={(e) =>
                    setDraft({ ...draft, hero: { ...draft.hero, subheadline: e.target.value } })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] text-sm resize-none"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1.5 p-3 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB]">
                  <label className="block text-xs font-medium text-[#52607D]">
                    Teks Tombol Utama
                  </label>
                  <input
                    type="text"
                    value={draft.hero.primaryCtaLabel}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        hero: { ...draft.hero, primaryCtaLabel: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                  />
                  <select
                    value={draft.hero.primaryCtaAction ?? 'katalog'}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        hero: { ...draft.hero, primaryCtaAction: e.target.value as HeroCtaAction },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-[#DCE5F4] bg-white text-xs text-[#52607D]"
                  >
                    {HERO_ACTION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        Aksi: {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1.5 p-3 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB]">
                  <label className="block text-xs font-medium text-[#52607D]">
                    Teks Tombol Kedua
                  </label>
                  <input
                    type="text"
                    value={draft.hero.secondaryCtaLabel}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        hero: { ...draft.hero, secondaryCtaLabel: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                  />
                  <select
                    value={draft.hero.secondaryCtaAction ?? 'demo'}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        hero: { ...draft.hero, secondaryCtaAction: e.target.value as HeroCtaAction },
                      })
                    }
                    className="w-full px-2.5 py-1.5 rounded-md border border-[#DCE5F4] bg-white text-xs text-[#52607D]"
                  >
                    {HERO_ACTION_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        Aksi: {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[#52607D]">
                  <ImageIcon className="w-3.5 h-3.5" />
                  Visual Utama Hero
                </label>
                <span className="text-[11px] text-[#2352C4] font-medium">
                  {heroVisualMode === 'latest-mockup' ? 'Mode Mockup Desain' : 'Mode Gambar Sendiri'}
                </span>
              </div>

              {/* Mode Switcher: Upload Foto Sendiri vs Mockup Desain Terbaru */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#EEF3FB] border border-[#DCE5F4]">
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      hero: { ...draft.hero, visualMode: 'image' },
                    })
                  }
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    heroVisualMode === 'image'
                      ? 'bg-white text-[#0F1B3D] shadow-xs'
                      : 'text-[#52607D] hover:text-[#0F1B3D]'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload / Foto Sendiri
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setDraft({
                      ...draft,
                      hero: {
                        ...draft.hero,
                        visualMode: 'latest-mockup',
                        mockupThemeId: draft.hero.mockupThemeId || 'latest',
                      },
                    })
                  }
                  className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                    heroVisualMode === 'latest-mockup'
                      ? 'bg-white text-[#0F1B3D] shadow-xs'
                      : 'text-[#52607D] hover:text-[#0F1B3D]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Mockup Terbaru
                </button>
              </div>

              {/* Live Preview Box */}
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#DCE5F4] bg-[#EEF3FB]">
                {heroVisualMode === 'latest-mockup' && heroMockupTheme ? (
                  <HeroLatestMockupShowcase
                    theme={heroMockupTheme}
                    invitation={heroMockupInvitation}
                    compact
                  />
                ) : (
                  <ResilientImage
                    src={draft.hero.imageUrl}
                    alt={draft.hero.imageAlt}
                    className="w-full h-full object-cover"
                    fallbackLabel={draft.studioName}
                  />
                )}
              </div>

              {heroVisualMode === 'image' ? (
                <div className="space-y-2.5">
                  <input
                    ref={heroUploadRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        readHeroImageFile(
                          file,
                          (dataUrl) => {
                            setDraft((prev) => ({
                              ...prev,
                              hero: {
                                ...prev.hero,
                                visualMode: 'image',
                                imageUrl: dataUrl,
                              },
                            }));
                            onNotify('Foto Hero berhasil diunggah. Klik "Simpan Website" untuk menerapkan.');
                          },
                          onNotify
                        );
                      }
                      e.target.value = '';
                    }}
                  />

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => heroUploadRef.current?.click()}
                      className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg yc-brand-btn text-white text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer shadow-xs"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      Upload Gambar Sendiri
                    </button>
                    {draft.hero.imageUrl !== DEFAULT_SITE_CONTENT.hero.imageUrl && (
                      <button
                        type="button"
                        onClick={() =>
                          setDraft({
                            ...draft,
                            hero: { ...draft.hero, imageUrl: DEFAULT_SITE_CONTENT.hero.imageUrl },
                          })
                        }
                        title="Kembalikan ke foto bawaan"
                        className="inline-flex items-center gap-1 px-3 py-2.5 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB] text-xs text-[#52607D] hover:bg-[#EEF3FB] cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        Reset
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    value={
                      draft.hero.imageUrl.startsWith('data:image/')
                        ? ''
                        : draft.hero.imageUrl
                    }
                    onChange={(e) =>
                      setDraft({ ...draft, hero: { ...draft.hero, imageUrl: e.target.value } })
                    }
                    placeholder={
                      draft.hero.imageUrl.startsWith('data:image/')
                        ? 'Menggunakan foto upload lokal (atau tempel URL di sini)'
                        : 'Atau tempel URL foto (https://...)'
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs font-mono-data"
                  />

                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        setDraft({ ...draft, hero: { ...draft.hero, imageUrl: e.target.value } });
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB] text-xs text-[#52607D]"
                  >
                    <option value="">Atau pilih preset foto studio...</option>
                    {IMAGE_PRESET_OPTIONS.map((opt) => (
                      <option key={opt.label} value={opt.url}>
                        {opt.label}
                      </option>
                    ))}
                  </select>

                  <input
                    type="text"
                    value={draft.hero.imageAlt}
                    onChange={(e) =>
                      setDraft({ ...draft, hero: { ...draft.hero, imageAlt: e.target.value } })
                    }
                    placeholder="Keterangan gambar (alt text)"
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                  />
                </div>
              ) : (
                <div className="space-y-2.5 p-3 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB]">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[#52607D]">
                      Pilih Desain Mockup di Hero
                    </label>
                    <select
                      value={draft.hero.mockupThemeId || 'latest'}
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          hero: {
                            ...draft.hero,
                            visualMode: 'latest-mockup',
                            mockupThemeId: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#0F1B3D]"
                    >
                      <option value="latest">
                        Otomatis Desain Terbaru (Saat Ini: {heroMockupTheme?.name ?? '-'})
                      </option>
                      {themes.map((t) => (
                        <option key={t.id} value={t.id}>
                          {t.name} ({t.category})
                        </option>
                      ))}
                    </select>
                  </div>
                  <p className="text-[11px] text-[#52607D] leading-relaxed">
                    Setiap kali Anda membuat desain baru dari nol atau menyimpan perubahan tema di
                    Canva Studio, mockup terbaru otomatis tampil di bagian utama Hero beranda.
                  </p>
                  <div className="grid sm:grid-cols-2 gap-2.5 pt-2 border-t border-[#DCE5F4]">
                    <div className="space-y-1">
                      <label className="block text-[11px] text-[#52607D]">Label Badge Mockup</label>
                      <input
                        type="text"
                        value={draft.hero.mockupBadgeLabel ?? 'Desain Terbaru'}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            hero: { ...draft.hero, mockupBadgeLabel: e.target.value },
                          })
                        }
                        placeholder="Desain Terbaru"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-[11px] text-[#52607D]">Teks Tombol Pratinjau</label>
                      <input
                        type="text"
                        value={draft.hero.mockupPreviewButtonLabel ?? 'Lihat Pratinjau'}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            hero: { ...draft.hero, mockupPreviewButtonLabel: e.target.value },
                          })
                        }
                        placeholder="Lihat Pratinjau"
                        className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Proof Stats */}
          <div className="pt-5 border-t border-[#DCE5F4] space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <h3 className="text-sm font-semibold">Baris Poin Keunggulan (di bawah Hero)</h3>
                <label className="inline-flex items-center gap-1.5 text-xs text-[#52607D] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={draft.hero.showStats !== false}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        hero: { ...draft.hero, showStats: e.target.checked },
                      })
                    }
                    className="accent-[#2352C4]"
                  />
                  Tampilkan
                </label>
              </div>
              <button
                type="button"
                onClick={addStat}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#2352C4] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Poin
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {draft.hero.stats.map((stat, idx) => (
                <div
                  key={stat.id}
                  className="p-3 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB] grid grid-cols-[110px_1fr_auto] gap-2 items-center"
                >
                  <input
                    type="text"
                    value={stat.value}
                    onChange={(e) => {
                      const next = [...draft.hero.stats];
                      next[idx] = { ...stat, value: e.target.value };
                      setDraft({ ...draft, hero: { ...draft.hero, stats: next } });
                    }}
                    placeholder="100%"
                    className="px-2.5 py-1.5 rounded-md border border-[#DCE5F4] bg-white text-sm font-medium"
                  />
                  <input
                    type="text"
                    value={stat.label}
                    onChange={(e) => {
                      const next = [...draft.hero.stats];
                      next[idx] = { ...stat, label: e.target.value };
                      setDraft({ ...draft, hero: { ...draft.hero, stats: next } });
                    }}
                    placeholder="Label keunggulan"
                    className="px-2.5 py-1.5 rounded-md border border-[#DCE5F4] bg-white text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        hero: {
                          ...draft.hero,
                          stats: draft.hero.stats.filter((s) => s.id !== stat.id),
                        },
                      })
                    }
                    className="p-1.5 rounded-md text-rose-700 hover:bg-rose-50 cursor-pointer"
                    aria-label="Hapus poin"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 3: CATALOG & THEME MANAGEMENT */}
      {(isThemesOnly || section === 'catalog') && (
        <div className="space-y-6">
          {!isThemesOnly && (
          <section className="bg-white rounded-xl border border-[#DCE5F4] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold">Pengaturan Tampilan Seksi Katalog</h3>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#52607D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.catalog.visible !== false}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      catalog: { ...draft.catalog, visible: e.target.checked },
                    })
                  }
                  className="accent-[#2352C4]"
                />
                Tampilkan Seksi Katalog di Beranda
              </label>
            </div>

            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="block text-xs text-[#52607D]">Label Kecil Atas (Eyebrow)</label>
                <input
                  type="text"
                  value={draft.catalog.eyebrow ?? 'Katalog Pilihan'}
                  onChange={(e) =>
                    setDraft({ ...draft, catalog: { ...draft.catalog, eyebrow: e.target.value } })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
              <div className="space-y-1 sm:col-span-2">
                <label className="block text-xs text-[#52607D]">Judul Bagian Katalog</label>
                <input
                  type="text"
                  value={draft.catalog.heading}
                  onChange={(e) =>
                    setDraft({ ...draft, catalog: { ...draft.catalog, heading: e.target.value } })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs text-[#52607D]">Deskripsi Katalog</label>
              <textarea
                rows={2}
                value={draft.catalog.description}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    catalog: { ...draft.catalog, description: e.target.value },
                  })
                }
                className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm resize-none"
              />
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-2 border-t border-[#DCE5F4]">
              <div className="space-y-1">
                <label className="block text-[11px] text-[#52607D]">Placeholder Pencarian</label>
                <input
                  type="text"
                  value={draft.catalog.searchPlaceholder ?? 'Cari tema, gaya, adat...'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      catalog: { ...draft.catalog, searchPlaceholder: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] text-[#52607D]">Label Tab &ldquo;Semua&rdquo;</label>
                <input
                  type="text"
                  value={draft.catalog.allFilterLabel ?? 'Semua'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      catalog: { ...draft.catalog, allFilterLabel: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] text-[#52607D]">Label Badge Kartu Bawaan</label>
                <input
                  type="text"
                  value={draft.catalog.defaultBadgeLabel ?? 'Baru'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      catalog: { ...draft.catalog, defaultBadgeLabel: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] text-[#52607D]">Teks Tombol Preview</label>
                <input
                  type="text"
                  value={draft.catalog.previewButtonLabel ?? 'Preview'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      catalog: { ...draft.catalog, previewButtonLabel: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] text-[#52607D]">Teks Tombol Pesan</label>
                <input
                  type="text"
                  value={draft.catalog.orderButtonLabel ?? 'Pesan Tema'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      catalog: { ...draft.catalog, orderButtonLabel: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#DCE5F4] items-start">
              <div className="space-y-1.5">
                <label className="block text-xs text-[#52607D]">Kategori Filter yang Ditampilkan</label>
                <div className="flex flex-wrap gap-2">
                  {THEME_CATEGORIES.map((cat) => {
                    const currentCats = draft.catalog.filterCategories ?? ['Sora', 'Dalkom', 'Kintsugi'];
                    const checked = currentCats.includes(cat);
                    return (
                      <label
                        key={cat}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB] text-xs cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) => {
                            const next = e.target.checked
                              ? [...currentCats, cat]
                              : currentCats.filter((c) => c !== cat);
                            setDraft({
                              ...draft,
                              catalog: { ...draft.catalog, filterCategories: next },
                            });
                          }}
                          className="accent-[#2352C4]"
                        />
                        {cat}
                      </label>
                    );
                  })}
                </div>
              </div>
              <div className="space-y-1">
                <label className="block text-xs text-[#52607D]">Pesan Jika Pencarian Kosong</label>
                <input
                  type="text"
                  value={
                    draft.catalog.emptyMessage ??
                    'Tidak ada tema yang cocok dengan pencarian atau kategori ini.'
                  }
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      catalog: { ...draft.catalog, emptyMessage: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                />
              </div>
            </div>
          </section>
          )}

          {!isWebsiteOnly && (
          <section className="bg-white rounded-xl border border-[#DCE5F4] overflow-hidden text-[#0F1B3D] shadow-xs">
            <div className="p-5 border-b border-[#DCE5F4] flex flex-wrap items-center justify-between gap-3 bg-white">
              <div>
                <h3 className="text-sm font-semibold text-[#0F1B3D]">Daftar Tema Katalog</h3>
                <p className="text-xs text-[#52607D]">
                  Tambah, ubah harga, foto thumbnail, atau hapus tema yang tampil di beranda.
                </p>
              </div>
              <button
                type="button"
                onClick={handleStartNewTheme}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg yc-brand-btn text-white text-xs font-semibold hover:opacity-95 cursor-pointer shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Tema
              </button>
            </div>

            <div className="divide-y divide-[#DCE5F4]">
              {themes.map((theme) => (
                <div
                  key={theme.id}
                  className="p-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 hover:bg-[#EEF3FB]/60 transition-colors"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-16 rounded-md overflow-hidden border border-[#DCE5F4] shrink-0 bg-[#EEF3FB]">
                      <ResilientImage
                        src={theme.thumbnail}
                        alt={theme.name}
                        className="w-full h-full object-cover"
                        fallbackLabel={theme.name}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-[#0F1B3D] truncate">{theme.name}</p>
                      {(() => {
                        const tp = resolveThemePricing(theme, draft.pricing);
                        return (
                          <p className="text-xs text-[#52607D] font-mono-data flex flex-wrap items-center gap-x-1.5">
                            <span>{theme.category}</span>
                            <span>·</span>
                            <span>
                              Mulai{' '}
                              {tp.hasPromo && (
                                <span className="line-through text-[#52607D]/60 mr-1">
                                  {formatRupiahPlain(tp.basic.normalPrice)}
                                </span>
                              )}
                              <span className={tp.hasPromo ? 'text-[#192D73] font-semibold' : ''}>
                                {formatRupiahPlain(tp.basic.finalPrice)}
                              </span>
                            </span>
                            {tp.hasPromo && (
                              <span className="px-1.5 py-0.5 rounded bg-[#EEF3FB] text-[#2352C4] text-[10px] font-semibold border border-[#2352C4]/20">
                                -{tp.discountPercent}%
                              </span>
                            )}
                          </p>
                        );
                      })()}
                      <p className="text-xs text-[#52607D] line-clamp-1">{theme.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewTheme(false);
                        setEditingTheme(structuredClone(theme));
                      }}
                      className="px-3 py-1.5 rounded-md border border-[#DCE5F4] bg-white text-[#0F1B3D] text-xs font-medium hover:bg-[#EEF3FB] transition-colors cursor-pointer"
                    >
                      Edit Tema
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (themes.length <= 1) {
                          onNotify('Minimal harus ada 1 tema aktif.');
                          return;
                        }
                        try {
                          const ok = await onDeleteTheme(theme.id);
                          if (ok === false) {
                            onNotify(`Gagal menghapus tema "${theme.name}".`, 'error');
                            return;
                          }
                          onNotify(`Tema "${theme.name}" dihapus dari database.`);
                        } catch (err) {
                          onNotify(
                            `Gagal menghapus tema: ${err instanceof Error ? err.message : String(err)}`,
                            'error'
                          );
                        }
                      }}
                      className="p-1.5 rounded-md border border-[#DCE5F4] bg-white text-rose-600 hover:bg-rose-50 hover:border-rose-300 transition-colors cursor-pointer"
                      aria-label={`Hapus ${theme.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
          )}

          {/* Theme editor inline form */}
          {!isWebsiteOnly && editingTheme && (
            <form
              onSubmit={handleSaveThemeForm}
              className="bg-white rounded-xl border border-[#B5945B] p-6 space-y-5 animate-fade-in"
            >
              <div className="flex items-center justify-between border-b border-[#DCE5F4] pb-3">
                <h3 className="font-display text-2xl font-medium">
                  {isNewTheme ? 'Tambah Tema Baru' : `Edit Tema: ${editingTheme.name}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingTheme(null)}
                  className="text-xs text-[#52607D] hover:text-[#0F1B3D] cursor-pointer"
                >
                  Tutup
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-xs font-medium text-[#52607D]">Nama Tema *</label>
                  <input
                    type="text"
                    required
                    value={editingTheme.name}
                    onChange={(e) => setEditingTheme({ ...editingTheme, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#52607D]">Kategori</label>
                  <select
                    value={editingTheme.category}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        category: e.target.value as ThemeCategory,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-sm bg-white"
                  >
                    {THEME_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#52607D]">
                    Slug Demo Preview
                  </label>
                  <select
                    value={editingTheme.sampleSlug}
                    onChange={(e) =>
                      setEditingTheme({ ...editingTheme, sampleSlug: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-sm bg-white"
                  >
                    {invitations.map((inv) => (
                      <option key={inv.id} value={inv.slug}>
                        /{inv.slug} ({inv.groom.nickname} &amp; {inv.bride.nickname})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {(() => {
                const modalPricing = resolveThemePricing(editingTheme);
                const promoPresets = [0, 10, 20, 25, 30, 50];
                return (
                  <div className="space-y-3 rounded-xl border border-[#DCE5F4] bg-[#F8FAFC] p-4">
                    <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-[#0F1B3D]">
                          Harga Normal Mulai (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editingTheme.priceBasic || ''}
                          placeholder="150000"
                          onChange={(e) =>
                            setEditingTheme({
                              ...editingTheme,
                              priceBasic: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm font-mono-data"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-[#0F1B3D]">
                          Harga Normal Eksklusif (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          value={editingTheme.priceExclusive || ''}
                          placeholder="299000"
                          onChange={(e) =>
                            setEditingTheme({
                              ...editingTheme,
                              priceExclusive: Math.max(0, Number(e.target.value) || 0),
                            })
                          }
                          className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm font-mono-data"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-[#192D73]">
                          Promo / Diskon (%)
                        </label>
                        <div className="relative">
                          <input
                            type="number"
                            inputMode="numeric"
                            min={0}
                            max={99}
                            value={(editingTheme.discountPercent ?? 0) > 0 ? editingTheme.discountPercent : ''}
                            placeholder="0"
                            onChange={(e) =>
                              setEditingTheme({
                                ...editingTheme,
                                discountPercent:
                                  e.target.value === ''
                                    ? 0
                                    : clampDiscountPercent(e.target.value),
                              })
                            }
                            className="w-full pl-3 pr-7 py-2 rounded-lg border border-[#2352C4]/40 bg-white text-sm font-mono-data text-[#192D73] font-semibold"
                          />
                          <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#2352C4]">
                            %
                          </span>
                        </div>
                      </div>
                      <div className="space-y-1">
                        <label className="block text-xs font-medium text-[#52607D]">
                          Badge Kartu (Opsional)
                        </label>
                        <input
                          type="text"
                          value={editingTheme.customDesign?.badgeLabel ?? ''}
                          onChange={(e) =>
                            setEditingTheme({
                              ...editingTheme,
                              customDesign: {
                                ...(editingTheme.customDesign ?? {}),
                                badgeLabel: e.target.value || undefined,
                              },
                            })
                          }
                          placeholder={modalPricing.hasPromo ? `Promo ${modalPricing.discountPercent}%` : 'cth: Baru / Terlaris'}
                          className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-[#52607D] mr-1">Pilih cepat:</span>
                      {promoPresets.map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setEditingTheme({ ...editingTheme, discountPercent: pct })}
                          className={`px-2 py-0.5 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                            modalPricing.discountPercent === pct
                              ? 'bg-[#192D73] text-white border-[#192D73]'
                              : 'bg-white text-[#52607D] border-[#DCE5F4] hover:border-[#2352C4]/40'
                          }`}
                        >
                          {pct === 0 ? 'Tanpa Promo' : `${pct}%`}
                        </button>
                      ))}
                    </div>

                    <div className="rounded-lg bg-[#EEF3FB] border border-[#2352C4]/20 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                      {modalPricing.hasPromo ? (
                        <>
                          <div className="space-y-0.5">
                            <p className="text-[#0F1B3D]">
                              Harga Promo Mulai:{' '}
                              <span className="line-through text-[#52607D] font-mono-data mr-1.5">
                                {formatRupiahPlain(modalPricing.basic.normalPrice)}
                              </span>
                              <span className="font-mono-data font-semibold text-[#192D73]">
                                {formatRupiahPlain(modalPricing.basic.finalPrice)}
                              </span>
                            </p>
                            <p className="text-[#52607D] text-[11px]">
                              Eksklusif: {formatRupiahPlain(modalPricing.exclusive.finalPrice)} · Hemat{' '}
                              {formatRupiahPlain(modalPricing.basic.savings)} (-{modalPricing.discountPercent}%)
                            </p>
                          </div>
                          <span className="px-2 py-0.5 rounded-md bg-gradient-to-r from-[#192D73] to-[#2352C4] text-white font-semibold">
                            Otomatis -{modalPricing.discountPercent}%
                          </span>
                        </>
                      ) : (
                        <p className="text-[#52607D]">
                          Tidak ada promo aktif — website menampilkan harga normal{' '}
                          <strong className="text-[#0F1B3D] font-mono-data">
                            {formatRupiahPlain(modalPricing.basic.normalPrice)}
                          </strong>
                          .
                        </p>
                      )}
                    </div>
                  </div>
                );
              })()}

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#52607D]">
                    Efek Animasi Latar
                  </label>
                  <select
                    value={editingTheme.animationPreset ?? 'gold-dust'}
                    onChange={(e) => {
                      const preset = e.target.value as ThemeAnimationPreset;
                      setEditingTheme({
                        ...editingTheme,
                        animationPreset: preset,
                        animationLabel: ANIMATION_LABEL_MAP[preset],
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-sm bg-white"
                  >
                    {(Object.keys(ANIMATION_LABEL_MAP) as ThemeAnimationPreset[]).map((key) => (
                      <option key={key} value={key}>
                        {ANIMATION_LABEL_MAP[key]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#52607D]">
                    Intensitas Animasi
                  </label>
                  <select
                    value={editingTheme.motionLevel ?? 'Dinamis'}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        motionLevel: e.target.value as ThemeMotionLevel,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-sm bg-white"
                  >
                    {MOTION_LEVELS.map((lvl) => (
                      <option key={lvl} value={lvl}>
                        {lvl}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#52607D]">
                    Model Bingkai Sampul
                  </label>
                  <select
                    value={editingTheme.coverVariant ?? 'arch'}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        coverVariant: e.target.value as ThemeCoverVariant,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs bg-white font-mono-data"
                  >
                    {COVER_VARIANTS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#52607D]">
                    Ornamen Motif
                  </label>
                  <select
                    value={editingTheme.ornamentStyle ?? 'monogram-ring'}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        ornamentStyle: e.target.value as ThemeOrnamentStyle,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs bg-white font-mono-data"
                  >
                    {ORNAMENT_STYLES.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#52607D]">
                    Tekstur Latar
                  </label>
                  <select
                    value={editingTheme.patternStyle ?? 'plain'}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        patternStyle: e.target.value as ThemePatternStyle,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs bg-white font-mono-data"
                  >
                    {PATTERN_STYLES.map((pat) => (
                      <option key={pat} value={pat}>
                        {pat}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#52607D]">
                  Struktur Layout Halaman Utama
                </label>
                <select
                  value={editingTheme.layoutArchetype ?? 'editorial-center'}
                  onChange={(e) =>
                    setEditingTheme({
                      ...editingTheme,
                      layoutArchetype: e.target.value as ThemeLayoutArchetype,
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs bg-white"
                >
                  {(Object.keys(LAYOUT_ARCHETYPE_LABELS) as ThemeLayoutArchetype[]).map((key) => (
                    <option key={key} value={key}>
                      {LAYOUT_ARCHETYPE_LABELS[key]}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#52607D]">
                    Ornamen Daerah Adat (Opsional)
                  </label>
                  <select
                    value={editingTheme.adatRegion ?? ''}
                    onChange={(e) => {
                      const val = e.target.value as AdatRegionKey | '';
                      const matched = ADAT_REGION_OPTIONS.find((opt) => opt.key === val);
                      const prevLabel = editingTheme.regionLabel?.trim() ?? '';
                      const wasPresetLabel = ADAT_REGION_OPTIONS.some((opt) => opt.label === prevLabel);
                      const nextLabel = !val
                        ? undefined
                        : !prevLabel || wasPresetLabel
                          ? matched?.label
                          : prevLabel;
                      setEditingTheme({
                        ...editingTheme,
                        adatRegion: val || undefined,
                        regionLabel: nextLabel,
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs bg-white"
                  >
                    <option value="">Tanpa ornamen adat daerah</option>
                    {ADAT_REGION_OPTIONS.map((opt) => (
                      <option key={opt.key} value={opt.key}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#52607D]">
                    Label Daerah Adat
                  </label>
                  <input
                    type="text"
                    value={editingTheme.regionLabel ?? ''}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        regionLabel: e.target.value || undefined,
                      })
                    }
                    placeholder="Contoh: Sumatera Barat · Minang"
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#52607D]">Deskripsi Tema</label>
                <textarea
                  rows={2}
                  value={editingTheme.description}
                  onChange={(e) =>
                    setEditingTheme({ ...editingTheme, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-sm resize-none"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#52607D]">
                    URL Foto Thumbnail
                  </label>
                  <input
                    type="text"
                    value={editingTheme.thumbnail}
                    onChange={(e) =>
                      setEditingTheme({ ...editingTheme, thumbnail: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs font-mono-data"
                  />
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        setEditingTheme({ ...editingTheme, thumbnail: e.target.value });
                      }
                    }}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB] text-xs text-[#52607D]"
                  >
                    <option value="">Atau pilih preset foto studio...</option>
                    {IMAGE_PRESET_OPTIONS.map((opt) => (
                      <option key={opt.label} value={opt.url}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#52607D]">
                    Warna Swatch (pisahkan dengan koma)
                  </label>
                  <input
                    type="text"
                    value={editingTheme.swatches.join(', ')}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        swatches: e.target.value.split(',').map((s) => s.trim()),
                      })
                    }
                    placeholder="#FAF9F6, #181715, #B5945B"
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs font-mono-data"
                  />
                  <div className="flex items-center gap-2 pt-1">
                    {editingTheme.swatches
                      .filter((hex) => /^#[0-9a-fA-F]{3,8}$/.test(hex))
                      .map((hex, i) => (
                        <span
                          key={`${hex}-${i}`}
                          className="w-5 h-5 rounded-full border border-black/15"
                          style={{ backgroundColor: hex }}
                          title={hex}
                        />
                      ))}
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-[#DCE5F4]">
                <button
                  type="button"
                  onClick={() => setEditingTheme(null)}
                  className="px-4 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-medium text-[#52607D] hover:bg-[#EEF3FB] hover:text-[#0F1B3D] transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg yc-brand-btn text-white text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer shadow-sm"
                >
                  <Check className="w-3.5 h-3.5" />
                  Simpan Tema
                </button>
              </div>
            </form>
          )}
        </div>
      )}

      {/* SECTION 4: PRICING & COMPARISON TABLE */}
      {!isThemesOnly && section === 'pricing' && (
        <div className="space-y-6">
          <section className="bg-white rounded-xl border border-[#DCE5F4] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold">Judul &amp; Deskripsi Paket Harga</h3>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#52607D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.pricing.visible !== false}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      pricing: { ...draft.pricing, visible: e.target.checked },
                    })
                  }
                  className="accent-[#2352C4]"
                />
                Tampilkan Seksi Harga di Beranda
              </label>
            </div>
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-1">
                <label className="block text-[11px] text-[#52607D]">Label Kecil Atas (Eyebrow)</label>
                <input
                  type="text"
                  value={draft.pricing.eyebrow ?? ''}
                  onChange={(e) =>
                    setDraft({ ...draft, pricing: { ...draft.pricing, eyebrow: e.target.value } })
                  }
                  placeholder="Pilihan Paket Undangan"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] text-[#52607D]">Judul Bagian Harga</label>
                <input
                  type="text"
                  value={draft.pricing.heading}
                  onChange={(e) =>
                    setDraft({ ...draft, pricing: { ...draft.pricing, heading: e.target.value } })
                  }
                  placeholder="Investasi Hari Bahagia Anda"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] text-[#52607D]">Deskripsi Bagian Harga</label>
                <input
                  type="text"
                  value={draft.pricing.description}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      pricing: { ...draft.pricing, description: e.target.value },
                    })
                  }
                  placeholder="Deskripsi bagian harga"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] text-[#52607D]">
                Catatan / Info Promo Harga (Opsional — tampil sebagai label sorotan di bawah deskripsi)
              </label>
              <input
                type="text"
                value={draft.pricing.promoNote ?? ''}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    pricing: { ...draft.pricing, promoNote: e.target.value },
                  })
                }
                placeholder="Contoh: Promo Spesial Akhir Tahun · Berlaku s/d 31 Desember!"
                className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB]/50 text-sm text-[#192D73]"
              />
            </div>
          </section>

          <div className="grid lg:grid-cols-3 gap-5">
            {(['sora', 'dalkom', 'kintsugi'] as const).map((tier, idx) => {
              const pkg = draft.pricing[tier];
              const isEnabled = pkg.enabled !== false;
              const updatePkg = (patch: Partial<typeof pkg>) =>
                setDraft({
                  ...draft,
                  pricing: { ...draft.pricing, [tier]: { ...pkg, ...patch } },
                });
              const displayCardName = pkg.title.trim() || `Slot ${idx + 1} (Kosong)`;
              const cardTitle =
                tier === 'dalkom' && pkg.badge?.trim()
                  ? `Paket ${idx + 1} · ${displayCardName} (${pkg.badge.trim()})`
                  : `Paket ${idx + 1} · ${displayCardName}`;
              return (
                <section
                  key={tier}
                  className={`rounded-xl border p-6 space-y-4 ${
                    isEnabled
                      ? 'bg-white border-[#DCE5F4]'
                      : 'bg-[#EEF3FB] border-dashed border-[#DCE5F4] opacity-80'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-2xl font-medium">{cardTitle}</h3>
                    <button
                      type="button"
                      onClick={() => updatePkg({ enabled: !isEnabled })}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-[11px] font-medium border cursor-pointer shrink-0 ${
                        isEnabled
                          ? 'border-rose-200 text-rose-700 hover:bg-rose-50'
                          : 'border-emerald-200 text-emerald-700 bg-white hover:bg-emerald-50'
                      }`}
                    >
                      {isEnabled ? (
                        <>
                          <Trash2 className="w-3 h-3" />
                          Hapus Paket
                        </>
                      ) : (
                        <>
                          <RotateCcw className="w-3 h-3" />
                          Pulihkan
                        </>
                      )}
                    </button>
                  </div>

                  {isEnabled ? (
                    <>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={pkg.eyebrow}
                          onChange={(e) => updatePkg({ eyebrow: e.target.value })}
                          placeholder="Label atas / Sub-tag"
                          className="px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                        />
                        <input
                          type="text"
                          value={pkg.badge ?? ''}
                          onChange={(e) => updatePkg({ badge: e.target.value })}
                          placeholder="Badge (cth: Best Seller)"
                          className="px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                        />
                      </div>
                      <div className="grid sm:grid-cols-2 gap-3">
                        <input
                          type="text"
                          value={pkg.title}
                          onChange={(e) =>
                            setDraft((prev) => ({
                              ...prev,
                              pricing: updatePricingSlotTitle(prev.pricing, tier, e.target.value),
                            }))
                          }
                          placeholder="Nama paket (kosong = disembunyikan)"
                          className="px-3 py-2 rounded-lg border border-[#DCE5F4] text-sm font-medium"
                        />
                        <input
                          type="text"
                          value={pkg.buttonLabel}
                          onChange={(e) => updatePkg({ buttonLabel: e.target.value })}
                          placeholder="Teks tombol"
                          className="px-3 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                        />
                      </div>
                      {(() => {
                        const resolved = resolvePackagePricing(pkg);
                        const isPromoOn =
                          pkg.promoEnabled === true ||
                          (pkg.promoEnabled !== false && (resolved.hasPromo || resolved.discountPercent > 0));
                        const baseNormal = resolved.normalPrice;
                        const activeDiscount = isPromoOn ? resolved.discountPercent : 0;

                        return (
                          <div className="rounded-xl border border-[#DCE5F4] bg-[#F8FAFC] p-3.5 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-[11px] font-semibold text-[#0F1B3D]">
                                Kalkulator Harga &amp; Promo
                              </span>
                              <button
                                type="button"
                                role="switch"
                                aria-checked={isPromoOn}
                                onClick={() => {
                                  const next = togglePackagePromo(pkg, !isPromoOn);
                                  setDraft({
                                    ...draft,
                                    pricing: { ...draft.pricing, [tier]: next },
                                  });
                                }}
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium border transition cursor-pointer ${
                                  isPromoOn
                                    ? 'bg-[#192D73] border-[#192D73] text-white'
                                    : 'bg-white border-[#DCE5F4] text-[#52607D] hover:text-[#0F1B3D]'
                                }`}
                              >
                                <span
                                  className={`w-2 h-2 rounded-full ${
                                    isPromoOn ? 'bg-emerald-300' : 'bg-[#CBD5E1]'
                                  }`}
                                />
                                {isPromoOn ? 'Promo Aktif' : 'Promo Nonaktif'}
                              </button>
                            </div>

                            <div className="space-y-1">
                              <label className="block text-[11px] font-medium text-[#0F1B3D]">
                                Harga Asli / Normal (Rp)
                              </label>
                              <input
                                type="number"
                                min={0}
                                step={1000}
                                value={baseNormal > 0 ? baseNormal : ''}
                                onChange={(e) => {
                                  const nextNormal = parseRupiahAmount(e.target.value);
                                  const next = isPromoOn
                                    ? applyPackageNormalPriceAndDiscount(
                                        pkg,
                                        nextNormal,
                                        activeDiscount
                                      )
                                    : {
                                        ...pkg,
                                        normalPrice: nextNormal,
                                        promoEnabled: false,
                                        priceLabel:
                                          nextNormal > 0 ? formatRupiahPlain(nextNormal) : '',
                                        normalPriceLabel: '',
                                      };
                                  setDraft({
                                    ...draft,
                                    pricing: { ...draft.pricing, [tier]: next },
                                  });
                                }}
                                placeholder="Cth: 199000"
                                className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm font-mono-data text-[#0F1B3D]"
                              />
                            </div>

                            {isPromoOn && (
                              <div className="space-y-2.5 pt-2 border-t border-[#DCE5F4]">
                                <div className="grid sm:grid-cols-2 gap-3">
                                  <div className="space-y-1">
                                    <label className="block text-[11px] font-medium text-[#192D73]">
                                      Diskon (%)
                                    </label>
                                    <div className="relative">
                                      <input
                                        type="number"
                                        inputMode="numeric"
                                        min={0}
                                        max={99}
                                        value={activeDiscount > 0 ? activeDiscount : ''}
                                        onChange={(e) => {
                                          const pct =
                                            e.target.value === ''
                                              ? 0
                                              : clampDiscountPercent(e.target.value);
                                          const next = applyPackageNormalPriceAndDiscount(
                                            pkg,
                                            baseNormal,
                                            pct
                                          );
                                          setDraft({
                                            ...draft,
                                            pricing: {
                                              ...draft.pricing,
                                              [tier]: { ...next, promoEnabled: true },
                                            },
                                          });
                                        }}
                                        placeholder="0"
                                        className="w-full pl-3 pr-7 py-2 rounded-lg border border-[#2352C4]/40 bg-white text-sm font-mono-data font-semibold text-[#192D73]"
                                      />
                                      <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs font-semibold text-[#2352C4]">
                                        %
                                      </span>
                                    </div>
                                  </div>

                                  <div className="space-y-1">
                                    <label className="block text-[11px] font-medium text-[#0F1B3D]">
                                      Harga Promo (Rp) — Otomatis / Manual
                                    </label>
                                    <input
                                      type="number"
                                      min={0}
                                      step={1000}
                                      value={resolved.finalPrice > 0 ? resolved.finalPrice : ''}
                                      onChange={(e) => {
                                        const manualPromo = parseRupiahAmount(e.target.value);
                                        const next = applyPackageManualPromoPrice(
                                          pkg,
                                          baseNormal,
                                          manualPromo
                                        );
                                        setDraft({
                                          ...draft,
                                          pricing: { ...draft.pricing, [tier]: next },
                                        });
                                      }}
                                      placeholder="Terhitung otomatis"
                                      className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm font-mono-data font-semibold text-[#192D73]"
                                    />
                                  </div>
                                </div>

                                <div className="flex flex-wrap items-center gap-1.5">
                                  {[10, 20, 30, 50].map((presetPct) => (
                                    <button
                                      key={presetPct}
                                      type="button"
                                      onClick={() => {
                                        const next = applyPackageNormalPriceAndDiscount(
                                          pkg,
                                          baseNormal,
                                          presetPct
                                        );
                                        setDraft({
                                          ...draft,
                                          pricing: {
                                            ...draft.pricing,
                                            [tier]: { ...next, promoEnabled: true },
                                          },
                                        });
                                      }}
                                      className={`px-2 py-0.5 rounded-md text-[10px] font-medium border cursor-pointer transition ${
                                        activeDiscount === presetPct
                                          ? 'bg-[#192D73] text-white border-[#192D73]'
                                          : 'bg-white text-[#52607D] border-[#DCE5F4] hover:border-[#2352C4]'
                                      }`}
                                    >
                                      -{presetPct}%
                                    </button>
                                  ))}
                                </div>
                              </div>
                            )}

                            <div className="rounded-lg bg-white border border-[#DCE5F4] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                              {resolved.hasPromo ? (
                                <>
                                  <div className="flex flex-wrap items-center gap-1.5">
                                    <span className="px-1.5 py-0.5 rounded bg-[#192D73] text-white font-semibold">
                                      -{resolved.discountPercent}%
                                    </span>
                                    <span className="line-through text-[#52607D] font-mono-data">
                                      {formatRupiahPlain(resolved.normalPrice)}
                                    </span>
                                    <strong className="font-mono-data text-[#192D73] text-xs">
                                      {formatRupiahPlain(resolved.finalPrice)}
                                    </strong>
                                  </div>
                                  <span className="text-[#2352C4] font-medium">
                                    Hemat {formatRupiahPlain(resolved.savings)}
                                  </span>
                                </>
                              ) : (
                                <span className="text-[#52607D]">
                                  Harga normal tampil di website:{' '}
                                  <strong className="text-[#0F1B3D] font-mono-data">
                                    {baseNormal > 0 ? formatRupiahPlain(baseNormal) : 'Rp 0'}
                                  </strong>
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                      <textarea
                        rows={2}
                        value={pkg.description}
                        onChange={(e) => updatePkg({ description: e.target.value })}
                        placeholder="Tagline / deskripsi singkat paket"
                        className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs resize-none"
                      />
                      <div className="space-y-1.5">
                        <label className="block text-[11px] font-medium text-[#52607D]">
                          Daftar Fitur Kartu (1 baris = 1 poin)
                        </label>
                        <textarea
                          rows={5}
                          value={(pkg.features ?? []).join('\n')}
                          onChange={(e) => {
                            const nextFeatures = e.target.value.split('\n');
                            const activeSet = new Set(
                              nextFeatures.map((line) => line.trim()).filter(Boolean)
                            );
                            setDraft((prev) => ({
                              ...prev,
                              pricing: {
                                ...prev.pricing,
                                [tier]: { ...prev.pricing[tier], features: nextFeatures },
                                comparisonRows: prev.pricing.comparisonRows.map((row) => ({
                                  ...row,
                                  [tier]: activeSet.has(row.label.trim()) ? 'Ya' : 'Tidak',
                                })),
                              },
                            }));
                          }}
                          placeholder="Satu fitur per baris..."
                          className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs leading-relaxed"
                        />
                      </div>
                    </>
                  ) : (
                    <div className="py-8 text-center space-y-2 text-xs text-[#52607D]">
                      <p>Paket ini dihapus sementara dan tidak tampil di website maupun formulir order.</p>
                      <p>Klik &ldquo;Pulihkan&rdquo; di atas jika ingin menampilkannya lagi.</p>
                    </div>
                  )}
                </section>
              );
            })}
          </div>

          {/* Checklist Fitur Paket (Terhubung ke Daftar Fitur Kartu) */}
          <section className="bg-white rounded-xl border border-[#DCE5F4] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">
                  Checklist Fitur Paket (
                  {(['sora', 'dalkom', 'kintsugi'] as PackageSlotKey[])
                    .filter((slot) => isPackageSlotActive(draft.pricing[slot]))
                    .map((slot) => draft.pricing[slot].title.trim())
                    .join(' · ') || 'Belum ada paket aktif'}
                  )
                </h3>
                <p className="text-xs text-[#52607D]">
                  Centang atau hapus centang fitur di sini untuk langsung menambah atau menghapus poin di &ldquo;Daftar Fitur Kartu (1 baris = 1 poin)&rdquo; masing-masing paket.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    const defaultRows = structuredClone(DEFAULT_SITE_CONTENT.pricing.comparisonRows);
                    setDraft({
                      ...draft,
                      pricing: {
                        ...draft.pricing,
                        comparisonRows: defaultRows,
                        sora: {
                          ...draft.pricing.sora,
                          features: deriveFeaturesFromComparisonRows(defaultRows, 'sora'),
                        },
                        dalkom: {
                          ...draft.pricing.dalkom,
                          features: deriveFeaturesFromComparisonRows(defaultRows, 'dalkom'),
                        },
                        kintsugi: {
                          ...draft.pricing.kintsugi,
                          features: deriveFeaturesFromComparisonRows(defaultRows, 'kintsugi'),
                        },
                      },
                    });
                    onNotify('22 fitur standar dimuat ke checklist dan daftar fitur kartu. Klik "Simpan Website" untuk menerapkan.');
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DCE5F4] text-xs font-medium text-[#52607D] hover:bg-[#EEF3FB] cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Muat 22 Fitur Standar
                </button>
                <button
                  type="button"
                  onClick={addComparisonRow}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#DCE5F4] text-xs font-medium hover:bg-[#EEF3FB] cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Baris
                </button>
              </div>
            </div>

            {/* Checkbox Checklist Table */}
            <div className="overflow-x-auto border border-[#DCE5F4] rounded-xl">
              <table className="w-full text-left border-collapse min-w-[600px]">
                <thead>
                  <tr className="border-b border-[#DCE5F4] bg-[#EEF3FB] text-[11px] font-semibold uppercase tracking-wider text-[#52607D]">
                    <th className="py-2.5 px-3.5">
                      Fitur &amp; Layanan
                    </th>
                    <th className="py-2.5 px-3 text-center w-24">
                      {draft.pricing.sora.enabled === false
                        ? 'Dihapus'
                        : draft.pricing.sora.title || 'Paket 1'}
                    </th>
                    <th className="py-2.5 px-3 text-center w-24">
                      {draft.pricing.dalkom.enabled === false
                        ? 'Dihapus'
                        : draft.pricing.dalkom.title || 'Paket 2'}
                    </th>
                    <th className="py-2.5 px-3 text-center w-24">
                      {draft.pricing.kintsugi.enabled === false
                        ? 'Dihapus'
                        : draft.pricing.kintsugi.title || 'Paket 3'}
                    </th>
                    <th className="py-2.5 px-3 text-right w-14">Hapus</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5F4]">
                  {draft.pricing.comparisonRows.map((row, idx) => {
                    const syncRowToggleToFeatures = (
                      currentFeatures: string[],
                      nextRows: ComparisonFeatureRow[],
                      tier: 'sora' | 'dalkom' | 'kintsugi',
                      toggledLabel: string,
                      checked: boolean
                    ): string[] => {
                      const cleanTarget = toggledLabel.trim();
                      const cleanExisting = currentFeatures.map((f) => f.trim()).filter(Boolean);
                      if (!cleanTarget) return cleanExisting;
                      if (!checked) {
                        return cleanExisting.filter((f) => f !== cleanTarget);
                      }
                      if (cleanExisting.includes(cleanTarget)) {
                        return cleanExisting;
                      }
                      const rowLabelSet = new Set(nextRows.map((r) => r.label.trim()).filter(Boolean));
                      const customLines = cleanExisting.filter((f) => !rowLabelSet.has(f));
                      const orderedChecked = deriveFeaturesFromComparisonRows(nextRows, tier);
                      return [...orderedChecked, ...customLines];
                    };

                    const toggleTier = (tier: 'sora' | 'dalkom' | 'kintsugi', checked: boolean) => {
                      const nextRows = [...draft.pricing.comparisonRows];
                      nextRows[idx] = { ...row, [tier]: checked ? 'Ya' : 'Tidak' };
                      const nextFeatures = syncRowToggleToFeatures(
                        draft.pricing[tier].features ?? [],
                        nextRows,
                        tier,
                        row.label,
                        checked
                      );
                      setDraft({
                        ...draft,
                        pricing: {
                          ...draft.pricing,
                          comparisonRows: nextRows,
                          [tier]: {
                            ...draft.pricing[tier],
                            features: nextFeatures,
                          },
                        },
                      });
                    };

                    const renameRowLabel = (newLabel: string) => {
                      const oldClean = row.label.trim();
                      const newClean = newLabel.trim();
                      const nextRows = [...draft.pricing.comparisonRows];
                      nextRows[idx] = { ...row, label: newLabel };

                      const updateTierFeatures = (tier: 'sora' | 'dalkom' | 'kintsugi') => {
                        const existing = (draft.pricing[tier].features ?? []).map((f) => f.trim()).filter(Boolean);
                        if (!isComparisonCellChecked(row[tier])) return existing;
                        if (oldClean && existing.includes(oldClean)) {
                          return newClean
                            ? existing.map((f) => (f === oldClean ? newClean : f))
                            : existing.filter((f) => f !== oldClean);
                        }
                        if (newClean && !existing.includes(newClean)) {
                          return [...existing, newClean];
                        }
                        return existing;
                      };

                      setDraft({
                        ...draft,
                        pricing: {
                          ...draft.pricing,
                          comparisonRows: nextRows,
                          sora: { ...draft.pricing.sora, features: updateTierFeatures('sora') },
                          dalkom: { ...draft.pricing.dalkom, features: updateTierFeatures('dalkom') },
                          kintsugi: { ...draft.pricing.kintsugi, features: updateTierFeatures('kintsugi') },
                        },
                      });
                    };

                    const deleteRow = () => {
                      const cleanTarget = row.label.trim();
                      const filterFeatures = (list: string[]) =>
                        cleanTarget ? list.filter((f) => f.trim() !== cleanTarget) : list;
                      setDraft({
                        ...draft,
                        pricing: {
                          ...draft.pricing,
                          comparisonRows: draft.pricing.comparisonRows.filter((r) => r.id !== row.id),
                          sora: {
                            ...draft.pricing.sora,
                            features: filterFeatures(draft.pricing.sora.features ?? []),
                          },
                          dalkom: {
                            ...draft.pricing.dalkom,
                            features: filterFeatures(draft.pricing.dalkom.features ?? []),
                          },
                          kintsugi: {
                            ...draft.pricing.kintsugi,
                            features: filterFeatures(draft.pricing.kintsugi.features ?? []),
                          },
                        },
                      });
                    };

                    return (
                      <tr key={row.id} className="hover:bg-[#EEF3FB]/80">
                        <td className="py-2 px-3">
                          <input
                            type="text"
                            value={row.label}
                            onChange={(e) => renameRowLabel(e.target.value)}
                            className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#0F1B3D]"
                          />
                        </td>
                        {(['sora', 'dalkom', 'kintsugi'] as const).map((tier) => (
                          <td key={tier} className="py-2 px-3 text-center">
                            <label className="inline-flex items-center justify-center p-1.5 rounded-lg hover:bg-[#EEF3FB]/60 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={isComparisonCellChecked(row[tier])}
                                onChange={(e) => toggleTier(tier, e.target.checked)}
                                aria-label={`${row.label} — ${tier}`}
                                className="w-4 h-4 accent-[#2352C4] rounded cursor-pointer"
                              />
                            </label>
                          </td>
                        ))}
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={deleteRow}
                            className="p-1.5 rounded-lg border border-[#DCE5F4] text-rose-700 hover:bg-rose-50 cursor-pointer inline-flex"
                            aria-label="Hapus baris fitur"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Quick Per-Theme Promo Price & Badge Editor */}
          <section className="bg-white rounded-xl border border-[#DCE5F4] p-6 space-y-4">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold text-[#0F1B3D]">
                  Atur Harga Normal &amp; Promo (%) per Tema Katalog
                </h3>
                <p className="text-xs text-[#52607D] mt-0.5">
                  Cukup masukkan Harga Normal dan persentase promo — harga promo dan potongan hemat langsung terhitung otomatis.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#DCE5F4] bg-[#EEF3FB] px-3 py-2 shrink-0">
                <span className="text-[11px] font-medium text-[#0F1B3D]">Promo Semua Tema:</span>
                <div className="relative w-20">
                  <input
                    type="number"
                    min={0}
                    max={99}
                    value={bulkThemePromo}
                    onChange={(e) => setBulkThemePromo(e.target.value)}
                    placeholder="20"
                    className="w-full pl-2.5 pr-6 py-1 rounded-lg border border-[#2352C4]/35 bg-white text-xs font-mono-data font-semibold text-[#192D73]"
                  />
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[#2352C4]">
                    %
                  </span>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const pct = clampDiscountPercent(bulkThemePromo);
                    try {
                      for (const t of themes) {
                        await onSaveTheme({ ...t, discountPercent: pct });
                      }
                      onNotify(
                        pct > 0
                          ? `Promo ${pct}% berhasil diterapkan ke semua tema (${themes.length} tema).`
                          : `Promo berhasil dihapus dari semua tema.`
                      );
                    } catch (err) {
                      onNotify(
                        `Gagal menerapkan promo: ${err instanceof Error ? err.message : String(err)}`,
                        'error'
                      );
                    }
                  }}
                  className="px-3 py-1 rounded-lg bg-gradient-to-r from-[#192D73] to-[#2352C4] text-white text-xs font-medium cursor-pointer hover:brightness-110 transition"
                >
                  Terapkan
                </button>
              </div>
            </div>
            <div className="divide-y divide-[#DCE5F4] border border-[#DCE5F4] rounded-xl overflow-hidden">
              {themes.map((theme) => {
                const tp = resolveThemePricing(theme, draft.pricing);
                return (
                  <div
                    key={`${theme.id}-${theme.priceBasic}-${theme.priceExclusive}-${tp.discountPercent}`}
                    className="p-3.5 space-y-2 hover:bg-[#F8FAFC]"
                  >
                    <div className="grid sm:grid-cols-12 gap-3 items-end">
                      <div className="sm:col-span-3 min-w-0">
                        <p className="text-xs font-semibold text-[#0F1B3D] truncate">{theme.name}</p>
                        <p className="text-[11px] text-[#52607D]">{theme.regionLabel ?? theme.category}</p>
                      </div>
                      <div className="sm:col-span-3 space-y-0.5">
                        <label className="block text-[10px] text-[#52607D]">Harga Normal Mulai (Rp)</label>
                        <input
                          type="number"
                          min={0}
                          defaultValue={theme.priceBasic}
                          onBlur={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            if (val !== theme.priceBasic) {
                              onSaveTheme({ ...theme, priceBasic: val });
                              onNotify(`Harga normal "${theme.name}" diperbarui.`);
                            }
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-0.5">
                        <label className="block text-[10px] text-[#52607D]">Eksklusif (Rp)</label>
                        <input
                          type="number"
                          min={0}
                          defaultValue={theme.priceExclusive}
                          onBlur={(e) => {
                            const val = Math.max(0, Number(e.target.value) || 0);
                            if (val !== theme.priceExclusive) {
                              onSaveTheme({ ...theme, priceExclusive: val });
                              onNotify(`Harga eksklusif "${theme.name}" diperbarui.`);
                            }
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data"
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-0.5">
                        <label className="block text-[10px] font-medium text-[#192D73]">Promo (%)</label>
                        <div className="relative">
                          <input
                            type="number"
                            min={0}
                            max={99}
                            defaultValue={tp.discountPercent}
                            onBlur={(e) => {
                              const pct = clampDiscountPercent(e.target.value);
                              if (pct !== tp.discountPercent) {
                                onSaveTheme({ ...theme, discountPercent: pct });
                                onNotify(
                                  pct > 0
                                    ? `Promo ${pct}% diterapkan ke "${theme.name}".`
                                    : `Promo "${theme.name}" dihapus.`
                                );
                              }
                            }}
                            className="w-full pl-2.5 pr-6 py-1.5 rounded-lg border border-[#2352C4]/40 bg-white text-xs font-mono-data font-semibold text-[#192D73]"
                          />
                          <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[11px] font-semibold text-[#2352C4]">
                            %
                          </span>
                        </div>
                      </div>
                      <div className="sm:col-span-2 space-y-0.5">
                        <label className="block text-[10px] text-[#52607D]">Badge (Opsional)</label>
                        <input
                          type="text"
                          defaultValue={theme.customDesign?.badgeLabel ?? ''}
                          placeholder={tp.hasPromo ? `Promo ${tp.discountPercent}%` : 'Baru / Terlaris'}
                          onBlur={(e) => {
                            const val = e.target.value.trim();
                            if (val !== (theme.customDesign?.badgeLabel ?? '')) {
                              onSaveTheme({
                                ...theme,
                                customDesign: {
                                  ...(theme.customDesign ?? {}),
                                  badgeLabel: val || undefined,
                                },
                              });
                              onNotify(`Badge "${theme.name}" diperbarui.`);
                            }
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs"
                        />
                      </div>
                    </div>
                    <div className="sm:pl-[25%] flex flex-wrap items-center gap-2 text-[11px]">
                      {tp.hasPromo ? (
                        <>
                          <span className="px-1.5 py-0.5 rounded bg-gradient-to-r from-[#192D73] to-[#2352C4] text-white font-semibold">
                            -{tp.discountPercent}%
                          </span>
                          <span className="text-[#0F1B3D]">
                            Mulai:{' '}
                            <span className="line-through text-[#52607D] font-mono-data mr-1">
                              {formatRupiahPlain(tp.basic.normalPrice)}
                            </span>
                            <strong className="font-mono-data text-[#192D73]">
                              {formatRupiahPlain(tp.basic.finalPrice)}
                            </strong>
                          </span>
                          <span className="text-[#52607D]">·</span>
                          <span className="text-[#52607D]">
                            Eksklusif: <strong className="font-mono-data text-[#0F1B3D]">{formatRupiahPlain(tp.exclusive.finalPrice)}</strong>
                          </span>
                          <span className="text-[#2352C4] font-medium">
                            (Hemat {formatRupiahPlain(tp.basic.savings)})
                          </span>
                        </>
                      ) : (
                        <span className="text-[#52607D]">
                          Harga normal aktif: {formatRupiahPlain(tp.basic.normalPrice)} (Eksklusif {formatRupiahPlain(tp.exclusive.normalPrice)})
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      )}

      {/* SECTION 4B: CLIENT GUIDE ("Sudah Memesan? Kelola Undangan Anda") */}
      {!isThemesOnly && section === 'guide' && (() => {
        const guide = draft.clientGuide ?? DEFAULT_SITE_CONTENT.clientGuide!;
        const updateGuide = (patch: Partial<typeof guide>) =>
          setDraft({ ...draft, clientGuide: { ...guide, ...patch } });
        return (
          <section className="bg-white rounded-xl border border-[#DCE5F4] p-6 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">Bagian Panduan Klien (&ldquo;Sudah Memesan?&rdquo;)</h3>
                <p className="text-xs text-[#52607D] mt-0.5">
                  Atur judul, langkah-langkah panduan, tombol masuk Client Portal, dan teks bantuan admin di bagian bawah beranda.
                </p>
              </div>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-[#52607D] cursor-pointer">
                <input
                  type="checkbox"
                  checked={guide.visible !== false}
                  onChange={(e) => updateGuide({ visible: e.target.checked })}
                  className="accent-[#192D73]"
                />
                Tampilkan Seksi Ini
              </label>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#52607D]">Teks Kecil Atas (Eyebrow)</label>
                <input
                  type="text"
                  value={guide.eyebrow}
                  onChange={(e) => updateGuide({ eyebrow: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#52607D]">Judul Utama Seksi</label>
                <input
                  type="text"
                  value={guide.heading}
                  onChange={(e) => updateGuide({ heading: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
            </div>

            <div className="space-y-3 pt-2 border-t border-[#DCE5F4]">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-semibold uppercase tracking-wider text-[#52607D]">
                  Langkah Panduan
                </h4>
                <button
                  type="button"
                  onClick={() =>
                    updateGuide({
                      steps: [
                        ...guide.steps,
                        {
                          id: `cg-${Date.now()}`,
                          num: String(guide.steps.length + 1).padStart(2, '0'),
                          title: 'Langkah Baru',
                          desc: 'Deskripsi singkat langkah untuk klien.',
                        },
                      ],
                    })
                  }
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2352C4] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Langkah
                </button>
              </div>

              <div className="grid md:grid-cols-3 gap-3.5">
                {guide.steps.map((step, idx) => (
                  <div
                    key={step.id || idx}
                    className="p-4 rounded-xl border border-[#DCE5F4] bg-[#F8FAFC] space-y-2.5 relative"
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={step.num}
                        onChange={(e) => {
                          const next = [...guide.steps];
                          next[idx] = { ...step, num: e.target.value };
                          updateGuide({ steps: next });
                        }}
                        className="w-16 px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data font-semibold text-[#2352C4]"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateGuide({
                            steps: guide.steps.filter((_, i) => i !== idx),
                          })
                        }
                        className="ml-auto p-1.5 rounded-lg text-rose-700 hover:bg-rose-50 cursor-pointer"
                        aria-label="Hapus langkah"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <input
                      type="text"
                      value={step.title}
                      onChange={(e) => {
                        const next = [...guide.steps];
                        next[idx] = { ...step, title: e.target.value };
                        updateGuide({ steps: next });
                      }}
                      placeholder="Judul langkah"
                      className="w-full px-3 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-sm font-medium"
                    />
                    <textarea
                      rows={3}
                      value={step.desc}
                      onChange={(e) => {
                        const next = [...guide.steps];
                        next[idx] = { ...step, desc: e.target.value };
                        updateGuide({ steps: next });
                      }}
                      placeholder="Penjelasan langkah"
                      className="w-full px-3 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs resize-none leading-relaxed"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-[#DCE5F4]">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#52607D]">
                  Teks Tombol Utama
                </label>
                <input
                  type="text"
                  value={guide.ctaLabel}
                  onChange={(e) => updateGuide({ ctaLabel: e.target.value })}
                  placeholder="Masuk ke Client Portal"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#52607D]">
                  Teks Link Bantuan WhatsApp
                </label>
                <input
                  type="text"
                  value={guide.helpLabel}
                  onChange={(e) => updateGuide({ helpLabel: e.target.value })}
                  placeholder="Lupa link / belum dapat akses? Hubungi Admin"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
            </div>
          </section>
        );
      })()}

      {/* SECTION 5: ORDER FORM, FOOTER & FLOATING WA */}
      {!isThemesOnly && section === 'footer' && (
        <div className="space-y-6">
          <section className="bg-white rounded-xl border border-[#DCE5F4] p-6 space-y-5">
            <div>
              <h3 className="text-sm font-semibold">Formulir Pemesanan Publik (Modal Order)</h3>
              <p className="text-xs text-[#52607D] mt-0.5">
                Sesuaikan judul, label kolom input, teks tombol kirim, dan pesan sukses saat calon klien memesan.
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#52607D]">Judul Formulir</label>
                <input
                  type="text"
                  value={draft.orderForm?.title ?? DEFAULT_SITE_CONTENT.orderForm!.title}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      orderForm: {
                        ...(draft.orderForm ?? DEFAULT_SITE_CONTENT.orderForm!),
                        title: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#52607D]">Subjudul Formulir</label>
                <input
                  type="text"
                  value={draft.orderForm?.subtitle ?? DEFAULT_SITE_CONTENT.orderForm!.subtitle}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      orderForm: {
                        ...(draft.orderForm ?? DEFAULT_SITE_CONTENT.orderForm!),
                        subtitle: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              {(
                [
                  { key: 'nameLabel', label: 'Label Kolom Nama' },
                  { key: 'waLabel', label: 'Label Kolom WhatsApp' },
                  { key: 'themeLabel', label: 'Label Kolom Tema' },
                  { key: 'packageLabel', label: 'Label Kolom Paket' },
                  { key: 'dateLabel', label: 'Label Kolom Tanggal' },
                  { key: 'notesLabel', label: 'Label Kolom Catatan' },
                ] as const
              ).map((field) => (
                <div key={field.key} className="space-y-1">
                  <label className="block text-[11px] text-[#52607D]">{field.label}</label>
                  <input
                    type="text"
                    value={draft.orderForm?.[field.key] ?? DEFAULT_SITE_CONTENT.orderForm![field.key]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        orderForm: {
                          ...(draft.orderForm ?? DEFAULT_SITE_CONTENT.orderForm!),
                          [field.key]: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                  />
                </div>
              ))}
            </div>

            <div className="grid sm:grid-cols-3 gap-3 pt-2 border-t border-[#DCE5F4]">
              <div className="space-y-1">
                <label className="block text-[11px] text-[#52607D]">Teks Tombol Kirim</label>
                <input
                  type="text"
                  value={
                    draft.orderForm?.submitButtonLabel ??
                    DEFAULT_SITE_CONTENT.orderForm!.submitButtonLabel
                  }
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      orderForm: {
                        ...(draft.orderForm ?? DEFAULT_SITE_CONTENT.orderForm!),
                        submitButtonLabel: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs font-medium"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] text-[#52607D]">Judul Pesan Sukses</label>
                <input
                  type="text"
                  value={draft.orderForm?.successTitle ?? DEFAULT_SITE_CONTENT.orderForm!.successTitle}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      orderForm: {
                        ...(draft.orderForm ?? DEFAULT_SITE_CONTENT.orderForm!),
                        successTitle: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-[11px] text-[#52607D]">Teks Tombol Konfirmasi WA</label>
                <input
                  type="text"
                  value={
                    draft.orderForm?.waConfirmButtonLabel ??
                    DEFAULT_SITE_CONTENT.orderForm!.waConfirmButtonLabel
                  }
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      orderForm: {
                        ...(draft.orderForm ?? DEFAULT_SITE_CONTENT.orderForm!),
                        waConfirmButtonLabel: e.target.value,
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                />
              </div>
            </div>
            <div className="pt-4 border-t border-[#DCE5F4] space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#52607D]">
                Popup Pilihan Awal (2 Tombol) &amp; Form Tanya Undangan
              </h4>
              <div className="grid sm:grid-cols-3 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#52607D]">Tombol 1 (Pesan Langsung)</label>
                  <input
                    type="text"
                    value={
                      draft.orderForm?.directOptionLabel ??
                      DEFAULT_SITE_CONTENT.orderForm!.directOptionLabel!
                    }
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        orderForm: {
                          ...(draft.orderForm ?? DEFAULT_SITE_CONTENT.orderForm!),
                          directOptionLabel: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#52607D]">Tombol 2 (Tanya Undangan)</label>
                  <input
                    type="text"
                    value={
                      draft.orderForm?.inquiryOptionLabel ??
                      DEFAULT_SITE_CONTENT.orderForm!.inquiryOptionLabel!
                    }
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        orderForm: {
                          ...(draft.orderForm ?? DEFAULT_SITE_CONTENT.orderForm!),
                          inquiryOptionLabel: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#52607D]">Teks Tombol Kembali</label>
                  <input
                    type="text"
                    value={
                      draft.orderForm?.backLabel ?? DEFAULT_SITE_CONTENT.orderForm!.backLabel!
                    }
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        orderForm: {
                          ...(draft.orderForm ?? DEFAULT_SITE_CONTENT.orderForm!),
                          backLabel: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-3">
                {(
                  [
                    { key: 'inquiryTitle', label: 'Judul Form Tanya' },
                    { key: 'inquiryNameLabel', label: 'Label Nama' },
                    { key: 'inquiryWaLabel', label: 'Label WhatsApp' },
                    { key: 'inquiryThemeLabel', label: 'Label Tema' },
                    { key: 'inquiryPackageLabel', label: 'Label Paket' },
                    { key: 'inquirySubmitLabel', label: 'Tombol Kirim WA' },
                  ] as const
                ).map((field) => (
                  <div key={field.key} className="space-y-1">
                    <label className="block text-[11px] text-[#52607D]">{field.label}</label>
                    <input
                      type="text"
                      value={
                        draft.orderForm?.[field.key] ??
                        DEFAULT_SITE_CONTENT.orderForm![field.key] ??
                        ''
                      }
                      onChange={(e) =>
                        setDraft({
                          ...draft,
                          orderForm: {
                            ...(draft.orderForm ?? DEFAULT_SITE_CONTENT.orderForm!),
                            [field.key]: e.target.value,
                          },
                        })
                      }
                      className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                    />
                  </div>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#52607D]">Label Kolom Pertanyaan</label>
                  <input
                    type="text"
                    value={
                      draft.orderForm?.inquiryQuestionLabel ??
                      DEFAULT_SITE_CONTENT.orderForm!.inquiryQuestionLabel!
                    }
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        orderForm: {
                          ...(draft.orderForm ?? DEFAULT_SITE_CONTENT.orderForm!),
                          inquiryQuestionLabel: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] text-[#52607D]">Placeholder Pertanyaan</label>
                  <input
                    type="text"
                    value={
                      draft.orderForm?.inquiryPlaceholder ??
                      DEFAULT_SITE_CONTENT.orderForm!.inquiryPlaceholder!
                    }
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        orderForm: {
                          ...(draft.orderForm ?? DEFAULT_SITE_CONTENT.orderForm!),
                          inquiryPlaceholder: e.target.value,
                        },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] text-[#52607D]">
                  Pilihan Pertanyaan Cepat (1 baris = 1 tombol)
                </label>
                <textarea
                  rows={3}
                  value={(
                    draft.orderForm?.inquiryQuickPrompts ??
                    DEFAULT_SITE_CONTENT.orderForm!.inquiryQuickPrompts ??
                    []
                  ).join('\n')}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      orderForm: {
                        ...(draft.orderForm ?? DEFAULT_SITE_CONTENT.orderForm!),
                        inquiryQuickPrompts: e.target.value.split('\n'),
                      },
                    })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs leading-relaxed"
                />
              </div>
            </div>
          </section>

          <section className="bg-white rounded-xl border border-[#DCE5F4] p-6 space-y-5">
            <h3 className="text-sm font-semibold">Footer &amp; Tombol Mengambang</h3>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#52607D]">
                Deskripsi Singkat di Footer
              </label>
              <textarea
                rows={2}
                value={draft.footer.description}
                onChange={(e) =>
                  setDraft({ ...draft, footer: { ...draft.footer, description: e.target.value } })
                }
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] text-sm resize-none"
              />
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#52607D]">Teks Copyright</label>
                <input
                  type="text"
                  value={draft.footer.copyrightText}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      footer: { ...draft.footer, copyrightText: e.target.value },
                    })
                  }
                  placeholder="© 2027 YouthCreative Studio"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#52607D]">
                  Label Link Portal di Footer
                </label>
                <input
                  type="text"
                  value={draft.footer.portalLabel ?? 'Client Portal'}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      footer: { ...draft.footer, portalLabel: e.target.value },
                    })
                  }
                  placeholder="Client Portal"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <label className="block text-xs font-medium text-[#52607D]">
                    Label Tombol Mengambang
                  </label>
                  <label className="inline-flex items-center gap-1.5 text-xs text-[#52607D] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={draft.showFloatingWa !== false}
                      onChange={(e) => setDraft({ ...draft, showFloatingWa: e.target.checked })}
                      className="accent-[#2352C4]"
                    />
                    Tampilkan
                  </label>
                </div>
                <input
                  type="text"
                  value={draft.floatingWaLabel}
                  onChange={(e) => setDraft({ ...draft, floatingWaLabel: e.target.value })}
                  placeholder="Pesan Undangan"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#52607D]">
                  Prefix Saat Tema Dipilih
                </label>
                <input
                  type="text"
                  value={draft.floatingWaSelectedPrefix ?? 'Pesan: '}
                  onChange={(e) =>
                    setDraft({ ...draft, floatingWaSelectedPrefix: e.target.value })
                  }
                  placeholder="Pesan: "
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
            </div>
          </section>
        </div>
      )}

      {!isThemesOnly && (
        <div className="bg-white rounded-xl border border-[#DCE5F4] p-4 sm:px-6 flex flex-wrap items-center justify-between gap-3 text-[#0F1B3D] shadow-xs">
          <div className="text-xs text-[#52607D]">
            {hasUnsavedChanges ? (
              <span className="font-medium text-amber-800">
                Ada perubahan yang belum disimpan ke website publik.
              </span>
            ) : (
              <span>Semua perubahan website publik sudah tersimpan.</span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSavingContent}
              onClick={async () => {
                if (hasUnsavedChanges) {
                  const ok = await handleSaveContent();
                  if (!ok) return;
                }
                onPreviewHome();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-medium text-[#0F1B3D] hover:bg-[#EEF3FB] cursor-pointer transition-colors disabled:opacity-60"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#2352C4]" />
              {hasUnsavedChanges ? 'Simpan & Lihat Beranda' : 'Lihat Beranda'}
            </button>
            <button
              type="button"
              disabled={isSavingContent}
              onClick={handleSaveContent}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg yc-brand-btn text-white text-xs font-semibold hover:opacity-95 cursor-pointer shadow-sm disabled:opacity-60"
            >
              {isSavingContent ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {isSavingContent ? 'Menyimpan...' : 'Simpan Website'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
