import React from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  Download,
  ExternalLink,
  Heart,
  Instagram,
  MailOpen,
  MapPin,
} from 'lucide-react';
import texSoraMinimal from '../../assets/images/tex_sora_minimal_1798542348404.jpg';
import { formatIndonesianDate } from '../../lib/storage';
import { ResilientImage } from '../ResilientImage';
import {
  ThemeFloatingDock,
  ThemeRsvpSection,
  ThemeShareFooterButton,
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

export const SoraMinimalTheme: React.FC<ThemeComponentProps> = (props) => {
  const engine = useInvitationEngine(props, 'sora');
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

  const bg = '#FAF9F6';
  const surface = '#FFFDF9';
  const alt = '#F2ECE0';
  const text = '#24211D';
  const muted = '#5F564A';
  const accent = theme.customDesign?.accentColor || '#B58E5A';
  const accentInk = '#FFFFFF';
  const border = '#DFD5BF';
  const initials = `${(invitation.groom.nickname[0] || 'S').toUpperCase()}&${(invitation.bride.nickname[0] || 'M').toUpperCase()}`;

  const eventsList = [
    { key: 'akad', ...invitation.akad },
    { key: 'resepsi', ...invitation.resepsi },
  ];

  const basicPhotos = invitation.galleryPhotos.filter(Boolean).slice(0, 6);
  const hasOddPhotos = basicPhotos.length > 1 && basicPhotos.length % 2 === 1;

  return (
    <div
      className={`${
        embedded ? 'relative h-full w-full overflow-hidden' : 'relative min-h-[100dvh]'
      } antialiased selection:bg-[#C5A880]/25`}
      style={{
        backgroundColor: bg,
        color: text,
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
      }}
    >
      {/* Bespoke Travertine & Handmade Cotton Paper Backdrop */}
      <ThemeTextureBackdrop
        imageSrc={texSoraMinimal}
        baseColor={bg}
        scrimColor="rgba(250,248,243,0.62)"
        vignetteColor="rgba(232,223,205,0.48)"
        imageOpacity={0.78}
        embedded={embedded}
      />

      <ThemeScrollDepthBar
        rootRef={observerRootRef}
        accent={accent}
        secondary="#E6DEC8"
        embedded={embedded}
      />

      <Theme3DAmbientLayer
        variant="sora-minimal"
        accent={accent}
        secondary="#D8C8AE"
        reducedMotion={prefersReducedMotion}
        embedded={embedded}
      />

      {/* Opening 3D Gatefold Cover */}
      <Theme3DCoverStage
        isOpen={isCoverOpen}
        variant="sora-minimal"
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
          {/* Real photographic travertine stationery cover backdrop */}
          <img
            src={texSoraMinimal}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(64% 58% at 50% 48%, rgba(252,250,245,0.82) 0%, rgba(244,238,226,0.48) 70%, rgba(226,216,196,0.62) 100%)',
            }}
          />

          {/* Double editorial hairline */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 @lg:inset-6 rounded-2xl border"
            style={{ borderColor: `${accent}55` }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4.5 @lg:inset-8 rounded-xl border"
            style={{ borderColor: `${border}` }}
          />

          <div className="relative z-10 w-full flex items-center justify-between max-w-md mx-auto pt-1 shrink-0">
            {onNavigateHome && !embedded ? (
              <button
                type="button"
                onClick={onNavigateHome}
                className="inline-flex items-center gap-1.5 min-h-[36px] text-[11px] uppercase tracking-[0.18em] cursor-pointer hover:opacity-75 focus-visible:outline-2"
                style={{ color: text, outlineColor: accent }}
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                Katalog
              </button>
            ) : (
              <span className="w-10" />
            )}
            <span
              className="text-[10px] font-mono-data uppercase tracking-[0.28em] font-semibold"
              style={{ color: '#8A693B' }}
            >
              Sora Minimal
            </span>
            <span className="w-10" />
          </div>

          <div className={`relative z-10 max-w-sm w-full my-auto ${embedded ? 'space-y-3 py-1.5' : 'space-y-4 sm:space-y-5 py-3'}`}>
            {/* Layered arched photo with embossed wax seal */}
            <div className={`relative mx-auto ${embedded ? 'w-[96px] @lg:w-32' : 'w-28 sm:w-32'}`}>
              <div
                aria-hidden="true"
                className="absolute inset-0 rounded-t-full border"
                style={{
                  background: 'linear-gradient(145deg, #E7DEC9, #D7C8AC)',
                  borderColor: `${accent}55`,
                  transform: 'translate3d(5px, 5px, 0) rotate(2deg)',
                }}
              />
              <div
                className="relative aspect-[3/4] rounded-t-full overflow-hidden border p-1.5 shadow-[0_18px_38px_-14px_rgba(36,33,29,0.34)]"
                style={{ borderColor: accent, backgroundColor: surface }}
              >
                <ResilientImage
                  src={invitation.heroPhoto}
                  alt={`${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                  className="w-full h-full object-cover object-top rounded-t-full"
                />
              </div>
              <div className="absolute -bottom-2.5 -right-2.5">
                <EmbossedWaxSeal initials={initials} variant="champagne" size="sm" />
              </div>
            </div>

            <div className="space-y-1 pt-0.5">
              <p className="text-[10px] uppercase tracking-[0.26em] font-medium" style={{ color: '#8A693B' }}>
                The Wedding Celebration of
              </p>
              <h1
                className="text-[32px] @lg:text-5xl font-medium tracking-tight leading-[1.04] [text-wrap:balance]"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', color: text }}
              >
                {invitation.groom.nickname}{' '}
                <span className="italic font-normal" style={{ color: '#9D7845' }}>
                  &amp;
                </span>{' '}
                {invitation.bride.nickname}
              </h1>
              <div className="flex items-center justify-center gap-2.5 pt-0.5" aria-hidden="true">
                <span className="h-px w-8" style={{ backgroundColor: `${accent}66` }} />
                <span className="w-1.5 h-1.5 rotate-45" style={{ backgroundColor: accent }} />
                <span className="h-px w-8" style={{ backgroundColor: `${accent}66` }} />
              </div>
              <p className="text-[11px] tracking-[0.14em] uppercase font-medium tabular-nums" style={{ color: muted }}>
                {formattedDate}
              </p>
            </div>

            <LayeredStationeryCard
              variant="alabaster"
              radiusClass="rounded-2xl"
              innerClassName={embedded ? 'px-4 py-2.5 space-y-0.5' : 'px-4 py-3 space-y-0.5'}
              className="mx-auto max-w-[260px] @lg:max-w-xs"
              backingSheet
              backingTilt={-1.4}
              innerFrame={false}
            >
              <p className="text-[10px] uppercase tracking-[0.2em]" style={{ color: muted }}>
                Kepada Yth. Bapak/Ibu/Saudara/i
              </p>
              <p
                className="text-lg font-semibold truncate"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', color: text }}
              >
                {displayGuest}
              </p>
            </LayeredStationeryCard>

            <button
              type="button"
              onClick={handleOpenInvitation}
              className={`btn-luxury-sheen inline-flex items-center justify-center gap-2.5 px-7 rounded-full text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer transition-transform duration-200 hover:scale-[1.03] shadow-[0_14px_30px_-8px_rgba(36,33,29,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 ${
                embedded ? 'min-h-[42px]' : 'min-h-[46px]'
              }`}
              style={{
                background: 'linear-gradient(135deg, #2E2922 0%, #1B1814 100%)',
                color: '#FBF6EB',
                border: '1px solid rgba(206,174,122,0.45)',
                outlineColor: accent,
              }}
            >
              <MailOpen className="w-3.5 h-3.5 shrink-0" style={{ color: '#DFC496' }} />
              <span>Buka Undangan</span>
            </button>
          </div>

          <p className="relative z-10 text-[10px] uppercase tracking-[0.22em] pb-0.5 font-medium shrink-0" style={{ color: muted }}>
            {invitation.akad.venue}
          </p>
        </div>
      </Theme3DCoverStage>

      {/* Scrollable Main Invitation Body */}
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
          <div className="flex justify-start">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3 rounded-full text-xs font-medium hover:opacity-80 cursor-pointer border backdrop-blur-sm"
              style={{
                color: text,
                backgroundColor: 'rgba(255,253,249,0.82)',
                borderColor: border,
              }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Katalog
            </button>
          </div>
        )}

        {/* 1. Layered Tactile Editorial Hero */}
        <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section className="text-center space-y-7 pt-2">
            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.3em]" style={{ color: '#8A693B' }}>
                Undangan Pernikahan
              </p>
              <h1
                className="text-4xl @lg:text-6xl font-medium tracking-tight leading-[1.04] [text-wrap:balance]"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', color: text }}
              >
                {invitation.groom.nickname}{' '}
                <span className="italic font-normal" style={{ color: accent }}>
                  &amp;
                </span>{' '}
                {invitation.bride.nickname}
              </h1>
              <p className="text-[11px] @lg:text-xs font-medium tracking-[0.16em] uppercase tabular-nums" style={{ color: muted }}>
                {formattedDate} · {invitation.akad.venue}
              </p>
            </div>

            <Theme3DTiltCard accent={accent} maxTilt={8} className="max-w-md mx-auto rounded-3xl">
              <EditorialPhotoStack
                src={invitation.heroPhoto}
                alt={`${invitation.groom.nickname} dan ${invitation.bride.nickname}`}
                frameBg="linear-gradient(155deg, #FFFEFB 0%, #F2EBDC 100%)"
                frameBorder={`${accent}66`}
                backingBg="linear-gradient(140deg, #E2D6BD 0%, #CCBEA0 100%)"
                backingBorder="rgba(138,105,59,0.38)"
                aspectClass="aspect-[4/5]"
                imageClassName={prefersReducedMotion ? '' : 'animate-ken-burns'}
                caption={`${invitation.groom.nickname} & ${invitation.bride.nickname} · ${formattedDate}`}
                captionColor={muted}
                captionFont='"Cormorant Garamond", Georgia, serif'
                seal={<EmbossedWaxSeal initials={initials} variant="champagne" size="lg" />}
                sealPositionClass="-bottom-4 -right-2"
              />
            </Theme3DTiltCard>

            {invitation.quote.text && (
              <LayeredStationeryCard
                variant="alabaster"
                radiusClass="rounded-2xl"
                innerClassName="px-5 @lg:px-6 py-4 @lg:py-5 space-y-2"
                className="max-w-md mx-auto mt-4"
                innerFrame
              >
                <p
                  className="text-base @lg:text-lg italic leading-relaxed"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', color: text }}
                >
                  &ldquo;{invitation.quote.text}&rdquo;
                </p>
                {invitation.quote.source && (
                  <footer className="text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: '#8A693B' }}>
                    {invitation.quote.source}
                  </footer>
                )}
              </LayeredStationeryCard>
            )}
          </section>
        </Theme3DReveal>

        {/* Minimal Champagne Divider with Wax Monogram Accent */}
        <div className="flex items-center justify-center gap-3.5" aria-hidden="true">
          <span className="h-px w-20" style={{ backgroundColor: `${accent}66` }} />
          <EmbossedWaxSeal initials={initials} variant="champagne" size="sm" />
          <span className="h-px w-20" style={{ backgroundColor: `${accent}66` }} />
        </div>

        {/* 2. Couple Section — Stacked Stationery Portrait Cards */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section className="space-y-6 @lg:space-y-8 text-center">
            <div className="space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em]" style={{ color: '#8A693B' }}>
                Mempelai Berbahagia
              </p>
              <h2
                className="text-3xl @lg:text-4xl font-medium"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
              >
                {invitation.groom.nickname} &amp; {invitation.bride.nickname}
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
                  delayMs={idx * 120}
                  reducedMotion={prefersReducedMotion}
                  rootRef={observerRootRef}
                  active={isCoverOpen}
                  className="h-full"
                >
                  <Theme3DTiltCard accent={accent} maxTilt={9} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="alabaster"
                      backingSheet
                      backingTilt={tilt}
                      innerFrame
                      className="h-full"
                      innerClassName="p-6 flex flex-col items-center justify-between gap-4 text-center"
                    >
                      <div className="space-y-4">
                        <div
                          className="w-28 h-28 mx-auto rounded-full overflow-hidden border-2 p-1 shadow-[0_12px_24px_-10px_rgba(36,33,29,0.28)]"
                          style={{ borderColor: accent, backgroundColor: surface }}
                        >
                          <ResilientImage
                            src={person.photoUrl}
                            alt={person.fullName}
                            objectPosition={person.photoPosition || '50% 20%'}
                            className="w-full h-full object-cover rounded-full"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <p className="text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: '#8A693B' }}>
                            {label}
                          </p>
                          <h3
                            className="text-2xl font-semibold [text-wrap:balance]"
                            style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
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
                            color: text,
                            borderColor: border,
                            backgroundColor: 'rgba(242,236,224,0.65)',
                          }}
                        >
                          <Instagram className="w-3.5 h-3.5 shrink-0" style={{ color: '#8A693B' }} />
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

        {/* 3. Rich Contrast Statement Band — Warm Charcoal Countdown & Calendar */}
        {feat.showCountdown && (
          <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <ContrastStatementBand
              bgGradient="linear-gradient(155deg, #2D2821 0%, #1F1B16 58%, #16130F 100%)"
              borderColor="rgba(218,192,146,0.45)"
              glowColor="rgba(214,180,122,0.28)"
              accentColor="#DEC290"
              backdropSrc={texSoraMinimal}
              backdropOpacity={0.14}
              className="space-y-6 text-[#FAF5EB]"
            >
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em]" style={{ color: '#DEC290' }}>
                  Menghitung Hari Bahagia
                </p>
                <p
                  className="text-2xl @lg:text-4xl font-medium"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', color: '#FFFDF8' }}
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
                    className="rounded-xl @lg:rounded-2xl border py-3 @lg:py-3.5 px-1 @lg:px-2 shadow-[0_12px_24px_-12px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,244,218,0.18)]"
                    style={{
                      background: 'linear-gradient(180deg, rgba(255,250,238,0.11) 0%, rgba(255,250,238,0.04) 100%)',
                      borderColor: 'rgba(222,194,144,0.3)',
                    }}
                  >
                    <Theme3DFlipDigit
                      value={String(unit.val).padStart(2, '0')}
                      className="text-xl @lg:text-3xl font-semibold"
                      style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', color: '#F5DFB5' }}
                    />
                    <p className="text-[9.5px] @lg:text-[10px] uppercase tracking-[0.06em] @lg:tracking-[0.18em] text-[#D7CAB4]">
                      {unit.label}
                    </p>
                  </div>
                ))}
              </div>

              {feat.showSaveCalendar && (
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <a
                    href={googleCalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-luxury-sheen inline-flex items-center gap-1.5 px-5 min-h-[42px] rounded-full text-xs font-semibold transition-transform hover:scale-[1.02] shadow-md focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{
                      background: 'linear-gradient(135deg, #E5CC9E 0%, #C49F65 100%)',
                      color: '#211C15',
                      outlineColor: '#E5CC9E',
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
                      backgroundColor: 'rgba(255,255,255,0.06)',
                      borderColor: 'rgba(222,194,144,0.42)',
                      color: '#FAF5EB',
                      outlineColor: '#E5CC9E',
                    }}
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" style={{ color: '#DEC290' }} />
                    {feat.icsButtonLabel}
                  </button>
                </div>
              )}
            </ContrastStatementBand>
          </Theme3DReveal>
        )}

        {/* 4. Schedule & Location Maps */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section className="space-y-6">
            <div className="text-center space-y-1.5">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em]" style={{ color: '#8A693B' }}>
                Rangkaian Acara
              </p>
              <h2
                className="text-3xl @lg:text-4xl font-medium"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
              >
                Waktu &amp; Tempat
              </h2>
            </div>

            <div className="grid grid-cols-1 @lg:grid-cols-2 gap-5 items-stretch">
              {eventsList.map((ev, idx) => (
                <Theme3DReveal
                  key={ev.key}
                  mode={idx === 0 ? 'door-left' : 'door-right'}
                  delayMs={idx * 100}
                  reducedMotion={prefersReducedMotion}
                  rootRef={observerRootRef}
                  active={isCoverOpen}
                  className="h-full"
                >
                  <Theme3DTiltCard accent={accent} maxTilt={8} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="alabaster"
                      backingSheet
                      backingTilt={idx === 0 ? -1.4 : 1.4}
                      innerFrame
                      className="h-full"
                      innerClassName="p-6 space-y-4 text-center flex flex-col justify-between"
                    >
                      <div className="space-y-2.5">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: '#8A693B' }}>
                          {ev.label}
                        </p>
                        <p
                          className="text-2xl font-medium"
                          style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                        >
                          {formatIndonesianDate(ev.date)}
                        </p>
                        <p className="text-xs font-mono-data font-medium tabular-nums" style={{ color: muted }}>
                          {ev.startTime} – {ev.endTime} WIB
                        </p>
                        <div className="pt-3 border-t space-y-1" style={{ borderColor: border }}>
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
                          className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-full text-xs font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 shadow-sm"
                          style={{
                            background: 'linear-gradient(135deg, #2D2821 0%, #1C1814 100%)',
                            color: '#FBF6EB',
                            outlineColor: accent,
                          }}
                        >
                          <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: '#DEC290' }} />
                          {feat.mapsButtonLabel}
                          <ExternalLink className="w-3 h-3 opacity-75 shrink-0" />
                        </a>
                      )}
                    </LayeredStationeryCard>
                  </Theme3DTiltCard>
                </Theme3DReveal>
              ))}
            </div>
          </section>
        </Theme3DReveal>

        {/* 5. Framed Gallery Prints */}
        {feat.showGallery && basicPhotos.length > 0 && (
          <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <section className="space-y-6">
              <div className="text-center space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em]" style={{ color: '#8A693B' }}>
                  Potret Momen
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-medium"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  Galeri
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2.5 @lg:gap-4">
                {basicPhotos.map((url, idx) => (
                  <Theme3DTiltCard
                    key={`${url}-${idx}`}
                    accent={accent}
                    maxTilt={10}
                    className={`rounded-2xl ${hasOddPhotos && idx === 0 ? 'col-span-2 aspect-[16/10]' : 'aspect-[4/5]'}`}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(url)}
                      className="group relative w-full h-full overflow-hidden rounded-2xl border p-1.5 cursor-pointer focus-visible:outline-2"
                      style={{
                        background: 'linear-gradient(155deg, #FFFEFB 0%, #EFE8DA 100%)',
                        borderColor: `${accent}52`,
                        boxShadow: '0 18px 34px -16px rgba(36,33,29,0.28), inset 0 1px 0 rgba(255,255,255,0.9)',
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

        {/* 6. Digital Envelope — Metallic Privilege Cards */}
        {feat.showDigitalEnvelope && invitation.bankAccounts.length > 0 && (
          <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <section className="space-y-6">
              <div className="text-center space-y-1.5">
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em]" style={{ color: '#8A693B' }}>
                  Tanda Kasih
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-medium"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  Amplop Digital
                </h2>
                <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: muted }}>
                  Doa restu Anda merupakan karunia terindah. Apabila berkenan memberi tanda kasih, silakan melalui rekening berikut.
                </p>
              </div>

              <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 items-stretch">
                {invitation.bankAccounts.map((bank) => (
                  <Theme3DTiltCard key={bank.id} accent={accent} maxTilt={9} className="h-full rounded-2xl">
                    <MetallicBankCard
                      finish="champagne-metal"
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
            </section>
          </Theme3DReveal>
        )}

        {/* 7. RSVP & Wishes inside layered stationery card */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <LayeredStationeryCard
            variant="alabaster"
            backingSheet
            backingTilt={-1.0}
            innerFrame={false}
            innerClassName="p-2.5 @lg:p-4"
          >
            <ThemeRsvpSection
              engine={engine}
              allowRepliesAndStickers={false}
              surfaceBg="rgba(255,253,249,0.9)"
              altBg={alt}
              border={border}
              text={text}
              muted={muted}
              accent={accent}
              accentInk={accentInk}
              headingClass="text-3xl @lg:text-4xl font-medium"
            />
          </LayeredStationeryCard>
        </Theme3DReveal>

        {/* Closing Footer Card */}
        <LayeredStationeryCard
          variant="alabaster"
          innerFrame
          radiusClass="rounded-3xl"
          innerClassName="px-5 @lg:px-6 py-7 @lg:py-8 text-center space-y-3"
        >
          <Heart className="w-4 h-4 mx-auto" style={{ color: accent }} />
          <p
            className="text-3xl @lg:text-4xl font-medium"
            style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
          >
            {invitation.groom.nickname} &amp; {invitation.bride.nickname}
          </p>
          <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: muted }}>
            Merupakan kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir memberikan doa restu.
          </p>
          <div className="pt-1">
            <ThemeShareFooterButton
              engine={engine}
              bg="rgba(255,253,249,0.9)"
              border={border}
              text={text}
              accent={accent}
            />
          </div>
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
