import type React from 'react';
import type { ThemeTemplate } from '../../types';
import type { CoreThemeId, ThemeComponentProps, ThemeTierKey } from './types';

import themeModernMinimalisImg from '../../assets/images/theme_modern_minimalis_1798258785907.jpg';
import heroWeddingEditorialImg from '../../assets/images/hero_wedding_editorial_1798258785698.jpg';
import themeSageLinenImg from '../../assets/images/theme_sage_linen_1798258787217.jpg';
import coupleRingsStoryImg from '../../assets/images/couple_rings_story_1798258789299.jpg';
import themeDarkLuxuryImg from '../../assets/images/theme_dark_luxury_1798258784885.jpg';
import invCoverFloralImg from '../../assets/images/inv_cover_floral_1798303531713.jpg';

export const CORE_THEME_IDS: CoreThemeId[] = [
  'sora-minimal',
  'sora-cloud',
  'dalkom-sage',
  'dalkom-terracotta',
  'kintsugi-obsidian',
  'kintsugi-ivory',
];

export const CORE_THEMES: ThemeTemplate[] = [
  {
    id: 'sora-minimal',
    name: 'Sora Minimal',
    category: 'Sora',
    regionLabel: 'Paket Sora',
    priceBasic: 59000,
    priceExclusive: 59000,
    description:
      'Estetika alabaster hangat (#FAF9F6) dengan aksen champagne (#C5A880), tipografi bersih, dan ruang putih lega untuk kesan tenang yang abadi.',
    thumbnail: themeModernMinimalisImg,
    swatches: ['#FAF9F6', '#F3EFE6', '#C5A880', '#24211D'],
    palette: {
      bg: '#FAF9F6',
      surface: '#FFFFFF',
      surfaceAlt: '#F3EFE6',
      text: '#24211D',
      muted: '#6E665B',
      accent: '#C5A880',
      accentInk: '#FFFFFF',
      border: '#E6DEC8',
      coverOverlay: 'rgba(26, 22, 18, 0.36)',
      isDark: false,
    },
    sampleSlug: 'sora-minimal-demo',
    featured: true,
    typographyStyle: 'serif-clean',
    animationPreset: 'none',
    motionLevel: 'Tenang',
    animationLabel: 'Calm Fade',
    coverVariant: 'minimal-line',
    ornamentStyle: 'monogram-ring',
    patternStyle: 'plain',
    layoutArchetype: 'editorial-center',
    updatedAt: '2026-04-01T08:00:00.000Z',
  },
  {
    id: 'sora-cloud',
    name: 'Sora Cloud',
    category: 'Sora',
    regionLabel: 'Paket Sora',
    priceBasic: 59000,
    priceExclusive: 59000,
    description:
      'Latar off-white segar (#F8FAFC) dengan sentuhan biru pastel & navy lembut, menghadirkan komposisi modern yang ringan dan mudah dibaca tamu.',
    thumbnail: heroWeddingEditorialImg,
    swatches: ['#F8FAFC', '#EDF3FB', '#7BA2D9', '#1E3A5F'],
    palette: {
      bg: '#F8FAFC',
      surface: '#FFFFFF',
      surfaceAlt: '#EEF4FB',
      text: '#16263F',
      muted: '#5A6E8C',
      accent: '#4F77B8',
      accentInk: '#FFFFFF',
      border: '#D7E3F4',
      coverOverlay: 'rgba(22, 38, 63, 0.38)',
      isDark: false,
    },
    sampleSlug: 'sora-cloud-demo',
    featured: true,
    typographyStyle: 'editorial-soft',
    animationPreset: 'aurora',
    motionLevel: 'Tenang',
    animationLabel: 'Sky Breeze',
    coverVariant: 'arch',
    ornamentStyle: 'waves',
    patternStyle: 'grid-fine',
    layoutArchetype: 'minimal-grid',
    updatedAt: '2026-04-02T08:00:00.000Z',
  },
  {
    id: 'dalkom-sage',
    name: 'Dalkom Sage',
    category: 'Dalkom',
    regionLabel: 'Paket Dalkom',
    priceBasic: 119000,
    priceExclusive: 119000,
    description:
      'Linen sage hangat (#F4F2EC) dipadu hijau botani (#7A8B7B) dan kuningan antik (#B5945B), lengkap dengan Love Story, galeri HD, dan peta lokasi.',
    thumbnail: themeSageLinenImg,
    swatches: ['#F4F2EC', '#7A8B7B', '#B5945B', '#283129'],
    palette: {
      bg: '#F4F2EC',
      surface: '#FCFBF8',
      surfaceAlt: '#EAE6DB',
      text: '#263028',
      muted: '#5F6D61',
      accent: '#7A8B7B',
      accentInk: '#FFFFFF',
      border: '#D8D4C7',
      coverOverlay: 'rgba(30, 39, 32, 0.42)',
      isDark: false,
    },
    sampleSlug: 'dalkom-sage-demo',
    featured: true,
    typographyStyle: 'editorial-soft',
    animationPreset: 'leaves',
    motionLevel: 'Dinamis',
    animationLabel: 'Botanical Drift',
    coverVariant: 'arch',
    ornamentStyle: 'botanical',
    patternStyle: 'linen',
    layoutArchetype: 'garden-arch',
    updatedAt: '2026-04-03T08:00:00.000Z',
  },
  {
    id: 'dalkom-terracotta',
    name: 'Dalkom Terracotta',
    category: 'Dalkom',
    regionLabel: 'Paket Dalkom',
    priceBasic: 119000,
    priceExclusive: 119000,
    description:
      'Alabaster hangat berpadu aksen terracotta romantis dan tipografi editorial lembut, dilengkapi kisah cinta timeline, kado fisik, dan stiker ucapan.',
    thumbnail: coupleRingsStoryImg,
    swatches: ['#FAF5F0', '#C2664A', '#D8A382', '#3B261E'],
    palette: {
      bg: '#FAF5F0',
      surface: '#FFFDFB',
      surfaceAlt: '#F2E7DE',
      text: '#36231C',
      muted: '#7B5C50',
      accent: '#BA5E43',
      accentInk: '#FFFFFF',
      border: '#E7D5C9',
      coverOverlay: 'rgba(46, 26, 19, 0.42)',
      isDark: false,
    },
    sampleSlug: 'dalkom-terracotta-demo',
    featured: true,
    typographyStyle: 'serif-bold',
    animationPreset: 'petals',
    motionLevel: 'Dinamis',
    animationLabel: 'Warm Petals',
    coverVariant: 'double-frame',
    ornamentStyle: 'botanical',
    patternStyle: 'linen',
    layoutArchetype: 'magazine-split',
    updatedAt: '2026-04-04T08:00:00.000Z',
  },
  {
    id: 'kintsugi-obsidian',
    name: 'Kintsugi Obsidian',
    category: 'Kintsugi',
    regionLabel: 'Paket Kintsugi',
    priceBasic: 229000,
    priceExclusive: 229000,
    description:
      'Kemewahan gelap obsidian (#0B0B0D) berhias kilau emas kintsugi (#D4AF37), lengkap dengan QR E-Ticket, Live Streaming, Auto-Scroll, dan kustomisasi penuh.',
    thumbnail: themeDarkLuxuryImg,
    swatches: ['#0B0B0D', '#16161B', '#D4AF37', '#F5EFE6'],
    palette: {
      bg: '#0B0B0D',
      surface: '#141418',
      surfaceAlt: '#1B1A1F',
      text: '#F5EFE6',
      muted: '#B4ABA0',
      accent: '#D4AF37',
      accentInk: '#0B0B0D',
      border: '#2E2A22',
      coverOverlay: 'rgba(7, 7, 9, 0.64)',
      isDark: true,
    },
    sampleSlug: 'kintsugi-obsidian-demo',
    featured: true,
    typographyStyle: 'serif-bold',
    animationPreset: 'gold-dust',
    motionLevel: 'Kaya Animasi',
    animationLabel: 'Gold Kintsugi',
    coverVariant: 'diamond',
    ornamentStyle: 'starburst',
    patternStyle: 'radial-glow',
    layoutArchetype: 'cinema-poster',
    updatedAt: '2026-04-05T08:00:00.000Z',
  },
  {
    id: 'kintsugi-ivory',
    name: 'Kintsugi Ivory',
    category: 'Kintsugi',
    regionLabel: 'Paket Kintsugi',
    priceBasic: 229000,
    priceExclusive: 229000,
    description:
      'Gading klasik dan aksen emas berbingkai ornamen editorial megah dengan tipografi serif besar, dilengkapi Live Streaming, QR Check-in, dan kontrol gaya kustom.',
    thumbnail: invCoverFloralImg,
    swatches: ['#FBF8F1', '#F2EBDC', '#B89246', '#211C15'],
    palette: {
      bg: '#FBF8F1',
      surface: '#FFFDF8',
      surfaceAlt: '#F3ECE0',
      text: '#211C15',
      muted: '#6E6353',
      accent: '#B58E43',
      accentInk: '#FFFFFF',
      border: '#E3D7BF',
      coverOverlay: 'rgba(28, 22, 14, 0.45)',
      isDark: false,
    },
    sampleSlug: 'kintsugi-ivory-demo',
    featured: true,
    typographyStyle: 'editorial-soft',
    animationPreset: 'sparkles',
    motionLevel: 'Kaya Animasi',
    animationLabel: 'Ivory Gilded',
    coverVariant: 'double-frame',
    ornamentStyle: 'monogram-ring',
    patternStyle: 'arched-lines',
    layoutArchetype: 'royal-framed',
    updatedAt: '2026-04-06T08:00:00.000Z',
  },
];

