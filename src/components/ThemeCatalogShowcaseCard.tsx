import React from 'react';
import type { Invitation, ThemeTemplate } from '../types';
import { ResilientImage } from './ResilientImage';
import { resolveCoreThemeId } from './themes/themeRegistry';
import { EmbossedWaxSeal, type MetalCardFinish, type WaxSealVariant } from './themes/ThemeElevatedPrimitives';

import texSoraMinimal from '../assets/images/tex_sora_minimal_1798542348404.jpg';
import texSoraCloud from '../assets/images/tex_sora_cloud_1798542349922.jpg';
import texDalkomSage from '../assets/images/tex_dalkom_sage_1798542350526.jpg';
import texDalkomTerracotta from '../assets/images/tex_dalkom_terracotta_1798542350598.jpg';
import texKintsugiObsidian from '../assets/images/tex_kintsugi_obsidian_1798542350854.jpg';
import texKintsugiIvory from '../assets/images/tex_kintsugi_ivory_1798542352473.jpg';
import texSoraJawa from '../assets/images/jawa_sora_tex_1798545802223.jpg';
import texDalkomJawa from '../assets/images/jawa_dalkom_tex_1798545802964.jpg';
import texKintsugiJawa from '../assets/images/jawa_kintsugi_tex_1798545802542.jpg';
import heroFallbackPhoto from '../assets/images/hero_wedding_editorial_1798258785698.jpg';

interface CatalogThemeSpec {
  id: string;
  label: string;
  backdrop: string;
  isDark: boolean;
  scrim: string;
  vignette: string;
  displayFont: string;
  phoneBg: string;
  phoneBorder: string;
  phoneInnerBorder: string;
  phoneShadow: string;
  coverScrim: string;
  titleColor: string;
  accent: string;
  accentText: string;
  mutedColor: string;
  useGoldFoilTitle?: boolean;
  cornerBrackets?: boolean;
  photoShape: 'arch' | 'rounded' | 'polaroid' | 'split';
  cardBg: string;
  cardBorder: string;
  backingBg: string;
  backingBorder: string;
  ctaBg: string;
  ctaText: string;
  ctaBorder: string;
  contrastBandBg: string;
  contrastBandBorder: string;
  contrastBandText: string;
  contrastBandAccent: string;
  contrastBandMuted: string;
  waxVariant: WaxSealVariant;
  metalFinish: MetalCardFinish;
  defaultCouple: string;
  defaultInitials: string;
  defaultDate: string;
  defaultBank: string;
  defaultAccount: string;
  defaultVenue: string;
}

