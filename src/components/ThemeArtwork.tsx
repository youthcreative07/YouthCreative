import React from 'react';
import type {
  ThemeOrnamentStyle,
  ThemePatternStyle,
  ThemeTemplate,
} from '../types';
import {
  AdatGateWings,
  AdatOrnamentLayer,
  getAdatStageConfig,
  getRegionalPatternCss,
  resolveAdatRegion,
} from './AdatOrnamentLayer';

interface ThemeArtworkProps {
  theme: ThemeTemplate;
  /** Couple preview label rendered on catalog mockup */
  coupleLabel?: string;
  /** Date label rendered on catalog mockup */
  dateLabel?: string;
  /** When true, renders only frame/ornament/pattern overlay (for InvitationView cover) */
  overlayOnly?: boolean;
  className?: string;
}

function getPatternCss(
  pattern: ThemePatternStyle,
  accent: string,
  border: string,
  isDark: boolean
): React.CSSProperties {
  const alpha = isDark ? '22' : '30';
  switch (pattern) {
    case 'linen':
      return {
        backgroundImage: `repeating-linear-gradient(0deg, ${border}${alpha} 0px, ${border}${alpha} 1px, transparent 1px, transparent 10px), repeating-linear-gradient(90deg, ${border}${alpha} 0px, ${border}${alpha} 1px, transparent 1px, transparent 10px)`,
      };
    case 'batik-diamond':
      return {
        backgroundImage: `linear-gradient(45deg, ${accent}1F 25%, transparent 25%), linear-gradient(-45deg, ${accent}1F 25%, transparent 25%), linear-gradient(45deg, transparent 75%, ${accent}1F 75%), linear-gradient(-45deg, transparent 75%, ${accent}1F 75%)`,
        backgroundSize: '26px 26px',
        backgroundPosition: '0 0, 0 13px, 13px -13px, -13px 0',
      };
    case 'stripes':
      return {
        backgroundImage: `repeating-linear-gradient(90deg, transparent, transparent 18px, ${accent}1A 18px, ${accent}1A 19px)`,
      };
    case 'dots':
      return {
        backgroundImage: `radial-gradient(${accent}${isDark ? '40' : '2E'} 1.15px, transparent 1.15px)`,
        backgroundSize: '18px 18px',
      };
    case 'starfield':
      return {
        backgroundImage: `radial-gradient(${accent}66 1.1px, transparent 1.1px), radial-gradient(${isDark ? '#FFFFFF55' : `${accent}30`} 1.3px, transparent 1.3px)`,
        backgroundSize: '30px 30px, 48px 48px',
        backgroundPosition: '0 0, 15px 18px',
      };
    case 'grid-fine':
      return {
        backgroundImage: `linear-gradient(${accent}1A 1px, transparent 1px), linear-gradient(90deg, ${accent}1A 1px, transparent 1px)`,
        backgroundSize: '22px 22px',
      };
    case 'radial-glow':
      return {
        backgroundImage: `radial-gradient(circle at 50% 35%, ${accent}${isDark ? '44' : '2C'} 0%, transparent 62%), radial-gradient(circle at 20% 85%, ${accent}26 0%, transparent 45%)`,
      };
    case 'diagonal-weave':
      return {
        backgroundImage: `repeating-linear-gradient(135deg, ${accent}1A 0px, ${accent}1A 2px, transparent 2px, transparent 14px)`,
      };
    case 'arched-lines':
      return {
        backgroundImage: `radial-gradient(circle at 50% 105%, transparent 32%, ${accent}22 32.6%, transparent 33.4%), radial-gradient(circle at 50% 105%, transparent 50%, ${accent}1B 50.6%, transparent 51.4%), radial-gradient(circle at 50% 105%, transparent 68%, ${accent}14 68.6%, transparent 69.4%)`,
      };
    default:
      return {};
  }
}