/**
 * Fallback mapping for all historical/legacy theme IDs or names in Supabase `events`/`orders`
 * or existing client `localStorage` data so every old record renders cleanly using an equivalent new theme.
 */
export const LEGACY_THEME_FALLBACK_MAP: Record<string, CoreThemeId> = {
  // Exact new IDs
  'sora-minimal': 'sora-minimal',
  'sora-cloud': 'sora-cloud',
  'dalkom-sage': 'dalkom-sage',
  'dalkom-terracotta': 'dalkom-terracotta',
  'kintsugi-obsidian': 'kintsugi-obsidian',
  'kintsugi-ivory': 'kintsugi-ivory',

  // Legacy Minimalis / Modern -> Sora
  'theme-minimalist-chic': 'sora-minimal',
  'minimalis swiss chic': 'sora-minimal',
  'modern-minimalis': 'sora-minimal',
  'modern minimalis': 'sora-minimal',
  'theme-seoul-minimal': 'sora-cloud',
  'modern minimalis seoul': 'sora-cloud',

  // Legacy Botanical / Floral / Adat -> Dalkom
  'theme-sage-linen': 'dalkom-sage',
  'theme-sakura-breeze': 'dalkom-sage',
  'sakura breeze garden': 'dalkom-sage',
  'sakura breeze hanami': 'dalkom-sage',
  'theme-betawi-pengantin': 'dalkom-terracotta',
  'betawi pengantin & roti buaya': 'dalkom-terracotta',
  'theme-minang-gadang': 'dalkom-terracotta',
  'minang rumah gadang': 'dalkom-terracotta',

  // Legacy Luxury / Dark / Starlight / Keraton -> Kintsugi
  'theme-dark-luxury': 'kintsugi-obsidian',
  'editorial dark luxury': 'kintsugi-obsidian',
  'theme-animasi-starlight': 'kintsugi-obsidian',
  'starlight romance': 'kintsugi-obsidian',
  'theme-cinematic-film': 'kintsugi-obsidian',
  'cinematic 35mm film': 'kintsugi-obsidian',
  'theme-jawa-mataram': 'kintsugi-ivory',
  'jawa mataram keraton': 'kintsugi-ivory',
  'theme-jawa-kasunanan': 'kintsugi-ivory',
  'jawa kasunanan surakarta': 'kintsugi-ivory',
  'nusantara kraton': 'kintsugi-ivory',
};

