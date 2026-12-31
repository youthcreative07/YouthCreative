import React, { Suspense, lazy, useEffect, useRef, useState } from 'react';
import { Eye, Sparkles } from 'lucide-react';
import type { CanvasSectionId, Invitation, ThemeTemplate } from '../types';
const CanvasElementsOverlay = lazy(() =>
  import('./CanvasElementRenderer').then((m) => ({ default: m.CanvasElementsOverlay }))
);
const CanvasSectionPreview = lazy(() =>
  import('./CanvasSectionPreview').then((m) => ({ default: m.CanvasSectionPreview }))
);
import { resolveCoreThemeId } from './themes/themeRegistry';
import { SEED_DATABASE } from '../data/seed';
import {
  ThemeCatalogShowcaseCard,
  hasMatchedCatalogSpec,
} from './ThemeCatalogShowcaseCard';
const mockupSoraMinimal = '/src/assets/images/mockup_sora_minimal_1798541009329.jpg';
const mockupSoraCloud = '/src/assets/images/mockup_sora_cloud_v2_1798541261006.jpg';
const mockupDalkomSage = '/src/assets/images/mockup_dalkom_sage_v2_1798541263375.jpg';
const mockupDalkomTerracotta = '/src/assets/images/mockup_dalkom_terracotta_v2_1798541263907.jpg';
const mockupKintsugiObsidian = '/src/assets/images/mockup_kintsugi_obsidian_v2_1798541265385.jpg';
const mockupKintsugiIvory = '/src/assets/images/mockup_kintsugi_ivory_v2_1798541267614.jpg';
const mockupSoraJawa = '/src/assets/images/jawa_sora_tex_1798545802223.jpg';
const mockupDalkomJawa = '/src/assets/images/jawa_dalkom_tex_1798545802964.jpg';
const mockupKintsugiJawa = '/src/assets/images/jawa_kintsugi_tex_1798545802542.jpg';

const THEME_MOCKUP_IMAGES: Record<string, string> = {
  'sora-minimal': mockupSoraMinimal,
  'sora-cloud': mockupSoraCloud,
  'sora-jawa': mockupSoraJawa,
  'dalkom-sage': mockupDalkomSage,
  'dalkom-terracotta': mockupDalkomTerracotta,
  'dalkom-jawa': mockupDalkomJawa,
  'kintsugi-obsidian': mockupKintsugiObsidian,
  'kintsugi-ivory': mockupKintsugiIvory,
  'kintsugi-jawa': mockupKintsugiJawa,
};

export function resolveMockupImage(theme: ThemeTemplate, variantIndex = 0): string {
  const customMockup = theme.customDesign?.mockupImageUrl?.trim();
  if (customMockup) return customMockup;

  const byId = THEME_MOCKUP_IMAGES[theme.id];
  if (byId) return byId;

  const mappedCore = resolveCoreThemeId(theme.id || theme.name, theme.category);
  if (THEME_MOCKUP_IMAGES[mappedCore]) {
    return THEME_MOCKUP_IMAGES[mappedCore];
  }

  const fallbacks = [
    mockupSoraMinimal,
    mockupSoraCloud,
    mockupDalkomSage,
    mockupDalkomTerracotta,
    mockupKintsugiObsidian,
    mockupKintsugiIvory,
  ];
  return fallbacks[variantIndex % fallbacks.length];
}

export function resolveHeroMockupTheme(
  themes: ThemeTemplate[],
  mockupThemeId?: string
): ThemeTemplate | null {
  if (themes.length === 0) return null;

  if (mockupThemeId && mockupThemeId !== 'latest') {
    const specific = themes.find((t) => t.id === mockupThemeId);
    if (specific) return specific;
  }

  // Pick the theme with the most recent updatedAt timestamp
  let newestWithTimestamp: ThemeTemplate | null = null;
  let newestTime = -1;
  for (const t of themes) {
    if (!t.updatedAt) continue;
    const ms = Date.parse(t.updatedAt);
    if (!Number.isNaN(ms) && ms > newestTime) {
      newestTime = ms;
      newestWithTimestamp = t;
    }
  }
  if (newestWithTimestamp) return newestWithTimestamp;

  // Fallback: prefer newly created custom/scratch themes (prepended to themes[])
  const customCreated = themes.find(
    (t) =>
      t.id.startsWith('theme-custom-') ||
      t.id.startsWith('theme-scratch-') ||
      t.id.startsWith('tema-') ||
      Boolean(t.customDesign?.blankBackdrop) ||
      Boolean(t.customDesign?.canvasElements?.length)
  );
  return customCreated ?? themes[0];
}

