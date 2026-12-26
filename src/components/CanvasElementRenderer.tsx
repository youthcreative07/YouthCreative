import React from 'react';
import type { BlockTransform, CanvasSectionId, CustomCanvasElement } from '../types';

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

export const SECTION_BLOCKS_META: Record<CanvasSectionId, Array<{ id: string; label: string }>> = {
  cover: [
    { id: 'eyebrow', label: 'Label Atas' },
    { id: 'portrait', label: 'Bingkai Foto / Pavilion' },
    { id: 'coupleName', label: 'Nama & Tanggal' },
    { id: 'guest', label: 'Sapaan Tamu' },
    { id: 'button', label: 'Tombol Buka Undangan' },
  ],
  hero: [
    { id: 'portrait', label: 'Foto / Ilustrasi Utama' },
    { id: 'eyebrow', label: 'Label Atas' },
    { id: 'coupleName', label: 'Nama Mempelai' },
    { id: 'date', label: 'Tanggal & Lokasi' },
    { id: 'scrollHint', label: 'Teks / Panah Gulir' },
  ],
  quote: [
    { id: 'eyebrow', label: 'Label Atas' },
    { id: 'text', label: 'Isi Kutipan / Doa' },
    { id: 'source', label: 'Sumber Kutipan' },
  ],
  couple: [
    { id: 'header', label: 'Judul Halaman' },
    { id: 'groom', label: 'Profil Mempelai Pria' },
    { id: 'bride', label: 'Profil Mempelai Wanita' },
  ],
  countdown: [
    { id: 'header', label: 'Judul Hitung Mundur' },
    { id: 'pavilion', label: 'Ilustrasi Pavilion' },
    { id: 'timer', label: 'Kotak Waktu Mundur' },
    { id: 'actions', label: 'Tombol Kalender' },
  ],
  events: [
    { id: 'header', label: 'Judul Rangkaian Acara' },
    { id: 'akad', label: 'Kartu Akad Nikah' },
    { id: 'resepsi', label: 'Kartu Resepsi' },
    { id: 'qr', label: 'Kartu QR Tamu' },
  ],
  gallery: [
    { id: 'header', label: 'Judul Galeri' },
    { id: 'story', label: 'Kisah Cinta' },
    { id: 'grid', label: 'Grid Foto Galeri' },
  ],
  gift: [
    { id: 'header', label: 'Judul Hadiah' },
    { id: 'banks', label: 'Kartu Rekening Bank' },
    { id: 'address', label: 'Alamat Kirim Kado' },
  ],
  rsvp: [
    { id: 'header', label: 'Judul RSVP' },
    { id: 'form', label: 'Formulir RSVP' },
    { id: 'wishes', label: 'Daftar Ucapan Tamu' },
  ],
  footer: [
    { id: 'monogram', label: 'Ikon & Nama Pasangan' },
    { id: 'note', label: 'Pesan Penutup' },
    { id: 'brand', label: 'Kredit Bawah' },
  ],
};

export function getBlockTransformStyle(t?: BlockTransform): React.CSSProperties {
  if (!t) return {};
  const x = t.x ?? 0;
  const y = t.y ?? 0;
  const scale = t.scale ?? 1;
  const style: React.CSSProperties = {};
  if (x !== 0 || y !== 0 || scale !== 1) {
    style.transform = `translate3d(${x}px, ${y}px, 0) scale(${scale})`;
    style.transformOrigin = 'center center';
  }
  if (t.align) {
    style.textAlign = t.align;
  }
  return style;
}

export function hasBlockTransform(t?: BlockTransform): boolean {
  if (!t) return false;
  return Boolean(
    (t.x ?? 0) !== 0 ||
      (t.y ?? 0) !== 0 ||
      (t.scale ?? 1) !== 1 ||
      t.align ||
      t.hidden
  );
}