export function isCoreThemeId(id?: string | null): id is CoreThemeId {
  return CORE_THEME_IDS.includes(id as CoreThemeId);
}

export function resolveCoreThemeId(
  themeIdOrName?: string | null,
  fallbackTier?: string | null
): CoreThemeId {
  const clean = String(themeIdOrName ?? '').trim().toLowerCase();
  if (clean && LEGACY_THEME_FALLBACK_MAP[clean]) {
    return LEGACY_THEME_FALLBACK_MAP[clean];
  }

  // Keyword heuristics for custom or unseen legacy slugs/names
  if (clean.includes('obsidian') || clean.includes('dark') || clean.includes('starlight') || clean.includes('cinema')) {
    return 'kintsugi-obsidian';
  }
  if (clean.includes('ivory') || clean.includes('kintsugi') || clean.includes('keraton') || clean.includes('royal') || clean.includes('gold')) {
    return 'kintsugi-ivory';
  }
  if (clean.includes('sage') || clean.includes('botani') || clean.includes('garden') || clean.includes('sakura')) {
    return 'dalkom-sage';
  }
  if (clean.includes('terracotta') || clean.includes('dalkom') || clean.includes('betawi') || clean.includes('minang')) {
    return 'dalkom-terracotta';
  }
  if (clean.includes('cloud') || clean.includes('seoul') || clean.includes('blue')) {
    return 'sora-cloud';
  }
  if (clean.includes('sora') || clean.includes('minimal')) {
    return 'sora-minimal';
  }

  const tierClean = String(fallbackTier ?? '').trim().toLowerCase();
  if (tierClean.includes('kintsugi')) return 'kintsugi-ivory';
  if (tierClean.includes('dalkom')) return 'dalkom-sage';
  return 'sora-minimal';
}

