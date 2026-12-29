import type { ThemeTemplate } from '../types';
import invCoverJawa from '../assets/images/inv_cover_jawa_1798303530879.jpg';
import invCoverBetawi from '../assets/images/inv_cover_betawi_1798303529897.jpg';
import invCoverFloral from '../assets/images/inv_cover_floral_1798303531713.jpg';
import invCoverStarlight from '../assets/images/inv_cover_starlight_1798303532070.jpg';
import invJogloJawa from '../assets/images/inv_joglo_jawa_1798303532621.jpg';
import invRumahBetawi from '../assets/images/inv_rumah_betawi_1798303532048.jpg';

export type StationeryVariant = 'jawa' | 'betawi' | 'floral' | 'starlight';

export interface ThemeStationery {
  variant: StationeryVariant;
  backdropImg: string;
  pavilionImg?: string;
  pavilionAlt?: string;
  coverEyebrow: string;
  coverButtonRounded: string;
  portraitFrameStyle: 'none' | 'oval-gold' | 'pavilion' | 'arch-floral' | 'arch-starlight';
  backdropOpacity: number;
  rsvpIvoryCard?: boolean;
  rsvpCardTextColor?: string;
  rsvpCardMutedColor?: string;
  rsvpCardBorderColor?: string;
  rsvpCardBg?: string;
}

const STATIONERY_MAP: Record<StationeryVariant, ThemeStationery> = {
  jawa: {
    variant: 'jawa',
    backdropImg: invCoverJawa,
    pavilionImg: invJogloJawa,
    pavilionAlt: 'Ilustrasi Pendopo Joglo Jawa',
    coverEyebrow: 'The Royal Wedding of',
    coverButtonRounded: 'rounded-full',
    portraitFrameStyle: 'oval-gold',
    backdropOpacity: 0.25,
  },
  betawi: {
    variant: 'betawi',
    backdropImg: invCoverBetawi,
    pavilionImg: invRumahBetawi,
    pavilionAlt: 'Ilustrasi Rumah Adat Betawi',
    coverEyebrow: 'Undangan Pernikahan',
    coverButtonRounded: 'rounded-md',
    portraitFrameStyle: 'pavilion',
    backdropOpacity: 0.25,
  },
  floral: {
    variant: 'floral',
    backdropImg: invCoverFloral,
    coverEyebrow: 'The Wedding of',
    coverButtonRounded: 'rounded-full',
    portraitFrameStyle: 'arch-floral',
    backdropOpacity: 0.28,
  },
  starlight: {
    variant: 'starlight',
    backdropImg: invCoverStarlight,
    coverEyebrow: 'Under the Stars',
    coverButtonRounded: 'rounded-full',
    portraitFrameStyle: 'arch-starlight',
    backdropOpacity: 0.3,
    rsvpIvoryCard: true,
    rsvpCardBg: '#F9F5EC',
    rsvpCardTextColor: '#16243B',
    rsvpCardMutedColor: '#56647B',
    rsvpCardBorderColor: '#D4AF6A',
  },
};

export function getDefaultThemeStationery(theme: ThemeTemplate): ThemeStationery {
  if (theme.id === 'kintsugi-obsidian') return STATIONERY_MAP.starlight;
  if (theme.id === 'kintsugi-ivory') return { ...STATIONERY_MAP.floral, coverEyebrow: 'The Royal Wedding of' };
  if (theme.id === 'kintsugi-jawa') return STATIONERY_MAP.jawa;
  if (theme.id === 'dalkom-sage') return STATIONERY_MAP.floral;
  if (theme.id === 'dalkom-terracotta') return { ...STATIONERY_MAP.floral, coverEyebrow: 'Save The Date' };
  if (theme.id === 'dalkom-jawa') return STATIONERY_MAP.jawa;
  if (theme.id === 'sora-minimal') return { ...STATIONERY_MAP.floral, coverEyebrow: 'The Wedding Celebration of' };
  if (theme.id === 'sora-cloud') return { ...STATIONERY_MAP.floral, coverEyebrow: 'Wedding Invitation' };
  if (theme.id === 'sora-jawa') return STATIONERY_MAP.jawa;

  const lowerName = theme.name.toLowerCase();
  if (lowerName.includes('obsidian') || theme.palette.isDark) return STATIONERY_MAP.starlight;
  if (lowerName.includes('jawa') || theme.adatRegion === 'jawa') return STATIONERY_MAP.jawa;
  if (lowerName.includes('betawi') || theme.adatRegion === 'betawi') return STATIONERY_MAP.betawi;
  return STATIONERY_MAP.floral;
}

export function resolveThemeStationery(theme: ThemeTemplate): ThemeStationery {
  const base = getDefaultThemeStationery(theme);
  const custom = theme.customDesign;
  if (!custom) return base;

  const isBlank = Boolean(custom.blankBackdrop);
  const pavilionImg =
    custom.pavilionImageUrl !== undefined
      ? custom.pavilionImageUrl.trim() || undefined
      : isBlank
        ? undefined
        : base.pavilionImg;

  return {
    ...base,
    backdropImg: custom.backdropImageUrl?.trim() || (isBlank ? '' : base.backdropImg),
    pavilionImg,
    coverEyebrow: custom.coverEyebrow?.trim() || base.coverEyebrow,
    coverButtonRounded: custom.coverButtonRounded || base.coverButtonRounded,
    portraitFrameStyle: custom.portraitFrameStyle || base.portraitFrameStyle,
    backdropOpacity:
      typeof custom.backdropOpacity === 'number'
        ? Math.max(0.05, Math.min(1, custom.backdropOpacity))
        : base.backdropOpacity,
    rsvpIvoryCard:
      typeof custom.rsvpIvoryCard === 'boolean' ? custom.rsvpIvoryCard : base.rsvpIvoryCard,
    rsvpCardBg: custom.rsvpCardBg?.trim() || base.rsvpCardBg || '#F9F5EC',
    rsvpCardTextColor: custom.rsvpCardTextColor?.trim() || base.rsvpCardTextColor || '#16243B',
    rsvpCardMutedColor: custom.rsvpCardMutedColor?.trim() || base.rsvpCardMutedColor || '#56647B',
    rsvpCardBorderColor: custom.rsvpCardBorderColor?.trim() || base.rsvpCardBorderColor || '#D4AF6A',
  };
}
