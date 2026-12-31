import React, { useMemo, useRef, useState } from 'react';
import {
  X,
  Plus,
  Sparkles,
  Image as ImageIcon,
  Search,
  Check,
  Palette,
  Type,
  Layers,
  Trash2,
} from 'lucide-react';
import {
  ThemeTemplate,
  Invitation,
  ThemeCategory,
  ThemePalette,
  CanvasSectionId,
  CustomFeaturePage,
  InvitationFeatureWidgetKind,
  PackageTier,
} from '../types';
import { uploadStudioImageWithFallback } from '../lib/cloudinary';
import { CANVAS_SECTION_META } from './CanvasElementRenderer';
import { CUSTOM_FEATURE_PAGE_PRESETS } from './CustomFeaturePageView';
import { FEATURE_WIDGET_CATALOG } from './FeatureWidgetView';

interface CreateFromScratchModalProps {
  currentTheme: ThemeTemplate;
  existingSlugs: string[];
  onClose: () => void;
  onCreate: (newTheme: ThemeTemplate, newInvitation: Invitation) => void;
}

const CATEGORIES: ThemeCategory[] = ['Sora', 'Dalkom', 'Kintsugi'];
const PACKAGE_TIERS: PackageTier[] = ['Sora', 'Dalkom', 'Kintsugi'];

const TYPOGRAPHY_OPTIONS: Array<{
  id: ThemeTemplate['typographyStyle'];
  label: string;
  sample: string;
  fontFamily: string;
}> = [
  { id: 'serif-clean', label: 'Serif Bersih', sample: 'Cormorant Garamond', fontFamily: 'Cormorant Garamond, serif' },
  { id: 'serif-bold', label: 'Serif Mewah', sample: 'Playfair Display', fontFamily: 'Playfair Display, serif' },
  { id: 'editorial-soft', label: 'Editorial Modern', sample: 'Plus Jakarta Sans', fontFamily: 'Plus Jakarta Sans, sans-serif' },
  { id: 'heritage', label: 'Klasik Adat', sample: 'Cormorant Garamond', fontFamily: 'Cormorant Garamond, serif' },
];

