import React from 'react';
import { Check, Copy } from 'lucide-react';
import { ResilientImage } from '../ResilientImage';

/* -------------------------------------------------------------------------- */
/* 1. Bespoke Photographic Atmospheric Backdrop                                */
/* -------------------------------------------------------------------------- */

export interface ThemeTextureBackdropProps {
  imageSrc: string;
  baseColor: string;
  scrimColor: string;
  vignetteColor: string;
  imageOpacity?: number;
  embedded?: boolean;
  isDark?: boolean;
}

/**
 * Renders the theme's bespoke generated tactile backdrop behind the entire
 * invitation body. Uses a zero-height sticky container so the texture breathes
 * continuously behind floating elevated stationery cards in both standalone
 * full-page mode and embedded catalog preview modals.
 */
export const ThemeTextureBackdrop: React.FC<ThemeTextureBackdropProps> = ({
  imageSrc,
  baseColor,
  scrimColor,
  vignetteColor,
  imageOpacity = 0.72,
  embedded = false,
  isDark = false,
}) => (
  <div
    aria-hidden="true"
    className={`pointer-events-none ${embedded ? 'absolute' : 'fixed'} inset-0 z-0 overflow-hidden`}
    style={{
      backgroundColor: baseColor,
      backgroundImage: `radial-gradient(85% 60% at 50% 0%, ${scrimColor} 0%, ${baseColor} 100%)`,
    }}
  >
    <img
      src={imageSrc}
      alt=""
      loading="eager"
      decoding="async"
      className="h-full w-full object-cover object-center select-none scale-[1.03]"
      style={{
        opacity: imageOpacity,
        filter: isDark ? 'contrast(1.06) saturate(1.08)' : 'contrast(1.03) saturate(1.04)',
      }}
    />
    {/* Soft center readability veil that preserves visible frame texture along edges */}
    <div
      className="absolute inset-0"
      style={{
        background: `radial-gradient(68% 62% at 50% 48%, ${scrimColor} 0%, rgba(0,0,0,0) 78%)`,
      }}
    />
    {/* Subtle edge depth vignette */}
    <div
      className="absolute inset-0"
      style={{
        background: `linear-gradient(180deg, ${vignetteColor} 0%, transparent 18%, transparent 82%, ${vignetteColor} 100%)`,
      }}
    />
  </div>
);

/* -------------------------------------------------------------------------- */
/* 2. Physical 3D Embossed Wax Seal Monogram                                   */
/* -------------------------------------------------------------------------- */

export type WaxSealVariant =
  | 'champagne'
  | 'sapphire'
  | 'sage'
  | 'terracotta'
  | 'obsidian-gold'
  | 'antique-bronze';

const WAX_PALETTES: Record<
  WaxSealVariant,
  { outer: string; inner: string; highlight: string; shadow: string; ink: string; ring: string }