const CATALOG_THEME_SPECS: Record<string, CatalogThemeSpec> = {
  'sora-minimal': {
    id: 'sora-minimal',
    label: 'Sora Minimal',
    backdrop: texSoraMinimal,
    isDark: false,
    scrim: 'radial-gradient(68% 64% at 50% 48%, rgba(252,250,245,0.52) 0%, rgba(236,227,209,0.22) 72%, rgba(212,199,174,0.44) 100%)',
    vignette: 'linear-gradient(180deg, rgba(226,216,196,0.28) 0%, transparent 25%, transparent 78%, rgba(198,184,158,0.34) 100%)',
    displayFont: '"Cormorant Garamond", Georgia, serif',
    phoneBg: 'linear-gradient(155deg, #FFFDF9 0%, #F2EBDC 100%)',
    phoneBorder: 'rgba(181,142,90,0.48)',
    phoneInnerBorder: 'rgba(181,142,90,0.26)',
    phoneShadow: '0 18px 34px -10px rgba(36,33,29,0.34), 0 4px 10px rgba(36,33,29,0.14)',
    coverScrim: 'rgba(252,250,245,0.68)',
    titleColor: '#24211D',
    accent: '#B58E5A',
    accentText: '#8A693B',
    mutedColor: '#635A4E',
    photoShape: 'arch',
    cardBg: 'linear-gradient(155deg, rgba(255,254,251,0.97) 0%, rgba(246,242,233,0.95) 100%)',
    cardBorder: 'rgba(184,148,100,0.42)',
    backingBg: 'linear-gradient(135deg, #E6DEC8 0%, #D4C5AA 100%)',
    backingBorder: 'rgba(138,105,59,0.32)',
    ctaBg: 'linear-gradient(135deg, #2E2922 0%, #1B1814 100%)',
    ctaText: '#FBF6EB',
    ctaBorder: 'rgba(206,174,122,0.45)',
    contrastBandBg: 'linear-gradient(155deg, #2D2821 0%, #1E1A15 60%, #14110D 100%)',
    contrastBandBorder: 'rgba(218,192,146,0.45)',
    contrastBandText: '#FFFDF8',
    contrastBandAccent: '#DEC290',
    contrastBandMuted: '#CFC2AC',
    waxVariant: 'champagne',
    metalFinish: 'champagne-metal',
    defaultCouple: 'Sena & Maya',
    defaultInitials: 'S&M',
    defaultDate: '12 Okt 2026',
    defaultBank: 'BCA',
    defaultAccount: '8420 · 1190 · 4421',
    defaultVenue: 'Glasshouse Jakarta',
  },
  'sora-cloud': {
    id: 'sora-cloud',
    label: 'Sora Cloud',
    backdrop: texSoraCloud,
    isDark: false,
    scrim: 'radial-gradient(70% 62% at 50% 48%, rgba(246,250,255,0.4) 0%, rgba(206,226,250,0.18) 70%, rgba(160,192,234,0.38) 100%)',
    vignette: 'linear-gradient(180deg, rgba(176,204,240,0.28) 0%, transparent 25%, transparent 78%, rgba(124,158,210,0.32) 100%)',
    displayFont: '"Cormorant Garamond", Georgia, serif',
    phoneBg: 'linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(232,242,253,0.92) 100%)',
    phoneBorder: 'rgba(143,178,228,0.58)',
    phoneInnerBorder: 'rgba(255,255,255,0.72)',
    phoneShadow: '0 18px 34px -10px rgba(22,38,63,0.32), 0 4px 12px rgba(46,83,144,0.18)',
    coverScrim: 'rgba(247,250,255,0.56)',
    titleColor: '#16263F',
    accent: '#2E5390',
    accentText: '#2E5390',
    mutedColor: '#445978',
    photoShape: 'rounded',
    cardBg: 'linear-gradient(150deg, rgba(255,255,255,0.9) 0%, rgba(232,242,253,0.86) 100%)',
    cardBorder: 'rgba(143,178,228,0.52)',
    backingBg: 'linear-gradient(135deg, #CBE0F9 0%, #9FC0EE 100%)',
    backingBorder: 'rgba(46,83,144,0.32)',
    ctaBg: 'linear-gradient(135deg, #16263F 0%, #2E5390 100%)',
    ctaText: '#FFFFFF',
    ctaBorder: 'rgba(176,208,248,0.45)',
    contrastBandBg: 'linear-gradient(150deg, #1B3359 0%, #132542 60%, #0E1B31 100%)',
    contrastBandBorder: 'rgba(160,196,245,0.46)',
    contrastBandText: '#FFFFFF',
    contrastBandAccent: '#B4D1F7',
    contrastBandMuted: '#C2D5F0',
    waxVariant: 'sapphire',
    metalFinish: 'sapphire-mist',
    defaultCouple: 'Bima & Clara',
    defaultInitials: 'B&C',
    defaultDate: '24 Okt 2026',
    defaultBank: 'Mandiri',
    defaultAccount: '1240 · 0098 · 5510',
    defaultVenue: 'Sky Pavilion Bandung',
  },
  'dalkom-sage': {
    id: 'dalkom-sage',
    label: 'Dalkom Sage',
    backdrop: texDalkomSage,
    isDark: false,
    scrim: 'radial-gradient(66% 62% at 50% 48%, rgba(246,246,238,0.48) 0%, rgba(224,230,215,0.2) 72%, rgba(168,182,158,0.42) 100%)',
    vignette: 'linear-gradient(180deg, rgba(168,182,158,0.24) 0%, transparent 25%, transparent 78%, rgba(108,124,99,0.34) 100%)',
    displayFont: '"Cormorant Garamond", Georgia, serif',
    phoneBg: 'linear-gradient(155deg, #FCFBF7 0%, #E9ECE1 100%)',
    phoneBorder: 'rgba(181,148,91,0.56)',
    phoneInnerBorder: 'rgba(86,106,88,0.28)',
    phoneShadow: '0 18px 34px -10px rgba(35,48,37,0.36), 0 4px 12px rgba(35,48,37,0.16)',
    coverScrim: 'rgba(249,248,242,0.62)',
    titleColor: '#233025',
    accent: '#B5945B',
    accentText: '#7E602D',
    mutedColor: '#4C5B4E',
    photoShape: 'arch',
    cardBg: 'linear-gradient(155deg, rgba(253,252,248,0.96) 0%, rgba(238,237,226,0.94) 100%)',
    cardBorder: 'rgba(181,148,91,0.44)',
    backingBg: 'linear-gradient(135deg, #D1D8CA 0%, #B7C3AE 100%)',
    backingBorder: 'rgba(86,106,88,0.35)',
    ctaBg: 'linear-gradient(135deg, #4E6350 0%, #2E3D30 100%)',
    ctaText: '#F8F5EE',
    ctaBorder: 'rgba(181,148,91,0.58)',
    contrastBandBg: 'linear-gradient(155deg, #2C3E2F 0%, #1F2E22 58%, #152017 100%)',
    contrastBandBorder: 'rgba(198,167,108,0.5)',
    contrastBandText: '#FDFBF5',
    contrastBandAccent: '#DEC38E',
    contrastBandMuted: '#CDD3C6',
    waxVariant: 'sage',
    metalFinish: 'botanical-brass',
    defaultCouple: 'Dika & Salma',
    defaultInitials: 'D&S',
    defaultDate: '07 Nov 2026',
    defaultBank: 'BCA',
    defaultAccount: '7741 · 2208 · 9912',
    defaultVenue: 'Botanica Conservatory',
  },
  'dalkom-terracotta': {
    id: 'dalkom-terracotta',
    label: 'Dalkom Terracotta',
    backdrop: texDalkomTerracotta,
    isDark: false,
    scrim: 'radial-gradient(68% 64% at 50% 48%, rgba(252,244,236,0.46) 0%, rgba(232,204,182,0.22) 72%, rgba(178,118,86,0.42) 100%)',
    vignette: 'linear-gradient(180deg, rgba(188,136,104,0.26) 0%, transparent 25%, transparent 78%, rgba(124,62,38,0.34) 100%)',
    displayFont: '"Playfair Display", Georgia, serif',
    phoneBg: 'linear-gradient(155deg, #FFFBF7 0%, #F1DFD0 100%)',
    phoneBorder: 'rgba(178,82,54,0.45)',
    phoneInnerBorder: 'rgba(212,154,118,0.42)',
    phoneShadow: '0 18px 34px -10px rgba(78,34,20,0.36), 0 4px 12px rgba(120,56,36,0.18)',
    coverScrim: 'rgba(252,244,236,0.6)',
    titleColor: '#361F17',
    accent: '#B25236',
    accentText: '#9D4329',
    mutedColor: '#6D4E42',
    photoShape: 'polaroid',
    cardBg: 'linear-gradient(155deg, rgba(255,252,248,0.96) 0%, rgba(246,232,220,0.95) 100%)',
    cardBorder: 'rgba(186,94,67,0.4)',
    backingBg: 'linear-gradient(135deg, #E3B99D 0%, #CC9272 100%)',
    backingBorder: 'rgba(178,82,54,0.32)',
    ctaBg: 'linear-gradient(135deg, #BA5A3D 0%, #833620 100%)',
    ctaText: '#FFF4EC',
    ctaBorder: 'rgba(242,202,174,0.45)',
    contrastBandBg: 'linear-gradient(155deg, #7A3824 0%, #572517 58%, #3B180F 100%)',
    contrastBandBorder: 'rgba(234,186,150,0.5)',
    contrastBandText: '#FFF8F2',
    contrastBandAccent: '#F2C7A6',
    contrastBandMuted: '#EAD0BE',
    waxVariant: 'terracotta',
    metalFinish: 'tuscan-copper',
    defaultCouple: 'Raka & Tari',
    defaultInitials: 'R&T',
    defaultDate: '21 Nov 2026',
    defaultBank: 'BNI',
    defaultAccount: '0892 · 4410 · 6632',
    defaultVenue: 'Villa Ombak Ubud',
  },
  'kintsugi-obsidian': {
    id: 'kintsugi-obsidian',
    label: 'Kintsugi Obsidian',
    backdrop: texKintsugiObsidian,
    isDark: true,
    scrim: 'radial-gradient(66% 62% at 50% 48%, rgba(18,16,14,0.22) 0%, rgba(8,8,10,0.38) 72%, rgba(4,4,6,0.72) 100%)',
    vignette: 'linear-gradient(180deg, rgba(6,6,8,0.42) 0%, transparent 25%, transparent 78%, rgba(4,4,6,0.68) 100%)',
    displayFont: '"Cormorant Garamond", Georgia, serif',
    phoneBg: 'linear-gradient(155deg, #1E1B16 0%, #0D0C0E 100%)',
    phoneBorder: 'rgba(212,175,55,0.65)',
    phoneInnerBorder: 'rgba(212,175,55,0.28)',
    phoneShadow: '0 22px 44px -10px rgba(0,0,0,0.88), 0 0 24px -10px rgba(212,175,55,0.34)',
    coverScrim: 'rgba(10,9,11,0.52)',
    titleColor: '#FCE7A6',
    accent: '#D4AF37',
    accentText: '#E9C965',
    mutedColor: '#C8BFA9',
    useGoldFoilTitle: true,
    cornerBrackets: true,
    photoShape: 'arch',
    cardBg: 'linear-gradient(155deg, rgba(28,26,24,0.94) 0%, rgba(12,12,14,0.96) 100%)',
    cardBorder: 'rgba(212,175,55,0.48)',
    backingBg: 'linear-gradient(135deg, #3A2F17 0%, #17130B 100%)',
    backingBorder: 'rgba(212,175,55,0.42)',
    ctaBg: 'linear-gradient(135deg, #F5DA82 0%, #D4AF37 52%, #A67E1E 100%)',
    ctaText: '#141008',
    ctaBorder: 'rgba(255,244,200,0.6)',
    contrastBandBg: 'linear-gradient(155deg, #2A2213 0%, #14110D 54%, #08080A 100%)',
    contrastBandBorder: 'rgba(212,175,55,0.62)',
    contrastBandText: '#FCE7A6',
    contrastBandAccent: '#F5DA82',
    contrastBandMuted: '#C8BFA9',
    waxVariant: 'obsidian-gold',
    metalFinish: 'obsidian-gold-black',
    defaultCouple: 'Kai & Olivia',
    defaultInitials: 'K&O',
    defaultDate: '05 Des 2026',
    defaultBank: 'BCA Prioritas',
    defaultAccount: '9910 · 8821 · 3304',
    defaultVenue: 'The Ritz Ballroom',
  },
  'kintsugi-ivory': {
    id: 'kintsugi-ivory',
    label: 'Kintsugi Ivory',
    backdrop: texKintsugiIvory,
    isDark: false,
    scrim: 'radial-gradient(66% 62% at 50% 48%, rgba(253,249,240,0.48) 0%, rgba(232,216,184,0.22) 72%, rgba(182,154,102,0.46) 100%)',
    vignette: 'linear-gradient(180deg, rgba(196,172,126,0.24) 0%, transparent 25%, transparent 78%, rgba(146,118,68,0.34) 100%)',
    displayFont: '"Cormorant Garamond", Georgia, serif',
    phoneBg: 'linear-gradient(155deg, #FFFDF7 0%, #EFE2C6 100%)',
    phoneBorder: 'rgba(145,107,36,0.62)',
    phoneInnerBorder: 'rgba(181,142,67,0.38)',
    phoneShadow: '0 20px 38px -10px rgba(48,34,14,0.36), 0 4px 12px rgba(145,107,36,0.2)',
    coverScrim: 'rgba(253,249,240,0.64)',
    titleColor: '#231B11',
    accent: '#916B24',
    accentText: '#7D5A1B',
    mutedColor: '#584B39',
    cornerBrackets: true,
    photoShape: 'arch',
    cardBg: 'linear-gradient(155deg, rgba(255,253,246,0.97) 0%, rgba(244,234,212,0.95) 100%)',
    cardBorder: 'rgba(145,107,36,0.48)',
    backingBg: 'linear-gradient(135deg, #E2CFA8 0%, #C7AF80 100%)',
    backingBorder: 'rgba(145,107,36,0.42)',
    ctaBg: 'linear-gradient(135deg, #3A2C1A 0%, #231A0F 100%)',
    ctaText: '#F7E7C0',
    ctaBorder: 'rgba(214,176,94,0.58)',
    contrastBandBg: 'linear-gradient(155deg, #3C2D1B 0%, #271D11 58%, #18110A 100%)',
    contrastBandBorder: 'rgba(222,193,128,0.55)',
    contrastBandText: '#FFFBF0',
    contrastBandAccent: '#F9E3A6',
    contrastBandMuted: '#DACAA6',
    waxVariant: 'antique-bronze',
    metalFinish: 'ivory-antique-gold',
    defaultCouple: 'Kendra & Ivana',
    defaultInitials: 'K&I',
    defaultDate: '19 Des 2026',
    defaultBank: 'Mandiri Prioritas',
    defaultAccount: '1220 · 8832 · 7741',
    defaultVenue: 'Kempinski Grand Hall',
  },
  'sora-jawa': {
    id: 'sora-jawa',
    label: 'Sora Pendopo',
    backdrop: texSoraJawa,
    isDark: false,
    scrim: 'radial-gradient(66% 62% at 50% 48%, rgba(250,246,238,0.46) 0%, rgba(236,225,204,0.22) 72%, rgba(192,168,128,0.44) 100%)',
    vignette: 'linear-gradient(180deg, rgba(198,176,140,0.26) 0%, transparent 25%, transparent 78%, rgba(143,94,52,0.28) 100%)',
    displayFont: '"Cormorant Garamond", Georgia, serif',
    phoneBg: 'linear-gradient(155deg, #FFFDF9 0%, #EFE6D4 100%)',
    phoneBorder: 'rgba(143,94,52,0.52)',
    phoneInnerBorder: 'rgba(184,146,74,0.32)',
    phoneShadow: '0 18px 34px -10px rgba(46,32,22,0.34), 0 4px 12px rgba(143,94,52,0.16)',
    coverScrim: 'rgba(250,246,238,0.68)',
    titleColor: '#2E2016',
    accent: '#8F5E34',
    accentText: '#6F4624',
    mutedColor: '#665240',
    cornerBrackets: true,
    photoShape: 'arch',
    cardBg: 'linear-gradient(155deg, rgba(255,253,249,0.97) 0%, rgba(240,231,215,0.94) 100%)',
    cardBorder: 'rgba(143,94,52,0.42)',
    backingBg: 'linear-gradient(135deg, #E2D2B8 0%, #CBB390 100%)',
    backingBorder: 'rgba(143,94,52,0.34)',
    ctaBg: 'linear-gradient(135deg, #8F5E34 0%, #5F3B1F 100%)',
    ctaText: '#FFFFFF',
    ctaBorder: 'rgba(184,146,74,0.48)',
    contrastBandBg: 'linear-gradient(155deg, #3D2818 0%, #2B1C11 60%, #1C120B 100%)',
    contrastBandBorder: 'rgba(202,168,112,0.46)',
    contrastBandText: '#FAF6EE',
    contrastBandAccent: '#DFC082',
    contrastBandMuted: '#D1C0A4',
    waxVariant: 'champagne',
    metalFinish: 'champagne-metal',
    defaultCouple: 'Rama & Sinta',
    defaultInitials: 'R&S',
    defaultDate: '14 Nov 2026',
    defaultBank: 'BCA',
    defaultAccount: '7710 · 4421 · 8830',
    defaultVenue: 'Pendopo Ndalem Yogyakarta',
  },
  'dalkom-jawa': {
    id: 'dalkom-jawa',
    label: 'Dalkom Joglo',
    backdrop: texDalkomJawa,
    isDark: false,
    scrim: 'radial-gradient(66% 62% at 50% 48%, rgba(242,231,216,0.46) 0%, rgba(182,138,94,0.18) 72%, rgba(72,44,22,0.46) 100%)',
    vignette: 'linear-gradient(180deg, rgba(82,48,24,0.28) 0%, transparent 25%, transparent 78%, rgba(43,27,16,0.46) 100%)',
    displayFont: '"Cormorant Garamond", Georgia, serif',
    phoneBg: 'linear-gradient(155deg, #FCF8F1 0%, #E6D6C0 100%)',
    phoneBorder: 'rgba(184,139,68,0.62)',
    phoneInnerBorder: 'rgba(138,79,37,0.34)',
    phoneShadow: '0 20px 38px -10px rgba(43,27,16,0.44), 0 4px 12px rgba(138,79,37,0.22)',
    coverScrim: 'rgba(246,238,225,0.66)',
    titleColor: '#2B1B10',
    accent: '#8A4F25',
    accentText: '#6B3A18',
    mutedColor: '#614630',
    cornerBrackets: true,
    photoShape: 'arch',
    cardBg: 'linear-gradient(155deg, rgba(252,248,241,0.97) 0%, rgba(230,214,192,0.95) 100%)',
    cardBorder: 'rgba(184,139,68,0.48)',
    backingBg: 'linear-gradient(135deg, #D8C09F 0%, #B89368 100%)',
    backingBorder: 'rgba(122,86,30,0.44)',
    ctaBg: 'linear-gradient(135deg, #6E3D1C 0%, #3E2312 100%)',
    ctaText: '#FBF4E8',
    ctaBorder: 'rgba(184,139,68,0.58)',
    contrastBandBg: 'linear-gradient(155deg, #4A2E1A 0%, #2B1B10 60%, #1B1008 100%)',
    contrastBandBorder: 'rgba(184,139,68,0.58)',
    contrastBandText: '#FAF3E7',
    contrastBandAccent: '#F0CF8E',
    contrastBandMuted: '#DAC5A2',
    waxVariant: 'antique-bronze',
    metalFinish: 'ivory-antique-gold',
    defaultCouple: 'Bagas & Sekar',
    defaultInitials: 'B&S',
    defaultDate: '21 Nov 2026',
    defaultBank: 'Mandiri',
    defaultAccount: '1370 · 0089 · 4412',
    defaultVenue: 'Joglo Ageng Solo',
  },
  'kintsugi-jawa': {
    id: 'kintsugi-jawa',
    label: 'Kintsugi Keraton',
    backdrop: texKintsugiJawa,
    isDark: true,
    scrim: 'radial-gradient(66% 62% at 50% 48%, rgba(28,19,12,0.34) 0%, rgba(18,13,9,0.58) 72%, rgba(8,5,3,0.82) 100%)',
    vignette: 'linear-gradient(180deg, rgba(12,8,5,0.56) 0%, transparent 25%, transparent 78%, rgba(8,5,3,0.72) 100%)',
    displayFont: '"Cormorant Garamond", Georgia, serif',
    phoneBg: 'linear-gradient(155deg, #241911 0%, #120D09 100%)',
    phoneBorder: 'rgba(212,175,55,0.68)',
    phoneInnerBorder: 'rgba(212,175,55,0.34)',
    phoneShadow: '0 22px 42px -10px rgba(0,0,0,0.82), 0 0 28px -8px rgba(212,175,55,0.28)',
    coverScrim: 'rgba(18,13,9,0.54)',
    titleColor: '#F6EFE2',
    accent: '#D4AF37',
    accentText: '#F0D68A',
    mutedColor: '#C7B69B',
    useGoldFoilTitle: true,
    cornerBrackets: true,
    photoShape: 'arch',
    cardBg: 'linear-gradient(155deg, rgba(32,23,16,0.96) 0%, rgba(18,13,9,0.96) 100%)',
    cardBorder: 'rgba(212,175,55,0.52)',
    backingBg: 'linear-gradient(135deg, #3D2B1B 0%, #1E150E 100%)',
    backingBorder: 'rgba(212,175,55,0.44)',
    ctaBg: 'linear-gradient(135deg, #F0D68A 0%, #D4AF37 58%, #9A751E 100%)',
    ctaText: '#120D09',
    ctaBorder: 'rgba(240,214,138,0.6)',
    contrastBandBg: 'linear-gradient(155deg, #2C1F14 0%, #17100B 60%, #0E0906 100%)',
    contrastBandBorder: 'rgba(212,175,55,0.62)',
    contrastBandText: '#F6EFE2',
    contrastBandAccent: '#F0D68A',
    contrastBandMuted: '#C7B69B',
    waxVariant: 'obsidian-gold',
    metalFinish: 'obsidian-gold-black',
    defaultCouple: 'Arya & Larasati',
    defaultInitials: 'A&L',
    defaultDate: '28 Nov 2026',
    defaultBank: 'BCA Prioritas',
    defaultAccount: '8820 · 9901 · 5542',
    defaultVenue: 'Sasana Hinggil Keraton',
  },
};

