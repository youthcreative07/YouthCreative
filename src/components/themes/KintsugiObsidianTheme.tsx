import React from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Copy,
  Download,
  ExternalLink,
  Instagram,
  MailOpen,
  MapPin,
  Package,
} from 'lucide-react';
import texKintsugiObsidian from '../../assets/images/tex_kintsugi_obsidian_1798542350854.jpg';
import { formatIndonesianDate } from '../../lib/storage';
import { ResilientImage } from '../ResilientImage';
import {
  KINTSUGI_ACCENT_PRESETS_OBSIDIAN,
  resolveThemeVisuals,
  ThemeEmbeddedMap,
  ThemeFloatingDock,
  ThemeLiveStreamCard,
  ThemeQrTicketCard,
  ThemeRsvpSection,
  useInvitationEngine,
} from './shared';
import {
  ContrastStatementBand,
  EditorialPhotoStack,
  EmbossedWaxSeal,
  LayeredStationeryCard,
  MetallicBankCard,
  ThemeTextureBackdrop,
} from './ThemeElevatedPrimitives';
import {
  Theme3DAmbientLayer,
  Theme3DCoverStage,
  Theme3DFlipDigit,
  Theme3DReveal,
  Theme3DTiltCard,
  ThemeScrollDepthBar,
} from './ThemeMotion3D';
import type { ThemeComponentProps } from './types';

const KintsugiGoldSeamDivider: React.FC<{ color: string }> = ({ color }) => (
  <svg
    viewBox="0 0 240 28"
    fill="none"
    className="w-48 h-7 mx-auto"
    aria-hidden="true"
  >
    <path
      d="M8 14L68 14L86 6L104 21L120 14L136 7L154 20L172 14L232 14"
      stroke={color}
      strokeWidth="1.3"
      strokeOpacity="0.88"
    />
    <rect
      x="116.5"
      y="10.5"
      width="7"
      height="7"
      transform="rotate(45 120 14)"
      fill={color}
    />
  </svg>
);