> = {
  champagne: {
    outer: 'radial-gradient(circle at 30% 25%, #DFC8A2 0%, #B89464 52%, #8A6A3E 100%)',
    inner: 'radial-gradient(circle at 65% 75%, #C9A978 0%, #9E7C4D 100%)',
    highlight: 'rgba(255,248,232,0.55)',
    shadow: 'rgba(66,48,24,0.34)',
    ink: '#FFF8EA',
    ring: 'rgba(255,245,220,0.45)',
  },
  sapphire: {
    outer: 'radial-gradient(circle at 30% 25%, #5C86C4 0%, #2E5390 55%, #1A325C 100%)',
    inner: 'radial-gradient(circle at 68% 76%, #3E67AA 0%, #1F3D6E 100%)',
    highlight: 'rgba(220,235,255,0.48)',
    shadow: 'rgba(22,38,63,0.36)',
    ink: '#F1F6FD',
    ring: 'rgba(210,228,255,0.42)',
  },
  sage: {
    outer: 'radial-gradient(circle at 30% 25%, #899E8A 0%, #5F7160 55%, #3C4B3D 100%)',
    inner: 'radial-gradient(circle at 68% 76%, #6F8370 0%, #465747 100%)',
    highlight: 'rgba(238,244,234,0.45)',
    shadow: 'rgba(38,48,40,0.35)',
    ink: '#F7F5EE',
    ring: 'rgba(235,226,198,0.48)',
  },
  terracotta: {
    outer: 'radial-gradient(circle at 30% 25%, #DA8265 0%, #B8593E 55%, #7F3520 100%)',
    inner: 'radial-gradient(circle at 68% 76%, #C86A4E 0%, #924028 100%)',
    highlight: 'rgba(255,232,218,0.46)',
    shadow: 'rgba(84,34,18,0.36)',
    ink: '#FFF4ED',
    ring: 'rgba(252,226,204,0.45)',
  },
  'obsidian-gold': {
    outer: 'radial-gradient(circle at 30% 25%, #F7DF94 0%, #D4AF37 52%, #8C6A15 100%)',
    inner: 'radial-gradient(circle at 68% 76%, #E5C158 0%, #A67C23 100%)',
    highlight: 'rgba(255,248,214,0.68)',
    shadow: 'rgba(0,0,0,0.68)',
    ink: '#171207',
    ring: 'rgba(255,246,205,0.6)',
  },
  'antique-bronze': {
    outer: 'radial-gradient(circle at 30% 25%, #D2AE6C 0%, #96702B 55%, #5E4314 100%)',
    inner: 'radial-gradient(circle at 68% 76%, #B0883D 0%, #71521B 100%)',
    highlight: 'rgba(255,243,212,0.52)',
    shadow: 'rgba(56,39,14,0.36)',
    ink: '#FDF7E9',
    ring: 'rgba(250,235,198,0.5)',
  },
};