export function resolveThemeInvitation(
  theme: ThemeTemplate | null,
  invitations: Invitation[]
): Invitation | null {
  const pool =
    Array.isArray(invitations) && invitations.length > 0
      ? invitations
      : SEED_DATABASE.invitations;
  if (!theme) return pool[0] ?? null;
  const bySample = pool.find((inv) => inv.slug === theme.sampleSlug);
  if (bySample) return bySample;
  const byTheme = pool.find((inv) => inv.themeId === theme.id);
  if (byTheme) return byTheme;
  return pool[0] ?? SEED_DATABASE.invitations[0] ?? null;
}

interface ThemeMockupSpreadProps {
  theme: ThemeTemplate;
  invitation?: Invitation | null;
  coupleLabel?: string;
  dateLabel?: string;
  onOpenPreview?: () => void;
  badgeLabel?: string;
  isActive?: boolean;
  variantIndex?: number;
}

export const ThemeMockupSpread: React.FC<ThemeMockupSpreadProps> = ({
  theme,
  invitation,
  coupleLabel,
  dateLabel,
  onOpenPreview,
  badgeLabel = 'Baru',
  isActive = false,
  variantIndex = 0,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const [tilt, setTilt] = useState({ active: false, rx: 0, ry: 0, gx: 50, gy: 50 });
  const btnRef = useRef<HTMLButtonElement | null>(null);
  const mockupSrc = resolveMockupImage(theme, variantIndex);
  const hasCustomMockup = Boolean(theme.customDesign?.mockupImageUrl?.trim());
  const useLiveMatchedShowcase = !hasCustomMockup && hasMatchedCatalogSpec(theme);
  const effectiveBadge =
    theme.customDesign?.badgeLabel !== undefined ? theme.customDesign.badgeLabel : badgeLabel;

  useEffect(() => {
    setImgFailed(false);
  }, [mockupSrc]);

  const handlePointerMove = (e: React.PointerEvent<HTMLButtonElement>) => {
    const el = btnRef.current;
    if (!el || e.pointerType === 'touch') return;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
    const rect = el.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
    setTilt({
      active: true,
      rx: (0.5 - py) * 14,
      ry: (px - 0.5) * 16,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const handlePointerLeave = () => {
    setTilt({ active: false, rx: 0, ry: 0, gx: 50, gy: 50 });
  };

  return (
    <div style={{ perspective: '1050px' }} className="w-full">
      <button
        ref={btnRef}
        type="button"
        onClick={onOpenPreview}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        aria-label={`Lihat contoh tema ${theme.name}`}
        className={`group relative block w-full aspect-[4/3] rounded-xl overflow-hidden text-left cursor-pointer select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2352C4] theme-card-shimmer ${
          isActive
            ? 'border border-[#2352C4]/55 ring-1 ring-[#2352C4]/25 shadow-[0_10px_24px_-6px_rgba(25,45,115,0.22)]'
            : 'border border-black/8 shadow-[0_4px_16px_-4px_rgba(25,45,115,0.08)]'
        }`}
        style={{
          backgroundColor: theme.palette.bg || '#D6CFC7',
          transformStyle: 'preserve-3d',
          transform: tilt.active
            ? `rotateX(${tilt.rx.toFixed(2)}deg) rotateY(${tilt.ry.toFixed(2)}deg) translateZ(14px) scale(1.025)`
            : 'rotateX(0deg) rotateY(0deg) translateZ(0px) scale(1)',
          transition: tilt.active
            ? 'transform 110ms ease-out, box-shadow 250ms ease, border-color 250ms ease'
            : 'transform 540ms cubic-bezier(0.22, 1, 0.36, 1), box-shadow 350ms ease, border-color 300ms ease',
        }}
      >
        {/* Live-matched 3D studio showcase reflecting exact redesigned theme preview */}
        {useLiveMatchedShowcase ? (
          <ThemeCatalogShowcaseCard
            theme={theme}
            invitation={invitation}
            coupleLabel={coupleLabel}
            dateLabel={dateLabel}
          />
        ) : !imgFailed && mockupSrc?.trim() ? (
          <img
            src={mockupSrc.trim()}
            alt={`Mockup pratinjau undangan digital tema ${theme.name}`}
            referrerPolicy="no-referrer"
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.06]"
          />
        ) : (
          <div
            className="w-full h-full flex flex-col items-center justify-center p-6 text-center"
            style={{
              background: `linear-gradient(135deg, ${theme.palette.bg} 0%, ${theme.palette.surfaceAlt} 100%)`,
              color: theme.palette.text,
            }}
          >
            <p className="font-display text-2xl font-medium">{theme.name}</p>
            <p className="mt-1 text-xs opacity-75">{theme.regionLabel ?? theme.category}</p>
          </div>
        )}

        {/* Cursor-tracking glossy 3D specular reflection */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10"
          style={{
            opacity: tilt.active ? 0.45 : 0,
            transition: 'opacity 260ms ease',
            background: `radial-gradient(circle at ${tilt.gx.toFixed(1)}% ${tilt.gy.toFixed(1)}%, rgba(255,255,255,0.68) 0%, rgba(35,82,196,0.12) 28%, transparent 62%)`,
          }}
        />

        {/* Subtle bottom vignette only on hover/focus */}
        <div
          className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/35 via-black/12 to-transparent transition-opacity duration-300 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
        />

        {/* Crisp top-left corner badge lifted in 3D */}
        {effectiveBadge && (
          <span
            className="pointer-events-none absolute top-3 left-3 sm:top-3.5 sm:left-3.5 z-20 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-[#0F1B3D]/95 text-white text-[11px] font-semibold leading-none shadow-[0_6px_16px_rgba(15,27,61,0.35)] border border-white/20 backdrop-blur-md"
            style={{ transform: 'translateZ(26px)' }}
          >
            {effectiveBadge.includes('%') && (
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
            )}
            <span>{effectiveBadge}</span>
          </span>
        )}

        {/* Centered quick action badge lifted in 3D on hover/focus */}
        <span
          className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-20 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/95 backdrop-blur-md text-[#0F1B3D] text-xs font-semibold leading-none border border-[#DCE5F4] shadow-[0_12px_24px_-6px_rgba(25,45,115,0.28)] whitespace-nowrap transition-all duration-300 ease-out opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0"
          style={{ transform: 'translateZ(30px)' }}
        >
          <Eye className="w-3.5 h-3.5 text-[#2352C4] shrink-0" />
          <span>Live Preview</span>
        </span>
      </button>
    </div>
  );
};

interface HeroLatestMockupShowcaseProps {
  theme: ThemeTemplate;
  invitation: Invitation | null;
  onOpenPreview?: () => void;
  compact?: boolean;
  badgeLabel?: string;
  previewButtonLabel?: string;
}

const PHONE_BASE_W = 390;
const PHONE_BASE_H = 660;

export const HeroLatestMockupShowcase: React.FC<HeroLatestMockupShowcaseProps> = ({
  theme,
  invitation,
  onOpenPreview,
  compact = false,
  badgeLabel = 'Desain Terbaru',
  previewButtonLabel = 'Lihat Pratinjau',
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [containerWidth, setContainerWidth] = useState(compact ? 320 : 680);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const update = () => {
      const w = el.clientWidth;
      if (w > 0) setContainerWidth(w);
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const custom = theme.customDesign;
  const hasExplicitMockupImage = Boolean(custom?.mockupImageUrl?.trim());
  const isUnmodifiedStockMockup =
    Boolean(THEME_MOCKUP_IMAGES[theme.id]) &&
    !custom?.blankBackdrop &&
    !custom?.canvasElements?.length &&
    !custom?.sections &&
    !custom?.backdropImageUrl;

  const useLiveMatchedHeroShowcase =
    !hasExplicitMockupImage && isUnmodifiedStockMockup && hasMatchedCatalogSpec(theme);
  const usePhotoMockup = hasExplicitMockupImage || isUnmodifiedStockMockup;
  const mockupSrc = resolveMockupImage(theme, 0);

  useEffect(() => {
    setImgFailed(false);
  }, [mockupSrc]);

  const sectionsMap = custom?.sections ?? {};
  const centerSection: CanvasSectionId = !sectionsMap.hero?.hidden
    ? 'hero'
    : !sectionsMap.couple?.hidden
      ? 'couple'
      : 'cover';
  const rightSection: CanvasSectionId = !sectionsMap.events?.hidden
    ? 'events'
    : !sectionsMap.gallery?.hidden
      ? 'gallery'
      : 'rsvp';

  const centerPhoneW = Math.round(
    compact
      ? Math.min(130, Math.max(88, containerWidth * 0.34))
      : Math.min(208, Math.max(132, containerWidth * 0.285))
  );
  const sidePhoneW = Math.round(centerPhoneW * 0.84);

  const renderPhoneFrame = (
    sectionId: CanvasSectionId,
    frameWidth: number,
    extraClass = ''
  ) => {
    const scale = frameWidth / PHONE_BASE_W;
    const frameHeight = Math.round(PHONE_BASE_H * scale);
    const secPalette = sectionsMap[sectionId];

    return (
      <div
        className={`relative shrink-0 overflow-hidden rounded-[22px] sm:rounded-[26px] border-[5px] sm:border-[6px] border-[#181715]/90 bg-white shadow-[0_20px_44px_rgba(24,23,21,0.22)] ${extraClass}`}
        style={{
          width: `${frameWidth}px`,
          height: `${frameHeight}px`,
          backgroundColor: secPalette?.bgColor ?? theme.palette.bg,
        }}
      >
        <div
          className="pointer-events-none select-none origin-top-left relative overflow-hidden"
          style={{
            width: `${PHONE_BASE_W}px`,
            height: `${PHONE_BASE_H}px`,
            transform: `scale(${scale})`,
          }}
        >
          <Suspense fallback={null}>
            <CanvasSectionPreview
              sectionId={sectionId}
              theme={theme}
              invitation={invitation}
            />
            <CanvasElementsOverlay
              elements={custom?.canvasElements}
              sectionId={sectionId}
              textColor={secPalette?.textColor ?? theme.palette.text}
              accentColor={secPalette?.accentColor ?? theme.palette.accent}
            />
          </Suspense>
        </div>
      </div>
    );
  };

  const WrapperTag = onOpenPreview ? 'button' : 'div';

  return (
    <WrapperTag
      {...(onOpenPreview
        ? {
            type: 'button' as const,
            onClick: onOpenPreview,
            'aria-label': `Lihat contoh desain terbaru ${theme.name}`,
          }
        : {})}
      className={`group relative w-full h-full overflow-hidden text-left block ${
        onOpenPreview ? 'cursor-pointer' : ''
      }`}
    >
      <div ref={containerRef} className="relative w-full h-full">
        {useLiveMatchedHeroShowcase ? (
          <ThemeCatalogShowcaseCard
            theme={theme}
            invitation={invitation}
            heroMode
          />
        ) : usePhotoMockup && !imgFailed && mockupSrc?.trim() ? (
          <img
            src={mockupSrc.trim()}
            alt={`Mockup desain terbaru ${theme.name}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.02]"
          />
        ) : (
          <div
            className="relative w-full h-full flex items-center justify-center px-4 py-6 overflow-hidden"
            style={{
              background: `radial-gradient(circle at 30% 20%, ${theme.palette.surfaceAlt || '#F3EFE7'} 0%, #E7E1D6 65%, #DDD5C7 100%)`,
            }}
          >
            {/* Subtle architectural studio grid backdrop */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-25"
              style={{
                backgroundImage:
                  'linear-gradient(to right, rgba(24,23,21,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(24,23,21,0.06) 1px, transparent 1px)',
                backgroundSize: '28px 28px',
              }}
            />

            {/* 3-phone live studio spread */}
            <div className="relative z-10 flex items-center justify-center gap-3 sm:gap-5 -translate-y-2">
              {renderPhoneFrame(
                'cover',
                sidePhoneW,
                'hidden sm:block -rotate-3 translate-y-3 opacity-95 transition-transform duration-300 group-hover:-translate-y-0.5'
              )}
              {renderPhoneFrame(
                centerSection,
                centerPhoneW,
                'z-20 shadow-[0_24px_54px_rgba(24,23,21,0.28)] transition-transform duration-300 group-hover:scale-[1.02]'
              )}
              {renderPhoneFrame(
                rightSection,
                sidePhoneW,
                'hidden sm:block rotate-3 translate-y-3 opacity-95 transition-transform duration-300 group-hover:-translate-y-0.5'
              )}
            </div>
          </div>
        )}

        {/* Editorial corner bar identifying the latest design */}
        {!compact && (
          <div className="pointer-events-none absolute inset-x-3 sm:inset-x-4 bottom-3 sm:bottom-4 z-30 flex items-center justify-between gap-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-white/85 backdrop-blur-md border border-[#DCE5F4] text-[#0F1B3D] shadow-[0_8px_22px_rgba(25,45,115,0.12)] min-w-0">
              <Sparkles className="w-3.5 h-3.5 text-[#2352C4] shrink-0" />
              <div className="min-w-0">
                <p className="text-[10px] uppercase tracking-wider text-[#52607D] leading-none">
                  {badgeLabel || 'Desain Terbaru'}
                </p>
                <p className="text-xs sm:text-sm font-medium truncate mt-0.5 text-[#0F1B3D]">
                  {theme.name}
                </p>
              </div>
            </div>

            {onOpenPreview && (
              <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg yc-brand-btn text-xs font-medium whitespace-nowrap shrink-0">
                <Eye className="w-3.5 h-3.5" />
                <span>{previewButtonLabel || 'Lihat Pratinjau'}</span>
              </span>
            )}
          </div>
        )}
      </div>
    </WrapperTag>
  );
};
