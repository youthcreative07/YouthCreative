import React, { useEffect, useRef, useState } from 'react';
import type {
  BlockTransform,
  CanvasSectionId,
  CustomCanvasElement,
  ElementAnimationLayer,
  ElementAnimationPreset,
  PhotoMotionPreset,
  SectionScrollTransition,
} from '../types';
import { FeatureWidgetView, type FeatureWidgetCallbacks } from './FeatureWidgetView';

export interface ElementAnimationOption {
  id: ElementAnimationPreset;
  label: string;
  category: 'none' | 'masuk' | 'terus';
  defaultDuration: number;
  defaultInfinite: boolean;
}

export const ELEMENT_ANIMATION_OPTIONS: ElementAnimationOption[] = [
  { id: 'none', label: 'Tanpa Animasi', category: 'none', defaultDuration: 0.8, defaultInfinite: false },
  { id: 'fade-in', label: 'Muncul Halus', category: 'masuk', defaultDuration: 0.8, defaultInfinite: false },
  { id: 'slide-up', label: 'Geser Naik', category: 'masuk', defaultDuration: 0.85, defaultInfinite: false },
  { id: 'slide-down', label: 'Geser Turun', category: 'masuk', defaultDuration: 0.85, defaultInfinite: false },
  { id: 'slide-left', label: 'Geser Kiri', category: 'masuk', defaultDuration: 0.85, defaultInfinite: false },
  { id: 'slide-right', label: 'Geser Kanan', category: 'masuk', defaultDuration: 0.85, defaultInfinite: false },
  { id: 'zoom-in', label: 'Zoom Masuk', category: 'masuk', defaultDuration: 0.8, defaultInfinite: false },
  { id: 'zoom-out', label: 'Zoom Keluar', category: 'masuk', defaultDuration: 0.9, defaultInfinite: false },
  { id: 'bounce-in', label: 'Pantul Elastis', category: 'masuk', defaultDuration: 0.95, defaultInfinite: false },
  { id: 'rotate-in', label: 'Putar Masuk', category: 'masuk', defaultDuration: 0.85, defaultInfinite: false },
  { id: 'blur-reveal', label: 'Fokus Kabur', category: 'masuk', defaultDuration: 0.95, defaultInfinite: false },
  { id: 'float', label: 'Melayang', category: 'terus', defaultDuration: 3.0, defaultInfinite: true },
  { id: 'sway', label: 'Ayun Anggun', category: 'terus', defaultDuration: 3.6, defaultInfinite: true },
  { id: 'pulse-soft', label: 'Denyut Halus', category: 'terus', defaultDuration: 2.6, defaultInfinite: true },
  { id: 'glow-pulse', label: 'Berkilau Emas', category: 'terus', defaultDuration: 2.4, defaultInfinite: true },
  { id: 'spin-slow', label: 'Putar Pelan', category: 'terus', defaultDuration: 12.0, defaultInfinite: true },
  { id: 'ken-burns', label: 'Ken Burns (Foto)', category: 'terus', defaultDuration: 12.0, defaultInfinite: true },
];

export const SECTION_SCROLL_TRANSITION_OPTIONS: Array<{
  id: SectionScrollTransition;
  label: string;
  description: string;
}> = [
  { id: 'luxury', label: 'Mewah Editorial', description: 'Kombinasi sinematik khas YouthCreative' },
  { id: 'fade-up', label: 'Geser Naik Halus', description: 'Setiap blok muncul naik secara bertahap' },
  { id: 'zoom-soft', label: 'Zoom Lembut', description: 'Efek perbesaran halus saat di-scroll' },
  { id: 'blur-focus', label: 'Fokus Kabur (Blur)', description: 'Muncul dari efek blur ke fokus tajam' },
  { id: 'mask-slide', label: 'Tirai Masking', description: 'Efek tirai elegan saat memasuki layar' },
  { id: 'none', label: 'Tanpa Transisi', description: 'Langsung tampil tanpa animasi scroll' },
];

export const PHOTO_MOTION_OPTIONS: Array<{
  id: PhotoMotionPreset;
  label: string;
}> = [
  { id: 'none', label: 'Normal' },
  { id: 'ken-burns', label: 'Ken Burns' },
  { id: 'float', label: 'Melayang' },
  { id: 'glow-pulse', label: 'Kilau Emas' },
  { id: 'zoom-in', label: 'Zoom Masuk' },
];

export function getElementAnimationProps(opts?: {
  animation?: string;
  animationDuration?: number;
  animationDelay?: number;
  animationLoop?: 'auto' | 'once' | 'infinite';
  fallbackAnimation?: string;
  active?: boolean;
}): { className: string; style: React.CSSProperties; isEntrance: boolean } {
  const animId = (opts?.animation || opts?.fallbackAnimation || 'none') as ElementAnimationPreset;
  const meta = ELEMENT_ANIMATION_OPTIONS.find((o) => o.id === animId);
  if (!meta || animId === 'none') {
    return { className: '', style: {}, isEntrance: false };
  }

  const isEntrance = meta.category === 'masuk';
  const duration =
    typeof opts?.animationDuration === 'number' && opts.animationDuration > 0
      ? opts.animationDuration
      : meta.defaultDuration;
  const delay =
    typeof opts?.animationDelay === 'number' && opts.animationDelay > 0
      ? opts.animationDelay
      : 0;

  const isInfinite =
    opts?.animationLoop === 'infinite'
      ? true
      : opts?.animationLoop === 'once'
        ? false
        : meta.defaultInfinite;

  // If waiting for viewport trigger on an entrance animation, hide softly until visible
  if (opts?.active === false && isEntrance && !isInfinite) {
    return {
      className: '',
      style: { opacity: 0 },
      isEntrance,
    };
  }

  const style: React.CSSProperties = {
    animationDuration: `${duration}s`,
    animationDelay: `${delay}s`,
    animationIterationCount: isInfinite ? 'infinite' : '1',
    ...(isInfinite && isEntrance ? { animationDirection: 'alternate' } : {}),
  };

  return {
    className: `yc-el-anim-${animId}`,
    style,
    isEntrance,
  };
}