export const KintsugiObsidianTheme: React.FC<ThemeComponentProps> = (props) => {
  const engine = useInvitationEngine(props, 'kintsugi');
  const { invitation, theme, embedded = false, onNavigateHome } = props;
  const {
    feat,
    displayGuest,
    isCoverOpen,
    handleOpenInvitation,
    prefersReducedMotion,
    countdown,
    copiedId,
    handleCopy,
    setLightboxUrl,
    containerRef,
    observerRootRef,
    googleCalUrl,
    downloadIcs,
    formattedDate,
    customAccent,
    activeFont,
  } = engine;

  const {
    bg,
    surface,
    alt,
    text,
    muted,
    accent,
    accentInk,
    border,
    fontFamily,
  } = resolveThemeVisuals(theme, {
    bg: '#09090B',
    surface: '#141315',
    alt: '#1D1B1F',
    text: '#F7F1E5',
    muted: '#CEC5B6',
    accent: customAccent || '#D4AF37',
    accentInk: '#0B0B0D',
    border: '#413825',
    fontFamily: activeFont.bodyFont,
  });
  const initials = `${(invitation.groom.nickname[0] || 'K').toUpperCase()}&${(invitation.bride.nickname[0] || 'O').toUpperCase()}`;

  const eventsList = [
    { key: 'akad', ...invitation.akad },
    { key: 'resepsi', ...invitation.resepsi },
  ];
  const hdPhotos = invitation.galleryPhotos.filter(Boolean).slice(0, feat.galleryLimit);
  const galleryUsesHeroSpan = hdPhotos.length === 3 || hdPhotos.length === 5 || hdPhotos.length === 6;

  return (
    <div
      className={`${
        embedded ? 'relative h-full w-full overflow-hidden' : 'relative min-h-[100dvh]'
      } antialiased`}
      style={{
        backgroundColor: bg,
        color: text,
        fontFamily,
      }}
    >
      {/* Bespoke Matte Volcanic Obsidian & 24K Molten Gold Kintsugi Seam Backdrop */}
      <ThemeTextureBackdrop
        imageSrc={texKintsugiObsidian}
        baseColor={bg}
        scrimColor="rgba(10,9,11,0.52)"
        vignetteColor="rgba(6,6,8,0.68)"
        imageOpacity={0.92}
        isDark
        embedded={embedded}
      />

      <ThemeScrollDepthBar rootRef={observerRootRef} accent={accent} secondary="#F5EFE6" embedded={embedded} />
      <Theme3DAmbientLayer
        variant="kintsugi-obsidian"
        accent={accent}
        secondary="#F5EFE6"
        reducedMotion={prefersReducedMotion}
        embedded={embedded}
      />

      {/* 3D Double-Leaf Gold-Seam Opening Cover Gate */}
      <Theme3DCoverStage
        isOpen={isCoverOpen}
        variant="kintsugi-obsidian"
        bgColor={bg}
        accent={accent}
        border={`${accent}55`}
        embedded={embedded}
        reducedMotion={prefersReducedMotion}
        monogram={initials}
      >
        <div
          className={`relative w-full h-full flex flex-col items-center justify-between text-center overflow-y-auto preview-scroll @container ${
            embedded ? 'px-4 pt-10 pb-5' : 'px-5 sm:px-6 py-6 sm:py-8'
          }`}
          style={{ color: text }}
        >
          <img
            src={texKintsugiObsidian}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(64% 58% at 50% 48%, rgba(12,11,13,0.7) 0%, rgba(10,9,11,0.34) 72%, rgba(5,5,7,0.62) 100%)',
            }}
          />

          {/* Gilded Outer Frame + True 4-Corner L-Brackets */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 @lg:inset-6 rounded-2xl border"
            style={{ borderColor: `${accent}44` }}
          />
          <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 @lg:top-6 @lg:left-6 w-6 h-6 border-t-2 border-l-2 rounded-tl-xl" style={{ borderColor: accent }} />
          <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 @lg:top-6 @lg:right-6 w-6 h-6 border-t-2 border-r-2 rounded-tr-xl" style={{ borderColor: accent }} />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 @lg:bottom-6 @lg:left-6 w-6 h-6 border-b-2 border-l-2 rounded-bl-xl" style={{ borderColor: accent }} />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 @lg:bottom-6 @lg:right-6 w-6 h-6 border-b-2 border-r-2 rounded-br-xl" style={{ borderColor: accent }} />

          <div className="relative z-10 w-full flex items-center justify-between max-w-md mx-auto pt-1 shrink-0">
            {onNavigateHome && !embedded ? (
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex items-center gap-1.5 min-h-[36px] text-xs cursor-pointer hover:opacity-80 focus-visible:outline-2"
                style={{ color: muted, outlineColor: accent }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Katalog
              </button>
            ) : (
              <span className="w-10" />
            )}
            <span
              className="text-[10px] font-mono-data uppercase tracking-[0.28em] font-semibold"
              style={{ color: accent }}
            >
              Kintsugi Obsidian
            </span>
            <span className="w-10" />
          </div>

          <div className={`relative z-10 max-w-sm w-full my-auto ${embedded ? 'space-y-3 py-1.5' : 'space-y-4 py-2'}`}>
            <Theme3DTiltCard accent={accent} isDark maxTilt={11} className={`mx-auto ${embedded ? 'w-[94px] @lg:w-32' : 'w-28 sm:w-32'}`}>
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-4 rounded-full blur-2xl opacity-35"
                  style={{ background: `radial-gradient(circle, ${accent} 0%, transparent 70%)` }}
                />
                <div
                  className="relative aspect-[3/4] rounded-t-full overflow-hidden border-2 p-1.5 shadow-[0_22px_50px_rgba(0,0,0,0.88)]"
                  style={{ borderColor: accent, backgroundColor: surface }}
                >
                  <ResilientImage
                    src={invitation.heroPhoto}
                    alt={`${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                    className="w-full h-full object-cover object-top rounded-t-full"
                  />
                </div>
                <div className="absolute -bottom-2.5 -right-2.5">
                  <EmbossedWaxSeal initials={initials} variant="obsidian-gold" size="sm" fontFamily={activeFont.displayFont} />
                </div>
              </div>
            </Theme3DTiltCard>

            <div className="space-y-1 pt-0.5">
              <p className="text-[10px] uppercase tracking-[0.3em] font-medium" style={{ color: accent }}>
                The Royal Union
              </p>
              <h1
                className="text-[32px] @lg:text-5xl font-semibold tracking-[0.01em] leading-[1.05] [text-wrap:balance] yc-gold-text-foil"
                style={{ fontFamily: activeFont.displayFont }}
              >
                {invitation.groom.nickname} &amp; {invitation.bride.nickname}
              </h1>
              <p className="text-[11px] uppercase tracking-[0.18em] tabular-nums" style={{ color: muted }}>
                {formattedDate}
              </p>
            </div>

            <LayeredStationeryCard
              variant="obsidian-velvet"
              backingSheet
              backingTilt={-1.4}
              innerFrame={false}
              radiusClass="rounded-2xl"
              innerClassName={embedded ? 'px-4 py-2.5 space-y-0.5' : 'px-4 py-3 space-y-0.5'}
              className="mx-auto max-w-[260px] @lg:max-w-xs"
              accentColorOverride={accent}
            >
              <p className="text-[10px] uppercase tracking-[0.22em]" style={{ color: muted }}>
                Undangan Kehormatan Kepada
              </p>
              <p
                className="text-xl font-medium truncate"
                style={{ fontFamily: activeFont.displayFont, color: accent }}
              >
                {displayGuest}
              </p>
            </LayeredStationeryCard>

            <button
              type="button"
              onClick={handleOpenInvitation}
              className={`btn-luxury-sheen w-full max-w-[260px] @lg:max-w-xs mx-auto inline-flex items-center justify-center gap-2 px-6 rounded-full text-xs font-bold uppercase tracking-[0.18em] cursor-pointer transition-transform duration-200 hover:scale-[1.03] shadow-[0_14px_38px_rgba(212,175,55,0.42)] focus-visible:outline-2 focus-visible:outline-offset-2 ${
                embedded ? 'min-h-[42px]' : 'min-h-[46px]'
              }`}
              style={{
                background: 'linear-gradient(135deg, #F5DA82 0%, #D4AF37 52%, #A67E1E 100%)',
                color: accentInk,
                outlineColor: accent,
              }}
            >
              <MailOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Buka Undangan</span>
            </button>
          </div>

          <div className="relative z-10 shrink-0">
            <KintsugiGoldSeamDivider color={accent} />
          </div>
        </div>
      </Theme3DCoverStage>

      {/* Scrollable Main Content */}
      <div
        ref={containerRef}
        className={
          embedded
            ? 'relative z-[2] h-full w-full overflow-y-auto overflow-x-hidden preview-scroll @container'
            : 'relative z-[2] min-h-[100dvh] overflow-x-clip @container'
        }
      >
        <main className="relative mx-auto w-full max-w-xl @lg:max-w-2xl px-4 @lg:px-8 pt-8 @lg:pt-10 pb-28 space-y-12 @lg:space-y-16">
        {onNavigateHome && !embedded && isCoverOpen && (
          <div>
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full border text-xs hover:opacity-85 cursor-pointer backdrop-blur-md"
              style={{
                color: text,
                borderColor: `${accent}48`,
                backgroundColor: 'rgba(18,17,20,0.82)',
              }}
            >
              <ArrowLeft className="w-3.5 h-3.5" style={{ color: accent }} />
              Kembali ke Katalog
            </button>
          </div>
        )}

        {/* 1. Museum-Lit Gilded Luxury Hero */}
        <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section id="inv-sec-hero" className="text-center space-y-7">
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.34em] font-semibold" style={{ color: accent }}>
                The Wedding Celebration
              </p>
              <h1
                className="text-4xl @lg:text-6xl font-semibold tracking-[0.01em] leading-[1.04] [text-wrap:balance] yc-gold-text-foil"
                style={{ fontFamily: activeFont.displayFont }}
              >
                {invitation.groom.nickname} &amp; {invitation.bride.nickname}
              </h1>
              <p className="text-[11px] @lg:text-xs uppercase tracking-[0.18em] tabular-nums" style={{ color: muted }}>
                {formattedDate} · {invitation.akad.venue}
              </p>
            </div>

            <div className="relative max-w-md mx-auto">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -inset-6 rounded-full blur-3xl opacity-25"
                style={{ background: `radial-gradient(circle, ${accent} 0%, transparent 72%)` }}
              />
              <Theme3DTiltCard accent={accent} isDark maxTilt={9} className="rounded-3xl">
                <EditorialPhotoStack
                  src={invitation.heroPhoto}
                  alt={`${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                  frameBg="linear-gradient(155deg, #242018 0%, #101013 100%)"
                  frameBorder={`${accent}78`}
                  backingBg="linear-gradient(145deg, #3A2F17 0%, #1A150B 100%)"
                  backingBorder={`${accent}55`}
                  aspectClass="aspect-[4/5]"
                  imageClassName={prefersReducedMotion ? '' : 'animate-ken-burns'}
                  caption={`${invitation.groom.nickname} & ${invitation.bride.nickname} · ${formattedDate}`}
                  captionColor={accent}
                  captionFont={activeFont.displayFont}
                  seal={<EmbossedWaxSeal initials={initials} variant="obsidian-gold" size="lg" fontFamily={activeFont.displayFont} />}
                  sealPositionClass="-bottom-4 -right-2"
                />
              </Theme3DTiltCard>
            </div>

            {invitation.quote.text && (
              <LayeredStationeryCard
                id="inv-sec-quote"
                variant="obsidian-velvet"
                innerFrame
                cornerBrackets
                bracketColor={accent}
                accentColorOverride={accent}
                className="max-w-md mx-auto mt-4"
                innerClassName="px-5 @lg:px-6 py-4 @lg:py-5 space-y-2"
              >
                <KintsugiGoldSeamDivider color={accent} />
                <p
                  className="text-base @lg:text-lg italic leading-relaxed"
                  style={{ fontFamily: activeFont.displayFont }}
                >
                  &ldquo;{invitation.quote.text}&rdquo;
                </p>
                {invitation.quote.source && (
                  <footer className="text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: accent }}>
                    {invitation.quote.source}
                  </footer>
                )}
              </LayeredStationeryCard>
            )}
          </section>
        </Theme3DReveal>

        {/* 2. Couple Profiles */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section id="inv-sec-couple" className="space-y-6 text-center">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-[0.28em]" style={{ color: accent }}>
                Mempelai
              </p>
              <h2
                className="text-3xl @lg:text-4xl font-semibold yc-gold-text-foil"
                style={{ fontFamily: activeFont.displayFont }}
              >
                Groom &amp; Bride
              </h2>
            </div>

            <div className="grid grid-cols-1 @lg:grid-cols-2 gap-5 @lg:gap-6 items-stretch">
              {[
                { label: 'Mempelai Pria', person: invitation.groom, tilt: -1.5 },
                { label: 'Mempelai Wanita', person: invitation.bride, tilt: 1.5 },
              ].map(({ label, person, tilt }, idx) => (
                <Theme3DReveal
                  key={label}
                  mode={idx === 0 ? 'door-left' : 'door-right'}
                  delayMs={idx * 100}
                  reducedMotion={prefersReducedMotion}
                  rootRef={observerRootRef}
                  active={isCoverOpen}
                  className="h-full"
                >
                  <Theme3DTiltCard accent={accent} isDark maxTilt={10} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="obsidian-velvet"
                      backingSheet
                      backingTilt={tilt}
                      innerFrame
                      cornerBrackets
                      bracketColor={accent}
                      accentColorOverride={accent}
                      className="h-full"
                      innerClassName="p-6 flex flex-col items-center justify-between gap-4"
                    >
                      <div className="space-y-4">
                        <div
                          className="w-28 h-28 mx-auto rounded-full overflow-hidden border-2 p-1 shadow-[0_0_28px_rgba(212,175,55,0.28)]"
                          style={{ borderColor: accent, backgroundColor: '#0D0C0F' }}
                        >
                          <ResilientImage
                            src={person.photoUrl}
                            alt={person.fullName}
                            objectPosition={person.photoPosition || '50% 20%'}
                            className="w-full h-full object-cover rounded-full"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
                            {label}
                          </p>
                          <h3
                            className="text-2xl font-semibold tracking-[0.01em] [text-wrap:balance]"
                            style={{ fontFamily: activeFont.displayFont }}
                          >
                            {person.fullName}
                          </h3>
                          <p className="text-xs leading-relaxed" style={{ color: muted }}>
                            {person.parentsLabel}
                          </p>
                        </div>
                      </div>
                      {person.instagram && (
                        <a
                          href={`https://instagram.com/${person.instagram.replace('@', '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 min-h-[34px] px-3.5 rounded-full border text-xs font-medium hover:opacity-85"
                          style={{
                            color: accent,
                            borderColor: `${accent}48`,
                            backgroundColor: 'rgba(212,175,55,0.08)',
                          }}
                        >
                          <Instagram className="w-3.5 h-3.5 shrink-0" />
                          {person.instagram}
                        </a>
                      )}
                    </LayeredStationeryCard>
                  </Theme3DTiltCard>
                </Theme3DReveal>
              ))}
            </div>
          </section>
        </Theme3DReveal>

        {/* 3. Gilded Obsidian Vault Countdown Band */}
        {feat.showCountdown && (
          <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <ContrastStatementBand
              id="inv-sec-countdown"
              bgGradient="linear-gradient(155deg, #272013 0%, #14110D 52%, #08080A 100%)"
              borderColor={`${accent}88`}
              glowColor="rgba(212,175,55,0.34)"
              accentColor={accent}
              backdropSrc={texKintsugiObsidian}
              backdropOpacity={0.32}
              className="space-y-6"
            >
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em]" style={{ color: accent }}>
                  Save The Date
                </p>
                <p
                  className="text-2xl @lg:text-4xl font-semibold yc-gold-text-foil"
                  style={{ fontFamily: activeFont.displayFont }}
                >
                  {formattedDate}
                </p>
              </div>

              <div className="grid grid-cols-4 gap-1.5 @lg:gap-3 max-w-md mx-auto">
                {[
                  { label: 'Hari', val: countdown.days },
                  { label: 'Jam', val: countdown.hours },
                  { label: 'Menit', val: countdown.minutes },
                  { label: 'Detik', val: countdown.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-xl @lg:rounded-2xl border py-3 @lg:py-3.5 px-1 @lg:px-2 shadow-[0_14px_26px_-12px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(252,231,166,0.28)]"
                    style={{
                      background: 'linear-gradient(180deg, rgba(212,175,55,0.16) 0%, rgba(16,14,11,0.85) 100%)',
                      borderColor: `${accent}58`,
                    }}
                  >
                    <p
                      className="text-xl @lg:text-3xl font-semibold"
                      style={{ fontFamily: activeFont.displayFont, color: '#FCE7A6' }}
                    >
                      <Theme3DFlipDigit value={String(unit.val).padStart(2, '0')} />
                    </p>
                    <p className="text-[9.5px] @lg:text-[10px] uppercase tracking-[0.06em] @lg:tracking-wider" style={{ color: muted }}>
                      {unit.label}
                    </p>
                  </div>
                ))}
              </div>

              {feat.showSaveCalendar && (
                <div className="flex flex-wrap items-center justify-center gap-2.5">
                  <a
                    href={googleCalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-luxury-sheen inline-flex items-center gap-1.5 px-5 min-h-[42px] rounded-full text-xs font-bold hover:scale-[1.02] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 shadow-[0_10px_28px_rgba(212,175,55,0.34)]"
                    style={{
                      background: 'linear-gradient(135deg, #F5DA82 0%, #D4AF37 52%, #A67E1E 100%)',
                      color: accentInk,
                      outlineColor: accent,
                    }}
                  >
                    <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
                    {feat.calendarButtonLabel}
                  </a>
                  <button
                    type="button"
                    onClick={downloadIcs}
                    className="inline-flex items-center gap-1.5 px-5 min-h-[42px] rounded-full border text-xs font-semibold cursor-pointer hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{
                      backgroundColor: 'rgba(20,18,15,0.8)',
                      borderColor: `${accent}66`,
                      color: text,
                      outlineColor: accent,
                    }}
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" style={{ color: accent }} />
                    {feat.icsButtonLabel}
                  </button>
                </div>
              )}
            </ContrastStatementBand>
          </Theme3DReveal>
        )}

        {/* 4. Schedule & Embedded Map */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section id="inv-sec-events" className="space-y-6">
            <div className="text-center space-y-1">
              <p className="text-[11px] uppercase tracking-[0.28em]" style={{ color: accent }}>
                Rangkaian Acara
              </p>
              <h2
                className="text-3xl @lg:text-4xl font-semibold yc-gold-text-foil"
                style={{ fontFamily: activeFont.displayFont }}
              >
                Lokasi &amp; Jadwal
              </h2>
            </div>

            <div className="grid grid-cols-1 @lg:grid-cols-2 gap-5 items-stretch">
              {eventsList.map((ev, idx) => (
                <Theme3DReveal
                  key={ev.key}
                  mode={idx === 0 ? 'door-left' : 'door-right'}
                  delayMs={idx * 90}
                  reducedMotion={prefersReducedMotion}
                  rootRef={observerRootRef}
                  active={isCoverOpen}
                  className="h-full"
                >
                  <Theme3DTiltCard accent={accent} isDark maxTilt={9} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="obsidian-velvet"
                      backingSheet
                      backingTilt={idx === 0 ? -1.4 : 1.4}
                      innerFrame
                      cornerBrackets
                      bracketColor={accent}
                      accentColorOverride={accent}
                      className="h-full"
                      innerClassName="p-6 space-y-4 flex flex-col justify-between"
                    >
                      <div className="space-y-2 text-center">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: accent }}>
                          {ev.label}
                        </p>
                        <p className="text-2xl font-medium" style={{ fontFamily: activeFont.displayFont }}>
                          {formatIndonesianDate(ev.date)}
                        </p>
                        <p className="text-xs font-mono-data tabular-nums" style={{ color: muted }}>
                          {ev.startTime} – {ev.endTime} WIB
                        </p>
                        <div className="pt-2.5 border-t space-y-1" style={{ borderColor: border }}>
                          <p className="text-sm font-semibold">{ev.venue}</p>
                          <p className="text-xs leading-relaxed" style={{ color: muted }}>
                            {ev.address}
                          </p>
                        </div>
                      </div>
                      {feat.showMapsButton && ev.mapsUrl && (
                        <a
                          href={ev.mapsUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-full text-xs font-bold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2"
                          style={{
                            background: 'linear-gradient(135deg, #F5DA82 0%, #D4AF37 52%, #A67E1E 100%)',
                            color: accentInk,
                            outlineColor: accent,
                          }}
                        >
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          {feat.mapsButtonLabel}
                          <ExternalLink className="w-3 h-3 opacity-80 shrink-0" />
                        </a>
                      )}
                    </LayeredStationeryCard>
                  </Theme3DTiltCard>
                </Theme3DReveal>
              ))}
            </div>

            <Theme3DTiltCard accent={accent} isDark gentle glare={false} className="rounded-3xl">
              <LayeredStationeryCard
                id="inv-sec-maps"
                variant="obsidian-velvet"
                innerFrame={false}
                accentColorOverride={accent}
                innerClassName="p-3 space-y-2"
              >
                <ThemeEmbeddedMap
                  mapsUrl={invitation.resepsi.mapsUrl || invitation.akad.mapsUrl}
                  venue={invitation.resepsi.venue || invitation.akad.venue}
                  address={invitation.resepsi.address || invitation.akad.address}
                  border={border}
                  darkMode
                />
              </LayeredStationeryCard>
            </Theme3DTiltCard>
          </section>
        </Theme3DReveal>

        {/* 5. Live Streaming & Video */}
        {(feat.showLiveStream || feat.showPreweddingVideo || invitation.features?.showLiveStream !== false) && (
          <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <Theme3DTiltCard accent={accent} isDark gentle glare={false} className="rounded-3xl">
              <div id="inv-sec-livestream" className="rounded-3xl shadow-[0_24px_54px_-18px_rgba(0,0,0,0.85)]">
                <ThemeLiveStreamCard
                  invitation={invitation}
                  bg={surface}
                  border={`${accent}55`}
                  text={text}
                  muted={muted}
                  accent={accent}
                  accentInk={accentInk}
                />
              </div>
            </Theme3DTiltCard>
          </Theme3DReveal>
        )}

        {/* 6. QR E-Ticket / Check-In (3D Metallic Pass!) */}
        {feat.showQrCheckin && (
          <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <Theme3DTiltCard accent={accent} isDark maxTilt={11} className="rounded-3xl">
              <div id="inv-sec-qr" className="rounded-3xl shadow-[0_28px_62px_-18px_rgba(0,0,0,0.9),0_0_32px_-14px_rgba(212,175,55,0.3)]">
                <ThemeQrTicketCard
                  invitation={invitation}
                  guestName={displayGuest}
                  bg={surface}
                  outerBg={bg}
                  border={`${accent}68`}
                  text={text}
                  muted={muted}
                  accent={accent}
                  isDark
                  label={feat.qrCheckinLabel}
                  note={feat.qrCheckinNote}
                />
              </div>
            </Theme3DTiltCard>
          </Theme3DReveal>
        )}

        {/* 7. Love Story */}
        {feat.showLoveStory && invitation.loveStory.length > 0 && (
          <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <section id="inv-sec-story" className="space-y-6">
              <div className="text-center space-y-1">
                <p className="text-[11px] uppercase tracking-[0.28em]" style={{ color: accent }}>
                  Perjalanan Cinta
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-semibold yc-gold-text-foil"
                  style={{ fontFamily: activeFont.displayFont }}
                >
                  Love Story
                </h2>
              </div>

              <div className="space-y-0">
                {invitation.loveStory.map((item, idx) => {
                  const isLast = idx === invitation.loveStory.length - 1;
                  return (
                    <div key={item.id} className="grid grid-cols-[20px_1fr] gap-3.5 items-stretch">
                      <div className="flex flex-col items-center">
                        <span
                          aria-hidden="true"
                          className="w-px h-6 shrink-0"
                          style={{ backgroundColor: idx === 0 ? 'transparent' : `${accent}88` }}
                        />
                        <span
                          aria-hidden="true"
                          className="w-3 h-3 rotate-45 border-2 shrink-0"
                          style={{ backgroundColor: accent, borderColor: bg }}
                        />
                        <span
                          aria-hidden="true"
                          className="w-px flex-1 min-h-[16px]"
                          style={{ backgroundColor: isLast ? 'transparent' : `${accent}88` }}
                        />
                      </div>
                      <Theme3DReveal
                        mode={idx % 2 === 0 ? 'door-right' : 'door-left'}
                        delayMs={idx * 70}
                        reducedMotion={prefersReducedMotion}
                        rootRef={observerRootRef}
                        active={isCoverOpen}
                        className={isLast ? '' : 'pb-4'}
                      >
                        <Theme3DTiltCard accent={accent} isDark maxTilt={8} className="rounded-2xl">
                          <LayeredStationeryCard
                            variant="obsidian-velvet"
                            backingSheet
                            backingTilt={idx % 2 === 0 ? 1.1 : -1.1}
                            innerFrame
                            accentColorOverride={accent}
                            radiusClass="rounded-2xl"
                            innerClassName="p-5 space-y-1.5"
                          >
                            <span className="text-[11px] font-mono-data font-bold tabular-nums" style={{ color: accent }}>
                              {item.year}
                            </span>
                            <h3
                              className="text-xl font-semibold"
                              style={{ fontFamily: activeFont.displayFont }}
                            >
                              {item.title}
                            </h3>
                            <p className="text-xs leading-relaxed" style={{ color: muted }}>
                              {item.story}
                            </p>
                          </LayeredStationeryCard>
                        </Theme3DTiltCard>
                      </Theme3DReveal>
                    </div>
                  );
                })}
              </div>
            </section>
          </Theme3DReveal>
        )}

        {/* 8. Museum-Framed HD Gallery */}
        {feat.showGallery && hdPhotos.length > 0 && (
          <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <section id="inv-sec-gallery" className="space-y-5">
              <div className="text-center space-y-1">
                <p className="text-[11px] uppercase tracking-[0.28em]" style={{ color: accent }}>
                  Potret Eksklusif
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-semibold yc-gold-text-foil"
                  style={{ fontFamily: activeFont.displayFont }}
                >
                  {feat.galleryHeading}
                </h2>
              </div>

              <div className="grid grid-cols-2 @lg:grid-cols-3 gap-2.5 @lg:gap-3.5">
                {hdPhotos.map((url, idx) => (
                  <Theme3DTiltCard
                    key={`${url}-${idx}`}
                    accent={accent}
                    isDark
                    maxTilt={11}
                    className={`rounded-2xl ${galleryUsesHeroSpan && idx === 0 ? 'col-span-2 aspect-[16/10]' : 'aspect-[4/5]'}`}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(url)}
                      className="group relative w-full h-full overflow-hidden rounded-2xl border p-1.5 cursor-pointer focus-visible:outline-2"
                      style={{
                        background: 'linear-gradient(155deg, #252018 0%, #0E0E10 100%)',
                        borderColor: `${accent}62`,
                        boxShadow: '0 22px 44px -16px rgba(0,0,0,0.88), inset 0 1px 0 rgba(252,231,166,0.28)',
                        outlineColor: accent,
                      }}
                    >
                      <div className="w-full h-full overflow-hidden rounded-xl">
                        <ResilientImage
                          src={url}
                          alt={`Galeri ${idx + 1}`}
                          className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-108"
                        />
                      </div>
                    </button>
                  </Theme3DTiltCard>
                ))}
              </div>
            </section>
          </Theme3DReveal>
        )}

        {/* 9. Digital Envelope — Obsidian 24K Gold Centurion-Style Bank Cards */}
        {(feat.showDigitalEnvelope || feat.showGiftRegistry) && (
          <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <section id="inv-sec-gift" className="space-y-5">
              <div className="text-center space-y-1">
                <p className="text-[11px] uppercase tracking-[0.28em]" style={{ color: accent }}>
                  Wedding Gift
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-semibold yc-gold-text-foil"
                  style={{ fontFamily: activeFont.displayFont }}
                >
                  {feat.envelopeHeading}
                </h2>
              </div>

              {feat.showDigitalEnvelope && invitation.bankAccounts.length > 0 && (
                <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 items-stretch">
                  {invitation.bankAccounts.map((bank) => (
                    <Theme3DTiltCard key={bank.id} accent={accent} isDark maxTilt={10} className="h-full rounded-2xl">
                      <MetallicBankCard
                        finish="obsidian-gold-black"
                        bankName={bank.bankName}
                        accountNumber={bank.accountNumber}
                        accountHolder={bank.accountHolder}
                        isCopied={copiedId === bank.id}
                        copyLabel={feat.envelopeCopyLabel}
                        onCopy={() => void handleCopy(bank.id, bank.accountNumber)}
                      />
                    </Theme3DTiltCard>
                  ))}
                </div>
              )}

              {feat.showGiftRegistry && invitation.giftAddress.address && (
                <Theme3DTiltCard accent={accent} isDark maxTilt={7} className="rounded-3xl">
                  <LayeredStationeryCard
                    variant="obsidian-velvet"
                    backingSheet
                    backingTilt={-1.0}
                    innerFrame
                    accentColorOverride={accent}
                    innerClassName="p-4 @lg:p-6 flex flex-col @lg:flex-row @lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider" style={{ color: accent }}>
                        <Package className="w-4 h-4" />
                        <span>{feat.giftRegistryHeading}</span>
                      </div>
                      <p className="text-sm font-semibold">
                        {invitation.giftAddress.recipient} ({invitation.giftAddress.phone})
                      </p>
                      <p className="text-xs" style={{ color: muted }}>
                        {invitation.giftAddress.address}
                      </p>
                      {feat.giftRegistryNote && (
                        <p className="text-[11px] italic pt-0.5" style={{ color: muted }}>
                          {feat.giftRegistryNote}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy(
                          'gift-address',
                          `${invitation.giftAddress.recipient} - ${invitation.giftAddress.phone}\n${invitation.giftAddress.address}`
                        )
                      }
                      className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-full text-xs font-bold cursor-pointer"
                      style={{
                        background:
                          copiedId === 'gift-address'
                            ? 'linear-gradient(135deg, #F5DA82 0%, #D4AF37 100%)'
                            : 'rgba(212,175,55,0.16)',
                        color: copiedId === 'gift-address' ? accentInk : '#FCE7A6',
                        border: `1px solid ${accent}66`,
                      }}
                    >
                      {copiedId === 'gift-address' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === 'gift-address' ? 'Disalin' : feat.giftCopyLabel}</span>
                    </button>
                  </LayeredStationeryCard>
                </Theme3DTiltCard>
              )}
            </section>
          </Theme3DReveal>
        )}

        {/* 10. RSVP + Replies + Stickers */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <LayeredStationeryCard
            variant="obsidian-velvet"
            backingSheet
            backingTilt={1.0}
            innerFrame={false}
            accentColorOverride={accent}
            innerClassName="p-2.5 @lg:p-4"
          >
            <ThemeRsvpSection
              engine={engine}
              allowRepliesAndStickers
              surfaceBg="rgba(20,19,21,0.92)"
              altBg={alt}
              border={border}
              text={text}
              muted={muted}
              accent={accent}
              accentInk={accentInk}
              headingClass="text-3xl @lg:text-4xl font-semibold"
            />
          </LayeredStationeryCard>
        </Theme3DReveal>

        <LayeredStationeryCard
          id="inv-sec-footer"
          variant="obsidian-velvet"
          innerFrame
          cornerBrackets
          bracketColor={accent}
          accentColorOverride={accent}
          radiusClass="rounded-3xl"
          innerClassName="px-5 @lg:px-6 py-7 @lg:py-8 text-center space-y-3"
        >
          <KintsugiGoldSeamDivider color={accent} />
          <p
            className="text-3xl @lg:text-4xl font-semibold yc-gold-text-foil"
            style={{ fontFamily: activeFont.displayFont }}
          >
            {invitation.groom.nickname} &amp; {invitation.bride.nickname}
          </p>
          <p className="text-xs max-w-sm mx-auto" style={{ color: muted }}>
            Suatu kehormatan bagi kami apabila Anda berkenan hadir dan memberikan doa restu.
          </p>
          <p className="text-[11px] opacity-65 pt-2" style={{ color: muted }}>
            Undangan digital oleh YouthCreative
          </p>
        </LayeredStationeryCard>
        </main>
      </div>

      <ThemeFloatingDock
        engine={engine}
        embedded={embedded}
        isDark
        surfaceBg={surface}
        border={`${accent}62`}
        text={text}
        accent={accent}
        accentInk={accentInk}
        kintsugiAccentPresets={KINTSUGI_ACCENT_PRESETS_OBSIDIAN}
      />
    </div>
  );
};