const MINI_METAL_STYLES: Record<
  MetalCardFinish,
  { bg: string; border: string; text: string; muted: string; chip: string; chipLine: string; accent: string; shadow: string }
> = {
  'champagne-metal': {
    bg: 'linear-gradient(135deg, #2D2720 0%, #4C3F2F 50%, #221D17 100%)',
    border: 'rgba(218,192,146,0.62)',
    text: '#FBF5EA',
    muted: '#D9C7A7',
    chip: 'linear-gradient(135deg, #F0DEB6 0%, #C6A267 55%, #8F6F3D 100%)',
    chipLine: '#6B5027',
    accent: '#DFC597',
    shadow: '0 14px 26px -8px rgba(24,18,10,0.62), inset 0 1px 0 rgba(255,242,212,0.36)',
  },
  'sapphire-mist': {
    bg: 'linear-gradient(135deg, #132542 0%, #2B528F 52%, #11203B 100%)',
    border: 'rgba(176,208,248,0.58)',
    text: '#F4F8FF',
    muted: '#BFD4F2',
    chip: 'linear-gradient(135deg, #EEF4FC 0%, #BAC9DC 55%, #8294AC 100%)',
    chipLine: '#506480',
    accent: '#B5D0F7',
    shadow: '0 14px 26px -8px rgba(14,28,54,0.62), inset 0 1px 0 rgba(220,236,255,0.38)',
  },
  'botanical-brass': {
    bg: 'linear-gradient(135deg, #212F23 0%, #3E5442 50%, #19241B 100%)',
    border: 'rgba(198,167,108,0.6)',
    text: '#F7F3E9',
    muted: '#D1CBB7',
    chip: 'linear-gradient(135deg, #EED8A6 0%, #C29F5E 55%, #896B33 100%)',
    chipLine: '#5E471F',
    accent: '#D5B77E',
    shadow: '0 14px 26px -8px rgba(18,28,20,0.62), inset 0 1px 0 rgba(235,222,190,0.36)',
  },
  'tuscan-copper': {
    bg: 'linear-gradient(135deg, #542518 0%, #9E4A32 52%, #431D12 100%)',
    border: 'rgba(232,184,148,0.58)',
    text: '#FFF5EE',
    muted: '#F0CEB9',
    chip: 'linear-gradient(135deg, #F5D5B8 0%, #C99166 55%, #8F5B35 100%)',
    chipLine: '#61391E',
    accent: '#F0C09B',
    shadow: '0 14px 26px -8px rgba(58,20,10,0.62), inset 0 1px 0 rgba(255,226,204,0.38)',
  },
  'obsidian-gold-black': {
    bg: 'linear-gradient(135deg, #161411 0%, #2B2415 48%, #09090B 100%)',
    border: 'rgba(212,175,55,0.75)',
    text: '#FDF5DF',
    muted: '#D5BC7C',
    chip: 'linear-gradient(135deg, #FCE7A6 0%, #D4AF37 52%, #8C6A15 100%)',
    chipLine: '#59410A',
    accent: '#E6C65C',
    shadow: '0 16px 32px -8px rgba(0,0,0,0.9), 0 0 16px -6px rgba(212,175,55,0.45), inset 0 1px 0 rgba(252,231,166,0.42)',
  },
  'ivory-antique-gold': {
    bg: 'linear-gradient(135deg, #332718 0%, #634B26 52%, #241B10 100%)',
    border: 'rgba(222,193,128,0.68)',
    text: '#FDF8EC',
    muted: '#E4D2A7',
    chip: 'linear-gradient(135deg, #F8E5B3 0%, #C59B47 52%, #85631E 100%)',
    chipLine: '#5A4111',
    accent: '#E6C67D',
    shadow: '0 14px 28px -8px rgba(34,24,10,0.66), inset 0 1px 0 rgba(255,242,204,0.4)',
  },
};