export function getThemeTierKey(theme: Pick<ThemeTemplate, 'id' | 'category'>): ThemeTierKey {
  const resolvedId = resolveCoreThemeId(theme.id || theme.category);
  if (resolvedId.startsWith('kintsugi')) return 'kintsugi';
  if (resolvedId.startsWith('dalkom')) return 'dalkom';
  return 'sora';
}

function isFullThemeTemplate(t: ThemeTemplate | { id: string; name: string }): t is ThemeTemplate {
  return 'palette' in t && 'category' in t;
}

export function resolveCatalogTheme(
  themeIdOrName?: string | null,
  availableThemes?: Array<ThemeTemplate | { id: string; name: string }>,
  fallbackTier?: string | null
): ThemeTemplate {
  const pool = availableThemes && availableThemes.length > 0 ? availableThemes : CORE_THEMES;
  const clean = String(themeIdOrName ?? '').trim().toLowerCase();

  // Direct match on custom/live themes if they exist in pool
  const directMatch =
    pool.find((t) => t.id.toLowerCase() === clean) ??
    pool.find((t) => t.name.toLowerCase() === clean);
  if (directMatch) {
    if (isFullThemeTemplate(directMatch)) return directMatch;
    const mapped = resolveCoreThemeId(directMatch.id || directMatch.name, fallbackTier);
    const baseCore = CORE_THEMES.find((t) => t.id === mapped) ?? CORE_THEMES[0];
    return { ...baseCore, id: directMatch.id, name: directMatch.name };
  }

  // Fallback map to one of the 6 core themes
  const mappedCoreId = resolveCoreThemeId(themeIdOrName, fallbackTier);
  const poolMapped = pool.find((t) => t.id === mappedCoreId);
  if (poolMapped && isFullThemeTemplate(poolMapped)) return poolMapped;
  return CORE_THEMES.find((t) => t.id === mappedCoreId) ?? CORE_THEMES[0];
}

export function hasRealCanvasOverrides(
  theme?: Pick<ThemeTemplate, 'customDesign'> | null
): boolean {
  const custom = theme?.customDesign;
  if (!custom) return false;
  if (custom.blankBackdrop) return true;
  if (custom.canvasElements && custom.canvasElements.length > 0) return true;
  if (custom.customPages && custom.customPages.length > 0) return true;
  if (custom.sections) {
    return Object.values(custom.sections).some(
      (sec) => sec && Object.keys(sec).length > 0
    );
  }
  return false;
}

export function syncThemesWithCore(themes: ThemeTemplate[]): ThemeTemplate[] {
  const valid = Array.isArray(themes)
    ? themes.filter((t): t is ThemeTemplate => Boolean(t && t.id && t.name))
    : [];
  const seenIds = new Set<string>();
  const deduped: ThemeTemplate[] = [];
  for (const t of valid) {
    if (seenIds.has(t.id)) continue;
    seenIds.add(t.id);
    deduped.push(t);
  }
  const missingCore = CORE_THEMES.filter((ct) => !seenIds.has(ct.id)).map((ct) =>
    structuredClone(ct)
  );
  if (missingCore.length === 0) return deduped;
  return [...deduped, ...missingCore];
}

export type ThemeReactComponent = React.FC<ThemeComponentProps>;
