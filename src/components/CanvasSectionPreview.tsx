import React from 'react';
import { CalendarPlus, Check, Copy, Gift, Heart, MailOpen, MapPin, QrCode, Send } from 'lucide-react';
import { formatIndonesianDate, formatShortDate } from '../lib/storage';
import { getDefaultThemeStationery } from '../lib/themeStationery';
import type { CanvasSectionId, Invitation, ThemeTemplate } from '../types';
import { getBlockTransformStyle, SECTION_BLOCKS_META } from './CanvasElementRenderer';

interface CanvasSectionPreviewProps {
  sectionId: CanvasSectionId;
  theme: ThemeTemplate;
  invitation: Invitation | null;
  interactive?: boolean;
  selectedBlockId?: string;
  onBlockPointerDown?: (blockId: string, e: React.PointerEvent<HTMLDivElement>) => void;
}

export const CanvasSectionPreview: React.FC<CanvasSectionPreviewProps> = ({
  sectionId,
  theme,
  invitation,
  interactive = false,
  selectedBlockId = '',
  onBlockPointerDown,
}) => {
  const p = theme.palette;
  const custom = theme.customDesign ?? {};
  const defaultSt = getDefaultThemeStationery(theme);
  const sec = custom.sections?.[sectionId] ?? {};
  const blocks = sec.blocks ?? {};
  const blockLabels = new Map(SECTION_BLOCKS_META[sectionId].map((b) => [b.id, b.label]));

  const isBlank = Boolean(custom.blankBackdrop);
  const backdropSrc =
    sec.bgImageUrl?.trim() || custom.backdropImageUrl?.trim() || (isBlank ? '' : defaultSt.backdropImg);
  const pavilionSrc =
    custom.pavilionImageUrl !== undefined
      ? custom.pavilionImageUrl.trim() || undefined
      : isBlank
        ? undefined
        : defaultSt.pavilionImg;
  const coverEyebrow = sec.eyebrow?.trim() || custom.coverEyebrow?.trim() || defaultSt.coverEyebrow;
  const frameStyle = custom.portraitFrameStyle || defaultSt.portraitFrameStyle;
  const btnRounded = custom.coverButtonRounded || defaultSt.coverButtonRounded;
  const ivoryRsvp =
    typeof custom.rsvpIvoryCard === 'boolean'
      ? custom.rsvpIvoryCard
      : Boolean(defaultSt.rsvpIvoryCard);

  const bg = sec.bgColor ?? p.bg;
  const text = sec.textColor ?? p.text;
  const muted = sec.mutedColor ?? p.muted;
  const accent = sec.accentColor ?? p.accent;
  const cardBg = sec.cardBg ?? p.surface;
  const cardBorder = sec.cardBorderColor ?? p.border;

  const groomNick = invitation?.groom.nickname ?? 'Dimas';
  const brideNick = invitation?.bride.nickname ?? 'Nadia';
  const groomFull = invitation?.groom.fullName ?? 'Dimas Pratama Putra';
  const brideFull = invitation?.bride.fullName ?? 'Nadia Lestari Putri';
  const heroPhoto = invitation?.heroPhoto ?? '';
  const dateShort = invitation ? formatShortDate(invitation.akad.date) : '12 Jun 2027';
  const dateFull = invitation ? formatIndonesianDate(invitation.akad.date) : 'Sabtu, 12 Juni 2027';
  const coupleInitials = `${(groomNick[0] ?? 'D').toUpperCase()} & ${(brideNick[0] ?? 'N').toUpperCase()}`;

  const wrapBlock = (blockId: string, children: React.ReactNode, className = '') => {
    const t = blocks[blockId];
    const isSelected = interactive && selectedBlockId === blockId;
    if (t?.hidden && !isSelected) return null;

    const transformStyle = getBlockTransformStyle(t);
    const label = blockLabels.get(blockId) ?? blockId;

    return (
      <div
        onPointerDown={
          interactive && onBlockPointerDown
            ? (e) => {
                e.stopPropagation();
                onBlockPointerDown(blockId, e);
              }
            : undefined
        }
        style={{
          ...transformStyle,
          position: 'relative',
          zIndex: isSelected ? 35 : undefined,
        }}
        className={`${className} ${
          interactive
            ? `pointer-events-auto cursor-move touch-none rounded-md transition-shadow ${
                isSelected
                  ? 'ring-2 ring-[#00c4cc] shadow-[0_0_0_4px_rgba(0,196,204,0.18)]'
                  : 'hover:ring-1 hover:ring-dashed hover:ring-[#00c4cc]/80'
              }`
            : ''
        } ${t?.hidden ? 'opacity-30 grayscale' : ''}`}
      >
        {isSelected && (
          <span
            className="pointer-events-none absolute -top-5 left-1/2 -translate-x-1/2 px-1.5 py-0.5 rounded bg-[#00c4cc] text-[#0e1318] text-[9px] font-bold whitespace-nowrap shadow-sm z-40"
          >
            {label}
            {t?.hidden ? ' (tersembunyi)' : ''}
          </span>
        )}
        {children}
      </div>
    );
  };

  const renderSectionBg = (defaultOpacity: number) => (
    <>
      {backdropSrc && (
        <img
          src={backdropSrc}
          alt=""
          aria-hidden="true"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
          style={{ opacity: sec.bgOpacity ?? (custom.backdropOpacity ?? defaultOpacity) }}
        />
      )}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background: p.isDark
            ? 'radial-gradient(ellipse at 50% 48%, rgba(15,29,51,0.40) 0%, rgba(15,29,51,0.14) 65%, transparent 100%)'
            : 'radial-gradient(ellipse at 50% 50%, rgba(255,253,248,0.58) 0%, rgba(255,253,248,0.18) 65%, transparent 100%)',
        }}
      />
    </>
  );

  const renderFramePhoto = (sizeClass: string) => {
    if (frameStyle === 'pavilion' && pavilionSrc) {
      return (
        <div className="w-48 mx-auto">
          <img
            src={pavilionSrc}
            alt=""
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-auto object-contain mix-blend-multiply pointer-events-none"
          />
        </div>
      );
    }
    if (frameStyle === 'oval-gold') {
      return (
        <div
          className={`${sizeClass} rounded-full p-[3px] shadow-md mx-auto`}
          style={{ background: `linear-gradient(145deg, ${accent} 0%, #E7D2A2 50%, ${accent} 100%)` }}
        >
          <div className="w-full h-full rounded-full overflow-hidden border-2 border-[#FFFDF8]">
            {heroPhoto && (
              <img src={heroPhoto} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-full object-cover pointer-events-none" />
            )}
          </div>
        </div>
      );
    }
    if (frameStyle === 'arch-starlight') {
      return (
        <div
          className={`${sizeClass} rounded-t-full p-[2px] mx-auto shadow-[0_0_24px_rgba(212,175,106,0.28)]`}
          style={{ background: 'linear-gradient(180deg, #F3DFA8 0%, #C7A463 60%, #7F6331 100%)' }}
        >
          <div className="w-full h-full rounded-t-full overflow-hidden bg-[#0F1D33]">
            {heroPhoto && (
              <img src={heroPhoto} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-full object-cover pointer-events-none" />
            )}
          </div>
        </div>
      );
    }
    return (
      <div
        className={`${sizeClass} rounded-t-full p-[2px] mx-auto shadow-sm`}
        style={{ border: `1.5px solid ${cardBorder}`, backgroundColor: cardBg }}
      >
        <div className="w-full h-full rounded-t-full overflow-hidden">
          {heroPhoto && (
            <img src={heroPhoto} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-full object-cover pointer-events-none" />
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      className={`relative w-full h-full overflow-hidden flex flex-col justify-center text-center select-none ${
        interactive ? 'pointer-events-auto' : 'pointer-events-none'
      }`}
      style={{ backgroundColor: bg, color: text }}
    >
      {/* Hidden badge if section toggled off */}
      {sec.hidden && (
        <div className="pointer-events-none absolute top-3 inset-x-4 z-50 rounded-lg bg-amber-500/90 text-[#181715] px-2.5 py-1 text-[10px] font-bold">
          Halaman ini sedang disembunyikan di undangan
        </div>
      )}

      {/* 1. COVER */}
      {sectionId === 'cover' && (
        <>
          {renderSectionBg(1)}
          <div className="relative z-10 w-full h-full px-7 py-10 flex flex-col items-center justify-between">
            {wrapBlock(
              'eyebrow',
              <div className="space-y-1 pt-1 px-2">
                <p className="text-[10px] font-mono-data uppercase tracking-[0.26em] font-medium" style={{ color: accent }}>
                  {coverEyebrow}
                </p>
                {defaultSt.variant === 'floral' && (
                  <p className="font-display italic text-3xl font-medium" style={{ color: text }}>
                    {coupleInitials}
                  </p>
                )}
              </div>
            )}

            <div className="space-y-4 my-auto flex flex-col items-center">
              {wrapBlock('portrait', renderFramePhoto('w-36 h-44'), 'p-1')}
              {wrapBlock(
                'coupleName',
                <div className="space-y-1 px-2 py-1">
                  <h3 className="font-display text-3xl font-semibold leading-tight">
                    {groomNick}{' '}
                    <span className="italic font-normal" style={{ color: accent }}>
                      &amp;
                    </span>{' '}
                    {brideNick}
                  </h3>
                  <p className="text-[11px] font-mono-data tracking-[0.18em]" style={{ color: muted }}>
                    {dateShort}
                  </p>
                </div>
              )}
            </div>

            <div className="w-full space-y-3 flex flex-col items-center">
              {wrapBlock(
                'guest',
                <div className="w-full border-t pt-2.5 px-2" style={{ borderColor: `${accent}55` }}>
                  <p className="text-[10px]" style={{ color: muted }}>
                    {custom.coverGreetingLabel?.trim() || 'Kepada Yth.'}
                  </p>
                  <p className="font-display text-lg font-medium">Budi Santoso</p>
                </div>,
                'w-full'
              )}
              {wrapBlock(
                'button',
                <span
                  className={`inline-flex items-center justify-center gap-1.5 px-6 py-2.5 ${btnRounded} text-xs font-semibold shadow-md`}
                  style={{ backgroundColor: accent, color: p.accentInk }}
                >
                  <MailOpen className="w-3.5 h-3.5" />
                  {custom.coverButtonLabel?.trim() || 'Buka Undangan'}
                </span>
              )}
            </div>
          </div>
        </>
      )}

      {/* 2. HERO */}
      {sectionId === 'hero' && (
        <>
          {renderSectionBg(0.95)}
          <div className="relative z-10 px-6 py-10 space-y-3.5 flex flex-col items-center">
            {wrapBlock(
              'portrait',
              pavilionSrc ? (
                <div className="w-44 mx-auto">
                  <img src={pavilionSrc} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-auto object-contain mix-blend-multiply pointer-events-none" />
                </div>
              ) : (
                renderFramePhoto('w-32 h-40')
              ),
              'p-1'
            )}
            {wrapBlock(
              'eyebrow',
              <p className="text-[10px] font-mono-data uppercase tracking-[0.24em] px-2 py-0.5" style={{ color: accent }}>
                {coverEyebrow}
              </p>
            )}
            {wrapBlock(
              'coupleName',
              <div className="space-y-1.5 px-2 py-1">
                <h2 className="font-display text-4xl font-semibold leading-tight">
                  {groomNick} <span className="italic font-normal">&amp;</span> {brideNick}
                </h2>
                <div className="flex items-center justify-center gap-2 py-0.5">
                  <span className="h-px w-10" style={{ backgroundColor: `${accent}88` }} />
                  <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: accent }} />
                  <span className="h-px w-10" style={{ backgroundColor: `${accent}88` }} />
                </div>
              </div>
            )}
            {wrapBlock(
              'date',
              <div className="space-y-0.5 px-2 py-0.5">
                <p className="text-xs font-medium">{dateFull}</p>
                <p className="text-[11px]" style={{ color: muted }}>
                  {invitation?.akad.venue ?? 'Pendopo Agung Keraton'}
                </p>
              </div>
            )}
            {wrapBlock(
              'scrollHint',
              <div className="pt-2 px-3 py-1 opacity-80 flex flex-col items-center gap-0.5">
                <span className="text-[9.5px] uppercase tracking-[0.2em]">Gulir</span>
                <span className="text-xs">⌄</span>
              </div>
            )}
          </div>
        </>
      )}

      {/* 3. QUOTE */}
      {sectionId === 'quote' && (
        <>
          {renderSectionBg(0.28)}
          <div className="relative z-10 px-6">
            <div
              className="rounded-2xl border p-6 space-y-4 shadow-md"
              style={{ backgroundColor: cardBg, borderColor: cardBorder }}
            >
              {wrapBlock(
                'eyebrow',
                <p className="text-[10px] font-mono-data uppercase tracking-[0.22em] px-2 py-0.5" style={{ color: accent }}>
                  {sec.eyebrow?.trim() || 'Doa & Harapan'}
                </p>
              )}
              {wrapBlock(
                'text',
                <blockquote className="font-display italic text-lg leading-relaxed px-2 py-1">
                  &ldquo;{sec.description?.trim() || invitation?.quote.text || 'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup agar kamu cenderung dan merasa tenteram kepadanya.'}&rdquo;
                </blockquote>
              )}
              {wrapBlock(
                'source',
                <p className="text-[10px] uppercase tracking-[0.18em] px-2 py-0.5" style={{ color: muted }}>
                  {sec.heading?.trim() || invitation?.quote.source || 'QS. Ar-Rum: 21'}
                </p>
              )}
            </div>
          </div>
        </>
      )}

      {/* 4. COUPLE */}
      {sectionId === 'couple' && (
        <>
          {renderSectionBg(0.25)}
          <div className="relative z-10 px-5 py-6 space-y-4">
            {wrapBlock(
              'header',
              <div className="space-y-1 px-2 py-1">
                <p className="text-[10px] uppercase tracking-[0.22em]" style={{ color: accent }}>
                  {sec.eyebrow?.trim() || 'Mempelai'}
                </p>
                <h3 className="font-display text-2xl font-semibold">
                  {sec.heading?.trim() || 'Assalamu’alaikum'}
                </h3>
                <p className="text-[10px] leading-relaxed" style={{ color: muted }}>
                  {sec.description?.trim() || 'Dengan memohon rahmat Tuhan Yang Maha Esa, kami mengundang kehadiran Anda.'}
                </p>
              </div>
            )}
            <div className="space-y-3">
              {wrapBlock(
                'groom',
                <div
                  className="flex items-center gap-3 p-3 rounded-xl border text-left"
                  style={{ backgroundColor: cardBg, borderColor: cardBorder }}
                >
                  <div className="w-14 h-16 rounded-t-full overflow-hidden shrink-0 border" style={{ borderColor: accent }}>
                    {invitation?.groom.photoUrl && (
                      <img src={invitation.groom.photoUrl} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-full object-cover pointer-events-none" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[9px] uppercase tracking-wider" style={{ color: accent }}>Mempelai Pria</p>
                    <p className="font-display text-base font-semibold truncate">{groomFull}</p>
                    <p className="text-[10px] leading-snug line-clamp-2" style={{ color: muted }}>
                      {invitation?.groom.parentsLabel ?? 'Putra dari Bpk. & Ibu'}
                    </p>
                  </div>
                </div>
              )}
              {wrapBlock(
                'bride',
                <div
                  className="flex items-center gap-3 p-3 rounded-xl border text-left"
                  style={{ backgroundColor: cardBg, borderColor: cardBorder }}
                >
                  <div className="w-14 h-16 rounded-t-full overflow-hidden shrink-0 border" style={{ borderColor: accent }}>
                    {invitation?.bride.photoUrl && (
                      <img src={invitation.bride.photoUrl} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-full object-cover pointer-events-none" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[9px] uppercase tracking-wider" style={{ color: accent }}>Mempelai Wanita</p>
                    <p className="font-display text-base font-semibold truncate">{brideFull}</p>
                    <p className="text-[10px] leading-snug line-clamp-2" style={{ color: muted }}>
                      {invitation?.bride.parentsLabel ?? 'Putri dari Bpk. & Ibu'}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* 5. COUNTDOWN */}
      {sectionId === 'countdown' && (
        <>
          {renderSectionBg(0.28)}
          <div className="relative z-10 px-6 space-y-4">
            {wrapBlock(
              'header',
              <div className="space-y-1 px-2 py-1">
                <p className="text-[10px] uppercase tracking-[0.22em]" style={{ color: accent }}>
                  {sec.eyebrow?.trim() || 'Menghitung Hari'}
                </p>
                <h3 className="font-display text-3xl font-semibold">
                  {sec.heading?.trim() || 'Menuju Hari Bahagia'}
                </h3>
              </div>
            )}
            {pavilionSrc &&
              wrapBlock(
                'pavilion',
                <div className="w-36 mx-auto">
                  <img src={pavilionSrc} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-auto object-contain mix-blend-multiply pointer-events-none" />
                </div>
              )}
            {wrapBlock(
              'timer',
              <div className="grid grid-cols-4 gap-2">
                {[
                  { label: 'Hari', val: '45' },
                  { label: 'Jam', val: '12' },
                  { label: 'Menit', val: '38' },
                  { label: 'Detik', val: '09' },
                ].map((u) => (
                  <div
                    key={u.label}
                    className="py-3 rounded-xl border shadow-sm"
                    style={{ backgroundColor: cardBg, borderColor: cardBorder }}
                  >
                    <p className="font-mono-data text-lg font-semibold">{u.val}</p>
                    <p className="text-[9px]" style={{ color: muted }}>{u.label}</p>
                  </div>
                ))}
              </div>
            )}
            {wrapBlock(
              'actions',
              <span
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-[11px] font-medium"
                style={{ backgroundColor: accent, color: p.accentInk }}
              >
                <CalendarPlus className="w-3.5 h-3.5" /> Simpan ke Kalender
              </span>
            )}
          </div>
        </>
      )}

      {/* 6. EVENTS */}
      {sectionId === 'events' && (
        <>
          {renderSectionBg(0.24)}
          <div className="relative z-10 px-5 space-y-3">
            {wrapBlock(
              'header',
              <div className="space-y-1 px-2 py-0.5">
                <p className="text-[10px] uppercase tracking-[0.22em]" style={{ color: accent }}>
                  {sec.eyebrow?.trim() || 'Rangkaian Acara'}
                </p>
                <h3 className="font-display text-2xl font-semibold">
                  {sec.heading?.trim() || 'Waktu & Lokasi'}
                </h3>
              </div>
            )}
            {wrapBlock(
              'akad',
              <div
                className="p-3.5 rounded-xl border space-y-1 shadow-sm"
                style={{ backgroundColor: cardBg, borderColor: cardBorder }}
              >
                <h4 className="font-display text-lg font-medium">{invitation?.akad.label ?? 'Akad Nikah'}</h4>
                <p className="text-[10.5px] font-mono-data" style={{ color: muted }}>
                  {invitation?.akad.startTime ?? '08:00'} – {invitation?.akad.endTime ?? '10:00'} WIB
                </p>
                <p className="text-[11px] font-medium">{invitation?.akad.venue ?? 'Pendopo Utama'}</p>
                <span
                  className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded border text-[9.5px]"
                  style={{ borderColor: cardBorder }}
                >
                  <MapPin className="w-2.5 h-2.5" /> Google Maps
                </span>
              </div>
            )}
            {wrapBlock(
              'resepsi',
              <div
                className="p-3.5 rounded-xl border space-y-1 shadow-sm"
                style={{ backgroundColor: cardBg, borderColor: cardBorder }}
              >
                <h4 className="font-display text-lg font-medium">{invitation?.resepsi.label ?? 'Resepsi'}</h4>
                <p className="text-[10.5px] font-mono-data" style={{ color: muted }}>
                  {invitation?.resepsi.startTime ?? '11:00'} – {invitation?.resepsi.endTime ?? '14:00'} WIB
                </p>
                <p className="text-[11px] font-medium">{invitation?.resepsi.venue ?? 'Ballroom Utama'}</p>
                <span
                  className="mt-1 inline-flex items-center gap-1 px-2.5 py-0.5 rounded border text-[9.5px]"
                  style={{ borderColor: cardBorder }}
                >
                  <MapPin className="w-2.5 h-2.5" /> Google Maps
                </span>
              </div>
            )}
            {wrapBlock(
              'qr',
              <div
                className="p-2.5 rounded-xl border flex items-center justify-between gap-2 text-left"
                style={{ backgroundColor: p.surfaceAlt, borderColor: cardBorder }}
              >
                <div className="space-y-0.5">
                  <p className="text-[10px] font-semibold flex items-center gap-1" style={{ color: accent }}>
                    <QrCode className="w-3 h-3" /> Kartu QR Tamu
                  </p>
                  <p className="text-[9.5px]" style={{ color: muted }}>Check-in meja registrasi</p>
                </div>
                <span className="w-7 h-7 rounded bg-white border flex items-center justify-center shrink-0" style={{ borderColor: cardBorder }}>
                  <QrCode className="w-4 h-4 text-[#181715]" />
                </span>
              </div>
            )}
          </div>
        </>
      )}

      {/* 7. GALLERY & LOVE STORY */}
      {sectionId === 'gallery' && (
        <>
          {renderSectionBg(0.24)}
          <div className="relative z-10 px-5 space-y-3.5">
            {wrapBlock(
              'header',
              <div className="space-y-1 px-2 py-0.5">
                <p className="text-[10px] uppercase tracking-[0.22em]" style={{ color: accent }}>
                  {sec.eyebrow?.trim() || 'Kisah & Momen'}
                </p>
                <h3 className="font-display text-2xl font-semibold">
                  {sec.heading?.trim() || 'Love Story & Galeri'}
                </h3>
              </div>
            )}
            {wrapBlock(
              'story',
              <div className="text-left p-3 rounded-xl border space-y-1" style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
                <p className="text-[10px] font-mono-data font-medium" style={{ color: accent }}>
                  {invitation?.loveStory[0]?.year ?? '2022'}
                </p>
                <p className="font-display text-sm font-semibold">
                  {invitation?.loveStory[0]?.title ?? 'Pertama Bertemu'}
                </p>
                <p className="text-[10px] line-clamp-2" style={{ color: muted }}>
                  {invitation?.loveStory[0]?.story ?? 'Perjalanan indah kami dimulai dari sebuah pertemuan sederhana.'}
                </p>
              </div>
            )}
            {wrapBlock(
              'grid',
              <div className="grid grid-cols-2 gap-2">
                {(invitation?.galleryPhotos.slice(0, 4).length
                  ? invitation.galleryPhotos.slice(0, 4)
                  : ['', '']
                ).map((url, i) => (
                  <div
                    key={i}
                    className="aspect-[3/4] rounded-lg overflow-hidden border flex items-center justify-center text-[10px]"
                    style={{ borderColor: cardBorder, backgroundColor: p.surfaceAlt, color: muted }}
                  >
                    {url ? (
                      <img src={url} alt="" referrerPolicy="no-referrer" draggable={false} className="w-full h-full object-cover pointer-events-none" />
                    ) : (
                      <span>Foto {i + 1}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}

      {/* 8. GIFT */}
      {sectionId === 'gift' && (
        <>
          {renderSectionBg(0.25)}
          <div className="relative z-10 px-5 space-y-3.5">
            {wrapBlock(
              'header',
              <div className="space-y-1 px-2 py-0.5">
                <p className="text-[10px] uppercase tracking-[0.22em]" style={{ color: accent }}>
                  {sec.eyebrow?.trim() || 'Tanda Kasih'}
                </p>
                <h3 className="font-display text-2xl font-semibold">
                  {sec.heading?.trim() || 'Amplop Digital & Kado'}
                </h3>
                <p className="text-[10px] leading-relaxed" style={{ color: muted }}>
                  {sec.description?.trim() || 'Doa restu Anda adalah karunia terbesar bagi kami.'}
                </p>
              </div>
            )}
            {wrapBlock(
              'banks',
              <div className="space-y-2.5">
                {(invitation?.bankAccounts.slice(0, 2).length
                  ? invitation.bankAccounts.slice(0, 2)
                  : [{ id: 'b1', bankName: 'BCA', accountNumber: '1234 5678 90', accountHolder: groomFull }]
                ).map((bank) => (
                  <div
                    key={bank.id}
                    className="p-3.5 rounded-xl border text-left space-y-1 shadow-sm"
                    style={{ backgroundColor: cardBg, borderColor: cardBorder }}
                  >
                    <p className="text-[10px]" style={{ color: muted }}>{bank.bankName}</p>
                    <p className="font-mono-data text-sm font-semibold">{bank.accountNumber}</p>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <p className="text-[10px] truncate" style={{ color: muted }}>a.n. {bank.accountHolder}</p>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded border text-[9px]" style={{ borderColor: cardBorder }}>
                        <Copy className="w-2.5 h-2.5" /> Salin
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
            {wrapBlock(
              'address',
              <div className="p-3 rounded-xl border text-left flex items-center gap-2.5" style={{ backgroundColor: p.surfaceAlt, borderColor: cardBorder }}>
                <Gift className="w-4 h-4 shrink-0" style={{ color: accent }} />
                <p className="text-[10px] line-clamp-2" style={{ color: muted }}>
                  {invitation?.giftAddress.address || 'Alamat pengiriman kado fisik'}
                </p>
              </div>
            )}
          </div>
        </>
      )}

      {/* 9. RSVP */}
      {sectionId === 'rsvp' && (() => {
        const rBg = sec.cardBg ?? (ivoryRsvp ? (custom.rsvpCardBg ?? defaultSt.rsvpCardBg ?? '#F9F5EC') : p.surface);
        const rText = sec.textColor ?? (ivoryRsvp ? (custom.rsvpCardTextColor ?? defaultSt.rsvpCardTextColor ?? '#16243B') : p.text);
        const rMuted = sec.mutedColor ?? (ivoryRsvp ? (custom.rsvpCardMutedColor ?? defaultSt.rsvpCardMutedColor ?? '#56647B') : p.muted);
        const rBorder = sec.cardBorderColor ?? (ivoryRsvp ? (custom.rsvpCardBorderColor ?? defaultSt.rsvpCardBorderColor ?? '#D4AF6A') : p.border);
        return (
          <>
            {renderSectionBg(0.24)}
            <div className="relative z-10 px-5 space-y-3">
              {wrapBlock(
                'header',
                <div className="space-y-1 px-2 py-0.5">
                  <p className="text-[10px] uppercase tracking-[0.22em]" style={{ color: accent }}>
                    {sec.eyebrow?.trim() || 'Konfirmasi Kehadiran'}
                  </p>
                  <h3 className="font-display text-2xl font-semibold">
                    {sec.heading?.trim() || 'RSVP & Ucapan'}
                  </h3>
                </div>
              )}
              {wrapBlock(
                'form',
                <div
                  className="rounded-2xl border-2 p-4 space-y-2.5 text-left shadow-md"
                  style={{ backgroundColor: rBg, color: rText, borderColor: rBorder }}
                >
                  <div>
                    <p className="text-[9px] mb-1" style={{ color: rMuted }}>Nama Lengkap</p>
                    <div className="h-7 rounded border bg-white/75 px-2 flex items-center text-[10px]" style={{ borderColor: rBorder }}>
                      Budi Santoso
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <p className="text-[9px] mb-1" style={{ color: rMuted }}>Kehadiran</p>
                      <div className="h-7 rounded border bg-white/75 px-2 flex items-center text-[10px] gap-1" style={{ borderColor: rBorder }}>
                        <Check className="w-3 h-3" /> Hadir
                      </div>
                    </div>
                    <div>
                      <p className="text-[9px] mb-1" style={{ color: rMuted }}>Jumlah</p>
                      <div className="h-7 rounded border bg-white/75 px-2 flex items-center text-[10px]" style={{ borderColor: rBorder }}>
                        2 orang
                      </div>
                    </div>
                  </div>
                  <div>
                    <p className="text-[9px] mb-1" style={{ color: rMuted }}>Ucapan &amp; Doa</p>
                    <div className="h-10 rounded border bg-white/75 p-2 text-[10px]" style={{ borderColor: rBorder, color: rMuted }}>
                      Selamat menempuh hidup baru...
                    </div>
                  </div>
                  <div
                    className="py-1.5 rounded-lg text-center text-[11px] font-medium flex items-center justify-center gap-1.5"
                    style={{ backgroundColor: accent, color: p.accentInk }}
                  >
                    <Send className="w-3 h-3" /> Kirim RSVP
                  </div>
                </div>
              )}
              {wrapBlock(
                'wishes',
                <div className="p-2.5 rounded-xl border text-left space-y-0.5" style={{ backgroundColor: cardBg, borderColor: cardBorder }}>
                  <p className="text-[10px] font-semibold">Rina &amp; Keluarga · Hadir</p>
                  <p className="text-[9.5px]" style={{ color: muted }}>Selamat berbahagia dan langgeng selalu!</p>
                </div>
              )}
            </div>
          </>
        );
      })()}

      {/* 10. FOOTER */}
      {sectionId === 'footer' && (
        <>
          {renderSectionBg(0.32)}
          <div className="relative z-10 px-6 space-y-4 flex flex-col items-center">
            {wrapBlock(
              'monogram',
              <div className="space-y-2 px-3 py-1">
                <Heart className="w-5 h-5 mx-auto" style={{ color: accent }} />
                <p className="text-[10px] uppercase tracking-[0.24em]" style={{ color: accent }}>
                  {sec.eyebrow?.trim() || 'Terima Kasih'}
                </p>
                <h3 className="font-display text-3xl font-semibold">
                  {sec.heading?.trim() || `${groomNick} & ${brideNick}`}
                </h3>
              </div>
            )}
            {wrapBlock(
              'note',
              <p className="text-xs leading-relaxed px-2 py-1" style={{ color: muted }}>
                {custom.footerClosingNote?.trim() || sec.description?.trim() || 'Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.'}
              </p>
            )}
            {wrapBlock(
              'brand',
              <p className="text-[10px] pt-2 px-2 opacity-70" style={{ color: muted }}>
                {custom.footerBrandText?.trim() || 'Undangan digital oleh YouthCreative'}
              </p>
            )}
          </div>
        </>
      )}
    </div>
  );
};