export function resolveAnimationLayers(opts?: {
  animations?: ElementAnimationLayer[];
  animation?: string;
  animationDuration?: number;
  animationDelay?: number;
  animationLoop?: 'auto' | 'once' | 'infinite';
  fallbackAnimation?: string;
}): ElementAnimationLayer[] {
  if (Array.isArray(opts?.animations)) {
    return opts.animations;
  }
  const animId = (opts?.animation || opts?.fallbackAnimation || 'none') as ElementAnimationPreset;
  if (!animId || animId === 'none') return [];
  const meta = ELEMENT_ANIMATION_OPTIONS.find((o) => o.id === animId);
  if (!meta) return [];
  const isInfinite =
    opts?.animationLoop === 'infinite'
      ? true
      : opts?.animationLoop === 'once'
        ? false
        : meta.defaultInfinite;
  return [
    {
      id: `legacy-${animId}`,
      preset: animId,
      label: meta.label,
      duration:
        typeof opts?.animationDuration === 'number' && opts.animationDuration > 0
          ? opts.animationDuration
          : meta.defaultDuration,
      delay:
        typeof opts?.animationDelay === 'number' && opts.animationDelay > 0
          ? opts.animationDelay
          : 0,
      iterationCount: isInfinite ? 'infinite' : 'once',
      direction: isInfinite && meta.category === 'masuk' ? 'alternate' : 'normal',
    },
  ];
}

export function getAnimationLayerStyleAndClass(
  layer: ElementAnimationLayer,
  active = true
): { className: string; style: React.CSSProperties; isEntrance: boolean } {
  const isCustom = layer.preset === 'custom';
  const meta = isCustom ? null : ELEMENT_ANIMATION_OPTIONS.find((o) => o.id === layer.preset);
  if (!isCustom && (!meta || layer.preset === 'none')) {
    return { className: '', style: {}, isEntrance: false };
  }
  const isEntrance = isCustom
    ? (layer.fromOpacity ?? 1) < (layer.toOpacity ?? 1)
    : meta?.category === 'masuk';
  const isInfinite = layer.iterationCount === 'infinite';

  if (!active && isEntrance && !isInfinite) {
    return { className: '', style: { opacity: 0 }, isEntrance };
  }

  const style: React.CSSProperties = {
    animationDuration: `${Math.max(0.05, layer.duration || 0.8)}s`,
    animationDelay: `${Math.max(0, layer.delay || 0)}s`,
    animationIterationCount:
      layer.iterationCount === 'infinite'
        ? 'infinite'
        : layer.iterationCount === 'once'
          ? '1'
          : String(Math.max(1, Number(layer.iterationCount) || 1)),
    ...(layer.direction ? { animationDirection: layer.direction } : {}),
    ...(layer.easing ? { animationTimingFunction: layer.easing } : {}),
  };

  if (isCustom) {
    const vars = style as Record<string, string>;
    vars['--yc-from-x'] = `${layer.fromX ?? 0}px`;
    vars['--yc-to-x'] = `${layer.toX ?? 0}px`;
    vars['--yc-from-y'] = `${layer.fromY ?? 0}px`;
    vars['--yc-to-y'] = `${layer.toY ?? 0}px`;
    vars['--yc-from-scale'] = String(layer.fromScale ?? 1);
    vars['--yc-to-scale'] = String(layer.toScale ?? 1);
    vars['--yc-from-rot'] = `${layer.fromRotate ?? 0}deg`;
    vars['--yc-to-rot'] = `${layer.toRotate ?? 0}deg`;
    vars['--yc-from-op'] = String(layer.fromOpacity ?? 1);
    vars['--yc-to-op'] = String(layer.toOpacity ?? 1);
    vars['--yc-from-blur'] = `${layer.fromBlur ?? 0}px`;
    vars['--yc-to-blur'] = `${layer.toBlur ?? 0}px`;
    return {
      className: 'yc-el-anim-custom',
      style,
      isEntrance,
    };
  }

  return {
    className: `yc-el-anim-${layer.preset}`,
    style,
    isEntrance,
  };
}

export function getAnimationLayersKey(layers: ElementAnimationLayer[]): string {
  if (layers.length === 0) return 'none';
  return layers
    .map((l) =>
      [
        l.id,
        l.preset,
        l.duration,
        l.delay,
        l.iterationCount,
        l.direction ?? '',
        l.easing ?? '',
        l.fromX ?? '',
        l.toX ?? '',
        l.fromY ?? '',
        l.toY ?? '',
        l.fromScale ?? '',
        l.toScale ?? '',
        l.fromRotate ?? '',
        l.toRotate ?? '',
        l.fromOpacity ?? '',
        l.toOpacity ?? '',
        l.fromBlur ?? '',
        l.toBlur ?? '',
      ].join(':')
    )
    .join('|');
}

export const AnimatedLayerStack: React.FC<{
  layers: ElementAnimationLayer[];
  active?: boolean;
  className?: string;
  children: React.ReactNode;
}> = ({ layers, active = true, className = '', children }) => {
  if (layers.length === 0) {
    return <>{children}</>;
  }
  return layers.reduceRight<React.ReactNode>((inner, layer, idx) => {
    const info = getAnimationLayerStyleAndClass(layer, active);
    if (!info.className && Object.keys(info.style).length === 0) return inner;
    return (
      <div
        key={`${layer.id}-${idx}`}
        className={`${info.className} ${idx === 0 ? className : ''}`.trim()}
        style={info.style}
      >
        {inner}
      </div>
    );
  }, children);
};

