import React, { useEffect, useRef, useState } from 'react';
import { Eye, Sparkles } from 'lucide-react';
import type { CanvasSectionId, Invitation, ThemeTemplate } from '../types';
import { CanvasElementsOverlay } from './CanvasElementRenderer';
import { CanvasSectionPreview } from './CanvasSectionPreview';
import mockupJawaKeraton from '../assets/images/mockup_jawa_keraton_uniform.jpg';
import mockupBetawiHeritage from '../assets/images/mockup_betawi_heritage_uniform.jpg';
import mockupMinimalisFloral from '../assets/images/mockup_minimalis_floral_uniform.jpg';
import mockupStarlightRomance from '../assets/images/mockup_starlight_romance_uniform.jpg';

const THEME_MOCKUP_IMAGES: Record<string, string> = {
  'theme-jawa-mataram': mockupJawaKeraton,
  'theme-betawi-pengantin': mockupBetawiHeritage,
  'theme-minimalist-chic': mockupMinimalisFloral,
  'theme-animasi-starlight': mockupStarlightRomance,
};

export function resolveMockupImage(theme: ThemeTemplate, variantIndex = 0): string {
  const customMockup = theme.customDesign?.mockupImageUrl?.trim();
  if (customMockup) return customMockup;

  const byId = THEME_MOCKUP_IMAGES[theme.id];
  if (byId) return byId;

  const lowerName = theme.name.toLowerCase();
  if (lowerName.includes('jawa') || theme.adatRegion === 'jawa') return mockupJawaKeraton;
  if (lowerName.includes('betawi') || theme.adatRegion === 'betawi') return mockupBetawiHeritage;
  if (lowerName.includes('starlight') || theme.category === 'Animasi') return mockupStarlightRomance;
  if (lowerName.includes('minimalis') || theme.category === 'Minimalis') return mockupMinimalisFloral;

  const fallbacks = [
    mockupMinimalisFloral,
    mockupJawaKeraton,
    mockupBetawiHeritage,
    mockupStarlightRomance,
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
  if (!theme) return invitations[0] ?? null;
  const bySample = invitations.find((inv) => inv.slug === theme.sampleSlug);
  if (bySample) return bySample;
  const byTheme = invitations.find((inv) => inv.themeId === theme.id);
  if (byTheme) return byTheme;
  return invitations[0] ?? null;
}

interface ThemeMockupSpreadProps {
  theme: ThemeTemplate;
  coupleLabel?: string;
  dateLabel?: string;
  onOpenPreview?: () => void;
  badgeLabel?: string;
  isActive?: boolean;
  variantIndex?: number;
}

export const ThemeMockupSpread: React.FC<ThemeMockupSpreadProps> = ({
  theme,
  onOpenPreview,
  badgeLabel = 'Baru',
  isActive = false,
  variantIndex = 0,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const mockupSrc = resolveMockupImage(theme, variantIndex);
  const effectiveBadge =
    theme.customDesign?.badgeLabel !== undefined ? theme.customDesign.badgeLabel : badgeLabel;

  useEffect(() => {
    setImgFailed(false);
  }, [mockupSrc]);

  return (
    <button
      type="button"
      onClick={onOpenPreview}
      aria-label={`Lihat contoh tema ${theme.name}`}
      className={`group relative block w-full aspect-[4/3] rounded-2xl overflow-hidden text-left cursor-pointer select-none transition-all duration-300 ease-out focus:outline-none focus-visible:ring-2 focus-visible:ring-[#2352C4] ${
        isActive
          ? 'border border-[#2352C4]/55 ring-1 ring-[#2352C4]/25 shadow-[0_10px_28px_-6px_rgba(25,45,115,0.16)]'
          : 'border border-[#DCE5F4] shadow-[0_4px_20px_-2px_rgba(25,45,115,0.06)] hover:border-[#2352C4]/40 hover:-translate-y-1 hover:shadow-[0_16px_36px_-10px_rgba(25,45,115,0.12)] hover:ring-1 hover:ring-[#2352C4]/30'
      }`}
      style={{ backgroundColor: theme.palette.bg || '#D6CFC7' }}
    >
      {/* Full-bleed studio-photographed mockup showcase */}
      {!imgFailed && mockupSrc?.trim() ? (
        <img
          src={mockupSrc.trim()}
          alt={`Mockup pratinjau undangan digital tema ${theme.name}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover object-center transition-transform duration-350 ease-out group-hover:scale-[1.03]"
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

      {/* Subtle bottom vignette only on hover/focus */}
      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/25 via-black/10 to-transparent transition-opacity duration-300 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100"
      />

      {/* Crisp top-left corner badge */}
      {effectiveBadge && (
        <span className="pointer-events-none absolute top-3.5 left-3.5 z-10 inline-flex items-center px-2.5 py-1 rounded-md bg-white/90 backdrop-blur-md border border-[#DCE5F4] text-[#0F1B3D] text-[11px] font-medium leading-none shadow-[0_2px_8px_-2px_rgba(25,45,115,0.1)]">
          {effectiveBadge}
        </span>
      )}

      {/* Centered quick action badge only on hover/focus */}
      <span
        className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 z-10 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white/95 backdrop-blur-md text-[#0F1B3D] text-xs font-medium leading-none border border-[#DCE5F4] shadow-[0_6px_18px_-4px_rgba(25,45,115,0.18)] whitespace-nowrap transition-all duration-300 ease-out opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 group-focus-visible:opacity-100 group-focus-visible:translate-y-0"
      >
        <Eye className="w-3.5 h-3.5 text-[#2352C4] shrink-0" />
        <span>Live Preview</span>
      </span>
    </button>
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
        {usePhotoMockup && !imgFailed && mockupSrc?.trim() ? (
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