export const CANVAS_SECTION_META: Array<{
  id: CanvasSectionId;
  label: string;
  shortLabel: string;
  description: string;
  canHide: boolean;
}> = [
  { id: 'cover', label: 'Sampul Awal', shortLabel: 'Sampul', description: 'Halaman pembuka sebelum tamu menekan tombol Buka Undangan.', canHide: false },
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

interface CanvasElementNodeProps {
  el: CustomCanvasElement;
  fallbackTextColor: string;
  fallbackAccentColor: string;
  interactive?: boolean;
  isSelected?: boolean;
  onPointerDown?: (e: React.PointerEvent<HTMLDivElement>) => void;
}

export const CanvasElementNode: React.FC<CanvasElementNodeProps> = ({
  el,
  fallbackTextColor,
  fallbackAccentColor,
  interactive = false,
  isSelected = false,
  onPointerDown,
}) => {
  if (el.hidden) return null;

  const opacity = el.opacity ?? 1;
  const rotation = el.rotation ?? 0;
  const zIndex = el.zIndex ?? 20;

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
    ? el.locked
      ? 'cursor-not-allowed'
      : 'cursor-move'
    : '';

  if (el.type === 'shape') {
    const w = el.width ?? 120;
    const h = el.height ?? (el.shapeKind === 'circle' ? 120 : 80);
    const isOutline = el.shapeKind === 'outline';
    return (
      <div
        onPointerDown={onPointerDown}
        style={{
          ...wrapperStyle,
          width: `${w}px`,
          height: `${h}px`,
          backgroundColor: isOutline ? 'transparent' : (el.bgColor ?? `${fallbackAccentColor}24`),
          borderColor: el.borderColor ?? fallbackAccentColor,
          borderWidth: `${el.borderWidth ?? (isOutline ? 2 : 1)}px`,
          borderStyle: 'solid',
          borderRadius: getShapeBorderRadius(el),
        }}
        className={`${selectionClass} ${cursorClass}`}
      />
    );
  }

  if (el.type === 'image') {
    const w = el.width ?? 110;
    const h = el.height ?? 110;
    return (
      <div
        onPointerDown={onPointerDown}
        style={{
          ...wrapperStyle,
          width: `${w}px`,
          height: `${h}px`,
          borderRadius: `${el.borderRadius ?? 8}px`,
          borderColor: el.borderWidth ? (el.borderColor ?? fallbackAccentColor) : undefined,
          borderWidth: el.borderWidth ? `${el.borderWidth}px` : undefined,
          borderStyle: el.borderWidth ? 'solid' : undefined,
          backgroundColor: el.bgColor || undefined,
        }}
        className={`overflow-hidden ${selectionClass} ${cursorClass}`}
      >
        <img
          src={el.content}
          alt=""
          referrerPolicy="no-referrer"
          draggable={false}
          className="w-full h-full object-contain pointer-events-none select-none"
        />
      </div>
    );
  }

  const isTextLike = el.type === 'text' || el.type === 'sticker' || el.type === 'divider';
  if (!isTextLike) return null;

  return (
    <div
      onPointerDown={onPointerDown}
      style={{
        ...wrapperStyle,
        maxWidth: el.width ? `${el.width}px` : '90%',
        fontSize: `${el.fontSize ?? 16}px`,
        color: el.color ?? (el.type === 'divider' ? fallbackAccentColor : fallbackTextColor),
        backgroundColor: el.bgColor || undefined,
        borderColor: el.borderWidth ? (el.borderColor ?? fallbackAccentColor) : undefined,
        borderWidth: el.borderWidth ? `${el.borderWidth}px` : undefined,
        borderStyle: el.borderWidth ? 'solid' : undefined,
        borderRadius: el.bgColor || el.borderWidth ? `${el.borderRadius ?? 8}px` : undefined,
        padding: el.bgColor || el.borderWidth ? '4px 10px' : '2px 6px',
        textAlign: el.align ?? 'center',
        fontFamily: el.fontFamily ?? 'Cormorant Garamond, serif',
        fontWeight: el.fontWeight ?? '500',
        fontStyle: el.italic ? 'italic' : 'normal',
        letterSpacing: typeof el.letterSpacing === 'number' ? `${el.letterSpacing}px` : undefined,
        lineHeight: typeof el.lineHeight === 'number' ? el.lineHeight : 1.25,
      }}
      className={`${el.type === 'text' ? 'whitespace-pre-wrap break-words' : 'whitespace-nowrap'} ${selectionClass} ${cursorClass} rounded-sm`}
    >
      {el.content}
    </div>
  );
};

interface CanvasElementsOverlayProps {
  elements?: CustomCanvasElement[];
  sectionId: CanvasSectionId;
  textColor: string;
  accentColor: string;
}

export const CanvasElementsOverlay: React.FC<CanvasElementsOverlayProps> = ({
  elements = [],
  sectionId,
  textColor,
  accentColor,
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
        />
      ))}
    </div>
  );
};