export const DEFAULT_BODY_SECTION_ORDER: CanvasSectionId[] = [
  'quote',
  'couple',
  'countdown',
  'events',
  'gallery',
  'gift',
  'rsvp',
  'footer',
];

export function resolveBodySectionOrder(customOrder?: CanvasSectionId[]): CanvasSectionId[] {
  if (!customOrder || customOrder.length === 0) return DEFAULT_BODY_SECTION_ORDER;
  const validSet = new Set(DEFAULT_BODY_SECTION_ORDER);
  const cleaned = customOrder.filter((id) => validSet.has(id));
  const missing = DEFAULT_BODY_SECTION_ORDER.filter((id) => !cleaned.includes(id));
  return [...cleaned, ...missing];
}

export interface SectionBlockMeta {
  id: string;
  label: string;
  kind: 'text' | 'image' | 'card' | 'button';
  textLabel?: string;
  subtextLabel?: string;
  extraTextLabel?: string;
  extraText2Label?: string;
  buttonTextLabel?: string;
  supportsImage?: boolean;
  supportsGalleryPhotos?: boolean;
  supportsSurface?: boolean;
  supportsText?: boolean;
  supportsToggleIcon?: boolean;
  iconToggleLabel?: string;
}

export const SECTION_BLOCKS_META: Record<CanvasSectionId, SectionBlockMeta[]> = {
  cover: [
    { id: 'eyebrow', label: 'Label Atas', kind: 'text', textLabel: 'Teks Label Atas', subtextLabel: 'Inisial / Sublabel (Opsional)', supportsText: true, supportsSurface: true },
    { id: 'portrait', label: 'Bingkai Foto / Pavilion', kind: 'image', supportsImage: true, supportsSurface: true },
    { id: 'coupleName', label: 'Nama & Tanggal', kind: 'text', textLabel: 'Judul Nama Mempelai', subtextLabel: 'Teks Tanggal / Subjudul', supportsText: true, supportsSurface: true },
    { id: 'guest', label: 'Sapaan Tamu', kind: 'text', textLabel: 'Kalimat Sapaan', subtextLabel: 'Nama Tamu Preview', supportsText: true, supportsSurface: true },
    { id: 'button', label: 'Tombol Buka Undangan', kind: 'button', textLabel: 'Teks Tombol', supportsText: true, supportsSurface: true, supportsToggleIcon: true, iconToggleLabel: 'Sembunyikan Ikon Amplop' },
  ],
  hero: [
    { id: 'portrait', label: 'Foto / Ilustrasi Utama', kind: 'image', supportsImage: true, supportsSurface: true },
    { id: 'eyebrow', label: 'Label Atas', kind: 'text', textLabel: 'Teks Label Atas', supportsText: true, supportsSurface: true },
    { id: 'coupleName', label: 'Nama Mempelai', kind: 'text', textLabel: 'Judul Nama Mempelai', supportsText: true, supportsSurface: true, supportsToggleIcon: true, iconToggleLabel: 'Sembunyikan Garis Hias' },
    { id: 'date', label: 'Tanggal & Lokasi', kind: 'text', textLabel: 'Teks Tanggal', subtextLabel: 'Teks Lokasi / Venue', supportsText: true, supportsSurface: true },
    { id: 'scrollHint', label: 'Teks / Panah Gulir', kind: 'text', textLabel: 'Teks Petunjuk Gulir', supportsText: true, supportsSurface: true, supportsToggleIcon: true, iconToggleLabel: 'Sembunyikan Ikon Panah' },
  ],
  quote: [
    { id: 'eyebrow', label: 'Label Atas', kind: 'text', textLabel: 'Teks Label / Motif', supportsText: true, supportsSurface: true, supportsToggleIcon: true, iconToggleLabel: 'Sembunyikan Ornamen Garis' },
    { id: 'text', label: 'Isi Kutipan / Doa', kind: 'text', textLabel: 'Isi Kutipan / Doa', supportsText: true, supportsSurface: true },
    { id: 'source', label: 'Sumber Kutipan', kind: 'text', textLabel: 'Sumber Kutipan', supportsText: true, supportsSurface: true },
  ],
  couple: [
    { id: 'header', label: 'Judul Halaman', kind: 'text', textLabel: 'Judul Salam / Header', subtextLabel: 'Label Atas (Eyebrow)', extraTextLabel: 'Paragraf Pembuka', supportsText: true, supportsSurface: true },
    { id: 'groom', label: 'Profil Mempelai Pria', kind: 'card', textLabel: 'Nama Mempelai Pria', subtextLabel: 'Keterangan Orang Tua', extraTextLabel: 'Label Gelar (cth: Mempelai Pria)', extraText2Label: 'Username Instagram', supportsImage: true, supportsSurface: true, supportsText: true, supportsToggleIcon: true, iconToggleLabel: 'Sembunyikan Ikon IG & Hiasan' },
    { id: 'bride', label: 'Profil Mempelai Wanita', kind: 'card', textLabel: 'Nama Mempelai Wanita', subtextLabel: 'Keterangan Orang Tua', extraTextLabel: 'Label Gelar (cth: Mempelai Wanita)', extraText2Label: 'Username Instagram', supportsImage: true, supportsSurface: true, supportsText: true, supportsToggleIcon: true, iconToggleLabel: 'Sembunyikan Ikon IG & Hiasan' },
  ],
  countdown: [
    { id: 'header', label: 'Judul Hitung Mundur', kind: 'text', textLabel: 'Judul Utama', subtextLabel: 'Label Atas (Eyebrow)', supportsText: true, supportsSurface: true },
    { id: 'pavilion', label: 'Ilustrasi Pavilion', kind: 'image', supportsImage: true, supportsSurface: true },
    { id: 'timer', label: 'Kotak Waktu Mundur', kind: 'card', textLabel: 'Label 4 Kotak (Pisah Koma)', subtextLabel: 'Pesan Saat Acara Usai', supportsSurface: true, supportsText: true },
    { id: 'actions', label: 'Tombol Kalender', kind: 'button', textLabel: 'Teks Google Calendar', subtextLabel: 'Teks Tombol Unduh .ics', supportsText: true, supportsSurface: true, supportsToggleIcon: true, iconToggleLabel: 'Sembunyikan Ikon Tombol' },
  ],
  events: [
    { id: 'header', label: 'Judul Rangkaian Acara', kind: 'text', textLabel: 'Judul Utama', subtextLabel: 'Label Atas (Eyebrow)', extraTextLabel: 'Deskripsi Singkat', supportsText: true, supportsSurface: true },
    { id: 'akad', label: 'Kartu Akad Nikah', kind: 'card', textLabel: 'Nama Acara (Akad)', subtextLabel: 'Nama Lokasi / Venue', extraTextLabel: 'Jam Acara (cth: 08:00 – 10:00 WIB)', extraText2Label: 'Alamat Lengkap Venue', buttonTextLabel: 'Teks Tombol Peta', supportsText: true, supportsSurface: true, supportsToggleIcon: true, iconToggleLabel: 'Sembunyikan Hiasan Kartu' },
    { id: 'resepsi', label: 'Kartu Resepsi', kind: 'card', textLabel: 'Nama Acara (Resepsi)', subtextLabel: 'Nama Lokasi / Venue', extraTextLabel: 'Jam Acara (cth: 11:00 – 14:00 WIB)', extraText2Label: 'Alamat Lengkap Venue', buttonTextLabel: 'Teks Tombol Peta', supportsText: true, supportsSurface: true, supportsToggleIcon: true, iconToggleLabel: 'Sembunyikan Hiasan Kartu' },
    { id: 'qr', label: 'Kartu QR Tamu', kind: 'card', textLabel: 'Judul Kartu QR', subtextLabel: 'Keterangan Check-in', buttonTextLabel: 'Teks Live Streaming', supportsText: true, supportsSurface: true, supportsToggleIcon: true, iconToggleLabel: 'Sembunyikan Hiasan Kartu' },
  ],
  gallery: [
    { id: 'header', label: 'Judul Galeri', kind: 'text', textLabel: 'Judul Utama', subtextLabel: 'Label Atas (Eyebrow)', extraTextLabel: 'Deskripsi Singkat', supportsText: true, supportsSurface: true },
    { id: 'story', label: 'Kisah Cinta', kind: 'card', textLabel: 'Judul Momen Pertama', subtextLabel: 'Cerita Singkat', extraTextLabel: 'Tahun / Label Momen', supportsText: true, supportsSurface: true },
    { id: 'grid', label: 'Grid Foto Galeri', kind: 'card', supportsGalleryPhotos: true, supportsSurface: true },
  ],
  gift: [
    { id: 'header', label: 'Judul Hadiah', kind: 'text', textLabel: 'Judul Utama', subtextLabel: 'Deskripsi Singkat', extraTextLabel: 'Label Atas (Eyebrow)', supportsText: true, supportsSurface: true },
    { id: 'banks', label: 'Kartu Rekening Bank', kind: 'card', textLabel: 'Label Tombol Salin', subtextLabel: 'Nama Bank (Override)', extraTextLabel: 'No. Rekening (Override)', extraText2Label: 'Nama Pemilik (Override)', supportsText: true, supportsSurface: true },
    { id: 'address', label: 'Alamat Kirim Kado', kind: 'card', textLabel: 'Judul Kado Fisik', subtextLabel: 'Alamat Pengiriman', extraTextLabel: 'Nama Penerima & No. HP', buttonTextLabel: 'Teks Tombol Salin Alamat', supportsText: true, supportsSurface: true, supportsToggleIcon: true, iconToggleLabel: 'Sembunyikan Ikon Kado' },
  ],
  rsvp: [
    { id: 'header', label: 'Judul RSVP', kind: 'text', textLabel: 'Judul Utama', subtextLabel: 'Label Atas (Eyebrow)', extraTextLabel: 'Subjudul / Catatan Tamu', supportsText: true, supportsSurface: true },
    { id: 'form', label: 'Formulir RSVP', kind: 'card', textLabel: 'Teks Tombol Kirim RSVP', subtextLabel: 'Label Kolom Nama', extraTextLabel: 'Label Kehadiran & Jumlah (pisah |)', extraText2Label: 'Label Kolom Ucapan', supportsText: true, supportsSurface: true },
    { id: 'wishes', label: 'Daftar Ucapan Tamu', kind: 'card', textLabel: 'Nama Pengirim (Preview)', subtextLabel: 'Isi Ucapan (Preview / Kosong)', supportsSurface: true, supportsText: true },
  ],
  footer: [
    { id: 'monogram', label: 'Ikon & Nama Pasangan', kind: 'text', textLabel: 'Nama Pasangan Penutup', subtextLabel: 'Ucapan Terima Kasih', supportsText: true, supportsSurface: true, supportsToggleIcon: true, iconToggleLabel: 'Sembunyikan Ikon Hati & Ornamen' },
    { id: 'note', label: 'Pesan Penutup', kind: 'text', textLabel: 'Isi Pesan Penutup', supportsText: true, supportsSurface: true },
    { id: 'brand', label: 'Kredit Bawah', kind: 'text', textLabel: 'Teks Kredit / Brand', subtextLabel: 'Label Motif Tema (Opsional)', supportsText: true, supportsSurface: true },
  ],
};