export function renderOrnamentSvg(style: ThemeOrnamentStyle, color: string, sizeClass = 'w-14 h-7') {
  switch (style) {
    case 'lotus':
      return (
        <svg viewBox="0 0 80 36" className={sizeClass} fill="none" stroke={color} strokeWidth="1.3">
          <path d="M40 4 C34 14 34 24 40 30 C46 24 46 14 40 4Z" />
          <path d="M40 30 C28 28 20 20 18 12 C28 14 36 22 40 30Z" />
          <path d="M40 30 C52 28 60 20 62 12 C52 14 44 22 40 30Z" />
        </svg>
      );
    case 'gunungan':
      return (
        <svg viewBox="0 0 80 44" className={sizeClass} fill="none" stroke={color} strokeWidth="1.3">
          <path d="M40 3 L62 38 H18 Z" />
          <path d="M40 11 L53 34 H27 Z" strokeOpacity="0.65" />
          <circle cx="40" cy="24" r="3" fill={color} fillOpacity="0.65" />
        </svg>
      );
    case 'botanical':
      return (
        <svg viewBox="0 0 90 30" className={sizeClass} fill="none" stroke={color} strokeWidth="1.2">
          <path d="M10 18 Q45 8 80 18" strokeOpacity="0.7" />
          <path d="M26 14 C22 7 29 6 32 13" />
          <path d="M42 12 C39 5 46 5 48 12" />
          <path d="M58 14 C56 7 63 7 65 14" />
        </svg>
      );
    case 'starburst':
      return (
        <svg viewBox="0 0 48 48" className={sizeClass} fill={color}>
          <path d="M24 2 L27 20 L46 24 L27 28 L24 46 L21 28 L2 24 L21 20 Z" />
        </svg>
      );
    case 'sakura':
      return (
        <svg viewBox="0 0 60 36" className={sizeClass} fill="none" stroke={color} strokeWidth="1.2">
          <circle cx="30" cy="18" r="2.4" fill={color} />
          <path d="M30 15 C26 4 34 4 30 15Z" fill={color} fillOpacity="0.28" />
          <path d="M33 18 C44 14 44 22 33 18Z" fill={color} fillOpacity="0.28" />
          <path d="M30 21 C34 32 26 32 30 21Z" fill={color} fillOpacity="0.28" />
          <path d="M27 18 C16 22 16 14 27 18Z" fill={color} fillOpacity="0.28" />
        </svg>
      );
    case 'songket':
      return (
        <svg viewBox="0 0 96 28" className={sizeClass} fill="none" stroke={color} strokeWidth="1.3">
          <polygon points="48,3 58,14 48,25 38,14" />
          <polygon points="48,8 53,14 48,20 43,14" fill={color} fillOpacity="0.4" />
          <polygon points="24,10 30,14 24,18 18,14" strokeOpacity="0.7" />
          <polygon points="72,10 78,14 72,18 66,14" strokeOpacity="0.7" />
        </svg>
      );
    case 'lantern':
      return (
        <svg viewBox="0 0 64 40" className={sizeClass} fill="none" stroke={color} strokeWidth="1.2">
          <line x1="32" y1="0" x2="32" y2="8" />
          <rect x="23" y="8" width="18" height="22" rx="6" fill={color} fillOpacity="0.28" />
          <line x1="32" y1="30" x2="32" y2="37" />
        </svg>
      );
    case 'waves':
      return (
        <svg viewBox="0 0 96 24" className={sizeClass} fill="none" stroke={color} strokeWidth="1.3">
          <path d="M4 12 Q18 2 32 12 T60 12 T88 12" />
          <path d="M4 18 Q18 8 32 18 T60 18 T88 18" strokeOpacity="0.5" />
        </svg>
      );
    case 'butterflies':
      return (
        <svg viewBox="0 0 64 32" className={sizeClass} fill={color} fillOpacity="0.75">
          <ellipse cx="22" cy="13" rx="9" ry="6" transform="rotate(-18 22 13)" />
          <ellipse cx="42" cy="13" rx="9" ry="6" transform="rotate(18 42 13)" />
          <ellipse cx="25" cy="21" rx="6" ry="4" transform="rotate(24 25 21)" fillOpacity="0.5" />
          <ellipse cx="39" cy="21" rx="6" ry="4" transform="rotate(-24 39 21)" fillOpacity="0.5" />
        </svg>
      );
    case 'monogram-ring':
      return (
        <svg viewBox="0 0 48 48" className={sizeClass} fill="none" stroke={color} strokeWidth="1.3">
          <circle cx="24" cy="24" r="18" />
          <circle cx="24" cy="24" r="13" strokeDasharray="2 3" strokeOpacity="0.7" />
        </svg>
      );
    case 'crescent':
      return (
        <svg viewBox="0 0 56 36" className={sizeClass} fill={color}>
          <path d="M31 6 A13 13 0 1 0 38 29 A10.5 10.5 0 1 1 31 6Z" fillOpacity="0.9" />
          <circle cx="42" cy="12" r="2" fillOpacity="0.8" />
        </svg>
      );
    default:
      return <div className="w-8 h-px" style={{ backgroundColor: color, opacity: 0.7 }} />;
  }
}

