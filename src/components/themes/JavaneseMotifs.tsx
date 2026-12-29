import React from 'react';

interface MotifColorProps {
  color: string;
  secondaryColor?: string;
  className?: string;
}

/**
 * Refined Javanese Gunungan (Kayon Wayang) silhouette crest rendered as a crisp
 * symmetric SVG with inner lotus petals, diamond lattice, and sacred tree lines.
 */
export const GununganCrest: React.FC<MotifColorProps & { size?: 'sm' | 'md' | 'lg' }> = ({
  color,
  secondaryColor,
  size = 'md',
  className = '',
}) => {
  const accent = secondaryColor || color;
  const dims =
    size === 'sm' ? 'w-12 h-16' : size === 'lg' ? 'w-20 h-28' : 'w-16 h-22';

  return (
    <svg
      viewBox="0 0 96 128"
      fill="none"
      aria-hidden="true"
      className={`mx-auto ${dims} ${className}`}
    >
      {/* Outer Gunungan Kayon silhouette */}
      <path
        d="M48 6 C54 24 72 44 82 68 C89 86 84 106 72 116 C64 120 56 121 48 121 C40 121 32 120 24 116 C12 106 7 86 14 68 C24 44 42 24 48 6 Z"
        stroke={color}
        strokeWidth="1.35"
      />
      {/* Inner double-hairline silhouette */}
      <path
        d="M48 16 C52.5 31 66 48 74 68 C80 83 76 100 66 108 C59 112 53 113 48 113 C43 113 37 112 30 108 C20 100 16 83 22 68 C30 48 43.5 31 48 16 Z"
        stroke={accent}
        strokeWidth="0.9"
        strokeOpacity="0.68"
      />
      {/* Crown finial diamond */}
      <path d="M48 2 L51 6 L48 10 L45 6 Z" fill={color} fillOpacity="0.9" />
      {/* Sacred central spine (Pohon Hayat / Kalpataru) */}
      <line x1="48" y1="26" x2="48" y2="108" stroke={color} strokeWidth="1.15" strokeOpacity="0.82" />
      {/* Symmetrical curving branches */}
      <path
        d="M48 48 C40 44 35 39 33 34 M48 48 C56 44 61 39 63 34"
        stroke={accent}
        strokeWidth="1"
        strokeLinecap="round"
        strokeOpacity="0.8"
      />
      <path
        d="M48 62 C36 58 29 52 26 45 M48 62 C60 58 67 52 70 45"
        stroke={color}
        strokeWidth="1.05"
        strokeLinecap="round"
        strokeOpacity="0.82"
      />
      <path
        d="M48 76 C35 72 26 65 22 57 M48 76 C61 72 70 65 74 57"
        stroke={accent}
        strokeWidth="1"
        strokeLinecap="round"
        strokeOpacity="0.72"
      />
      {/* Sacred Pendopo gate base (Gapura) */}
      <path
        d="M36 112 L36 92 C36 86 41 82 48 82 C55 82 60 86 60 92 L60 112"
        stroke={color}
        strokeWidth="1.15"
        fill={color}
        fillOpacity="0.08"
      />
      <path
        d="M42 112 L42 96 C42 92.5 44.5 90 48 90 C51.5 90 54 92.5 54 96 L54 112"
        stroke={accent}
        strokeWidth="0.9"
        strokeOpacity="0.75"
      />
      {/* Lotus bud at top of branches */}
      <circle cx="48" cy="36" r="2.2" fill={color} fillOpacity="0.85" />
      <circle cx="33" cy="60" r="1.4" fill={accent} fillOpacity="0.65" />
      <circle cx="63" cy="60" r="1.4" fill={accent} fillOpacity="0.65" />
      <line x1="22" y1="112" x2="74" y2="112" stroke={color} strokeWidth="1" strokeOpacity="0.6" />
    </svg>
  );
};

/**
 * Traditional Javanese Batik Kawung four-lobed medallion divider.
 */
export const KawungDivider: React.FC<MotifColorProps> = ({ color, className = '' }) => (
  <div className={`flex items-center justify-center gap-3 ${className}`} aria-hidden="true">
    <span className="h-px w-12 sm:w-16" style={{ background: `linear-gradient(to right, transparent, ${color}88)` }} />
    <svg viewBox="0 0 64 20" fill="none" className="w-16 h-5 shrink-0">
      {/* Side kawung diamond dots */}
      <circle cx="8" cy="10" r="1.6" fill={color} fillOpacity="0.55" />
      <circle cx="56" cy="10" r="1.6" fill={color} fillOpacity="0.55" />
      {/* Center 4-lobed Kawung motif */}
      <ellipse cx="27" cy="6" rx="4.2" ry="2.6" transform="rotate(-38 27 6)" stroke={color} strokeWidth="1.05" fill={color} fillOpacity="0.14" />
      <ellipse cx="37" cy="6" rx="4.2" ry="2.6" transform="rotate(38 37 6)" stroke={color} strokeWidth="1.05" fill={color} fillOpacity="0.14" />
      <ellipse cx="27" cy="14" rx="4.2" ry="2.6" transform="rotate(38 27 14)" stroke={color} strokeWidth="1.05" fill={color} fillOpacity="0.14" />
      <ellipse cx="37" cy="14" rx="4.2" ry="2.6" transform="rotate(-38 37 14)" stroke={color} strokeWidth="1.05" fill={color} fillOpacity="0.14" />
      <circle cx="32" cy="10" r="2" fill={color} />
    </svg>
    <span className="h-px w-12 sm:w-16" style={{ background: `linear-gradient(to left, transparent, ${color}88)` }} />
  </div>
);

