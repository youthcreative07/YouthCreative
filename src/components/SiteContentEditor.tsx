import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ExternalLink,
  Globe,
  Image as ImageIcon,
  Layers,
  LayoutTemplate,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Tag,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import {
  ANIMATION_LABEL_MAP,
  ASSET_IMAGES,
  DEFAULT_SITE_CONTENT,
  IMAGE_PRESET_OPTIONS,
  LAYOUT_ARCHETYPE_LABELS,
} from '../data/seed';
import { slugify } from '../lib/storage';
import type {
  AdatRegionKey,
  ComparisonFeatureRow,
  Invitation,
  SiteContent,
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
  onSaveSiteContent: (content: SiteContent) => void;
  onSaveTheme: (theme: ThemeTemplate) => void;
  onDeleteTheme: (themeId: string) => void;
  onPreviewHome: () => void;
  onNotify: (message: string) => void;
}

type EditorSection = 'brand' | 'hero' | 'catalog' | 'pricing' | 'footer';

const THEME_CATEGORIES: ThemeCategory[] = ['Minimalis', 'Adat', 'Animasi', 'Modern', 'Luxury'];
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

function readHeroImageFile(
  file: File,
  onLoad: (dataUrl: string) => void,
  onError: (msg: string) => void
) {
  if (!file.type.startsWith('image/')) {
    onError('Pilih file gambar (JPG, PNG, atau WebP).');
    return;
  }
  if (file.size > 10 * 1024 * 1024) {
    onError('Ukuran file gambar maksimal 10 MB.');
    return;
  }

  const fallbackRead = () => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onLoad(reader.result);
    };
    reader.onerror = () => onError('Gagal membaca file gambar.');
    reader.readAsDataURL(file);
  };

  if (file.size <= 350 * 1024 || file.type === 'image/svg+xml') {
    fallbackRead();
    return;
  }

  const objectUrl = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    try {
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        fallbackRead();
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      const webpDataUrl = canvas.toDataURL('image/webp', 0.86);
      const resultUrl =
        webpDataUrl.startsWith('data:image/webp')
          ? webpDataUrl
          : canvas.toDataURL('image/jpeg', 0.86);
      URL.revokeObjectURL(objectUrl);
      onLoad(resultUrl);
    } catch {
      URL.revokeObjectURL(objectUrl);
      fallbackRead();
    }
  };
  img.onerror = () => {
    URL.revokeObjectURL(objectUrl);
    fallbackRead();
  };
  img.src = objectUrl;
}