/**
 * Renders 6 genuinely different architectural wedding invitation cover compositions
 * (magazine-split, royal-framed, cinema-poster, garden-arch, minimal-grid, editorial-center)
 * so scrolling across the 50-theme catalog looks unmistakably varied at a glance.
 */
export const ThemeArtwork: React.FC<ThemeArtworkProps> = ({
  theme,
  coupleLabel = 'Dimas & Nadia',
  dateLabel = '12 · 06 · 2027',
  overlayOnly = false,
  className = '',
}) => {
  const p = theme.palette;
  const archetype = theme.layoutArchetype ?? 'editorial-center';
  const ornament = theme.ornamentStyle ?? 'monogram-ring';
  const pattern = theme.patternStyle ?? 'plain';
  const adatRegion = resolveAdatRegion(theme);
  const adatStage = adatRegion ? getAdatStageConfig(adatRegion) : undefined;
  const patternCss = adatRegion
    ? getRegionalPatternCss(adatRegion, p.accent, p.isDark, 'bold')
    : getPatternCss(pattern, p.accent, p.border, p.isDark);
  const [firstName = 'A', secondName = 'B'] = coupleLabel.split('&').map((s) => s.trim());
  const dayNum = dateLabel.match(/\d{2}/)?.[0] ?? '12';
  const yearShort = dateLabel.match(/\d{4}/)?.[0]?.slice(-2) ?? '27';

  if (overlayOnly) {
    return (
      <div
        className={`absolute inset-0 pointer-events-none overflow-hidden ${className}`}
        style={patternCss}
        aria-hidden="true"
      >
        {archetype === 'royal-framed' && (
          <div className="absolute inset-4 rounded-t-[48px] border-2" style={{ borderColor: `${p.accent}95` }}>
            <div className="absolute inset-2 rounded-t-[40px] border" style={{ borderColor: `${p.accent}55` }} />
          </div>
        )}
        {archetype === 'minimal-grid' && (
          <div className="absolute inset-4 border" style={{ borderColor: `${p.accent}60` }}>
            <div className="absolute top-0 bottom-0 left-1/3 w-px" style={{ backgroundColor: `${p.accent}35` }} />
            <div className="absolute left-0 right-0 top-1/4 h-px" style={{ backgroundColor: `${p.accent}35` }} />
          </div>
        )}
        {archetype === 'garden-arch' && (
          <div className="absolute inset-5 rounded-t-full border-2" style={{ borderColor: `${p.accent}85` }} />
        )}
        {archetype === 'magazine-split' && (
          <>
            <div className="absolute inset-y-0 left-5 w-px" style={{ backgroundColor: `${p.accent}66` }} />
            <div className="absolute inset-x-0 top-8 h-px" style={{ backgroundColor: `${p.accent}45` }} />
          </>
        )}
        {archetype === 'cinema-poster' && (
          <div className="absolute inset-4 border border-white/25">
            <span className="absolute top-0 left-0 w-5 h-5 border-t-2 border-l-2" style={{ borderColor: p.accent }} />
            <span className="absolute bottom-0 right-0 w-5 h-5 border-b-2 border-r-2" style={{ borderColor: p.accent }} />
          </div>
        )}
        {archetype === 'editorial-center' && (
          <div className="absolute inset-4 rounded-xl border" style={{ borderColor: `${p.accent}65` }} />
        )}
      </div>
    );
  }

  const adatOverlay = adatRegion ? (
    <div className="absolute inset-0 pointer-events-none">
      <AdatGateWings region={adatRegion} accentColor={p.accent} compact />
      <AdatOrnamentLayer
        region={adatRegion}
        accentColor={p.accent}
        secondaryColor={p.border}
        compact
      />
    </div>
  ) : null;

  const renderCardBody = () => {
    // ── 1. MAGAZINE SPLIT: Full-bleed photo top + left-aligned editorial masthead bottom ──
    if (archetype === 'magazine-split') {
      return (
        <div
          className="relative w-full h-full overflow-hidden flex flex-col"
          style={{ backgroundColor: p.bg, color: p.text }}
        >
        <div className="relative h-[56%] w-full overflow-hidden">
          {theme.thumbnail?.trim() && (
            <img src={theme.thumbnail.trim()} alt={theme.name} className="w-full h-full object-cover" loading="lazy" />
          )}
          <div
            className="absolute inset-0"
            style={{ background: `linear-gradient(to top, ${p.bg} 0%, transparent 45%)` }}
          />
          <span
            className="absolute top-3 left-3 px-2 py-0.5 text-[9px] font-mono-data uppercase tracking-[0.2em]"
            style={{ backgroundColor: p.accent, color: p.accentInk }}
          >
            ISSUE &apos;{yearShort}
          </span>
        </div>

        <div className="relative z-10 flex-1 px-4 pt-2 pb-10 flex flex-col justify-between text-left" style={patternCss}>
          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[9px] uppercase tracking-[0.22em]" style={{ color: p.muted }}>
                The Wedding Issue
              </p>
              <span className="font-mono-data text-[10px]" style={{ color: p.accent }}>
                {dateLabel}
              </span>
            </div>
            <p className="font-display text-3xl leading-[0.95] font-semibold tracking-tight" style={{ color: p.text }}>
              {firstName}
              <span className="italic font-normal px-1" style={{ color: p.accent }}>&amp;</span>
              <br />
              {secondName}
            </p>
          </div>
          <div className="w-full h-px" style={{ backgroundColor: `${p.accent}60` }} />
        </div>
      </div>
    );
  }

  // ── 2. ROYAL FRAMED: Ornate heritage palace card with arched cameo portrait ──
  if (archetype === 'royal-framed') {
    return (
      <div
        className="relative w-full h-full overflow-hidden flex flex-col items-center justify-center p-4 text-center"
        style={{ backgroundColor: p.bg, color: p.text, ...patternCss }}
      >
        <div
          className="absolute inset-3 rounded-t-[44px] border-2 pointer-events-none"
          style={{ borderColor: `${p.accent}90` }}
        >
          <div className="absolute inset-1.5 rounded-t-[36px] border" style={{ borderColor: `${p.accent}45` }} />
        </div>

        <div className="relative z-10 flex flex-col items-center space-y-2 pb-5">
          {renderOrnamentSvg(ornament, p.accent, 'w-12 h-7')}
          <div
            className={`${
              adatStage
                ? adatStage.portraitOuterStyle
                  ? 'w-24 h-24 p-[3px]'
                  : 'w-24 h-24 ' + adatStage.portraitOuterClass
                : 'w-24 h-28 rounded-t-full rounded-b-sm border-2'
            } overflow-hidden shadow-sm`}
            style={{
              borderColor: p.accent,
              backgroundColor: adatStage?.portraitOuterStyle ? p.accent : undefined,
              ...(adatStage?.portraitOuterStyle ?? {}),
            }}
          >
            {theme.thumbnail?.trim() && (
              <img
                src={theme.thumbnail.trim()}
                alt={theme.name}
                className={`w-full h-full object-cover ${adatStage?.portraitInnerClass ?? ''}`}
                style={adatStage?.portraitInnerStyle}
                loading="lazy"
              />
            )}
          </div>
          <p className={`font-display text-xl pt-1 ${adatStage ? adatStage.headingClass : 'font-semibold uppercase tracking-[0.14em]'}`} style={{ color: p.text }}>
            {coupleLabel}
          </p>
          <p className="font-mono-data text-[9px] tracking-[0.22em]" style={{ color: p.accent }}>
            {dateLabel}
          </p>
        </div>
      </div>
    );
  }

  // ── 3. CINEMA POSTER: Full-bleed dramatic movie poster with stacked giant serif ──
  if (archetype === 'cinema-poster') {
    return (
      <div
        className="relative w-full h-full overflow-hidden flex flex-col justify-between p-5 text-center"
        style={{ backgroundColor: p.bg }}
      >
        {theme.thumbnail?.trim() && (
          <img
            src={theme.thumbnail.trim()}
            alt={theme.name}
            className="absolute inset-0 w-full h-full object-cover scale-105"
            loading="lazy"
          />
        )}
        <div
          className="absolute inset-0"
          style={{
            background: `linear-gradient(to bottom, ${p.bg}BB 0%, ${p.bg}66 42%, ${p.bg}EE 100%)`,
          }}
        />
        <div className="absolute inset-0" style={patternCss} />

        <div className="relative z-10 flex items-center justify-between text-[8px] font-mono-data uppercase tracking-[0.24em] text-[#F7F3EC]/85">
          <span>A Love Story</span>
          <span style={{ color: p.accent }}>★</span>
          <span>{yearShort}</span>
        </div>

        <div className="relative z-10 space-y-2 pb-7">
          <div className="flex justify-center">
            {renderOrnamentSvg(ornament, p.accent, 'w-10 h-6')}
          </div>
          <p
            className="font-display text-[2.1rem] leading-[0.88] font-medium tracking-tight"
            style={{ color: '#FAF8F4' }}
          >
            {firstName}
            <span className="block italic text-xl my-0.5" style={{ color: p.accent }}>
              &amp;
            </span>
            {secondName}
          </p>
          <p className="font-mono-data text-[9px] tracking-[0.26em] text-white/80 pt-1">
            {dateLabel}
          </p>
        </div>
      </div>
    );
  }

  // ── 4. GARDEN ARCH: Tall arched window photo with romantic italic names below ──
  if (archetype === 'garden-arch') {
    return (
      <div
        className="relative w-full h-full overflow-hidden flex flex-col items-center justify-start pt-5 pb-10 px-5 text-center"
        style={{ backgroundColor: p.bg, color: p.text, ...patternCss }}
      >
        <div className="relative w-[78%] h-[62%] rounded-t-full overflow-hidden border-2 shadow-sm shrink-0" style={{ borderColor: p.accent }}>
          {theme.thumbnail?.trim() && (
            <img src={theme.thumbnail.trim()} alt={theme.name} className="w-full h-full object-cover" loading="lazy" />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/25 via-transparent to-transparent" />
        </div>
        <div className="relative -mt-4 z-10 px-2 rounded-full" style={{ backgroundColor: p.bg }}>
          {renderOrnamentSvg(ornament, p.accent, 'w-12 h-6')}
        </div>
        <div className="mt-1 space-y-0.5">
          <p className="font-display italic text-2xl font-medium leading-tight" style={{ color: p.text }}>
            {coupleLabel}
          </p>
          <p className="font-mono-data text-[9px] tracking-[0.2em]" style={{ color: p.muted }}>
            {dateLabel}
          </p>
        </div>
      </div>
    );
  }

  // ── 5. MINIMAL GRID: Swiss modernist architectural hairline grid ──
  if (archetype === 'minimal-grid') {
    return (
      <div
        className="relative w-full h-full overflow-hidden grid grid-cols-12 grid-rows-6"
        style={{ backgroundColor: p.bg, color: p.text }}
      >
        {/* Top-left giant day numeral */}
        <div
          className="col-span-7 row-span-3 border-b border-r p-3.5 flex flex-col justify-between text-left"
          style={{ borderColor: p.border }}
        >
          <span className="text-[8px] font-mono-data uppercase tracking-[0.22em]" style={{ color: p.muted }}>
            Save The Date
          </span>
          <p className="font-display text-6xl font-light leading-none tabular-nums" style={{ color: p.accent }}>
            {dayNum}
          </p>
        </div>

        {/* Top-right square photo inset */}
        <div
          className="col-span-5 row-span-3 border-b p-2"
          style={{ borderColor: p.border }}
        >
          <div className="w-full h-full overflow-hidden">
            {theme.thumbnail?.trim() && (
              <img src={theme.thumbnail.trim()} alt={theme.name} className="w-full h-full object-cover" loading="lazy" />
            )}
          </div>
        </div>

        {/* Bottom full editorial block */}
        <div className="relative z-10 col-span-12 row-span-3 p-4 pb-10 flex flex-col justify-between text-left" style={patternCss}>
          <div className="flex items-start justify-between gap-2">
            <p className="font-display text-[1.65rem] leading-[1.02] font-medium" style={{ color: p.text }}>
              {firstName}
              <br />
              <span style={{ color: p.accent }}>&amp;</span> {secondName}
            </p>
            <div className="shrink-0 opacity-85">
              {renderOrnamentSvg(ornament, p.accent, 'w-8 h-8')}
            </div>
          </div>
          <p className="font-mono-data text-[9px] tracking-[0.18em]" style={{ color: p.muted }}>
            {dateLabel}
          </p>
        </div>
      </div>
    );
  }

  // ── 6. EDITORIAL CENTER: Classic symmetrical boutique card with circular portrait ──
  return (
    <div
      className="relative w-full h-full overflow-hidden flex flex-col items-center justify-center p-5 text-center"
      style={{ backgroundColor: p.bg, color: p.text, ...patternCss }}
    >
      <div
        className="absolute inset-4 border pointer-events-none"
        style={{ borderColor: `${p.accent}75` }}
      />
      <div
        className="relative z-10 w-full h-full flex flex-col items-center justify-center space-y-2.5 pb-6"
      >
        <p className="text-[8px] uppercase tracking-[0.28em]" style={{ color: p.muted }}>
          Undangan Pernikahan
        </p>
        <div
          className={`w-20 h-20 overflow-hidden shadow-sm ${
            adatStage
              ? adatStage.portraitOuterStyle
                ? 'p-[3px]'
                : adatStage.portraitOuterClass
              : 'rounded-full border-2 p-0.5'
          }`}
          style={{
            borderColor: p.accent,
            backgroundColor: adatStage?.portraitOuterStyle ? p.accent : undefined,
            ...(adatStage?.portraitOuterStyle ?? {}),
          }}
        >
          {theme.thumbnail?.trim() && (
            <img
              src={theme.thumbnail.trim()}
              alt={theme.name}
              className={`w-full h-full object-cover ${adatStage ? adatStage.portraitInnerClass : 'rounded-full'}`}
              style={adatStage?.portraitInnerStyle}
              loading="lazy"
            />
          )}
        </div>
        <p className={`font-display text-2xl tracking-tight ${adatStage ? adatStage.headingClass : 'font-medium'}`} style={{ color: p.text }}>
          {coupleLabel}
        </p>
        {renderOrnamentSvg(ornament, p.accent, 'w-12 h-5')}
        <p className="font-mono-data text-[9px] tracking-[0.22em]" style={{ color: p.muted }}>
          {dateLabel}
        </p>
      </div>
    </div>
  );
  };

  if (adatRegion) {
    return (
      <div className={`relative w-full h-full overflow-hidden adat-card-3d-wrap ${className}`}>
        <div className="relative w-full h-full adat-card-3d-inner">
          {renderCardBody()}
          {adatOverlay}
        </div>
      </div>
    );
  }

  return (
    <div className={`relative w-full h-full overflow-hidden ${className}`}>
      {renderCardBody()}
    </div>
  );
};