/**
 * Delicate Ronce Melati (Javanese jasmine garland) botanical divider.
 */
export const MelatiSprigDivider: React.FC<MotifColorProps> = ({ color, secondaryColor, className = '' }) => {
  const petal = secondaryColor || color;
  return (
    <div className={`flex items-center justify-center gap-2.5 ${className}`} aria-hidden="true">
      <span className="h-px w-10 sm:w-14" style={{ background: `linear-gradient(to right, transparent, ${color}77)` }} />
      <svg viewBox="0 0 88 22" fill="none" className="w-22 h-5 shrink-0">
        <path d="M4 11 C20 6 32 14 44 11 C56 8 68 16 84 11" stroke={color} strokeWidth="0.95" strokeOpacity="0.72" />
        {/* Jasmine buds */}
        {[18, 31, 44, 57, 70].map((cx, i) => (
          <g key={cx} transform={`translate(${cx}, ${i === 2 ? 11 : i % 2 === 0 ? 10 : 12})`}>
            <circle r={i === 2 ? 3.2 : 2.3} fill={petal} fillOpacity={i === 2 ? 0.9 : 0.65} />
            <circle r={i === 2 ? 1.2 : 0.9} fill="#FFFFFF" fillOpacity="0.85" />
          </g>
        ))}
      </svg>
      <span className="h-px w-10 sm:w-14" style={{ background: `linear-gradient(to left, transparent, ${color}77)` }} />
    </div>
  );
};

/**
 * Subtle repeating Batik Parang diagonal hairline band for headers and card edges.
 */
export const ParangBandStrip: React.FC<{ color: string; opacity?: number; className?: string }> = ({
  color,
  opacity = 0.22,
  className = '',
}) => (
  <div
    aria-hidden="true"
    className={`w-full h-3 overflow-hidden ${className}`}
    style={{
      opacity,
      backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(
        `<svg xmlns='http://www.w3.org/2000/svg' width='36' height='12' viewBox='0 0 36 12'><path d='M0 12 L10 2 C12 0 15 0 17 2 L19 4 C16 4 14 6 12 8 L8 12 Z M18 12 L28 2 C30 0 33 0 35 2 L36 3 L36 6 C33 5 31 6 29 8 L25 12 Z' fill='${color}'/></svg>`
      )}")`,
      backgroundRepeat: 'repeat-x',
      backgroundSize: '36px 12px',
    }}
  />
);

/**
 * Carved Javanese Ukiran Keraton corner accents placed over card frames.
 */
export const JavaneseCornerFrames: React.FC<{ color: string; opacity?: number }> = ({
  color,
  opacity = 0.72,
}) => (
  <>
    {(
      [
        { pos: 'top-2.5 left-2.5', rot: 'rotate(0deg)' },
        { pos: 'top-2.5 right-2.5', rot: 'rotate(90deg)' },
        { pos: 'bottom-2.5 right-2.5', rot: 'rotate(180deg)' },
        { pos: 'bottom-2.5 left-2.5', rot: 'rotate(270deg)' },
      ] as const
    ).map(({ pos, rot }) => (
      <svg
        key={pos}
        viewBox="0 0 28 28"
        fill="none"
        aria-hidden="true"
        className={`pointer-events-none absolute ${pos} w-6 h-6`}
        style={{ transform: rot, opacity }}
      >
        <path d="M2 26 V8 C2 4.5 4.5 2 8 2 H26" stroke={color} strokeWidth="1.2" />
        <path d="M6 20 V9 C6 7.3 7.3 6 9 6 H20" stroke={color} strokeWidth="0.75" strokeOpacity="0.75" />
        <circle cx="8" cy="8" r="1.6" fill={color} />
        <path d="M12 2 C13.5 5 15 5 16.5 2" stroke={color} strokeWidth="0.7" strokeOpacity="0.7" />
        <path d="M2 12 C5 13.5 5 15 2 16.5" stroke={color} strokeWidth="0.7" strokeOpacity="0.7" />
      </svg>
    ))}
  </>
);