export function getBlockTransformStyle(t?: BlockTransform): React.CSSProperties {
  if (!t) return {};
  const x = t.x ?? 0;
  const y = t.y ?? 0;
  const scale = t.scale ?? 1;
  const rotation = t.rotation ?? 0;
  const style: React.CSSProperties = {};
  if (x !== 0 || y !== 0 || scale !== 1 || rotation !== 0) {
    style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale}) rotate(${rotation}deg)`;
    style.transformOrigin = 'center center';
  }
  if (typeof t.opacity === 'number') {
    style.opacity = t.opacity;
  }
  if (t.align) {
    style.textAlign = t.align;
  }
  if (t.color) {
    style.color = t.color;
  }
  if (t.fontFamily) {
    style.fontFamily = t.fontFamily;
  }
  if (typeof t.fontSize === 'number') {
    style.fontSize = `${t.fontSize}px`;
  }
  if (t.fontWeight) {
    style.fontWeight = t.fontWeight;
  }
  if (t.italic) {
    style.fontStyle = 'italic';
  }
  if (typeof t.letterSpacing === 'number') {
    style.letterSpacing = `${t.letterSpacing}px`;
  }
  return style;
}

export function getBlockTypographyStyle(t?: BlockTransform): React.CSSProperties {
  if (!t) return {};
  const s: React.CSSProperties = {};
  if (t.color) s.color = t.color;
  if (t.fontFamily) s.fontFamily = t.fontFamily;
  if (typeof t.fontSize === 'number') s.fontSize = `${t.fontSize}px`;
  if (t.fontWeight) s.fontWeight = t.fontWeight;
  if (t.italic) s.fontStyle = 'italic';
  if (typeof t.letterSpacing === 'number') s.letterSpacing = `${t.letterSpacing}px`;
  if (typeof t.lineHeight === 'number') s.lineHeight = t.lineHeight;
  if (typeof t.padding === 'number') s.padding = `${t.padding}px`;
  if (t.boxShadow) s.boxShadow = t.boxShadow;
  return s;
}

export function hasBlockTransform(t?: BlockTransform): boolean {
  if (!t) return false;
  return Boolean(
    (t.x ?? 0) !== 0 ||
      (t.y ?? 0) !== 0 ||
      (t.scale ?? 1) !== 1 ||
      (t.rotation ?? 0) !== 0 ||
      (typeof t.opacity === 'number' && t.opacity !== 1) ||
      t.align ||
      t.hidden ||
      t.text !== undefined ||
      t.subtext !== undefined ||
      t.extraText !== undefined ||
      t.extraText2 !== undefined ||
      t.buttonText !== undefined ||
      t.imageUrl !== undefined ||
      t.images !== undefined ||
      t.hideIcon ||
      t.color ||
      t.bgColor ||
      t.borderColor ||
      typeof t.borderWidth === 'number' ||
      typeof t.borderRadius === 'number' ||
      typeof t.padding === 'number' ||
      typeof t.lineHeight === 'number' ||
      t.boxShadow ||
      t.fontFamily ||
      typeof t.fontSize === 'number' ||
      t.fontWeight ||
      t.italic ||
      typeof t.letterSpacing === 'number' ||
      (t.animation && t.animation !== 'none') ||
      typeof t.animationDuration === 'number' ||
      typeof t.animationDelay === 'number' ||
      t.animationLoop ||
      (Array.isArray(t.animations) && t.animations.length > 0)
  );
}

export const CANVAS_SECTION_META: Array<{
  id: CanvasSectionId;
  label: string;
  shortLabel: string;
  description: string;
  canHide: boolean;
}> = [
  { id: 'cover', label: 'Sampul Awal', shortLabel: 'Sampul', description: 'Halaman pembuka sebelum tamu menekan tombol Buka Undangan.', canHide: true },
  { id: 'hero', label: 'Hero Utama', shortLabel: 'Hero', description: 'Banner pembuka utama setelah sampul terbuka.', canHide: true },
  { id: 'quote', label: 'Kutipan / Ayat', shortLabel: 'Kutipan', description: 'Bagian doa, ayat, atau kutipan pembuka.', canHide: true },
  { id: 'couple', label: 'Profil Mempelai', shortLabel: 'Mempelai', description: 'Foto dan profil kedua mempelai beserta nama orang tua.', canHide: true },
  { id: 'countdown', label: 'Hitung Mundur', shortLabel: 'Countdown', description: 'Penghitung waktu mundur & tombol simpan kalender.', canHide: true },
  { id: 'events', label: 'Detail Acara', shortLabel: 'Acara', description: 'Jadwal akad/resepsi, lokasi peta, dan kartu QR tamu.', canHide: true },
  { id: 'gallery', label: 'Kisah & Galeri', shortLabel: 'Galeri', description: 'Cerita cinta (love story) dan grid foto prewedding.', canHide: true },
  { id: 'gift', label: 'Amplop & Hadiah', shortLabel: 'Hadiah', description: 'Rekening transfer dan alamat pengiriman kado fisik.', canHide: true },
  { id: 'rsvp', label: 'RSVP & Ucapan', shortLabel: 'RSVP', description: 'Formulir konfirmasi kehadiran dan daftar doa tamu.', canHide: true },
  { id: 'footer', label: 'Penutup', shortLabel: 'Penutup', description: 'Ucapan terima kasih dan penutup undangan.', canHide: true },
];

export function getShapeBorderRadius(el: CustomCanvasElement): string {
  if (typeof el.borderRadius === 'number') return `${el.borderRadius}px`;
  switch (el.shapeKind) {
    case 'circle':
      return '9999px';
    case 'arch':
      return '9999px 9999px 8px 8px';
    case 'rounded':
      return '16px';
    default:
      return '0px';
  }
}

export type CanvasHandleType = 'nw' | 'ne' | 'sw' | 'se' | 'rotate';

interface CanvasElementNodeProps extends FeatureWidgetCallbacks {
  el: CustomCanvasElement;
  fallbackTextColor: string;
  fallbackAccentColor: string;
  interactive?: boolean;
  isSelected?: boolean;
  isInlineEditing?: boolean;
  showHandles?: boolean;
  triggerOnView?: boolean;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
  onDoubleClick?: (e: React.MouseEvent<HTMLDivElement>) => void;
  onInlineCommit?: (nextText: string) => void;
  onInlineCancel?: () => void;
  onHandlePointerDown?: (handle: CanvasHandleType, e: React.PointerEvent<HTMLDivElement>) => void;
}

export const CornerAndRotateHandles: React.FC<{
  onHandlePointerDown?: (handle: CanvasHandleType, e: React.PointerEvent<HTMLDivElement>) => void;
  disabled?: boolean;
}> = ({ onHandlePointerDown, disabled }) => {
  if (disabled || !onHandlePointerDown) return null;
  const corners: Array<{ id: Exclude<CanvasHandleType, 'rotate'>; pos: string; cursor: string }> = [
    { id: 'nw', pos: '-top-1.5 -left-1.5', cursor: 'nwse-resize' },
    { id: 'ne', pos: '-top-1.5 -right-1.5', cursor: 'nesw-resize' },
    { id: 'sw', pos: '-bottom-1.5 -left-1.5', cursor: 'nesw-resize' },
    { id: 'se', pos: '-bottom-1.5 -right-1.5', cursor: 'nwse-resize' },
  ];
  return (
    <>
      {corners.map((c) => (
        <div
          key={c.id}
          data-canvas-handle={c.id}
          onPointerDown={(e) => {
            e.stopPropagation();
            onHandlePointerDown(c.id, e);
          }}
          style={{ cursor: c.cursor }}
          className={`absolute ${c.pos} z-50 w-3 h-3 rounded-full bg-white border-2 border-[#00c4cc] shadow-md hover:scale-125 transition-transform`}
          title="Tarik untuk mengubah ukuran"
        />
      ))}
      <div
        data-canvas-handle="rotate"
        onPointerDown={(e) => {
          e.stopPropagation();
          onHandlePointerDown('rotate', e);
        }}
        className="absolute -bottom-6 left-1/2 -translate-x-1/2 z-50 w-5 h-5 rounded-full bg-white border-2 border-[#00c4cc] text-[#0e1318] shadow-md flex items-center justify-center cursor-grab active:cursor-grabbing hover:scale-110 transition-transform"
        title="Tarik untuk memutar elemen"
      >
        <svg viewBox="0 0 24 24" className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M21 12a9 9 0 1 1-3-6.7L21 8" />
          <path d="M21 3v5h-5" />
        </svg>
      </div>
    </>
  );
};

