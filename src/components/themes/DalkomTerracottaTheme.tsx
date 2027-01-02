import React from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  Check,
  Copy,
  Download,
  ExternalLink,
  Heart,
  Instagram,
  MailOpen,
  MapPin,
  Package,
} from 'lucide-react';
import texDalkomTerracotta from '../../assets/images/tex_dalkom_terracotta_1798542350598.jpg';
import { formatIndonesianDate } from '../../lib/storage';
import { ResilientImage } from '../ResilientImage';
import {
  resolveThemeVisuals,
  ThemeEmbeddedMap,
  ThemeFloatingDock,
  ThemeRsvpSection,
  useInvitationEngine,
} from './shared';
import {
  ContrastStatementBand,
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

export const DalkomTerracottaTheme: React.FC<ThemeComponentProps> = (props) => {
  const engine = useInvitationEngine(props, 'dalkom');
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
    bg: '#F6ECE4',
    surface: '#FFFBF7',
    alt: '#EEDFD3',
    text: '#361F17',
    muted: '#6D4E42',
    accent: '#B25236',
    accentInk: '#FFFFFF',
    border: '#DFC6B5',
  });
  const clay = '#D49A76';
  const initials = `${(invitation.groom.nickname[0] || 'D').toUpperCase()}&${(invitation.bride.nickname[0] || 'T').toUpperCase()}`;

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
      {/* Bespoke Tuscan Limewash Plaster & Terracotta Sunlight Backdrop */}
      <ThemeTextureBackdrop
        imageSrc={texDalkomTerracotta}
        baseColor={bg}
        scrimColor="rgba(250,242,234,0.58)"
        vignetteColor="rgba(218,186,164,0.48)"
        imageOpacity={0.82}
        embedded={embedded}
      />

      <ThemeScrollDepthBar rootRef={observerRootRef} accent={accent} secondary={clay} embedded={embedded} />
      <Theme3DAmbientLayer
        variant="dalkom-terracotta"
        accent={accent}
        secondary={clay}
        reducedMotion={prefersReducedMotion}
        embedded={embedded}
      />

      {/* 3D Double-Leaf Editorial Opening Cover */}
      <Theme3DCoverStage
        isOpen={isCoverOpen}
        variant="dalkom-terracotta"
        bgColor={bg}
        accent={accent}
        border={border}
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
            src={texDalkomTerracotta}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(64% 58% at 50% 48%, rgba(252,244,236,0.78) 0%, rgba(235,212,194,0.44) 72%, rgba(190,136,106,0.54) 100%)',
            }}
          />

          <div className="relative z-10 w-full flex items-center justify-between max-w-md mx-auto shrink-0">
            {onNavigateHome && !embedded ? (
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex items-center gap-1.5 min-h-[36px] text-xs font-medium cursor-pointer hover:opacity-75 focus-visible:outline-2"
                style={{ color: text, outlineColor: accent }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Katalog
              </button>
            ) : (
              <span className="w-10" />
            )}
            <span className="text-[10px] uppercase tracking-[0.28em] font-semibold" style={{ color: accent }}>
              Dalkom Terracotta
            </span>
            <span className="w-10" />
          </div>

          <div className={`relative z-10 max-w-sm w-full my-auto ${embedded ? 'space-y-3 py-1.5' : 'space-y-4 py-2'}`}>
            <Theme3DTiltCard accent={clay} maxTilt={11} className={`mx-auto w-full ${embedded ? 'max-w-[186px] @lg:max-w-[248px]' : 'max-w-[216px] sm:max-w-[248px]'}`}>
              <div className="relative -rotate-1">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-2xl border"
                  style={{
                    background: 'linear-gradient(145deg, #E2B89C, #C88C6B)',
                    borderColor: 'rgba(178,82,54,0.35)',
                    transform: 'translate3d(5px, 5px, 0) rotate(2.2deg)',
                  }}
                />
                <div
                  className="relative w-full rounded-2xl border p-2 @lg:p-3 shadow-[0_18px_36px_-14px_rgba(78,34,20,0.36)]"
                  style={{ backgroundColor: surface, borderColor: border }}
                >
                  <div className="aspect-[4/3] overflow-hidden rounded-xl">
                    <ResilientImage
                      src={invitation.heroPhoto}
                      alt={`${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                      className="w-full h-full object-cover object-top"
                    />
                  </div>
                  <p
                    className="pt-1.5 text-[11px] italic tabular-nums"
                    style={{ fontFamily: '"Playfair Display", Georgia, serif', color: muted }}
                  >
                    {formattedDate}
                  </p>
                </div>
                <div className="absolute -bottom-2.5 -right-2.5">
                  <EmbossedWaxSeal initials={initials} variant="terracotta" size="sm" fontFamily='"Playfair Display", Georgia, serif' />
                </div>
              </div>
            </Theme3DTiltCard>

            <div className="space-y-1 pt-0.5">
              <p className="text-[10px] uppercase tracking-[0.26em] font-semibold" style={{ color: accent }}>
                Editorial Wedding
              </p>
              <h1
                className="text-[28px] @lg:text-5xl font-semibold tracking-tight leading-[1.06] [text-wrap:balance]"
                style={{ fontFamily: '"Playfair Display", Georgia, serif', color: text }}
              >
                {invitation.groom.nickname}{' '}
                <span className="italic font-normal" style={{ color: accent }}>
                  &amp;
                </span>{' '}
                {invitation.bride.nickname}
              </h1>
            </div>

            <LayeredStationeryCard
              variant="terracotta-plaster"
              backingSheet
              backingTilt={1.4}
              innerFrame={false}
              radiusClass="rounded-2xl"
              innerClassName={embedded ? 'px-4 py-2.5 space-y-0.5' : 'px-4 py-3 space-y-0.5'}
              className="mx-auto max-w-[260px] @lg:max-w-xs"
            >
              <p className="text-[10px] uppercase tracking-[0.2em]" style={{ color: muted }}>
                Undangan Spesial Untuk
              </p>
              <p
                className="text-lg font-semibold truncate"
                style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
              >
                {displayGuest}
              </p>
            </LayeredStationeryCard>

            <button
              type="button"
              onClick={handleOpenInvitation}
              className={`btn-luxury-sheen w-full max-w-[260px] @lg:max-w-xs mx-auto inline-flex items-center justify-center gap-2 px-6 rounded-xl text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer transition-transform duration-200 hover:scale-[1.03] shadow-[0_14px_30px_-8px_rgba(96,38,20,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 ${
                embedded ? 'min-h-[42px]' : 'min-h-[46px]'
              }`}
              style={{
                background: 'linear-gradient(135deg, #BA5A3D 0%, #833620 100%)',
                color: accentInk,
                border: '1px solid rgba(242,202,174,0.45)',
                outlineColor: accent,
              }}
            >
              <MailOpen className="w-3.5 h-3.5 shrink-0" />
              <span>Buka Undangan</span>
            </button>
          </div>

          <p className="relative z-10 text-[11px] font-medium shrink-0" style={{ color: text }}>
            {invitation.akad.venue}
          </p>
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
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full border text-xs font-medium hover:opacity-80 cursor-pointer backdrop-blur-sm"
              style={{
                color: text,
                borderColor: border,
                backgroundColor: 'rgba(255,251,247,0.82)',
              }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Katalog
            </button>
          </div>
        )}

        {/* 1. Magazine Editorial Split Hero */}
        <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section id="inv-sec-hero" className="space-y-6">
            <Theme3DTiltCard accent={clay} maxTilt={7} className="rounded-3xl">
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 rounded-3xl border"
                  style={{
                    background: 'linear-gradient(145deg, #E2B89C 0%, #CC9272 100%)',
                    borderColor: 'rgba(178,82,54,0.34)',
                    transform: 'translate3d(4px, 5px, 0) rotate(1deg)',
                  }}
                />
                <div
                  className="relative rounded-3xl border overflow-hidden grid grid-cols-1 @lg:grid-cols-[1.06fr_1fr] items-stretch shadow-[0_26px_54px_-20px_rgba(82,36,20,0.32)]"
                  style={{
                    background: 'linear-gradient(155deg, rgba(255,252,248,0.98) 0%, rgba(244,228,214,0.96) 100%)',
                    borderColor: `${accent}48`,
                  }}
                >
                  <div className="p-5 @lg:p-8 flex flex-col justify-between gap-4 @lg:gap-5 text-left relative">
                    <div className="space-y-2 @lg:space-y-2.5">
                      <span
                        className="inline-block text-[10px] font-semibold uppercase tracking-[0.26em]"
                        style={{ color: accent }}
                      >
                        Save The Date
                      </span>
                      <h1
                        className="text-3xl @lg:text-5xl font-semibold leading-[1.04] [text-wrap:balance]"
                        style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                      >
                        {invitation.groom.nickname}
                        <span className="block italic font-normal text-xl @lg:text-2xl my-0.5" style={{ color: accent }}>
                          &amp;
                        </span>
                        {invitation.bride.nickname}
                      </h1>
                    </div>

                    <div className="flex items-end justify-between gap-3 pt-3 border-t" style={{ borderColor: border }}>
                      <div className="space-y-0.5">
                        <p className="text-xs font-semibold tabular-nums">{formattedDate}</p>
                        <p className="text-xs" style={{ color: muted }}>
                          {invitation.akad.venue}
                        </p>
                      </div>
                      <EmbossedWaxSeal
                        initials={initials}
                        variant="terracotta"
                        size="sm"
                        fontFamily='"Playfair Display", Georgia, serif'
                      />
                    </div>
                  </div>

                  <div className="aspect-[4/3] @lg:aspect-auto @lg:min-h-[340px] w-full h-full overflow-hidden relative">
                    <ResilientImage
                      src={invitation.heroPhoto}
                      alt={`${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                      className={`w-full h-full object-cover object-top ${prefersReducedMotion ? '' : 'animate-ken-burns'}`}
                    />
                  </div>
                </div>
              </div>
            </Theme3DTiltCard>

            {invitation.quote.text && (
              <LayeredStationeryCard
                id="inv-sec-quote"
                variant="terracotta-plaster"
                backingSheet
                backingTilt={-1.1}
                innerFrame
                radiusClass="rounded-2xl"
                innerClassName="p-5 @lg:p-6 text-center space-y-2"
              >
                <p
                  className="text-base @lg:text-lg italic leading-relaxed"
                  style={{ fontFamily: '"Lora", Georgia, serif' }}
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
          <section id="inv-sec-couple" className="space-y-6">
            <div className="text-center space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
                Pasangan Mempelai
              </p>
              <h2
                className="text-3xl @lg:text-4xl font-semibold"
                style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
              >
                Kami yang Berbahagia
              </h2>
            </div>

            <div className="grid grid-cols-1 @lg:grid-cols-2 gap-5 @lg:gap-6 items-stretch">
              {[
                { label: 'Groom', person: invitation.groom, tilt: -1.5 },
                { label: 'Bride', person: invitation.bride, tilt: 1.5 },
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
                  <Theme3DTiltCard accent={clay} maxTilt={9} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="terracotta-plaster"
                      backingSheet
                      backingTilt={tilt}
                      innerFrame
                      className="h-full"
                      innerClassName="p-6 flex flex-col items-center justify-between gap-4 text-center"
                    >
                      <div className="space-y-4">
                        <div
                          className="aspect-square w-28 @lg:w-32 mx-auto rounded-2xl overflow-hidden border-2 p-1 shadow-[0_12px_24px_-10px_rgba(84,34,18,0.3)]"
                          style={{ borderColor: clay, backgroundColor: surface }}
                        >
                          <ResilientImage
                            src={person.photoUrl}
                            alt={person.fullName}
                            objectPosition={person.photoPosition || '50% 20%'}
                            className="w-full h-full object-cover rounded-xl"
                          />
                        </div>
                        <div className="space-y-1">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: accent }}>
                            {label}
                          </p>
                          <h3
                            className="text-2xl font-semibold [text-wrap:balance]"
                            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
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
                          className="inline-flex items-center gap-1.5 min-h-[34px] px-3.5 rounded-full border text-xs font-medium hover:opacity-80"
                          style={{
                            color: accent,
                            borderColor: border,
                            backgroundColor: 'rgba(238,223,211,0.72)',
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

        {/* 3. Rich Contrast Statement Band — Roasted Terracotta Espresso Countdown */}
        {feat.showCountdown && (
          <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <ContrastStatementBand
              id="inv-sec-countdown"
              bgGradient="linear-gradient(155deg, #7A3824 0%, #572517 58%, #3B180F 100%)"
              borderColor="rgba(234,186,150,0.48)"
              glowColor="rgba(216,163,130,0.34)"
              accentColor="#EFC3A0"
              backdropSrc={texDalkomTerracotta}
              backdropOpacity={0.2}
              className="space-y-6 text-[#FFF4EC]"
            >
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em]" style={{ color: '#F2C7A6' }}>
                  Counting Down To Forever
                </p>
                <p
                  className="text-2xl @lg:text-4xl font-semibold text-[#FFF8F2]"
                  style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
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
                    className="rounded-xl @lg:rounded-2xl border py-3 @lg:py-3.5 px-1 @lg:px-2 shadow-[0_12px_24px_-12px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,226,204,0.2)]"
                    style={{
                      background: 'linear-gradient(180deg, rgba(255,244,236,0.14) 0%, rgba(255,244,236,0.05) 100%)',
                      borderColor: 'rgba(239,195,160,0.36)',
                    }}
                  >
                    <p
                      className="text-xl @lg:text-3xl font-bold"
                      style={{ fontFamily: '"Playfair Display", Georgia, serif', color: '#FBDCC3' }}
                    >
                      <Theme3DFlipDigit value={String(unit.val).padStart(2, '0')} />
                    </p>
                    <p className="text-[9.5px] @lg:text-[10px] uppercase tracking-[0.06em] @lg:tracking-wider text-[#EAD0BE]">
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
                    className="btn-luxury-sheen inline-flex items-center gap-1.5 px-5 min-h-[42px] rounded-xl text-xs font-semibold transition-transform hover:scale-[1.02] shadow-md focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{
                      background: 'linear-gradient(135deg, #F4D2B5 0%, #D99F75 100%)',
                      color: '#3B180F',
                      outlineColor: '#F4D2B5',
                    }}
                  >
                    <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
                    {feat.calendarButtonLabel}
                  </a>
                  <button
                    type="button"
                    onClick={downloadIcs}
                    className="inline-flex items-center gap-1.5 px-5 min-h-[42px] rounded-xl border text-xs font-semibold cursor-pointer hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{
                      backgroundColor: 'rgba(255,255,255,0.08)',
                      borderColor: 'rgba(239,195,160,0.44)',
                      color: '#FFF4EC',
                      outlineColor: '#F4D2B5',
                    }}
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" style={{ color: '#F2C7A6' }} />
                    {feat.icsButtonLabel}
                  </button>
                </div>
              )}
            </ContrastStatementBand>
          </Theme3DReveal>
        )}

        {/* 4. Events & Embedded Map */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section id="inv-sec-events" className="space-y-6">
            <div className="text-center space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
                Acara Pernikahan
              </p>
              <h2
                className="text-3xl @lg:text-4xl font-semibold"
                style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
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
                  <Theme3DTiltCard accent={clay} maxTilt={8} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="terracotta-plaster"
                      backingSheet
                      backingTilt={idx === 0 ? -1.4 : 1.4}
                      innerFrame
                      className="h-full"
                      innerClassName="p-6 space-y-4 flex flex-col justify-between"
                    >
                      <div className="space-y-2">
                        <p
                          className="text-[11px] font-semibold uppercase tracking-[0.22em]"
                          style={{ color: accent }}
                        >
                          {ev.label}
                        </p>
                        <p
                          className="text-2xl font-semibold"
                          style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                        >
                          {formatIndonesianDate(ev.date)}
                        </p>
                        <p className="text-xs font-mono-data tabular-nums" style={{ color: muted }}>
                          {ev.startTime} – {ev.endTime} WIB
                        </p>
                        <div className="pt-2.5 border-t space-y-0.5" style={{ borderColor: border }}>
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
                          className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-xl text-xs font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 shadow-sm"
                          style={{
                            background: 'linear-gradient(135deg, #B8593E 0%, #833620 100%)',
                            color: '#FFFFFF',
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

            <Theme3DTiltCard accent={clay} gentle glare={false} className="rounded-3xl">
              <LayeredStationeryCard
                id="inv-sec-maps"
                variant="terracotta-plaster"
                innerFrame={false}
                innerClassName="p-3 space-y-2"
              >
                <ThemeEmbeddedMap
                  mapsUrl={invitation.resepsi.mapsUrl || invitation.akad.mapsUrl}
                  venue={invitation.resepsi.venue || invitation.akad.venue}
                  address={invitation.resepsi.address || invitation.akad.address}
                  border={border}
                />
                <p className="text-[11px] text-center font-medium" style={{ color: muted }}>
                  Peta Lokasi: {invitation.resepsi.venue || invitation.akad.venue}
                </p>
              </LayeredStationeryCard>
            </Theme3DTiltCard>
          </section>
        </Theme3DReveal>

        {/* 5. Love Story Timeline */}
        {feat.showLoveStory && invitation.loveStory.length > 0 && (
          <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <section id="inv-sec-story" className="space-y-6">
              <div className="text-center space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
                  Kisah Kami
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-semibold"
                  style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                >
                  Love Story
                </h2>
              </div>

              <div className="space-y-0">
                {invitation.loveStory.map((item, idx) => {
                  const isLast = idx === invitation.loveStory.length - 1;
                  return (
                    <div key={item.id} className="grid grid-cols-[52px_18px_1fr] gap-x-2.5 items-stretch">
                      <div className="pt-4 text-right">
                        <span className="font-mono-data text-xs font-bold tabular-nums" style={{ color: accent }}>
                          {item.year || `0${idx + 1}`}
                        </span>
                      </div>
                      <div className="flex flex-col items-center">
                        <span
                          aria-hidden="true"
                          className="w-px h-5 shrink-0"
                          style={{ backgroundColor: idx === 0 ? 'transparent' : clay }}
                        />
                        <span
                          aria-hidden="true"
                          className="w-3 h-3 rounded-full border-2 shrink-0 shadow-xs"
                          style={{ backgroundColor: accent, borderColor: surface }}
                        />
                        <span
                          aria-hidden="true"
                          className="w-px flex-1 min-h-[16px]"
                          style={{ backgroundColor: isLast ? 'transparent' : clay }}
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
                        <Theme3DTiltCard accent={clay} maxTilt={7} className="rounded-2xl">
                          <LayeredStationeryCard
                            variant="terracotta-plaster"
                            backingSheet
                            backingTilt={idx % 2 === 0 ? 1.0 : -1.0}
                            innerFrame
                            radiusClass="rounded-2xl"
                            innerClassName="p-5 space-y-1.5"
                          >
                            <h3
                              className="text-lg font-semibold"
                              style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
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

        {/* 6. HD Gallery with Warm Mounted Frames */}
        {feat.showGallery && hdPhotos.length > 0 && (
          <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <section id="inv-sec-gallery" className="space-y-5">
              <div className="text-center space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
                  Kumpulan Kenangan
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-semibold"
                  style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                >
                  {feat.galleryHeading}
                </h2>
              </div>

              <div className="grid grid-cols-2 @lg:grid-cols-3 gap-2.5 @lg:gap-3.5">
                {hdPhotos.map((url, idx) => (
                  <Theme3DTiltCard
                    key={`${url}-${idx}`}
                    accent={clay}
                    maxTilt={10}
                    className={`rounded-2xl ${
                      galleryUsesHeroSpan && idx === 0
                        ? 'col-span-2 aspect-[16/10]'
                        : 'aspect-[4/5]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(url)}
                      className="group relative w-full h-full overflow-hidden rounded-2xl border p-1.5 cursor-pointer focus-visible:outline-2"
                      style={{
                        background: 'linear-gradient(155deg, #FFFBF7 0%, #ECD7C7 100%)',
                        borderColor: `${accent}48`,
                        boxShadow: '0 18px 34px -16px rgba(82,36,20,0.3), inset 0 1px 0 rgba(255,252,246,0.9)',
                        outlineColor: accent,
                      }}
                    >
                      <div className="w-full h-full overflow-hidden rounded-xl">
                        <ResilientImage
                          src={url}
                          alt={`Foto ${idx + 1}`}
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

        {/* 7. Digital Envelope — Tuscan Copper Metal Cards + Physical Gift */}
        {(feat.showDigitalEnvelope || feat.showGiftRegistry) && (
          <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <section id="inv-sec-gift" className="space-y-5">
              <div className="text-center space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
                  Tanda Kasih
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-semibold"
                  style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
                >
                  {feat.envelopeHeading}
                </h2>
              </div>

              {feat.showDigitalEnvelope && invitation.bankAccounts.length > 0 && (
                <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 items-stretch">
                  {invitation.bankAccounts.map((bank) => (
                    <Theme3DTiltCard key={bank.id} accent={clay} maxTilt={9} className="h-full rounded-2xl">
                      <MetallicBankCard
                        finish="tuscan-copper"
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
                <Theme3DTiltCard accent={clay} maxTilt={6} className="rounded-3xl">
                  <LayeredStationeryCard
                    variant="terracotta-plaster"
                    backingSheet
                    backingTilt={1.0}
                    innerFrame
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
                      <p className="text-xs leading-relaxed" style={{ color: muted }}>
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
                      className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-xl text-xs font-semibold cursor-pointer shadow-sm"
                      style={{
                        backgroundColor: copiedId === 'gift-address' ? '#572517' : accent,
                        color: '#FFF4EC',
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

        {/* 8. RSVP + Replies & Stickers */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <LayeredStationeryCard
            variant="terracotta-plaster"
            backingSheet
            backingTilt={-1.0}
            innerFrame={false}
            innerClassName="p-2.5 @lg:p-4"
          >
            <ThemeRsvpSection
              engine={engine}
              allowRepliesAndStickers
              surfaceBg="rgba(255,251,247,0.9)"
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
          variant="terracotta-plaster"
          innerFrame
          radiusClass="rounded-3xl"
          innerClassName="px-5 @lg:px-6 py-7 @lg:py-8 text-center space-y-2.5"
        >
          <Heart className="w-4 h-4 mx-auto" style={{ color: accent }} />
          <p
            className="text-3xl @lg:text-4xl font-semibold"
            style={{ fontFamily: '"Playfair Display", Georgia, serif' }}
          >
            {invitation.groom.nickname} &amp; {invitation.bride.nickname}
          </p>
          <p className="text-xs max-w-sm mx-auto" style={{ color: muted }}>
            Terima kasih atas doa restu dan kehadiran Anda.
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
        surfaceBg={surface}
        border={border}
        text={text}
        accent={accent}
        accentInk={accentInk}
      />
    </div>
  );
};