const MiniBrackets: React.FC<{ color: string }> = ({ color }) => (
  <>
    <span aria-hidden="true" className="pointer-events-none absolute top-1 left-1 w-2 h-2 border-t border-l rounded-tl-[4px]" style={{ borderColor: color }} />
    <span aria-hidden="true" className="pointer-events-none absolute top-1 right-1 w-2 h-2 border-t border-r rounded-tr-[4px]" style={{ borderColor: color }} />
    <span aria-hidden="true" className="pointer-events-none absolute bottom-1 left-1 w-2 h-2 border-b border-l rounded-bl-[4px]" style={{ borderColor: color }} />
    <span aria-hidden="true" className="pointer-events-none absolute bottom-1 right-1 w-2 h-2 border-b border-r rounded-br-[4px]" style={{ borderColor: color }} />
  </>
);

export function hasMatchedCatalogSpec(theme: ThemeTemplate): boolean {
  const coreId = resolveCoreThemeId(theme.id || theme.name, theme.category);
  return Boolean(CATALOG_THEME_SPECS[theme.id] || CATALOG_THEME_SPECS[coreId]);
}

export const ThemeCatalogShowcaseCard: React.FC<{
  theme: ThemeTemplate;
  invitation?: Invitation | null;
  coupleLabel?: string;
  dateLabel?: string;
  heroMode?: boolean;
}> = ({ theme, invitation, coupleLabel, dateLabel, heroMode = false }) => {
  const coreId = resolveCoreThemeId(theme.id || theme.name, theme.category);
  const spec = CATALOG_THEME_SPECS[theme.id] ?? CATALOG_THEME_SPECS[coreId] ?? CATALOG_THEME_SPECS['sora-minimal'];
  const metal = MINI_METAL_STYLES[spec.metalFinish];

  const heroPhoto = invitation?.heroPhoto?.trim() || theme.thumbnail || heroFallbackPhoto;
  const displayCouple =
    coupleLabel?.trim() ||
    (invitation ? `${invitation.groom.nickname} & ${invitation.bride.nickname}` : spec.defaultCouple);
  const initials = invitation
    ? `${(invitation.groom.nickname[0] || 'A').toUpperCase()}&${(invitation.bride.nickname[0] || 'B').toUpperCase()}`
    : spec.defaultInitials;
  const displayDate = dateLabel?.trim() || spec.defaultDate;
  const displayBank = invitation?.bankAccounts?.[0]?.bankName || spec.defaultBank;
  const displayAccount = invitation?.bankAccounts?.[0]?.accountNumber || spec.defaultAccount;
  const displayVenue = invitation?.akad?.venue || spec.defaultVenue;

  return (
    <div
      className="relative w-full h-full overflow-hidden select-none"
      style={{
        backgroundColor: spec.isDark ? '#09090B' : '#EAE4D8',
        transformStyle: 'preserve-3d',
      }}
    >
      {/* 1. EXACT same bespoke tactile backdrop used inside the live theme preview */}
      <img
        src={spec.backdrop}
        alt=""
        aria-hidden="true"
        loading={heroMode ? 'eager' : 'lazy'}
        className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-[1.06]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: spec.scrim }} />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ background: spec.vignette }} />

      {/* Subtle studio ambient glow for obsidian/gold richness */}
      {spec.isDark && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(45% 55% at 52% 48%, rgba(212,175,55,0.22) 0%, transparent 72%)',
          }}
        />
      )}

      {/* 2. Precision 3D Studio Phone Pair + Floating Metallic Privilege Card */}
      <div
        className={`relative z-10 w-full h-full flex items-center justify-center ${
          heroMode ? 'px-5 sm:px-9 pb-12 pt-5' : 'px-3.5 py-3'
        }`}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {/* LEFT PHONE — Opening Cover Gate (matches live theme cover 1-for-1) */}
        <div
          className={`relative overflow-hidden rounded-[16px] sm:rounded-[20px] border transition-transform duration-500 ease-out group-hover:-translate-x-1 group-hover:-rotate-3 ${
            heroMode ? 'w-[34%] max-w-[205px] h-[90%] -mr-4 sm:-mr-6 -rotate-3' : 'w-[41%] h-[88%] -mr-3 -rotate-[3.5deg]'
          }`}
          style={{
            background: spec.phoneBg,
            borderColor: spec.phoneBorder,
            boxShadow: spec.phoneShadow,
            transform: 'translateZ(12px)',
          }}
        >
          {/* Real backdrop inside mini cover phone */}
          <img
            src={spec.backdrop}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-85"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundColor: spec.coverScrim }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-[5px] rounded-[11px] sm:rounded-[14px] border"
            style={{ borderColor: spec.phoneInnerBorder }}
          />
          {spec.cornerBrackets && <MiniBrackets color={spec.accent} />}

          {/* Phone status bar notch */}
          <div className="relative z-10 flex justify-center pt-1.5 pb-1">
            <span
              className="w-7 h-[3px] rounded-full opacity-35"
              style={{ backgroundColor: spec.isDark ? '#E5D3A2' : '#24211D' }}
            />
          </div>

          <div className="relative z-10 h-[calc(100%-12px)] flex flex-col items-center justify-between px-2 pb-2.5 pt-0.5 text-center">
            <span
              className="text-[5.5px] sm:text-[6.5px] uppercase tracking-[0.22em] font-semibold leading-none"
              style={{ color: spec.accentText }}
            >
              {spec.label}
            </span>

            {/* Photo mount matching theme's exact cover shape */}
            <div
              className={`relative my-auto ${
                heroMode ? 'w-[60%] max-w-[96px]' : 'w-[62%]'
              }`}
            >
              <div
                aria-hidden="true"
                className={`absolute inset-0 border ${
                  spec.photoShape === 'arch'
                    ? 'rounded-t-full rounded-b-[4px]'
                    : spec.photoShape === 'polaroid'
                      ? 'rounded-lg'
                      : 'rounded-xl'
                }`}
                style={{
                  background: spec.backingBg,
                  borderColor: spec.backingBorder,
                  transform: 'translate3d(3px, 3px, 0) rotate(3deg)',
                }}
              />
              <div
                className={`relative overflow-hidden border p-[2.5px] shadow-md ${
                  spec.photoShape === 'arch'
                    ? 'aspect-[3/4] rounded-t-full rounded-b-[4px]'
                    : spec.photoShape === 'polaroid'
                      ? 'aspect-[4/3] rounded-lg -rotate-2 pb-2'
                      : 'aspect-square rounded-xl'
                }`}
                style={{
                  backgroundColor: spec.isDark ? '#141315' : '#FFFDF9',
                  borderColor: spec.accent,
                }}
              >
                <ResilientImage
                  src={heroPhoto}
                  alt={displayCouple}
                  className={`w-full h-full object-cover object-top ${
                    spec.photoShape === 'arch'
                      ? 'rounded-t-full rounded-b-[2px]'
                      : spec.photoShape === 'polaroid'
                        ? 'rounded-[4px]'
                        : 'rounded-[8px]'
                  }`}
                />
              </div>
              {/* Embossed Wax Seal Stamp on Cover */}
              <div className="absolute -bottom-2 -right-2 scale-[0.52] sm:scale-[0.58] origin-bottom-right">
                <EmbossedWaxSeal
                  initials={initials}
                  variant={spec.waxVariant}
                  size="sm"
                  fontFamily={spec.displayFont}
                />
              </div>
            </div>

            <div className="w-full space-y-1">
              <p
                className={`text-[11px] sm:text-[13px] font-semibold leading-tight truncate ${
                  spec.useGoldFoilTitle ? 'yc-gold-text-foil' : ''
                }`}
                style={{
                  fontFamily: spec.displayFont,
                  color: spec.useGoldFoilTitle ? undefined : spec.titleColor,
                }}
              >
                {displayCouple}
              </p>
              <p className="text-[5.5px] sm:text-[6.5px] uppercase tracking-[0.14em] truncate" style={{ color: spec.mutedColor }}>
                {displayDate}
              </p>
              <div
                className="mx-auto w-[86%] py-[3.5px] rounded-full text-[6px] sm:text-[7px] font-semibold tracking-[0.12em] uppercase shadow-sm"
                style={{
                  background: spec.ctaBg,
                  color: spec.ctaText,
                  border: `1px solid ${spec.ctaBorder}`,
                }}
              >
                Buka Undangan
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT PHONE — Inner Editorial Body (Hero Stack + Contrast Countdown + Stationery Card) */}
        <div
          className={`relative z-20 overflow-hidden rounded-[17px] sm:rounded-[22px] border transition-transform duration-500 ease-out group-hover:translate-x-0.5 group-hover:-translate-y-1 group-hover:rotate-[1.5deg] ${
            heroMode ? 'w-[38%] max-w-[228px] h-[94%] rotate-[2deg]' : 'w-[45%] h-[92%] rotate-[2.2deg]'
          }`}
          style={{
            background: spec.phoneBg,
            borderColor: spec.phoneBorder,
            boxShadow: spec.phoneShadow,
            transform: 'translateZ(20px)',
          }}
        >
          <img
            src={spec.backdrop}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center opacity-70"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{ backgroundColor: spec.coverScrim }}
          />
          {spec.cornerBrackets && <MiniBrackets color={spec.accent} />}

          {/* Phone status bar notch */}
          <div className="relative z-10 flex justify-center pt-1.5 pb-1">
            <span
              className="w-8 h-[3px] rounded-full opacity-35"
              style={{ backgroundColor: spec.isDark ? '#E5D3A2' : '#24211D' }}
            />
          </div>

          <div className="relative z-10 h-[calc(100%-12px)] flex flex-col gap-1.5 sm:gap-2 px-2 pb-2 pt-0.5">
            {/* 1. Layered Hero Title & Framed Photo */}
            <div className="text-center space-y-0.5">
              <p
                className="text-[5px] sm:text-[6px] uppercase tracking-[0.2em] font-semibold"
                style={{ color: spec.accentText }}
              >
                The Wedding Of
              </p>
              <p
                className={`text-[12px] sm:text-[15px] font-semibold leading-none truncate ${
                  spec.useGoldFoilTitle ? 'yc-gold-text-foil' : ''
                }`}
                style={{
                  fontFamily: spec.displayFont,
                  color: spec.useGoldFoilTitle ? undefined : spec.titleColor,
                }}
              >
                {displayCouple}
              </p>
            </div>

            <div className="relative mx-auto w-[92%] shrink-0">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-lg border"
                style={{
                  background: spec.backingBg,
                  borderColor: spec.backingBorder,
                  transform: 'translate3d(2.5px, 2.5px, 0) rotate(1.6deg)',
                }}
              />
              <div
                className="relative aspect-[16/10] w-full overflow-hidden rounded-lg border p-[2px] shadow-sm"
                style={{
                  background: spec.cardBg,
                  borderColor: spec.phoneBorder,
                }}
              >
                <ResilientImage
                  src={heroPhoto}
                  alt={displayCouple}
                  className="w-full h-full object-cover object-top rounded-[5px]"
                />
              </div>
            </div>

            {/* 2. EXACT Rich Contrast Countdown Statement Band */}
            <div
              className="relative rounded-lg border px-1.5 py-1.5 sm:py-2 text-center shadow-md shrink-0"
              style={{
                background: spec.contrastBandBg,
                borderColor: spec.contrastBandBorder,
              }}
            >
              <p
                className="text-[5px] sm:text-[5.5px] uppercase tracking-[0.2em] font-semibold leading-none mb-1"
                style={{ color: spec.contrastBandAccent }}
              >
                Save The Date
              </p>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { n: '42', l: 'Hari' },
                  { n: '14', l: 'Jam' },
                  { n: '36', l: 'Mnt' },
                  { n: '09', l: 'Dtk' },
                ].map((u) => (
                  <div
                    key={u.l}
                    className="rounded-[4px] py-[2.5px] border"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.08)',
                      borderColor: `${spec.contrastBandAccent}3A`,
                    }}
                  >
                    <p
                      className="text-[8px] sm:text-[9px] font-bold leading-none tabular-nums"
                      style={{ fontFamily: spec.displayFont, color: spec.contrastBandText }}
                    >
                      {u.n}
                    </p>
                    <p
                      className="text-[4.2px] sm:text-[4.8px] uppercase leading-tight mt-[1px]"
                      style={{ color: spec.contrastBandMuted }}
                    >
                      {u.l}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* 3. Layered Stationery Venue Card */}
            <div className="relative flex-1 min-h-0">
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-lg border"
                style={{
                  background: spec.backingBg,
                  borderColor: spec.backingBorder,
                  transform: 'translate3d(2px, 2px, 0) rotate(-1.2deg)',
                }}
              />
              <div
                className="relative h-full rounded-lg border px-2 py-1.5 flex flex-col items-center justify-center text-center gap-[2px]"
                style={{
                  background: spec.cardBg,
                  borderColor: spec.cardBorder,
                }}
              >
                <p
                  className="text-[5px] sm:text-[5.5px] uppercase tracking-[0.18em] font-semibold leading-none"
                  style={{ color: spec.accentText }}
                >
                  Akad &amp; Resepsi
                </p>
                <p
                  className="text-[7px] sm:text-[8px] font-semibold leading-tight truncate w-full"
                  style={{ color: spec.titleColor }}
                >
                  {displayVenue}
                </p>
                <p
                  className="text-[5.5px] sm:text-[6px] tabular-nums opacity-85 truncate w-full"
                  style={{ color: spec.mutedColor }}
                >
                  {displayDate} · 09.00 WIB
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* 3. FLOATING 3D METALLIC PRIVILEGE BANK CARD (Foreground Anchor!) */}
        <div
          className={`hidden sm:block pointer-events-none absolute z-30 rounded-[10px] border p-2 transition-transform duration-500 ease-out group-hover:-translate-y-1.5 group-hover:scale-[1.04] yc-foil-sheen ${
            heroMode
              ? 'bottom-[15%] left-[5%] w-[124px] lg:w-[144px] -rotate-[7deg]'
              : 'bottom-[9%] right-[3%] w-[98px] rotate-[6deg]'
          }`}
          style={{
            background: metal.bg,
            borderColor: metal.border,
            boxShadow: metal.shadow,
            transform: 'translateZ(34px)',
          }}
        >
          <div className="flex items-center justify-between gap-1 mb-1.5">
            <span
              className="text-[5.5px] font-bold uppercase tracking-[0.14em] truncate"
              style={{ color: metal.accent }}
            >
              {displayBank}
            </span>
            <span
              aria-hidden="true"
              className="w-4 h-[11px] rounded-[2px] border relative overflow-hidden shrink-0"
              style={{ background: metal.chip, borderColor: metal.chipLine }}
            >
              <span className="absolute inset-x-0 top-1/2 h-px" style={{ backgroundColor: metal.chipLine, opacity: 0.55 }} />
              <span className="absolute inset-y-0 left-[34%] w-px" style={{ backgroundColor: metal.chipLine, opacity: 0.55 }} />
            </span>
          </div>
          <p
            className="font-mono-data text-[6px] font-bold tracking-[0.08em] tabular-nums truncate"
            style={{ color: metal.text }}
          >
            {displayAccount}
          </p>
          <p
            className="text-[4.8px] uppercase tracking-[0.1em] truncate mt-0.5"
            style={{ color: metal.muted }}
          >
            Digital Gift Card
          </p>
        </div>

        {/* Mobile compact floating wax seal accent on bottom-right corner */}
        <div
          className="sm:hidden pointer-events-none absolute bottom-2 right-2 z-30 scale-[0.7]"
          style={{ transform: 'translateZ(30px) scale(0.7)' }}
        >
          <EmbossedWaxSeal
            initials={initials}
            variant={spec.waxVariant}
            size="sm"
            fontFamily={spec.displayFont}
          />
        </div>
      </div>
    </div>
  );
};