export const CanvasElementNode: React.FC<CanvasElementNodeProps> = ({
  el,
  fallbackTextColor,
  fallbackAccentColor,
  interactive = false,
  isSelected = false,
  isInlineEditing = false,
  showHandles = true,
  triggerOnView = false,
  onPointerDown,
  onDoubleClick,
  onInlineCommit,
  onInlineCancel,
  onHandlePointerDown,
  invitation,
  theme,
  guestName,
  isPlaying,
  isAutoScrolling,
  onToggleMusic,
  onToggleAutoScroll,
  onQuickShare,
  onScrollToSection,
}) => {
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const inlineInputRef = useRef<HTMLTextAreaElement | null>(null);
  const [inView, setInView] = useState(!triggerOnView);
  const [draftText, setDraftText] = useState(el.content ?? '');

  useEffect(() => {
    setDraftText(el.content ?? '');
  }, [el.content, isInlineEditing]);

  useEffect(() => {
    if (isInlineEditing && inlineInputRef.current) {
      inlineInputRef.current.focus();
      inlineInputRef.current.select();
    }
  }, [isInlineEditing]);

  useEffect(() => {
    if (!triggerOnView || interactive) {
      setInView(true);
      return;
    }
    const node = nodeRef.current;
    if (!node) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
        }
      },
      { threshold: 0.08 }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [triggerOnView, interactive]);

  if (el.hidden) return null;

  const opacity = el.opacity ?? 1;
  const rotation = el.rotation ?? 0;
  const zIndex = el.zIndex ?? 20;

  const animLayers = resolveAnimationLayers({
    animations: el.animations,
    animation: el.animation,
    animationDuration: el.animationDuration,
    animationDelay: el.animationDelay,
    animationLoop: el.animationLoop,
  });

  const wrapperStyle: React.CSSProperties = {
    position: 'absolute',
    top: `${el.y}%`,
    left: `${el.x}%`,
    transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
    opacity,
    zIndex: isSelected ? Math.max(zIndex, 40) : zIndex,
  };

  const selectionClass = interactive
    ? isSelected
      ? 'ring-2 ring-[#00c4cc] shadow-[0_0_0_3px_rgba(0,196,204,0.18)]'
      : 'hover:ring-1 hover:ring-[#00c4cc]/70'
    : 'pointer-events-none';

  const cursorClass = interactive
    ? isInlineEditing
      ? 'cursor-text'
      : el.locked
        ? 'cursor-not-allowed'
        : 'cursor-move'
    : '';

  if (el.type === 'shape') {
    const w = el.width ?? 120;
    const h = el.height ?? (el.shapeKind === 'circle' ? 120 : 80);
    const isOutline = el.shapeKind === 'outline';
    return (
      <div
        ref={nodeRef}
        onPointerDown={onPointerDown}
        onDoubleClick={onDoubleClick}
        style={{
          ...wrapperStyle,
          width: `${w}px`,
          height: `${h}px`,
        }}
        className={`${selectionClass} ${cursorClass}`}
      >
        <AnimatedLayerStack layers={animLayers} active={inView} className="w-full h-full">
          <div
            className="w-full h-full"
            style={{
              backgroundColor: isOutline ? 'transparent' : (el.bgColor ?? `${fallbackAccentColor}24`),
              borderColor: el.borderColor ?? fallbackAccentColor,
              borderWidth: `${el.borderWidth ?? (isOutline ? 2 : 1)}px`,
              borderStyle: (el.borderWidth ?? (isOutline ? 2 : 1)) > 0 ? 'solid' : 'none',
              borderRadius: getShapeBorderRadius(el),
              boxShadow: el.boxShadow || undefined,
            }}
          />
        </AnimatedLayerStack>
        {interactive && isSelected && showHandles && (
          <CornerAndRotateHandles onHandlePointerDown={onHandlePointerDown} disabled={el.locked} />
        )}
      </div>
    );
  }

  if (el.type === 'image') {
    const w = el.width ?? 110;
    const h = el.height ?? 110;
    return (
      <div
        ref={nodeRef}
        onPointerDown={onPointerDown}
        onDoubleClick={onDoubleClick}
        style={{
          ...wrapperStyle,
          width: `${w}px`,
          height: `${h}px`,
          borderRadius: `${el.borderRadius ?? 8}px`,
        }}
        className={`${selectionClass} ${cursorClass}`}
      >
        <AnimatedLayerStack layers={animLayers} active={inView} className="w-full h-full">
          <div
            className="w-full h-full overflow-hidden"
            style={{
              borderRadius: `${el.borderRadius ?? 8}px`,
              borderColor: el.borderWidth ? (el.borderColor ?? fallbackAccentColor) : undefined,
              borderWidth: el.borderWidth ? `${el.borderWidth}px` : undefined,
              borderStyle: el.borderWidth ? 'solid' : undefined,
              backgroundColor: el.bgColor || undefined,
              padding: typeof el.padding === 'number' ? `${el.padding}px` : undefined,
              boxShadow: el.boxShadow || undefined,
            }}
          >
            {el.content?.trim() ? (
              <img
                src={el.content.trim()}
                alt=""
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-contain pointer-events-none select-none"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-[10px] opacity-60">
                Gambar
              </div>
            )}
          </div>
        </AnimatedLayerStack>
        {interactive && isSelected && showHandles && (
          <CornerAndRotateHandles onHandlePointerDown={onHandlePointerDown} disabled={el.locked} />
        )}
      </div>
    );
  }

  if (el.type === 'feature') {
    const w = el.width ?? 220;
    return (
      <div
        ref={nodeRef}
        onPointerDown={onPointerDown}
        onDoubleClick={onDoubleClick}
        style={{
          ...wrapperStyle,
          width: `${w}px`,
          maxWidth: '92%',
        }}
        className={`${selectionClass} ${cursorClass} rounded-xl`}
      >
        <AnimatedLayerStack layers={animLayers} active={inView}>
          <FeatureWidgetView
            el={el}
            fallbackTextColor={fallbackTextColor}
            fallbackAccentColor={fallbackAccentColor}
            interactiveCanvas={interactive}
            invitation={invitation}
            theme={theme}
            guestName={guestName}
            isPlaying={isPlaying}
            isAutoScrolling={isAutoScrolling}
            onToggleMusic={onToggleMusic}
            onToggleAutoScroll={onToggleAutoScroll}
            onQuickShare={onQuickShare}
            onScrollToSection={onScrollToSection}
          />
        </AnimatedLayerStack>
        {interactive && isSelected && showHandles && (
          <CornerAndRotateHandles onHandlePointerDown={onHandlePointerDown} disabled={el.locked} />
        )}
      </div>
    );
  }

  const isTextLike = el.type === 'text' || el.type === 'sticker' || el.type === 'divider';
  if (!isTextLike) return null;

  const textStyle: React.CSSProperties = {
    fontSize: `${el.fontSize ?? 16}px`,
    color: el.color ?? (el.type === 'divider' ? fallbackAccentColor : fallbackTextColor),
    backgroundColor: el.bgColor || undefined,
    borderColor: el.borderWidth ? (el.borderColor ?? fallbackAccentColor) : undefined,
    borderWidth: el.borderWidth ? `${el.borderWidth}px` : undefined,
    borderStyle: el.borderWidth ? 'solid' : undefined,
    borderRadius: el.bgColor || el.borderWidth ? `${el.borderRadius ?? 8}px` : undefined,
    padding:
      typeof el.padding === 'number'
        ? `${el.padding}px`
        : el.bgColor || el.borderWidth
          ? '4px 10px'
          : '2px 6px',
    boxShadow: el.boxShadow || undefined,
    textAlign: el.align ?? 'center',
    fontFamily: el.fontFamily ?? 'Cormorant Garamond, serif',
    fontWeight: el.fontWeight ?? '500',
    fontStyle: el.italic ? 'italic' : 'normal',
    letterSpacing: typeof el.letterSpacing === 'number' ? `${el.letterSpacing}px` : undefined,
    lineHeight: typeof el.lineHeight === 'number' ? el.lineHeight : 1.25,
  };

  return (
    <div
      ref={nodeRef}
      onPointerDown={
        isInlineEditing
          ? (e) => e.stopPropagation()
          : onPointerDown
      }
      onDoubleClick={onDoubleClick}
      style={{
        ...wrapperStyle,
        maxWidth: el.width ? `${el.width}px` : '90%',
      }}
      className={`${selectionClass} ${cursorClass} rounded-sm`}
    >
      {isInlineEditing ? (
        <div
          className="relative min-w-[140px] rounded-md bg-black/55 backdrop-blur-xs ring-2 ring-[#00c4cc] p-1"
          onPointerDown={(e) => e.stopPropagation()}
        >
          <textarea
            ref={inlineInputRef}
            rows={Math.min(5, Math.max(1, draftText.split('\n').length))}
            value={draftText}
            onChange={(e) => setDraftText(e.target.value)}
            onBlur={() => onInlineCommit?.(draftText)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.preventDefault();
                onInlineCancel?.();
              } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey || el.type !== 'text')) {
                e.preventDefault();
                onInlineCommit?.(draftText);
              }
            }}
            style={{
              ...textStyle,
              backgroundColor: el.bgColor || 'rgba(14, 19, 24, 0.72)',
              color: el.color || '#ffffff',
              width: '100%',
              minWidth: '140px',
              outline: 'none',
              resize: 'none',
            }}
            className="rounded-sm"
          />
          <div className="flex items-center justify-between gap-1 pt-1 text-[9px] text-[#9ff3f7]">
            <span>{el.type === 'text' ? 'Ctrl+Enter simpan · Esc batal' : 'Enter simpan'}</span>
            <button
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onInlineCommit?.(draftText);
              }}
              className="px-1.5 py-0.5 rounded bg-[#00c4cc] text-[#0e1318] font-bold cursor-pointer"
            >
              OK
            </button>
          </div>
        </div>
      ) : (
        <AnimatedLayerStack layers={animLayers} active={inView}>
          <div
            style={textStyle}
            className={`${el.type === 'text' ? 'whitespace-pre-wrap break-words' : 'whitespace-nowrap'} rounded-sm`}
          >
            {el.content}
          </div>
        </AnimatedLayerStack>
      )}
      {interactive && isSelected && !isInlineEditing && showHandles && (
        <CornerAndRotateHandles onHandlePointerDown={onHandlePointerDown} disabled={el.locked} />
      )}
    </div>
  );
};