function readLogoImageFile(
  file: File,
  onLoad: (dataUrl: string) => void,
  onError: (msg: string) => void
) {
  if (!file.type.startsWith('image/')) {
    onError('Pilih file gambar logo (PNG, SVG, WebP, atau JPG).');
    return;
  }
  if (file.size > 5 * 1024 * 1024) {
    onError('Ukuran file logo maksimal 5 MB.');
    return;
  }

  const fallbackRead = () => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onLoad(reader.result);
    };
    reader.onerror = () => onError('Gagal membaca file logo.');
    reader.readAsDataURL(file);
  };

  if (file.size <= 350 * 1024 || file.type === 'image/svg+xml') {
    fallbackRead();
    return;
  }

  const objectUrl = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    try {
      const maxDim = 512;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        fallbackRead();
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      // Preserve alpha transparency for PNG/WebP logos
      const resultUrl = canvas.toDataURL('image/png');
      URL.revokeObjectURL(objectUrl);
      onLoad(resultUrl);
    } catch {
      URL.revokeObjectURL(objectUrl);
      fallbackRead();
    }
  };
  img.onerror = () => {
    URL.revokeObjectURL(objectUrl);
    fallbackRead();
  };
  img.src = objectUrl;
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
}) => {
  const [section, setSection] = useState<EditorSection>('brand');
  const [draft, setDraft] = useState<SiteContent>(() => structuredClone(siteContent));
  const [editingTheme, setEditingTheme] = useState<ThemeTemplate | null>(null);
  const [isNewTheme, setIsNewTheme] = useState(false);
  const [logoPreviewFailed, setLogoPreviewFailed] = useState(false);
  const heroUploadRef = useRef<HTMLInputElement | null>(null);
  const logoUploadRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setDraft(structuredClone(siteContent));
  }, [siteContent]);

  useEffect(() => {
    setLogoPreviewFailed(false);
  }, [draft.studioLogoUrl]);

  const heroVisualMode = draft.hero.visualMode === 'latest-mockup' ? 'latest-mockup' : 'image';
  const heroMockupTheme = resolveHeroMockupTheme(themes, draft.hero.mockupThemeId);
  const heroMockupInvitation = resolveThemeInvitation(heroMockupTheme, invitations);

  const handleSaveContent = () => {
    const cleaned: SiteContent = {
      ...draft,
      studioName: draft.studioName.trim() || DEFAULT_SITE_CONTENT.studioName,
      studioLogoUrl: (draft.studioLogoUrl ?? '').trim(),
      whatsappNumber: draft.whatsappNumber.trim() || DEFAULT_SITE_CONTENT.whatsappNumber,
      hero: {
        ...draft.hero,
        imageUrl: draft.hero.imageUrl.trim() || ASSET_IMAGES.heroEditorial,
        stats: draft.hero.stats.filter((s) => s.value.trim() || s.label.trim()),
      },
      pricing: {
        ...draft.pricing,
        basic: {
          ...draft.pricing.basic,
          features: draft.pricing.basic.features.map((f) => f.trim()).filter(Boolean),
        },
        exclusive: {
          ...draft.pricing.exclusive,
          features: draft.pricing.exclusive.features.map((f) => f.trim()).filter(Boolean),
        },
        comparisonRows: draft.pricing.comparisonRows.filter((r) => r.label.trim()),
      },
    };
    setDraft(cleaned);
    onSaveSiteContent(cleaned);
    onNotify('Perubahan seluruh website berhasil disimpan.');
  };

  const handleResetDefault = () => {
    const fresh = structuredClone(DEFAULT_SITE_CONTENT);
    setDraft(fresh);
    onSaveSiteContent(fresh);
    onNotify('Konten website dikembalikan ke bawaan awal.');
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

  const handleSaveThemeForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTheme) return;
    if (!editingTheme.name.trim()) {
      onNotify('Nama tema wajib diisi.');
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
    onSaveTheme(saved);
    setEditingTheme(null);
    setIsNewTheme(false);
    onNotify(`Tema "${saved.name}" berhasil disimpan.`);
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
    const row: ComparisonFeatureRow = {
      id: `cmp-${Date.now()}`,
      label: 'Fitur baru',
      basic: 'no',
      exclusive: 'yes',
    };
    setDraft((prev) => ({
      ...prev,
      pricing: {
        ...prev.pricing,
        comparisonRows: [...prev.pricing.comparisonRows, row],
      },
    }));
  };

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="bg-white rounded-xl border border-[#E5DFD5] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-display text-2xl sm:text-3xl font-medium">
            Edit Seluruh Website (Manual)
          </h2>
          <p className="text-xs text-[#665F55]">
            Ubah nama brand, menu, foto hero, katalog tema, harga paket, tabel fitur, hingga footer
            secara bebas tanpa menyentuh kode.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleResetDefault}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs font-medium text-[#57524A] hover:bg-[#F5F3EE] cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Reset Default
          </button>
          <button
            type="button"
            onClick={onPreviewHome}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D1C6] bg-[#FAF9F6] text-xs font-medium text-[#181715] hover:bg-[#EFECE5] cursor-pointer"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            Lihat Beranda
          </button>
          <button
            type="button"
            onClick={handleSaveContent}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs font-medium hover:bg-[#2F2D29] cursor-pointer"
          >
            <Save className="w-3.5 h-3.5" />
            Simpan Website
          </button>
        </div>
      </div>

      {/* Section tabs */}
      <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-lg bg-[#EAE6DC] border border-[#DDD7CB] w-fit max-w-full">
        {(
          [
            { id: 'brand', label: 'Brand & Menu', icon: Globe },
            { id: 'hero', label: 'Hero & Foto Utama', icon: LayoutTemplate },
            { id: 'catalog', label: `Katalog & Tema (${themes.length})`, icon: Layers },
            { id: 'pricing', label: 'Harga & Fitur', icon: Tag },
            { id: 'footer', label: 'Footer & WA', icon: Type },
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
                  ? 'bg-white text-[#181715] shadow-xs'
                  : 'text-[#5C574E] hover:text-[#181715]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* SECTION 1: BRAND & NAVIGATION */}
      {section === 'brand' && (
        <section className="bg-white rounded-xl border border-[#E5DFD5] p-6 space-y-6">
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#4A463F]">
                Nama Studio / Brand
              </label>
              <input
                type="text"
                value={draft.studioName}
                onChange={(e) => setDraft({ ...draft, studioName: e.target.value })}
                placeholder="Contoh: YouthCreative"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] text-sm focus:outline-none focus:border-[#181715]"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#4A463F]">
                Nomor WhatsApp Bisnis (Pemesanan)
              </label>
              <input
                type="tel"
                value={draft.whatsappNumber}
                onChange={(e) => setDraft({ ...draft, whatsappNumber: e.target.value })}
                placeholder="6281234567890 atau 0812..."
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] text-sm font-mono-data focus:outline-none focus:border-[#181715]"
              />
            </div>
          </div>

          {/* Studio Logo Upload & Live Navbar Preview */}
          <div className="pt-5 border-t border-[#EFECE5] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">Logo Brand Website (Navbar Atas)</h3>
                <p className="text-xs text-[#665F55] mt-0.5">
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
              <div className="md:col-span-5 rounded-xl border border-[#E5DFD5] bg-[#FAF9F6] p-4 space-y-2">
                <p className="text-[11px] text-[#665F55]">Pratinjau Navbar Atas</p>
                <div className="h-12 px-3.5 rounded-lg bg-white border border-[#E5DFD5] flex items-center gap-2.5 overflow-hidden">
                  {draft.studioLogoUrl && !logoPreviewFailed ? (
                    <img
                      src={draft.studioLogoUrl}
                      alt={`Logo ${draft.studioName}`}
                      referrerPolicy="no-referrer"
                      onError={() => setLogoPreviewFailed(true)}
                      className="h-8 w-auto max-w-[72px] object-contain shrink-0"
                    />
                  ) : (
                    <span className="w-8 h-8 rounded-md border border-dashed border-[#D8D1C6] bg-[#FAF9F6] flex items-center justify-center text-[#9A9284] shrink-0">
                      <ImageIcon className="w-4 h-4" />
                    </span>
                  )}
                  <span className="font-display text-xl font-semibold tracking-tight text-[#181715] truncate">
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
                    className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs font-medium hover:bg-[#2F2D29] transition-colors cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {draft.studioLogoUrl ? 'Ganti Logo Sendiri' : 'Upload Logo Sendiri'}
                  </button>
                  <span className="text-[11px] text-[#665F55]">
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
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data focus:outline-none focus:border-[#181715]"
                />
              </div>
            </div>
          </div>

          <div className="pt-5 border-t border-[#EFECE5] space-y-3">
            <h3 className="text-sm font-semibold">Label Menu Navigasi Atas</h3>
            <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-3">
              {(
                [
                  { key: 'catalogLabel', label: 'Menu Katalog' },
                  { key: 'pricingLabel', label: 'Menu Harga' },
                  { key: 'demoLabel', label: 'Menu Contoh' },
                  { key: 'adminLabel', label: 'Menu Admin' },
                  { key: 'ctaLabel', label: 'Tombol CTA Header' },
                ] as const
              ).map((field) => (
                <div key={field.key} className="space-y-1">
                  <label className="block text-[11px] text-[#665F55]">{field.label}</label>
                  <input
                    type="text"
                    value={draft.nav[field.key]}
                    onChange={(e) =>
                      setDraft({
                        ...draft,
                        nav: { ...draft.nav, [field.key]: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm focus:outline-none focus:border-[#181715]"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* SECTION 2: HERO & STATS */}
      {section === 'hero' && (
        <section className="bg-white rounded-xl border border-[#E5DFD5] p-6 space-y-6">
          <div className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#4A463F]">
                  Teks Kecil Atas (Eyebrow)
                </label>
                <input
                  type="text"
                  value={draft.hero.eyebrow}
                  onChange={(e) =>
                    setDraft({ ...draft, hero: { ...draft.hero, eyebrow: e.target.value } })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] text-sm"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#4A463F]">
                  Judul Utama (Headline)
                </label>
                <textarea
                  rows={2}
                  value={draft.hero.headline}
                  onChange={(e) =>
                    setDraft({ ...draft, hero: { ...draft.hero, headline: e.target.value } })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] text-sm font-display text-lg resize-none"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#4A463F]">
                  Deskripsi Pendamping
                </label>
                <textarea
                  rows={3}
                  value={draft.hero.subheadline}
                  onChange={(e) =>
                    setDraft({ ...draft, hero: { ...draft.hero, subheadline: e.target.value } })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] text-sm resize-none"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A463F]">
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
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A463F]">
                    Teks Tombol Kedua (WA)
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
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                  />
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <label className="flex items-center gap-1.5 text-xs font-medium text-[#4A463F]">
                  <ImageIcon className="w-3.5 h-3.5" />
                  Visual Utama Hero
                </label>
                <span className="text-[11px] text-[#7D6540] font-medium">
                  {heroVisualMode === 'latest-mockup' ? 'Mode Mockup Desain' : 'Mode Gambar Sendiri'}
                </span>
              </div>

              {/* Mode Switcher: Upload Foto Sendiri vs Mockup Desain Terbaru */}
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#EFECE5] border border-[#DDD7CB]">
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
                      ? 'bg-white text-[#181715] shadow-xs'
                      : 'text-[#5C574E] hover:text-[#181715]'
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
                      ? 'bg-white text-[#181715] shadow-xs'
                      : 'text-[#5C574E] hover:text-[#181715]'
                  }`}
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Mockup Terbaru
                </button>
              </div>

              {/* Live Preview Box */}
              <div className="aspect-[4/3] rounded-xl overflow-hidden border border-[#E5DFD5] bg-[#EFECE5]">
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
                      className="flex-1 inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs font-medium hover:bg-[#2F2D29] transition-colors cursor-pointer"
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
                        className="inline-flex items-center gap-1 px-3 py-2.5 rounded-lg border border-[#D8D1C6] bg-[#FAF9F6] text-xs text-[#4A463F] hover:bg-[#EFECE5] cursor-pointer"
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
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data"
                  />

                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        setDraft({ ...draft, hero: { ...draft.hero, imageUrl: e.target.value } });
                      }
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#E5DFD5] bg-[#FAF9F6] text-xs text-[#57524A]"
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
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs"
                  />
                </div>
              ) : (
                <div className="space-y-2.5 p-3 rounded-lg border border-[#E5DFD5] bg-[#FAF9F6]">
                  <div className="space-y-1">
                    <label className="block text-[11px] font-medium text-[#4A463F]">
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
                      className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] bg-white text-xs text-[#181715]"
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
                  <p className="text-[11px] text-[#665F55] leading-relaxed">
                    Setiap kali Anda membuat desain baru dari nol atau menyimpan perubahan tema di
                    Canva Studio, mockup terbaru otomatis tampil di bagian utama Hero beranda.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Proof Stats */}
          <div className="pt-5 border-t border-[#EFECE5] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Baris Poin Keunggulan (di bawah Hero)</h3>
              <button
                type="button"
                onClick={addStat}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#7D6540] hover:underline cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Poin
              </button>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              {draft.hero.stats.map((stat, idx) => (
                <div
                  key={stat.id}
                  className="p-3 rounded-lg border border-[#E5DFD5] bg-[#FAF9F6] grid grid-cols-[110px_1fr_auto] gap-2 items-center"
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
                    className="px-2.5 py-1.5 rounded-md border border-[#D8D1C6] bg-white text-sm font-medium"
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
                    className="px-2.5 py-1.5 rounded-md border border-[#D8D1C6] bg-white text-xs"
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
      {section === 'catalog' && (
        <div className="space-y-6">
          <section className="bg-white rounded-xl border border-[#E5DFD5] p-6 space-y-4">
            <h3 className="text-sm font-semibold">Judul &amp; Deskripsi Katalog</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs text-[#665F55]">Judul Bagian Katalog</label>
                <input
                  type="text"
                  value={draft.catalog.heading}
                  onChange={(e) =>
                    setDraft({ ...draft, catalog: { ...draft.catalog, heading: e.target.value } })
                  }
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] text-sm"
                />
              </div>
              <div className="space-y-1">
                <label className="block text-xs text-[#665F55]">Deskripsi Katalog</label>
                <textarea
                  rows={2}
                  value={draft.catalog.description}
                  onChange={(e) =>
                    setDraft({
                      ...draft,
                      catalog: { ...draft.catalog, description: e.target.value },
                    })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm resize-none"
                />
              </div>
            </div>
          </section>

          <section className="bg-white rounded-xl border border-[#E5DFD5] overflow-hidden">
            <div className="p-5 border-b border-[#E5DFD5] flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">Daftar Tema Katalog</h3>
                <p className="text-xs text-[#665F55]">
                  Tambah, ubah harga, foto thumbnail, atau hapus tema yang tampil di beranda.
                </p>
              </div>
              <button
                type="button"
                onClick={handleStartNewTheme}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs font-medium hover:bg-[#2F2D29] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Tema
              </button>
            </div>

            <div className="divide-y divide-[#EFECE5]">
              {themes.map((theme) => (
                <div
                  key={theme.id}
                  className="p-4 flex flex-wrap sm:flex-nowrap items-center justify-between gap-4 hover:bg-[#FAF9F6]"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-12 h-16 rounded-md overflow-hidden border border-[#E5DFD5] shrink-0 bg-[#EFECE5]">
                      <ResilientImage
                        src={theme.thumbnail}
                        alt={theme.name}
                        className="w-full h-full object-cover"
                        fallbackLabel={theme.name}
                      />
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-sm text-[#181715] truncate">{theme.name}</p>
                      <p className="text-xs text-[#665F55] font-mono-data">
                        {theme.category} · Basic Rp{theme.priceBasic.toLocaleString('id-ID')} ·
                        Eksklusif Rp{theme.priceExclusive.toLocaleString('id-ID')}
                      </p>
                      <p className="text-xs text-[#736C62] line-clamp-1">{theme.description}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setIsNewTheme(false);
                        setEditingTheme(structuredClone(theme));
                      }}
                      className="px-3 py-1.5 rounded-md border border-[#D8D1C6] text-xs font-medium hover:bg-[#EFECE5] cursor-pointer"
                    >
                      Edit Tema
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (themes.length <= 1) {
                          onNotify('Minimal harus ada 1 tema aktif.');
                          return;
                        }
                        onDeleteTheme(theme.id);
                        onNotify(`Tema "${theme.name}" dihapus.`);
                      }}
                      className="p-1.5 rounded-md border border-[#E5DFD5] text-rose-700 hover:bg-rose-50 cursor-pointer"
                      aria-label={`Hapus ${theme.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Theme editor inline form */}
          {editingTheme && (
            <form
              onSubmit={handleSaveThemeForm}
              className="bg-white rounded-xl border border-[#B5945B] p-6 space-y-5 animate-fade-in"
            >
              <div className="flex items-center justify-between border-b border-[#EFECE5] pb-3">
                <h3 className="font-display text-2xl font-medium">
                  {isNewTheme ? 'Tambah Tema Baru' : `Edit Tema: ${editingTheme.name}`}
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingTheme(null)}
                  className="text-xs text-[#665F55] hover:text-[#181715] cursor-pointer"
                >
                  Tutup
                </button>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="space-y-1 sm:col-span-2">
                  <label className="block text-xs font-medium text-[#4A463F]">Nama Tema *</label>
                  <input
                    type="text"
                    required
                    value={editingTheme.name}
                    onChange={(e) => setEditingTheme({ ...editingTheme, name: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A463F]">Kategori</label>
                  <select
                    value={editingTheme.category}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        category: e.target.value as ThemeCategory,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm bg-white"
                  >
                    {THEME_CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A463F]">
                    Slug Demo Preview
                  </label>
                  <select
                    value={editingTheme.sampleSlug}
                    onChange={(e) =>
                      setEditingTheme({ ...editingTheme, sampleSlug: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm bg-white"
                  >
                    {invitations.map((inv) => (
                      <option key={inv.id} value={inv.slug}>
                        /{inv.slug} ({inv.groom.nickname} &amp; {inv.bride.nickname})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A463F]">
                    Harga Basic (Rupiah)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingTheme.priceBasic}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        priceBasic: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm font-mono-data"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A463F]">
                    Harga Eksklusif (Rupiah)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={editingTheme.priceExclusive}
                    onChange={(e) =>
                      setEditingTheme({
                        ...editingTheme,
                        priceExclusive: Number(e.target.value) || 0,
                      })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm font-mono-data"
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A463F]">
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
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm bg-white"
                  >
                    {(Object.keys(ANIMATION_LABEL_MAP) as ThemeAnimationPreset[]).map((key) => (
                      <option key={key} value={key}>
                        {ANIMATION_LABEL_MAP[key]}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A463F]">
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
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm bg-white"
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
                  <label className="block text-xs font-medium text-[#4A463F]">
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
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs bg-white font-mono-data"
                  >
                    {COVER_VARIANTS.map((v) => (
                      <option key={v} value={v}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A463F]">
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
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs bg-white font-mono-data"
                  >
                    {ORNAMENT_STYLES.map((o) => (
                      <option key={o} value={o}>
                        {o}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-medium text-[#4A463F]">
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
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs bg-white font-mono-data"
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
                <label className="block text-xs font-medium text-[#4A463F]">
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
                  className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs bg-white"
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
                  <label className="block text-xs font-medium text-[#4A463F]">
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
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs bg-white"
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
                  <label className="block text-xs font-medium text-[#4A463F]">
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
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#4A463F]">Deskripsi Tema</label>
                <textarea
                  rows={2}
                  value={editingTheme.description}
                  onChange={(e) =>
                    setEditingTheme({ ...editingTheme, description: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm resize-none"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#4A463F]">
                    URL Foto Thumbnail
                  </label>
                  <input
                    type="text"
                    value={editingTheme.thumbnail}
                    onChange={(e) =>
                      setEditingTheme({ ...editingTheme, thumbnail: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data"
                  />
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) {
                        setEditingTheme({ ...editingTheme, thumbnail: e.target.value });
                      }
                    }}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E5DFD5] bg-[#FAF9F6] text-xs text-[#57524A]"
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
                  <label className="block text-xs font-medium text-[#4A463F]">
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
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data"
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

              <div className="flex justify-end gap-2 pt-3 border-t border-[#EFECE5]">
                <button
                  type="button"
                  onClick={() => setEditingTheme(null)}
                  className="px-4 py-2 rounded-lg border border-[#D8D1C6] text-xs font-medium cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs font-medium hover:bg-[#2F2D29] cursor-pointer"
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
      {section === 'pricing' && (
        <div className="space-y-6">
          <section className="bg-white rounded-xl border border-[#E5DFD5] p-6 space-y-4">
            <h3 className="text-sm font-semibold">Judul &amp; Deskripsi Paket Harga</h3>
            <div className="grid sm:grid-cols-2 gap-4">
              <input
                type="text"
                value={draft.pricing.heading}
                onChange={(e) =>
                  setDraft({ ...draft, pricing: { ...draft.pricing, heading: e.target.value } })
                }
                placeholder="Judul bagian harga"
                className="px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] text-sm"
              />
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
                className="px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] text-sm"
              />
            </div>
          </section>

          <div className="grid lg:grid-cols-2 gap-6">
            {(['basic', 'exclusive'] as const).map((tier) => {
              const pkg = draft.pricing[tier];
              const updatePkg = (patch: Partial<typeof pkg>) =>
                setDraft({
                  ...draft,
                  pricing: { ...draft.pricing, [tier]: { ...pkg, ...patch } },
                });
              return (
                <section
                  key={tier}
                  className="bg-white rounded-xl border border-[#E5DFD5] p-6 space-y-4"
                >
                  <h3 className="font-display text-2xl font-medium">
                    {tier === 'basic' ? 'Kartu Paket 1 (Basic)' : 'Kartu Paket 2 (Eksklusif)'}
                  </h3>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={pkg.eyebrow}
                      onChange={(e) => updatePkg({ eyebrow: e.target.value })}
                      placeholder="Subjudul kecil"
                      className="px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs"
                    />
                    <input
                      type="text"
                      value={pkg.title}
                      onChange={(e) => updatePkg({ title: e.target.value })}
                      placeholder="Nama paket"
                      className="px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm font-medium"
                    />
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={pkg.priceLabel}
                      onChange={(e) => updatePkg({ priceLabel: e.target.value })}
                      placeholder="Rp75.000 – Rp99.000"
                      className="px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm font-mono-data"
                    />
                    <input
                      type="text"
                      value={pkg.buttonLabel}
                      onChange={(e) => updatePkg({ buttonLabel: e.target.value })}
                      placeholder="Teks tombol"
                      className="px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                    />
                  </div>
                  <textarea
                    rows={2}
                    value={pkg.description}
                    onChange={(e) => updatePkg({ description: e.target.value })}
                    placeholder="Deskripsi paket"
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs resize-none"
                  />
                  <div className="space-y-1">
                    <label className="block text-xs text-[#665F55]">
                      Daftar Fitur (satu fitur per baris)
                    </label>
                    <textarea
                      rows={6}
                      value={pkg.features.join('\n')}
                      onChange={(e) => updatePkg({ features: e.target.value.split('\n') })}
                      className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs leading-relaxed"
                    />
                  </div>
                </section>
              );
            })}
          </div>

          {/* Comparison Table Editor */}
          <section className="bg-white rounded-xl border border-[#E5DFD5] p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-semibold">Tabel Perbandingan Fitur</h3>
                <p className="text-xs text-[#665F55]">
                  Ketik <code className="font-mono-data bg-[#EFECE5] px-1 rounded">yes</code> untuk
                  centang, <code className="font-mono-data bg-[#EFECE5] px-1 rounded">no</code>{' '}
                  untuk strip, atau teks bebas (misal: &ldquo;Unlimited&rdquo;).
                </p>
              </div>
              <button
                type="button"
                onClick={addComparisonRow}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-[#D8D1C6] text-xs font-medium hover:bg-[#F5F3EE] cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Tambah Baris
              </button>
            </div>

            <div className="space-y-2">
              {draft.pricing.comparisonRows.map((row, idx) => (
                <div
                  key={row.id}
                  className="grid sm:grid-cols-[1fr_140px_140px_auto] gap-2 items-center"
                >
                  <input
                    type="text"
                    value={row.label}
                    onChange={(e) => {
                      const next = [...draft.pricing.comparisonRows];
                      next[idx] = { ...row, label: e.target.value };
                      setDraft({
                        ...draft,
                        pricing: { ...draft.pricing, comparisonRows: next },
                      });
                    }}
                    className="px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs"
                  />
                  <input
                    type="text"
                    value={row.basic}
                    onChange={(e) => {
                      const next = [...draft.pricing.comparisonRows];
                      next[idx] = { ...row, basic: e.target.value };
                      setDraft({
                        ...draft,
                        pricing: { ...draft.pricing, comparisonRows: next },
                      });
                    }}
                    placeholder="yes / no / teks"
                    className="px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data"
                  />
                  <input
                    type="text"
                    value={row.exclusive}
                    onChange={(e) => {
                      const next = [...draft.pricing.comparisonRows];
                      next[idx] = { ...row, exclusive: e.target.value };
                      setDraft({
                        ...draft,
                        pricing: { ...draft.pricing, comparisonRows: next },
                      });
                    }}
                    placeholder="yes / no / teks"
                    className="px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setDraft({
                        ...draft,
                        pricing: {
                          ...draft.pricing,
                          comparisonRows: draft.pricing.comparisonRows.filter(
                            (r) => r.id !== row.id
                          ),
                        },
                      })
                    }
                    className="p-2 rounded-lg border border-[#E5DFD5] text-rose-700 hover:bg-rose-50 cursor-pointer"
                    aria-label="Hapus baris fitur"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* SECTION 5: FOOTER & FLOATING WA */}
      {section === 'footer' && (
        <section className="bg-white rounded-xl border border-[#E5DFD5] p-6 space-y-5">
          <div className="space-y-1.5">
            <label className="block text-xs font-medium text-[#4A463F]">
              Deskripsi Singkat di Footer
            </label>
            <textarea
              rows={2}
              value={draft.footer.description}
              onChange={(e) =>
                setDraft({ ...draft, footer: { ...draft.footer, description: e.target.value } })
              }
              className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] text-sm resize-none"
            />
          </div>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#4A463F]">Teks Copyright</label>
              <input
                type="text"
                value={draft.footer.copyrightText}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    footer: { ...draft.footer, copyrightText: e.target.value },
                  })
                }
                placeholder="© 2026 YouthCreative"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#4A463F]">
                Label Tombol WhatsApp Mengambang
              </label>
              <input
                type="text"
                value={draft.floatingWaLabel}
                onChange={(e) => setDraft({ ...draft, floatingWaLabel: e.target.value })}
                placeholder="Pesan via WhatsApp"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] text-sm"
              />
            </div>
          </div>
        </section>
      )}
    </div>
  );
};