const QUICK_SWATCHES: Array<{
  label: string;
  palette: Pick<ThemePalette, 'bg' | 'surface' | 'text' | 'muted' | 'accent' | 'border' | 'isDark'>;
}> = [
  {
    label: 'Putih Bersih',
    palette: { bg: '#FFFFFF', surface: '#F8F7F4', text: '#1F1E1C', muted: '#706D66', accent: '#A67C37', border: '#E5E1D8', isDark: false },
  },
  {
    label: 'Krem Hangat',
    palette: { bg: '#F7F1E5', surface: '#FFFDF8', text: '#3B281B', muted: '#7A634E', accent: '#A67C37', border: '#D8C39E', isDark: false },
  },
  {
    label: 'Sage Lembut',
    palette: { bg: '#EFF3ED', surface: '#FAFCF9', text: '#243025', muted: '#5F7160', accent: '#4C7A57', border: '#CBD6C8', isDark: false },
  },
  {
    label: 'Blush Pastel',
    palette: { bg: '#FAF0F2', surface: '#FFFFFF', text: '#3C232A', muted: '#85626B', accent: '#C06C84', border: '#EBD3DA', isDark: false },
  },
  {
    label: 'Gelap Mewah',
    palette: { bg: '#161412', surface: '#221E1A', text: '#F5EEDC', muted: '#B5A891', accent: '#D4AF6A', border: '#3E362C', isDark: true },
  },
  {
    label: 'Navy Malam',
    palette: { bg: '#101828', surface: '#1B253A', text: '#F1F5F9', muted: '#94A3B8', accent: '#E2B86B', border: '#2E3C56', isDark: true },
  },
];

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length === 3) {
    const r = parseInt(clean[0] + clean[0], 16);
    const g = parseInt(clean[1] + clean[1], 16);
    const b = parseInt(clean[2] + clean[2], 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r},${g},${b},${alpha})`;
    }
  }
  if (clean.length === 6) {
    const r = parseInt(clean.slice(0, 2), 16);
    const g = parseInt(clean.slice(2, 4), 16);
    const b = parseInt(clean.slice(4, 6), 16);
    if (!Number.isNaN(r) && !Number.isNaN(g) && !Number.isNaN(b)) {
      return `rgba(${r},${g},${b},${alpha})`;
    }
  }
  return `rgba(255,255,255,${alpha})`;
}

function getContrastInk(hex: string): string {
  const clean = hex.replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  if (full.length !== 6) return '#FFFFFF';
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) return '#FFFFFF';
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luma > 0.62 ? '#1A1815' : '#FFFFFF';
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

const ALL_BUILTIN_IDS: CanvasSectionId[] = CANVAS_SECTION_META.map((m) => m.id);

export const CreateFromScratchModal: React.FC<CreateFromScratchModalProps> = ({
  currentTheme,
  existingSlugs,
  onClose,
  onCreate,
}) => {
  const [themeName, setThemeName] = useState('Undangan Kustom Baru');
  const [category, setCategory] = useState<ThemeCategory>('Sora');
  const [groomNick, setGroomNick] = useState('Rama');
  const [brideNick, setBrideNick] = useState('Sinta');
  const [slugInput, setSlugInput] = useState('rama-sinta');
  const [slugTouched, setSlugTouched] = useState(false);
  const [eventDate, setEventDate] = useState('2026-08-22');
  const [venueName, setVenueName] = useState('Pendopo Agung Jakarta');
  const [packageTier, setPackageTier] = useState<PackageTier>('Kintsugi');

  // Full custom canvas palette
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [surfaceColor, setSurfaceColor] = useState('#F8F7F4');
  const [textColor, setTextColor] = useState('#1F1E1C');
  const [mutedColor, setMutedColor] = useState('#706D66');
  const [accentColor, setAccentColor] = useState('#A67C37');
  const [borderColor, setBorderColor] = useState('#E5E1D8');
  const [isDark, setIsDark] = useState(false);

  // Typography & background media
  const [typographyStyle, setTypographyStyle] = useState<ThemeTemplate['typographyStyle']>('serif-clean');
  const [bgImageUrl, setBgImageUrl] = useState('');
  const [bgOpacity, setBgOpacity] = useState(0.25);
  const [includeOrnaments, setIncludeOrnaments] = useState(false);
  const bgUploadRef = useRef<HTMLInputElement | null>(null);

  // Unified starting pages (both built-in + 16 feature pages in ONE list)
  const [selectedBuiltins, setSelectedBuiltins] = useState<CanvasSectionId[]>([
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
  ]);
  const [selectedFeatures, setSelectedFeatures] = useState<InvitationFeatureWidgetKind[]>([]);
  const [pageQuery, setPageQuery] = useState('');
  const [error, setError] = useState('');

  const unifiedPages = useMemo(() => {
    const q = pageQuery.trim().toLowerCase();
    const builtins = CANVAS_SECTION_META.map((sec) => ({
      uid: `builtin:${sec.id}`,
      isFeature: false as const,
      id: sec.id,
      title: sec.shortLabel,
      subtitle: sec.label,
    }));
    const features = FEATURE_WIDGET_CATALOG.map((f) => ({
      uid: `feature:${f.kind}`,
      isFeature: true as const,
      kind: f.kind,
      title: f.shortLabel,
      subtitle: f.label,
    }));
    const all = [...builtins, ...features];
    if (!q) return all;
    return all.filter(
      (item) => item.title.toLowerCase().includes(q) || item.subtitle.toLowerCase().includes(q)
    );
  }, [pageQuery]);

  const totalSelectedPages = selectedBuiltins.length + selectedFeatures.length;
  const activeTypo = TYPOGRAPHY_OPTIONS.find((t) => t.id === typographyStyle) ?? TYPOGRAPHY_OPTIONS[0];
  const accentInk = getContrastInk(accentColor);

  const handleApplySwatch = (p: (typeof QUICK_SWATCHES)[number]['palette']) => {
    setBgColor(p.bg);
    setSurfaceColor(p.surface);
    setTextColor(p.text);
    setMutedColor(p.muted);
    setAccentColor(p.accent);
    setBorderColor(p.border);
    setIsDark(p.isDark);
  };

  const handleCoupleChange = (nextGroom: string, nextBride: string) => {
    setGroomNick(nextGroom);
    setBrideNick(nextBride);
    if (!slugTouched) {
      setSlugInput(slugify(`${nextGroom} ${nextBride}`));
    }
  };

  const handleBgUpload = (file: File | null) => {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      setError('Ukuran foto latar maksimal 5 MB.');
      return;
    }
    void uploadStudioImageWithFallback(file, {
      maxDimension: 2048,
      allowSvgLocal: false,
      scope: 'studio',
    }).then((res) => {
      if (res.url) {
        setBgImageUrl(res.url);
        setError('');
      } else {
        setError(res.error || 'Gagal mengunggah gambar latar.');
      }
    });
  };

  const toggleBuiltin = (id: CanvasSectionId) => {
    setSelectedBuiltins((prev) => {
      if (prev.includes(id)) {
        if (prev.length + selectedFeatures.length <= 1) return prev;
        return prev.filter((x) => x !== id);
      }
      return [...prev, id];
    });
  };

  const toggleFeature = (kind: InvitationFeatureWidgetKind) => {
    setSelectedFeatures((prev) => {
      if (prev.includes(kind)) {
        if (prev.length + selectedBuiltins.length <= 1) return prev;
        return prev.filter((x) => x !== kind);
      }
      return [...prev, kind];
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanName = themeName.trim();
    if (!cleanName) {
      setError('Nama tema undangan wajib diisi.');
      return;
    }
    const cleanGroom = groomNick.trim() || 'Rama';
    const cleanBride = brideNick.trim() || 'Sinta';
    const baseSlug = slugify(slugInput || `${cleanGroom}-${cleanBride}`) || `undangan-${Date.now()}`;

    let finalSlug = baseSlug;
    let suffix = 2;
    while (existingSlugs.includes(finalSlug)) {
      finalSlug = `${baseSlug}-${suffix++}`;
    }

    const finalThemeId = `${slugify(cleanName) || 'tema'}-${Date.now().toString(36)}`;

    const palette: ThemePalette = {
      bg: bgColor,
      surface: surfaceColor,
      surfaceAlt: surfaceColor,
      text: textColor,
      muted: mutedColor,
      border: borderColor,
      accent: accentColor,
      accentInk,
      coverOverlay: `linear-gradient(to top, ${hexToRgba(bgColor, 0.94)} 0%, ${hexToRgba(bgColor, 0.45)} 50%, transparent 100%)`,
      isDark,
    };

    const hasCustomBg = Boolean(bgImageUrl.trim());
    const chosenBg = hasCustomBg ? bgImageUrl.trim() : '';

    const sectionsOverride: NonNullable<ThemeTemplate['customDesign']>['sections'] = {};
    ALL_BUILTIN_IDS.forEach((secId) => {
      if (!selectedBuiltins.includes(secId)) {
        sectionsOverride[secId] = { hidden: true };
      }
    });

    const initialCustomPages: CustomFeaturePage[] = selectedFeatures.map((kind, i) => {
      const preset = CUSTOM_FEATURE_PAGE_PRESETS[kind];
      return {
        id: `page-${kind}-${Date.now()}-${i}`,
        featureKind: kind,
        eyebrow: preset.eyebrow,
        heading: preset.heading,
        description: preset.description,
        bgColor,
        cardBg: surfaceColor,
        cardBorderColor: borderColor,
        textColor,
        mutedColor,
        accentColor,
      };
    });

    const newTheme: ThemeTemplate = {
      id: finalThemeId,
      name: cleanName,
      category,
      priceBasic: currentTheme.priceBasic || 149000,
      priceExclusive: currentTheme.priceExclusive || 249000,
      description: `Undangan digital kustom ${cleanName} yang dibuat dari nol di Canvas Studio.`,
      thumbnail: chosenBg || currentTheme.thumbnail || '',
      swatches: [bgColor, accentColor, textColor],
      palette,
      sampleSlug: finalSlug,
      typographyStyle,
      animationPreset: isDark ? 'sparkles' : 'none',
      motionLevel: 'Tenang',
      coverVariant: 'minimal-line',
      ornamentStyle: includeOrnaments ? 'starburst' : 'none',
      patternStyle: 'plain',
      layoutArchetype: 'editorial-center',
      customDesign: {
        badgeLabel: 'Kustom Baru',
        blankBackdrop: !hasCustomBg,
        hideAllOrnaments: !includeOrnaments,
        backdropImageUrl: chosenBg || undefined,
        backdropOpacity: hasCustomBg ? bgOpacity : 0,
        coverEyebrow: 'THE WEDDING OF',
        coverGreetingLabel: 'Kepada Yth. Bapak/Ibu/Saudara/i',
        coverButtonLabel: 'Buka Undangan',
        footerClosingNote:
          'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir untuk memberikan doa restu.',
        footerBrandText: `${cleanGroom} & ${cleanBride}`,
        portraitFrameStyle: 'arch-floral',
        coverButtonRounded: 'rounded-full',
        rsvpIvoryCard: !isDark,
        canvasElements: [],
        sections: sectionsOverride,
        customPages: initialCustomPages,
      },
      updatedAt: new Date().toISOString(),
    };

    const newInvitation: Invitation = {
      id: `inv-${Date.now()}`,
      slug: finalSlug,
      themeId: finalThemeId,
      packageTier,
      isPublished: true,
      heroPhoto: chosenBg,
      galleryPhotos: [],
      quote: {
        text: 'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu cenderung dan merasa tenteram kepadanya.',
        source: 'QS. Ar-Rum: 21',
      },
      groom: {
        nickname: cleanGroom,
        fullName: cleanGroom,
        titlePrefix: '',
        parentsLabel: 'Putra dari Bapak & Ibu',
        instagram: '',
        photoUrl: '',
      },
      bride: {
        nickname: cleanBride,
        fullName: cleanBride,
        titlePrefix: '',
        parentsLabel: 'Putri dari Bapak & Ibu',
        instagram: '',
        photoUrl: '',
      },
      akad: {
        label: 'Akad Nikah',
        date: eventDate,
        startTime: '08:00',
        endTime: '10:00',
        venue: venueName.trim() || 'Pendopo Utama',
        address: 'Jl. Contoh Alamat Acara No. 1',
        mapsUrl: '',
      },
      resepsi: {
        label: 'Resepsi',
        date: eventDate,
        startTime: '11:00',
        endTime: '14:00',
        venue: venueName.trim() || 'Ballroom Utama',
        address: 'Jl. Contoh Alamat Acara No. 1',
        mapsUrl: '',
      },
      liveStreamUrl: '',
      loveStory: [],
      bankAccounts: [],
      giftAddress: { recipient: `${cleanGroom} & ${cleanBride}`, phone: '', address: '' },
      music: {
        preset: 'romantic-piano',
        title: 'Musik Latar Romantis',
        customUrl: '',
      },
      updatedAt: new Date().toISOString(),
    };

    onCreate(newTheme, newInvitation);
    onClose();
  };

  const colorFields: Array<{
    label: string;
    value: string;
    setter: (v: string) => void;
  }> = [
    { label: 'Latar Kanvas', value: bgColor, setter: setBgColor },
    { label: 'Latar Kartu', value: surfaceColor, setter: setSurfaceColor },
    { label: 'Teks Utama', value: textColor, setter: setTextColor },
    { label: 'Teks Sekunder', value: mutedColor, setter: setMutedColor },
    { label: 'Aksen / Tombol', value: accentColor, setter: setAccentColor },
    { label: 'Garis / Border', value: borderColor, setter: setBorderColor },
  ];

  return (
    <div className="fixed inset-0 z-[100] bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="w-full max-w-5xl rounded-2xl bg-[#181b21] border border-[#2f343f] shadow-[0_24px_64px_rgba(0,0,0,0.65)] overflow-hidden my-auto max-h-[92vh] flex flex-col">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#2a2e38] flex items-center justify-between gap-3 bg-[#1d2027] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#00c4cc]/15 border border-[#00c4cc]/40 flex items-center justify-center shrink-0">
              <Sparkles className="w-4 h-4 text-[#00c4cc]" />
            </div>
            <div className="min-w-0">
              <h2 className="text-sm font-bold text-white truncate">
                Buat Undangan dari Nol — Bebas Kustom
              </h2>
              <p className="text-[11px] text-[#9ba1a6] truncate">
                Atur warna kanvas awal, font, latar belakang, dan pilih halaman sesuai keinginanmu.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9ba1a6] hover:text-white hover:bg-[#2d323d] cursor-pointer shrink-0"
            aria-label="Tutup modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body: Two-column Canva Builder */}
        <form onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 grid lg:grid-cols-[1fr_320px] overflow-hidden">
            {/* LEFT: Full Customization Controls */}
            <div className="overflow-y-auto p-5 space-y-5 border-b lg:border-b-0 lg:border-r border-[#2a2e38]">
              {error && (
                <div className="px-3 py-2 rounded-lg bg-rose-500/15 border border-rose-500/40 text-xs text-rose-200">
                  {error}
                </div>
              )}

              {/* 1. Identitas Dasar */}
              <div className="space-y-3">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6df0f6]">
                  1. Identitas Undangan
                </p>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#aeb4bc]">Nama Tema / Desain</label>
                    <input
                      type="text"
                      value={themeName}
                      onChange={(e) => setThemeName(e.target.value)}
                      placeholder="Contoh: Pernikahan Rama & Sinta"
                      className="w-full px-3 py-2 rounded-lg bg-[#232730] border border-[#353a46] text-xs text-white focus:border-[#00c4cc] outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#aeb4bc]">Kategori</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value as ThemeCategory)}
                      className="w-full px-3 py-2 rounded-lg bg-[#232730] border border-[#353a46] text-xs text-white focus:border-[#00c4cc] outline-none"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#aeb4bc]">Panggilan Mempelai Pria</label>
                    <input
                      type="text"
                      value={groomNick}
                      onChange={(e) => handleCoupleChange(e.target.value, brideNick)}
                      className="w-full px-3 py-2 rounded-lg bg-[#232730] border border-[#353a46] text-xs text-white focus:border-[#00c4cc] outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#aeb4bc]">Panggilan Mempelai Wanita</label>
                    <input
                      type="text"
                      value={brideNick}
                      onChange={(e) => handleCoupleChange(groomNick, e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#232730] border border-[#353a46] text-xs text-white focus:border-[#00c4cc] outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#aeb4bc]">Slug Link (/{slugInput || 'slug'})</label>
                    <input
                      type="text"
                      value={slugInput}
                      onChange={(e) => {
                        setSlugTouched(true);
                        setSlugInput(e.target.value.toLowerCase().replace(/[^a-z0-9\s-]/g, ''));
                      }}
                      onBlur={(e) => setSlugInput(slugify(e.target.value))}
                      className="w-full px-3 py-2 rounded-lg bg-[#232730] border border-[#353a46] text-xs font-mono-data text-white focus:border-[#00c4cc] outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#aeb4bc]">Tanggal Acara</label>
                    <input
                      type="date"
                      value={eventDate}
                      onChange={(e) => setEventDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#232730] border border-[#353a46] text-xs text-white focus:border-[#00c4cc] outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#aeb4bc]">Lokasi Utama</label>
                    <input
                      type="text"
                      value={venueName}
                      onChange={(e) => setVenueName(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-[#232730] border border-[#353a46] text-xs text-white focus:border-[#00c4cc] outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#aeb4bc]">Tier Paket</label>
                    <div className="grid grid-cols-3 gap-1">
                      {PACKAGE_TIERS.map((tier) => (
                        <button
                          key={tier}
                          type="button"
                          onClick={() => setPackageTier(tier)}
                          className={`py-2 rounded-lg border text-[11px] font-medium cursor-pointer ${
                            packageTier === tier
                              ? 'bg-[#00c4cc]/20 border-[#00c4cc] text-[#6df0f6]'
                              : 'bg-[#232730] border-[#353a46] text-[#9ba1a6] hover:text-white'
                          }`}
                        >
                          {tier}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* 2. Warna Kanvas Awal (BEBAS PILIH SEMUA 6 WARNA!) */}
              <div className="space-y-3 pt-4 border-t border-[#2a2e38]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6df0f6] inline-flex items-center gap-1.5">
                    <Palette className="w-3.5 h-3.5" /> 2. Warna Kanvas Awal (Custom Penuh)
                  </p>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[#d1d5db] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={isDark}
                      onChange={(e) => setIsDark(e.target.checked)}
                      className="w-3.5 h-3.5 accent-[#00c4cc]"
                    />
                    Mode Tema Gelap
                  </label>
                </div>

                {/* Optional quick starter swatches */}
                <div className="flex flex-wrap gap-1.5">
                  {QUICK_SWATCHES.map((sw) => (
                    <button
                      key={sw.label}
                      type="button"
                      onClick={() => handleApplySwatch(sw.palette)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#232730] hover:bg-[#2d323e] border border-[#353a46] text-[10.5px] text-[#e5e7eb] cursor-pointer"
                    >
                      <span
                        className="w-3.5 h-3.5 rounded-full border border-white/25 shrink-0"
                        style={{ backgroundColor: sw.palette.bg }}
                      />
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/25 -ml-2.5 shrink-0"
                        style={{ backgroundColor: sw.palette.accent }}
                      />
                      {sw.label}
                    </button>
                  ))}
                </div>

                {/* 6 Free Color Pickers + Hex Inputs */}
                <div className="grid sm:grid-cols-3 gap-2.5">
                  {colorFields.map((cf) => (
                    <div
                      key={cf.label}
                      className="p-2 rounded-lg bg-[#232730] border border-[#353a46] space-y-1.5"
                    >
                      <span className="text-[10.5px] text-[#aeb4bc] block">{cf.label}</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          aria-label={cf.label}
                          value={/^#[0-9a-fA-F]{6}$/.test(cf.value) ? cf.value : '#FFFFFF'}
                          onChange={(e) => cf.setter(e.target.value.toUpperCase())}
                          className="w-7 h-7 rounded cursor-pointer border border-white/20 bg-transparent shrink-0"
                        />
                        <input
                          type="text"
                          value={cf.value}
                          onChange={(e) => cf.setter(e.target.value)}
                          className="w-full min-w-0 px-2 py-1 rounded bg-[#181b21] border border-[#353a46] text-[11px] font-mono-data text-white"
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 3. Font & Latar Gambar */}
              <div className="space-y-3 pt-4 border-t border-[#2a2e38]">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6df0f6] inline-flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5" /> 3. Gaya Huruf &amp; Latar Gambar
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {TYPOGRAPHY_OPTIONS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTypographyStyle(t.id)}
                      className={`p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                        typographyStyle === t.id
                          ? 'bg-[#00c4cc]/15 border-[#00c4cc] text-white'
                          : 'bg-[#232730] border-[#353a46] text-[#c7cdd6] hover:border-[#4b5263]'
                      }`}
                    >
                      <p className="text-base font-medium leading-tight" style={{ fontFamily: t.fontFamily }}>
                        Aa Bb
                      </p>
                      <p className="text-[10.5px] font-semibold mt-1">{t.label}</p>
                      <p className="text-[9.5px] text-[#9ba1a6] truncate">{t.sample}</p>
                    </button>
                  ))}
                </div>

                <div className="grid sm:grid-cols-[1fr_auto] gap-2 items-end">
                  <div className="space-y-1">
                    <label className="text-[11px] text-[#aeb4bc]">
                      Foto Latar Awal (Opsional — kosongkan untuk kanvas polos)
                    </label>
                    <input
                      type="text"
                      value={bgImageUrl}
                      onChange={(e) => setBgImageUrl(e.target.value)}
                      placeholder="https://... atau klik Upload"
                      className="w-full px-3 py-2 rounded-lg bg-[#232730] border border-[#353a46] text-xs text-white focus:border-[#00c4cc] outline-none"
                    />
                  </div>
                  <div className="flex items-center gap-1.5">
                    <input
                      ref={bgUploadRef}
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        handleBgUpload(e.target.files?.[0] ?? null);
                        e.target.value = '';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => bgUploadRef.current?.click()}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#2a2f3a] hover:bg-[#353c4a] border border-[#3c4352] text-xs text-white cursor-pointer"
                    >
                      <ImageIcon className="w-3.5 h-3.5 text-[#00c4cc]" /> Upload
                    </button>
                    {bgImageUrl && (
                      <button
                        type="button"
                        onClick={() => setBgImageUrl('')}
                        className="p-2 rounded-lg bg-rose-500/15 hover:bg-rose-500/30 border border-rose-500/30 text-rose-300 cursor-pointer"
                        title="Hapus foto latar"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                {bgImageUrl.trim() && (
                  <div className="space-y-1">
                    <div className="flex justify-between text-[11px] text-[#aeb4bc]">
                      <span>Opasitas Foto Latar</span>
                      <span className="font-mono-data">{Math.round(bgOpacity * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={100}
                      value={Math.round(bgOpacity * 100)}
                      onChange={(e) => setBgOpacity(Number(e.target.value) / 100)}
                      className="w-full accent-[#00c4cc]"
                    />
                  </div>
                )}

                <label className="inline-flex items-center gap-2 text-[11px] text-[#d1d5db] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={includeOrnaments}
                    onChange={(e) => setIncludeOrnaments(e.target.checked)}
                    className="w-3.5 h-3.5 accent-[#00c4cc]"
                  />
                  Tampilkan ornamen sudut bawaan (matikan untuk kanvas benar-benar bersih)
                </label>
              </div>

              {/* 4. Pilih Halaman Awal (1 DAFTAR TERPADU!) */}
              <div className="space-y-3 pt-4 border-t border-[#2a2e38]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#6df0f6] inline-flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5" /> 4. Halaman Awal ({totalSelectedPages} dipilih)
                  </p>
                  <div className="flex flex-wrap gap-1">
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBuiltins(['cover']);
                        setSelectedFeatures([]);
                      }}
                      className="px-2 py-1 rounded bg-[#232730] hover:bg-[#313644] border border-[#353a46] text-[10px] text-[#e5e7eb] cursor-pointer"
                    >
                      Kanvas Kosong (1 Hal)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBuiltins([...ALL_BUILTIN_IDS]);
                        setSelectedFeatures([]);
                      }}
                      className="px-2 py-1 rounded bg-[#232730] hover:bg-[#313644] border border-[#353a46] text-[10px] text-[#e5e7eb] cursor-pointer"
                    >
                      Standar (10 Hal)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedBuiltins([...ALL_BUILTIN_IDS]);
                        setSelectedFeatures(FEATURE_WIDGET_CATALOG.map((f) => f.kind));
                      }}
                      className="px-2 py-1 rounded bg-[#232730] hover:bg-[#313644] border border-[#353a46] text-[10px] text-[#6df0f6] cursor-pointer"
                    >
                      Semua Halaman
                    </button>
                  </div>
                </div>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-[#7f8794] absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={pageQuery}
                    onChange={(e) => setPageQuery(e.target.value)}
                    placeholder="Cari halaman (mis. Sampul, Acara, Maps, RSVP, QR Tamu)..."
                    className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#232730] border border-[#353a46] text-xs text-white focus:border-[#00c4cc] outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5 max-h-56 overflow-y-auto pr-0.5">
                  {unifiedPages.map((item) => {
                    const checked = item.isFeature
                      ? selectedFeatures.includes(item.kind)
                      : selectedBuiltins.includes(item.id);
                    return (
                      <button
                        key={item.uid}
                        type="button"
                        onClick={() =>
                          item.isFeature ? toggleFeature(item.kind) : toggleBuiltin(item.id)
                        }
                        className={`flex items-center gap-2 px-2.5 py-2 rounded-lg border text-left cursor-pointer transition-colors ${
                          checked
                            ? 'bg-[#00c4cc]/15 border-[#00c4cc]/70 text-white'
                            : 'bg-[#21252d] border-[#303542] text-[#9ba1a6] hover:text-white'
                        }`}
                      >
                        <span
                          className={`w-4 h-4 rounded flex items-center justify-center shrink-0 border ${
                            checked
                              ? 'bg-[#00c4cc] border-[#00c4cc] text-[#0e1318]'
                              : 'border-[#4a5160]'
                          }`}
                        >
                          {checked && <Check className="w-3 h-3 stroke-[3]" />}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[10.5px] font-semibold truncate">
                            {item.title}
                          </span>
                          <span className="block text-[9px] text-[#8d95a2] truncate">
                            {item.subtitle}
                          </span>
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* RIGHT: LIVE Mini Phone Canvas Preview */}
            <div className="bg-[#121418] p-5 flex flex-col items-center justify-center gap-3 overflow-y-auto">
              <div className="text-center space-y-0.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#6df0f6]">
                  Live Preview Kanvas Awal
                </p>
                <p className="text-[10px] text-[#8f96a0]">
                  Berubah seketika saat warna, font, atau latar diubah.
                </p>
              </div>

              <div
                data-testid="scratch-live-preview"
                className="relative w-[224px] h-[396px] rounded-[26px] border-[6px] border-[#2d313a] shadow-[0_18px_40px_rgba(0,0,0,0.6)] overflow-hidden flex flex-col items-center justify-center text-center p-5"
                style={{
                  backgroundColor: bgColor,
                  color: textColor,
                  fontFamily: activeTypo.fontFamily,
                }}
              >
                {bgImageUrl.trim() && (
                  <img
                    src={bgImageUrl}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="pointer-events-none absolute inset-0 w-full h-full object-cover"
                    style={{ opacity: bgOpacity }}
                  />
                )}
                {includeOrnaments && (
                  <div
                    className="pointer-events-none absolute inset-3 rounded-xl border"
                    style={{ borderColor: accentColor, opacity: 0.45 }}
                  />
                )}

                <div
                  className="relative z-10 w-full rounded-2xl border px-4 py-6 space-y-3 shadow-sm"
                  style={{
                    backgroundColor: hexToRgba(surfaceColor, 0.92),
                    borderColor,
                  }}
                >
                  <p
                    className="text-[9px] uppercase tracking-[0.26em] font-semibold"
                    style={{ color: accentColor }}
                  >
                    THE WEDDING OF
                  </p>
                  <p className="text-2xl font-semibold leading-tight break-words">
                    {groomNick.trim() || 'Rama'} &amp; {brideNick.trim() || 'Sinta'}
                  </p>
                  <div className="w-10 h-px mx-auto" style={{ backgroundColor: borderColor }} />
                  <p className="text-[10.5px]" style={{ color: mutedColor }}>
                    {eventDate || '2026-08-22'}
                  </p>
                  <p className="text-[10px] leading-snug" style={{ color: mutedColor }}>
                    {venueName.trim() || 'Pendopo Utama'}
                  </p>
                  <span
                    className="inline-block mt-1 px-4 py-1.5 rounded-full text-[10px] font-semibold"
                    style={{ backgroundColor: accentColor, color: accentInk }}
                  >
                    Buka Undangan
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-center gap-1.5 text-[10px] text-[#aeb4bc]">
                <span className="px-2 py-0.5 rounded bg-[#1f232b] border border-[#2f343f]">
                  {totalSelectedPages} halaman awal
                </span>
                <span className="px-2 py-0.5 rounded bg-[#1f232b] border border-[#2f343f] font-mono-data">
                  {bgColor.toUpperCase()}
                </span>
                <span className="px-2 py-0.5 rounded bg-[#1f232b] border border-[#2f343f] font-mono-data">
                  {accentColor.toUpperCase()}
                </span>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="px-5 py-3 border-t border-[#2a2e38] bg-[#1d2027] flex flex-wrap items-center justify-between gap-2 shrink-0">
            <p className="text-[11px] text-[#9ba1a6]">
              Setelah dibuat, semua warna, teks, animasi, elemen &amp; halaman tetap bebas diedit di Canvas Studio.
            </p>
            <div className="flex items-center gap-2 ml-auto">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-[#272b34] hover:bg-[#323744] text-xs font-medium text-[#e5e7eb] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#00c4cc] hover:bg-[#00d4dd] text-[#0e1318] text-xs font-bold cursor-pointer"
              >
                <Plus className="w-4 h-4" /> Buat &amp; Buka di Studio
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