interface CanvasElementsOverlayProps extends FeatureWidgetCallbacks {
  elements?: CustomCanvasElement[];
  sectionId: CanvasSectionId | string;
  textColor: string;
  accentColor: string;
  interactive?: boolean;
  selectedElementId?: string;
  onSelectElement?: (el: CustomCanvasElement) => void;
}

export const CanvasElementsOverlay: React.FC<CanvasElementsOverlayProps> = ({
  elements = [],
  sectionId,
  textColor,
  accentColor,
  interactive = false,
  selectedElementId = '',
  onSelectElement,
  invitation,
  theme,
  guestName,
  isPlaying,
  isAutoScrolling,
  onToggleMusic,
  onToggleAutoScroll,
  onQuickShare,
  onScrollToSection,
}) => {
  const items = elements.filter((el) => el.sectionId === sectionId && !el.hidden);
  if (items.length === 0) return null;

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-20">
      {items.map((el) => (
        <CanvasElementNode
          key={el.id}
          el={el}
          fallbackTextColor={textColor}
          fallbackAccentColor={accentColor}
          interactive={interactive}
          showHandles={false}
          isSelected={interactive && el.id === selectedElementId}
          onPointerDown={
            interactive && onSelectElement
              ? (e) => {
                  e.stopPropagation();
                  onSelectElement(el);
                }
              : undefined
          }
          triggerOnView={sectionId !== 'cover'}
          invitation={invitation}
          theme={theme}
          guestName={guestName}
          isPlaying={isPlaying}
          isAutoScrolling={isAutoScrolling}
          onToggleMusic={onToggleMusic}
          onToggleAutoScroll={onToggleAutoScroll}
          onQuickShare={onQuickShare}
          onScrollToSection={onScrollToSection}
        />
      ))}
    </div>
  );
};