export const EmbossedWaxSeal: React.FC<{
  initials: string;
  variant: WaxSealVariant;
  size?: 'sm' | 'md' | 'lg';
  fontFamily?: string;
  className?: string;
}> = ({ initials, variant, size = 'md', fontFamily = '"Cormorant Garamond", Georgia, serif', className = '' }) => {
  const pal = WAX_PALETTES[variant];
  const dims =
    size === 'sm'
      ? 'w-11 h-11 text-[13px]'
      : size === 'lg'
        ? 'w-16 h-16 text-lg'
        : 'w-14 h-14 text-base';

  return (
    <div
      aria-hidden="true"
      className={`relative inline-flex items-center justify-center rounded-full shrink-0 select-none ${dims} ${className}`}
      style={{
        background: pal.outer,
        boxShadow: `0 12px 24px -8px ${pal.shadow}, 0 4px 8px -2px ${pal.shadow}, inset 0 2px 3px ${pal.highlight}, inset 0 -3px 6px rgba(0,0,0,0.28)`,
        transform: 'rotate(-6deg)',
      }}
    >
      {/* Stamped organic outer edge highlight */}
      <span
        className="absolute inset-[2px] rounded-full opacity-60"
        style={{
          border: `1px solid ${pal.ring}`,
        }}
      />
      {/* Recessed inner stamp well */}
      <span
        className="absolute inset-[5px] sm:inset-[6px] rounded-full flex items-center justify-center"
        style={{
          background: pal.inner,
          boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.28), inset 0 -1px 2px rgba(255,255,255,0.28)',
          border: `1px solid ${pal.ring}`,
        }}
      >
        <span
          className="font-semibold tracking-[0.04em] leading-none"
          style={{
            fontFamily,
            color: pal.ink,
            textShadow:
              variant === 'obsidian-gold'
                ? '0 1px 0 rgba(255,248,220,0.45)'
                : '0 1px 2px rgba(0,0,0,0.28)',
          }}
        >
          {initials}
        </span>
      </span>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 3. Physical Layered Stationery Card                                         */
/* -------------------------------------------------------------------------- */

export type StationeryVariant =
  | 'alabaster'
  | 'cloud-glass'
  | 'sage-linen'
  | 'terracotta-plaster'
  | 'obsidian-velvet'
  | 'ivory-gilded';

const STATIONERY_STYLES: Record<
  StationeryVariant,
  {
    bg: string;
    border: string;
    innerBorder: string;
    backing: string;
    backingBorder: string;
    shadow: string;
    topHighlight: string;
    blur?: boolean;
  }
> = {
  alabaster: {
    bg: 'linear-gradient(155deg, rgba(255,254,251,0.97) 0%, rgba(246,242,233,0.95) 100%)',
    border: 'rgba(184,148,100,0.42)',
    innerBorder: 'rgba(184,148,100,0.22)',
    backing: 'linear-gradient(135deg, #ECE5D5 0%, #DFD5BF 100%)',
    backingBorder: 'rgba(184,148,100,0.32)',
    shadow: '0 22px 46px -18px rgba(36,33,29,0.22), 0 6px 14px -6px rgba(36,33,29,0.12)',
    topHighlight: 'inset 0 1px 0 rgba(255,255,255,0.95)',
  },
  'cloud-glass': {
    bg: 'linear-gradient(150deg, rgba(255,255,255,0.88) 0%, rgba(235,243,253,0.82) 100%)',
    border: 'rgba(143,178,228,0.52)',
    innerBorder: 'rgba(255,255,255,0.68)',
    backing: 'linear-gradient(135deg, rgba(208,225,247,0.85) 0%, rgba(173,200,238,0.75) 100%)',
    backingBorder: 'rgba(110,150,210,0.35)',
    shadow: '0 22px 48px -18px rgba(22,38,63,0.20), 0 6px 16px -6px rgba(46,83,144,0.14)',
    topHighlight: 'inset 0 1px 0 rgba(255,255,255,0.96)',
    blur: true,
  },
  'sage-linen': {
    bg: 'linear-gradient(155deg, rgba(253,252,248,0.96) 0%, rgba(239,237,226,0.94) 100%)',
    border: 'rgba(181,148,91,0.44)',
    innerBorder: 'rgba(95,113,96,0.22)',
    backing: 'linear-gradient(135deg, #D9DDD2 0%, #C5CDC0 100%)',
    backingBorder: 'rgba(95,113,96,0.32)',
    shadow: '0 22px 46px -18px rgba(38,48,40,0.24), 0 6px 14px -6px rgba(38,48,40,0.12)',
    topHighlight: 'inset 0 1px 0 rgba(255,255,255,0.92)',
  },
  'terracotta-plaster': {
    bg: 'linear-gradient(155deg, rgba(255,252,248,0.96) 0%, rgba(246,232,220,0.94) 100%)',
    border: 'rgba(186,94,67,0.38)',
    innerBorder: 'rgba(216,163,130,0.38)',
    backing: 'linear-gradient(135deg, #E8C7B1 0%, #D9A788 100%)',
    backingBorder: 'rgba(186,94,67,0.28)',
    shadow: '0 22px 46px -18px rgba(84,38,24,0.24), 0 6px 14px -6px rgba(120,56,36,0.14)',
    topHighlight: 'inset 0 1px 0 rgba(255,252,246,0.95)',
  },
  'obsidian-velvet': {
    bg: 'linear-gradient(155deg, rgba(28,26,24,0.94) 0%, rgba(14,14,17,0.96) 100%)',
    border: 'rgba(212,175,55,0.44)',
    innerBorder: 'rgba(212,175,55,0.20)',
    backing: 'linear-gradient(135deg, #2B2416 0%, #17130B 100%)',
    backingBorder: 'rgba(212,175,55,0.35)',
    shadow: '0 26px 56px -18px rgba(0,0,0,0.85), 0 8px 22px -10px rgba(212,175,55,0.20)',
    topHighlight: 'inset 0 1px 0 rgba(245,220,145,0.26)',
    blur: true,
  },
  'ivory-gilded': {
    bg: 'linear-gradient(155deg, rgba(255,253,246,0.97) 0%, rgba(245,237,220,0.95) 100%)',
    border: 'rgba(150,112,43,0.48)',
    innerBorder: 'rgba(181,142,67,0.34)',
    backing: 'linear-gradient(135deg, #E8DBC0 0%, #D4BF95 100%)',
    backingBorder: 'rgba(150,112,43,0.36)',
    shadow: '0 24px 50px -18px rgba(56,42,18,0.24), 0 8px 16px -8px rgba(150,112,43,0.16)',
    topHighlight: 'inset 0 1px 0 rgba(255,253,244,0.96)',
  },
};

export const LayeredStationeryCard: React.FC<{
  variant: StationeryVariant;
  children: React.ReactNode;
  className?: string;
  innerClassName?: string;
  radiusClass?: string;
  backingSheet?: boolean;
  backingTilt?: number;
  innerFrame?: boolean;
  cornerBrackets?: boolean;
  bracketColor?: string;
  accentColorOverride?: string;
  id?: string;
}> = ({
  variant,
  children,
  className = '',
  innerClassName = 'p-6',
  radiusClass = 'rounded-3xl',
  backingSheet = false,
  backingTilt = -1.6,
  innerFrame = true,
  cornerBrackets = false,
  bracketColor,
  accentColorOverride,
  id,
}) => {
  const st = STATIONERY_STYLES[variant];
  const resolvedBorder = accentColorOverride ? `${accentColorOverride}66` : st.border;
  const resolvedBracket = bracketColor || accentColorOverride || resolvedBorder;

  return (
    <div id={id} className={`relative ${className}`}>
      {backingSheet && (
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 ${radiusClass} border`}
          style={{
            background: st.backing,
            borderColor: st.backingBorder,
            transform: `translate3d(4px, 5px, 0) rotate(${backingTilt * 0.72}deg)`,
            boxShadow: '0 14px 28px -16px rgba(0,0,0,0.22)',
          }}
        />
      )}

      <div
        className={`relative h-full overflow-hidden border ${radiusClass} ${st.blur ? 'backdrop-blur-md' : ''} ${innerClassName}`}
        style={{
          background: st.bg,
          borderColor: resolvedBorder,
          boxShadow: `${st.shadow}, ${st.topHighlight}`,
        }}
      >
        {innerFrame && (
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-2 border ${
              radiusClass === 'rounded-3xl' ? 'rounded-[18px]' : 'rounded-xl'
            }`}
            style={{ borderColor: st.innerBorder }}
          />
        )}

        {cornerBrackets && (
          <>
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-2 left-2 w-4 h-4 border-t-[1.5px] border-l-[1.5px] rounded-tl-lg"
              style={{ borderColor: resolvedBracket }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute top-2 right-2 w-4 h-4 border-t-[1.5px] border-r-[1.5px] rounded-tr-lg"
              style={{ borderColor: resolvedBracket }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 left-2 w-4 h-4 border-b-[1.5px] border-l-[1.5px] rounded-bl-lg"
              style={{ borderColor: resolvedBracket }}
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute bottom-2 right-2 w-4 h-4 border-b-[1.5px] border-r-[1.5px] rounded-br-lg"
              style={{ borderColor: resolvedBracket }}
            />
          </>
        )}

        <div className="relative z-10 h-full">{children}</div>
      </div>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. Realistic Metallic Privilege Bank Card                                   */
/* -------------------------------------------------------------------------- */

export type MetalCardFinish =
  | 'champagne-metal'
  | 'sapphire-mist'
  | 'botanical-brass'
  | 'tuscan-copper'
  | 'obsidian-gold-black'
  | 'ivory-antique-gold';

const METAL_FINISHES: Record<
  MetalCardFinish,
  {
    bg: string;
    border: string;
    text: string;
    muted: string;
    chipFill: string;
    chipStroke: string;
    btnBg: string;
    btnText: string;
    btnCopiedBg: string;
    btnCopiedText: string;
    shadow: string;
    accent: string;
  }
> = {
  'champagne-metal': {
    bg: 'linear-gradient(135deg, #2D2720 0%, #4C3F2F 48%, #221D17 100%)',
    border: 'rgba(218,192,146,0.52)',
    text: '#FBF5EA',
    muted: '#D9C7A7',
    chipFill: 'linear-gradient(135deg, #F0DEB6 0%, #C6A267 55%, #8F6F3D 100%)',
    chipStroke: '#6B5027',
    btnBg: 'rgba(255,248,232,0.14)',
    btnText: '#FBF5EA',
    btnCopiedBg: '#D8BC8E',
    btnCopiedText: '#241F19',
    shadow: '0 20px 40px -16px rgba(36,28,18,0.48), inset 0 1px 0 rgba(255,242,212,0.34)',
    accent: '#DFC597',
  },
  'sapphire-mist': {
    bg: 'linear-gradient(135deg, #132542 0%, #2B528F 52%, #11203B 100%)',
    border: 'rgba(176,208,248,0.48)',
    text: '#F4F8FF',
    muted: '#BFD4F2',
    chipFill: 'linear-gradient(135deg, #EEF4FC 0%, #BAC9DC 55%, #8294AC 100%)',
    chipStroke: '#506480',
    btnBg: 'rgba(255,255,255,0.14)',
    btnText: '#FFFFFF',
    btnCopiedBg: '#9FC2F0',
    btnCopiedText: '#132542',
    shadow: '0 20px 42px -16px rgba(18,38,70,0.48), inset 0 1px 0 rgba(220,236,255,0.35)',
    accent: '#B5D0F7',
  },
  'botanical-brass': {
    bg: 'linear-gradient(135deg, #212F23 0%, #3E5442 50%, #19241B 100%)',
    border: 'rgba(198,167,108,0.52)',
    text: '#F7F3E9',
    muted: '#D1CBB7',
    chipFill: 'linear-gradient(135deg, #EED8A6 0%, #C29F5E 55%, #896B33 100%)',
    chipStroke: '#5E471F',
    btnBg: 'rgba(247,243,233,0.14)',
    btnText: '#F7F3E9',
    btnCopiedBg: '#C8A76B',
    btnCopiedText: '#1C261E',
    shadow: '0 20px 40px -16px rgba(26,38,28,0.50), inset 0 1px 0 rgba(235,222,190,0.32)',
    accent: '#D5B77E',
  },
  'tuscan-copper': {
    bg: 'linear-gradient(135deg, #542518 0%, #9E4A32 52%, #431D12 100%)',
    border: 'rgba(232,184,148,0.48)',
    text: '#FFF5EE',
    muted: '#F0CEB9',
    chipFill: 'linear-gradient(135deg, #F5D5B8 0%, #C99166 55%, #8F5B35 100%)',
    chipStroke: '#61391E',
    btnBg: 'rgba(255,244,235,0.15)',
    btnText: '#FFF5EE',
    btnCopiedBg: '#E6B28D',
    btnCopiedText: '#3E1A10',
    shadow: '0 20px 40px -16px rgba(72,28,16,0.48), inset 0 1px 0 rgba(255,226,204,0.34)',
    accent: '#F0C09B',
  },
  'obsidian-gold-black': {
    bg: 'linear-gradient(135deg, #161411 0%, #282215 48%, #09090B 100%)',
    border: 'rgba(212,175,55,0.62)',
    text: '#FDF5DF',
    muted: '#D5BC7C',
    chipFill: 'linear-gradient(135deg, #FCE7A6 0%, #D4AF37 52%, #8C6A15 100%)',
    chipStroke: '#59410A',
    btnBg: 'rgba(212,175,55,0.16)',
    btnText: '#FCE7A6',
    btnCopiedBg: '#D4AF37',
    btnCopiedText: '#0B0B0D',
    shadow: '0 24px 48px -16px rgba(0,0,0,0.88), 0 0 28px -12px rgba(212,175,55,0.32), inset 0 1px 0 rgba(252,231,166,0.38)',
    accent: '#E6C65C',
  },
  'ivory-antique-gold': {
    bg: 'linear-gradient(135deg, #332718 0%, #634B26 52%, #241B10 100%)',
    border: 'rgba(222,193,128,0.58)',
    text: '#FDF8EC',
    muted: '#E4D2A7',
    chipFill: 'linear-gradient(135deg, #F8E5B3 0%, #C59B47 52%, #85631E 100%)',
    chipStroke: '#5A4111',
    btnBg: 'rgba(255,246,220,0.16)',
    btnText: '#FDF8EC',
    btnCopiedBg: '#D6B05E',
    btnCopiedText: '#241B10',
    shadow: '0 22px 44px -16px rgba(42,30,14,0.52), inset 0 1px 0 rgba(255,242,204,0.38)',
    accent: '#E6C67D',
  },
};

export const MetallicBankCard: React.FC<{
  finish: MetalCardFinish;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  isCopied: boolean;
  copyLabel: string;
  onCopy: () => void;
  roundedClass?: string;
}> = ({
  finish,
  bankName,
  accountNumber,
  accountHolder,
  isCopied,
  copyLabel,
  onCopy,
  roundedClass = 'rounded-2xl',
}) => {
  const f = METAL_FINISHES[finish];
  const formattedNumber = accountNumber.replace(/\s+/g, '');

  return (
    <div
      className={`relative h-full overflow-hidden border p-5 flex flex-col justify-between gap-5 ${roundedClass} yc-foil-sheen`}
      style={{
        background: f.bg,
        borderColor: f.border,
        boxShadow: f.shadow,
        color: f.text,
      }}
    >
      {/* Brushed diagonal specular highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-12 -right-10 w-44 h-44 rounded-full opacity-20"
        style={{
          background: `radial-gradient(circle, ${f.accent} 0%, transparent 68%)`,
        }}
      />
      {/* Subtle guilloche arc lines */}
      <svg
        aria-hidden="true"
        viewBox="0 0 280 160"
        fill="none"
        className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.09]"
      >
        <circle cx="245" cy="25" r="78" stroke={f.accent} strokeWidth="0.9" />
        <circle cx="245" cy="25" r="108" stroke={f.accent} strokeWidth="0.7" />
        <circle cx="245" cy="25" r="138" stroke={f.accent} strokeWidth="0.6" />
      </svg>

      {/* Top Row: Bank + Contactless Wave */}
      <div className="relative z-10 flex items-start justify-between gap-3">
        <div className="space-y-0.5">
          <span
            className="block text-[9px] uppercase tracking-[0.26em] font-medium"
            style={{ color: f.muted }}
          >
            Gift Privilege Card
          </span>
          <span
            className="block text-sm font-bold uppercase tracking-[0.16em]"
            style={{ color: f.accent }}
          >
            {bankName}
          </span>
        </div>

        {/* Contactless NFC icon */}
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          fill="none"
          className="w-5 h-5 shrink-0 opacity-75"
          style={{ color: f.muted }}
        >
          <path d="M8.5 8.5C10.4 10.4 10.4 13.6 8.5 15.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M12 6C15.3 9.3 15.3 14.7 12 18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M15.5 3.5C20.2 8.2 20.2 15.8 15.5 20.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>

      {/* EMV Chip + Account Number */}
      <div className="relative z-10 space-y-3">
        <div
          aria-hidden="true"
          className="w-10 h-7 rounded-[6px] relative overflow-hidden"
          style={{
            background: f.chipFill,
            border: `1px solid ${f.chipStroke}`,
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.55), 0 2px 5px rgba(0,0,0,0.3)',
          }}
        >
          <span className="absolute inset-x-0 top-1/2 h-px" style={{ backgroundColor: f.chipStroke, opacity: 0.55 }} />
          <span className="absolute inset-y-0 left-[32%] w-px" style={{ backgroundColor: f.chipStroke, opacity: 0.55 }} />
          <span className="absolute inset-y-0 right-[32%] w-px" style={{ backgroundColor: f.chipStroke, opacity: 0.55 }} />
        </div>

        <div className="space-y-0.5">
          <p
            className="font-mono-data text-lg sm:text-[19px] font-bold tracking-[0.12em] tabular-nums"
            style={{ textShadow: '0 1px 2px rgba(0,0,0,0.4)' }}
          >
            {formattedNumber}
          </p>
          <p className="text-[11px] uppercase tracking-[0.14em] truncate" style={{ color: f.muted }}>
            a.n. {accountHolder}
          </p>
        </div>
      </div>

      {/* Action Button */}
      <button
        type="button"
        onClick={onCopy}
        className="relative z-10 w-full inline-flex items-center justify-center gap-1.5 min-h-[40px] rounded-xl text-xs font-semibold tracking-wide cursor-pointer transition-all duration-200 hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2"
        style={{
          backgroundColor: isCopied ? f.btnCopiedBg : f.btnBg,
          color: isCopied ? f.btnCopiedText : f.btnText,
          border: `1px solid ${isCopied ? f.btnCopiedBg : f.border}`,
          outlineColor: f.accent,
        }}
      >
        {isCopied ? <Check className="w-3.5 h-3.5 shrink-0" /> : <Copy className="w-3.5 h-3.5 shrink-0" />}
        <span>{isCopied ? 'Nomor Disalin' : copyLabel}</span>
      </button>
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 5. Dramatic Rich Contrast Statement Band (Breaks light-on-light flatness)   */
/* -------------------------------------------------------------------------- */

export const ContrastStatementBand: React.FC<{
  bgGradient: string;
  borderColor: string;
  glowColor: string;
  accentColor: string;
  children: React.ReactNode;
  radiusClass?: string;
  className?: string;
  backdropSrc?: string;
  backdropOpacity?: number;
  id?: string;
}> = ({
  bgGradient,
  borderColor,
  glowColor,
  accentColor,
  children,
  radiusClass = 'rounded-3xl',
  className = '',
  backdropSrc,
  backdropOpacity = 0.22,
  id,
}) => (
  <section
    id={id}
    className={`relative overflow-hidden border p-4 @lg:p-8 text-center ${radiusClass} ${className}`}
    style={{
      background: bgGradient,
      borderColor,
      boxShadow:
        '0 28px 60px -22px rgba(0,0,0,0.48), 0 10px 24px -10px rgba(0,0,0,0.28), inset 0 1px 0 rgba(255,255,255,0.20)',
    }}
  >
    {backdropSrc && (
      <img
        src={backdropSrc}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center mix-blend-luminosity select-none"
        style={{ opacity: backdropOpacity }}
      />
    )}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-80 h-56 rounded-full"
      style={{
        background: `radial-gradient(circle, ${glowColor} 0%, transparent 70%)`,
      }}
    />
    {/* Subtle inset luxury frame */}
    <span
      aria-hidden="true"
      className={`pointer-events-none absolute inset-2.5 border ${
        radiusClass === 'rounded-3xl' ? 'rounded-[18px]' : 'rounded-xl'
      }`}
      style={{ borderColor: `${accentColor}38` }}
    />
    <div className="relative z-10">{children}</div>
  </section>
);

/* -------------------------------------------------------------------------- */
/* 6. Layered Editorial Photo Stack with Offset Mat & Optional Wax Seal        */
/* -------------------------------------------------------------------------- */

export const EditorialPhotoStack: React.FC<{
  src: string;
  alt: string;
  frameBg: string;
  frameBorder: string;
  backingBg: string;
  backingBorder: string;
  aspectClass?: string;
  shapeClass?: string;
  innerShapeClass?: string;
  imageClassName?: string;
  seal?: React.ReactNode;
  sealPositionClass?: string;
  caption?: string;
  captionColor?: string;
  captionFont?: string;
}> = ({
  src,
  alt,
  frameBg,
  frameBorder,
  backingBg,
  backingBorder,
  aspectClass = 'aspect-[4/5]',
  shapeClass = 'rounded-3xl',
  innerShapeClass = 'rounded-2xl',
  imageClassName = '',
  seal,
  sealPositionClass = '-bottom-4 -right-2',
  caption,
  captionColor,
  captionFont,
}) => (
  <div className="relative px-1.5 pb-2">
    {/* Offset physical backing mat */}
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-x-1.5 top-0 bottom-2 border ${shapeClass}`}
      style={{
        background: backingBg,
        borderColor: backingBorder,
        transform: 'translate3d(6px, 7px, 0) rotate(1.5deg)',
        boxShadow: '0 18px 34px -18px rgba(0,0,0,0.3)',
      }}
    />

    {/* Front mounted print */}
    <div
      className={`relative border p-2.5 sm:p-3 ${shapeClass}`}
      style={{
        background: frameBg,
        borderColor: frameBorder,
        boxShadow:
          '0 26px 52px -20px rgba(0,0,0,0.34), 0 8px 18px -10px rgba(0,0,0,0.18), inset 0 1px 0 rgba(255,255,255,0.65)',
      }}
    >
      <div className={`relative w-full overflow-hidden ${aspectClass} ${innerShapeClass}`}>
        <ResilientImage
          src={src}
          alt={alt}
          className={`w-full h-full object-cover object-top ${imageClassName}`}
        />
      </div>

      {caption && (
        <p
          className="pt-2.5 pb-0.5 text-center text-xs italic tracking-wide"
          style={{ color: captionColor, fontFamily: captionFont }}
        >
          {caption}
        </p>
      )}
    </div>

    {seal && <div className={`pointer-events-none absolute z-20 ${sealPositionClass}`}>{seal}</div>}
  </div>
);