interface BlockAnimInnerProps {
  block?: BlockTransform;
  fallbackAnimation?: string;
  triggerOnView?: boolean;
  active?: boolean;
  rootRef?: React.RefObject<HTMLDivElement | null>;
  className?: string;
  children: React.ReactNode;
}

export const BlockAnimInner: React.FC<BlockAnimInnerProps> = ({
  block,
  fallbackAnimation,
  triggerOnView = false,
  active = true,
  rootRef,
  className = '',
  children,
}) => {
  const resolvedAnim = block?.animation || fallbackAnimation;
  const hasAnim = Boolean(resolvedAnim && resolvedAnim !== 'none');
  const nodeRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(!triggerOnView);

  useEffect(() => {
    if (!hasAnim || !triggerOnView) {
      setInView(true);
      return;
    }
    if (!active) {
      setInView(false);
      return;
    }
    const node = nodeRef.current;
    if (!node) return;
    const obs = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          setInView(true);
        }
      },
      { root: rootRef?.current ?? null, threshold: 0.08 }
    );
    obs.observe(node);
    return () => obs.disconnect();
  }, [hasAnim, triggerOnView, active, rootRef]);

  if (!hasAnim) {
    return <>{children}</>;
  }

  const animLayers = resolveAnimationLayers({
    animations: block?.animations,
    animation: block?.animation,
    animationDuration: block?.animationDuration,
    animationDelay: block?.animationDelay,
    animationLoop: block?.animationLoop,
    fallbackAnimation,
  });

  if (animLayers.length === 0) {
    return <>{children}</>;
  }

  return (
    <div ref={nodeRef} className={className || undefined}>
      <AnimatedLayerStack layers={animLayers} active={active && inView}>
        {children}
      </AnimatedLayerStack>
    </div>
  );
};

