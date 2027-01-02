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
import texDalkomSage from '../../assets/images/tex_dalkom_sage_1798542350526.jpg';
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

const BotanicalSprig: React.FC<{ color: string; className?: string }> = ({ color, className = '' }) => (
  <svg
    viewBox="0 0 120 36"
    fill="none"
    className={`w-28 h-9 mx-auto ${className}`}
    aria-hidden="true"
  >
    <path d="M10 18H110" stroke={color} strokeOpacity="0.55" strokeWidth="1" />
    <path
      d="M60 18C55 10 47 7 41 11C45 16 53 18 60 18ZM60 18C65 10 73 7 79 11C75 16 67 18 60 18ZM60 18C55 26 47 29 41 25C45 20 53 18 60 18ZM60 18C65 26 73 29 79 25C75 20 67 18 60 18Z"
      stroke={color}
      strokeWidth="1.2"
      fill={color}
      fillOpacity="0.16"
    />
    <circle cx="60" cy="18" r="2.2" fill={color} />
  </svg>
);

export const DalkomSageTheme: React.FC<ThemeComponentProps> = (props) => {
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
    bg: '#EDEFE8',
    surface: '#FCFBF7',
    alt: '#E4E7DC',
    text: '#233025',
    muted: '#4C5B4E',
    accent: '#566A58',
    accentInk: '#FFFFFF',
    border: '#CFCBB8',
  });
  const brass = '#B5945B';
  const brassInk = '#7E602D';
  const initials = `${(invitation.groom.nickname[0] || 'D').toUpperCase()}&${(invitation.bride.nickname[0] || 'S').toUpperCase()}`;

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
      {/* Bespoke Sage Linen & Botanical Corner Frame Backdrop */}
      <ThemeTextureBackdrop
        imageSrc={texDalkomSage}
        baseColor={bg}
        scrimColor="rgba(244,243,236,0.58)"
        vignetteColor="rgba(206,214,199,0.46)"
        imageOpacity={0.82}
        embedded={embedded}
      />

      <ThemeScrollDepthBar rootRef={observerRootRef} accent={accent} secondary={brass} embedded={embedded} />
      <Theme3DAmbientLayer
        variant="dalkom-sage"
        accent={accent}
        secondary={brass}
        reducedMotion={prefersReducedMotion}
        embedded={embedded}
      />

      {/* 3D Double-Leaf Botanical Opening Cover */}
      <Theme3DCoverStage
        isOpen={isCoverOpen}
        variant="dalkom-sage"
        bgColor={bg}
        accent={brass}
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
            src={texDalkomSage}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(64% 58% at 50% 48%, rgba(249,248,242,0.78) 0%, rgba(232,235,224,0.42) 72%, rgba(190,200,182,0.54) 100%)',
            }}
          />

          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 @lg:inset-6 rounded-t-[136px] rounded-b-3xl border"
            style={{ borderColor: brass, opacity: 0.56 }}
          />

          <div className="relative z-10 w-full flex items-center justify-between max-w-md mx-auto pt-1 shrink-0">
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
            <span className="text-[10px] uppercase tracking-[0.28em] font-semibold" style={{ color: brassInk }}>
              Dalkom Sage
            </span>
            <span className="w-10" />
          </div>

          <div className={`relative z-10 max-w-sm w-full my-auto ${embedded ? 'space-y-3 py-1.5' : 'space-y-4 py-2'}`}>
            <Theme3DTiltCard accent={brass} maxTilt={10} className={`mx-auto ${embedded ? 'w-[94px] @lg:w-32' : 'w-28 sm:w-32'}`}>
              <div className="relative">
                <div
                  aria-hidden="true"
                  className="absolute inset-0 rounded-t-full border"
                  style={{
                    background: 'linear-gradient(145deg, #D5DCCE, #BCC6B5)',
                    borderColor: `${accent}48`,
                    transform: 'translate3d(5px, 5px, 0) rotate(2deg)',
                  }}
                />
                <div
                  className="relative aspect-[3/4] rounded-t-full overflow-hidden border p-1.5 shadow-[0_18px_36px_-14px_rgba(35,48,37,0.34)]"
                  style={{ borderColor: brass, backgroundColor: surface }}
                >
                  <ResilientImage
                    src={invitation.heroPhoto}
                    alt={`${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                    className="w-full h-full object-cover object-top rounded-t-full"
                  />
                </div>
                <div className="absolute -bottom-2.5 -right-2.5">
                  <EmbossedWaxSeal initials={initials} variant="sage" size="sm" />
                </div>
              </div>
            </Theme3DTiltCard>

            <div className="space-y-1 pt-0.5">
              <p className="text-[10px] uppercase tracking-[0.26em] font-semibold" style={{ color: accent }}>
                Undangan Pernikahan
              </p>
              <h1
                className="text-[32px] @lg:text-5xl font-medium leading-[1.06] [text-wrap:balance]"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', color: text }}
              >
                {invitation.groom.nickname}{' '}
                <span className="italic" style={{ color: brassInk }}>
                  &amp;
                </span>{' '}
                {invitation.bride.nickname}
              </h1>
              <p className="text-[11px] font-medium tabular-nums" style={{ color: muted }}>
                {formattedDate}
              </p>
            </div>

            <LayeredStationeryCard
              variant="sage-linen"
              backingSheet
              backingTilt={-1.4}
              innerFrame={false}
              radiusClass="rounded-2xl"
              innerClassName={embedded ? 'px-4 py-2.5 space-y-0.5' : 'px-4 py-3 space-y-0.5'}
              className="mx-auto max-w-[260px] @lg:max-w-xs"
            >
              <p className="text-[10px] uppercase tracking-[0.22em]" style={{ color: muted }}>
                Kepada Tamu Undangan
              </p>
              <p
                className="text-lg font-semibold truncate"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
              >
                {displayGuest}
              </p>
            </LayeredStationeryCard>

            <button
              type="button"
              onClick={handleOpenInvitation}
              className={`btn-luxury-sheen w-full max-w-[260px] @lg:max-w-xs mx-auto inline-flex items-center justify-center gap-2 px-6 rounded-full text-xs font-semibold uppercase tracking-[0.16em] cursor-pointer transition-transform duration-200 hover:scale-[1.03] shadow-[0_14px_30px_-8px_rgba(35,48,37,0.42)] focus-visible:outline-2 focus-visible:outline-offset-2 ${
                embedded ? 'min-h-[42px]' : 'min-h-[46px]'
              }`}
              style={{
                background: 'linear-gradient(135deg, #4E6350 0%, #2F3E31 100%)',
                color: accentInk,
                border: `1px solid ${brass}80`,
                outlineColor: accent,
              }}
            >
              <MailOpen className="w-3.5 h-3.5 shrink-0" style={{ color: '#E8D2A3' }} />
              <span>Buka Undangan</span>
            </button>
          </div>

          <div className="relative z-10 shrink-0">
            <BotanicalSprig color={brassInk} className={embedded ? 'h-7' : ''} />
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
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full border text-xs font-medium hover:opacity-80 cursor-pointer backdrop-blur-sm"
              style={{
                color: text,
                borderColor: border,
                backgroundColor: 'rgba(252,251,247,0.82)',
              }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Katalog
            </button>
          </div>
        )}

        {/* 1. Botanical Conservatory Arched Hero */}
        <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section id="inv-sec-hero" className="text-center space-y-7">
            <div className="space-y-2">
              <p className="text-[11px] uppercase tracking-[0.28em] font-semibold" style={{ color: brassInk }}>
                The Wedding of
              </p>
              <h1
                className="text-4xl @lg:text-6xl font-medium tracking-tight [text-wrap:balance]"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
              >
                {invitation.groom.nickname}{' '}
                <span className="italic" style={{ color: brassInk }}>
                  &amp;
                </span>{' '}
                {invitation.bride.nickname}
              </h1>
              <p className="text-[11px] @lg:text-xs font-medium uppercase tracking-[0.16em] tabular-nums" style={{ color: muted }}>
                {formattedDate} · {invitation.akad.venue}
              </p>
            </div>

            <Theme3DTiltCard accent={brass} maxTilt={8} className="mx-auto max-w-sm rounded-t-[180px] rounded-b-3xl">
              <EditorialPhotoStack
                src={invitation.heroPhoto}
                alt={`${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                frameBg="linear-gradient(155deg, #FEFDFA 0%, #ECECE2 100%)"
                frameBorder={brass}
                backingBg="linear-gradient(145deg, #CDD5C7 0%, #B4C0AC 100%)"
                backingBorder="rgba(86,106,88,0.4)"
                shapeClass="rounded-t-[180px] rounded-b-3xl"
                innerShapeClass="rounded-t-[170px] rounded-b-2xl"
                aspectClass="aspect-[3/4]"
                imageClassName={prefersReducedMotion ? '' : 'animate-ken-burns'}
                seal={<EmbossedWaxSeal initials={initials} variant="sage" size="lg" />}
                sealPositionClass="-bottom-4 -right-2"
              />
            </Theme3DTiltCard>

            {invitation.quote.text && (
              <LayeredStationeryCard
                id="inv-sec-quote"
                variant="sage-linen"
                innerFrame
                radiusClass="rounded-2xl"
                className="max-w-md mx-auto mt-4"
                innerClassName="px-5 @lg:px-6 py-4 @lg:py-5 space-y-2"
              >
                <BotanicalSprig color={accent} />
                <p
                  className="text-base italic leading-relaxed"
                  style={{ fontFamily: '"Lora", Georgia, serif', color: text }}
                >
                  &ldquo;{invitation.quote.text}&rdquo;
                </p>
                {invitation.quote.source && (
                  <footer className="text-[11px] font-semibold uppercase tracking-[0.2em]" style={{ color: brassInk }}>
                    {invitation.quote.source}
                  </footer>
                )}
              </LayeredStationeryCard>
            )}
          </section>
        </Theme3DReveal>

        {/* 2. Couple Profiles */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section id="inv-sec-couple" className="space-y-6 @lg:space-y-7 text-center">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: brassInk }}>
                Dengan Memohon Rahmat Tuhan
              </p>
              <h2
                className="text-3xl @lg:text-4xl font-medium"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
              >
                Mempelai Berbahagia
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
                  <Theme3DTiltCard accent={brass} maxTilt={9} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="sage-linen"
                      backingSheet
                      backingTilt={tilt}
                      innerFrame
                      className="h-full"
                      innerClassName="p-6 flex flex-col items-center justify-between gap-4"
                    >
                      <div className="space-y-4">
                        <div
                          className="w-28 h-32 mx-auto rounded-t-full rounded-b-2xl overflow-hidden border-2 p-1 shadow-[0_12px_24px_-10px_rgba(35,48,37,0.3)]"
                          style={{ borderColor: brass, backgroundColor: surface }}
                        >
                          <ResilientImage
                            src={person.photoUrl}
                            alt={person.fullName}
                            objectPosition={person.photoPosition || '50% 20%'}
                            className="w-full h-full object-cover rounded-t-full rounded-b-xl"
                          />
                        </div>
                        <div className="space-y-1.5">
                          <p className="text-[10px] uppercase tracking-[0.22em] font-semibold" style={{ color: accent }}>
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
                            color: accent,
                            borderColor: border,
                            backgroundColor: 'rgba(228,231,220,0.68)',
                          }}
                        >
                          <Instagram className="w-3.5 h-3.5 shrink-0" style={{ color: brassInk }} />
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

        {/* 3. Rich Contrast Statement Band — Deep Eucalyptus Forest Countdown */}
        {feat.showCountdown && (
          <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <ContrastStatementBand
              id="inv-sec-countdown"
              bgGradient="linear-gradient(155deg, #2C3E2F 0%, #1F2E22 58%, #152017 100%)"
              borderColor="rgba(198,167,108,0.48)"
              glowColor="rgba(181,148,91,0.3)"
              accentColor="#D4B77C"
              backdropSrc={texDalkomSage}
              backdropOpacity={0.18}
              className="space-y-6 text-[#F5F2EA]"
            >
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em]" style={{ color: '#DEC38E' }}>
                  Menuju Hari Bahagia
                </p>
                <p
                  className="text-2xl @lg:text-4xl font-medium text-[#FDFBF5]"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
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
                    className="rounded-xl @lg:rounded-2xl border py-3 @lg:py-3.5 px-1 @lg:px-2 shadow-[0_12px_24px_-12px_rgba(0,0,0,0.58),inset_0_1px_0_rgba(235,222,190,0.2)]"
                    style={{
                      background: 'linear-gradient(180deg, rgba(247,243,233,0.12) 0%, rgba(247,243,233,0.04) 100%)',
                      borderColor: 'rgba(212,183,124,0.34)',
                    }}
                  >
                    <p
                      className="text-xl @lg:text-3xl font-semibold"
                      style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', color: '#F3DCAC' }}
                    >
                      <Theme3DFlipDigit value={String(unit.val).padStart(2, '0')} />
                    </p>
                    <p className="text-[9.5px] @lg:text-[10px] uppercase tracking-[0.06em] @lg:tracking-wider text-[#CDD3C6]">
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
                    className="btn-luxury-sheen inline-flex items-center gap-1.5 px-5 min-h-[42px] rounded-full text-xs font-semibold transition-transform hover:scale-[1.02] shadow-md focus-visible:outline-2 focus-visible:outline-offset-2"
                    style={{
                      background: 'linear-gradient(135deg, #E4CA95 0%, #BF9B5A 100%)',
                      color: '#1C261E',
                      outlineColor: '#E4CA95',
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
                      borderColor: 'rgba(212,183,124,0.44)',
                      color: '#F5F2EA',
                      outlineColor: '#E4CA95',
                    }}
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" style={{ color: '#DEC38E' }} />
                    {feat.icsButtonLabel}
                  </button>
                </div>
              )}
            </ContrastStatementBand>
          </Theme3DReveal>
        )}

        {/* 4. Schedule & Embedded Google Maps */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section id="inv-sec-events" className="space-y-6">
            <div className="text-center space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: brassInk }}>
                Rangkaian Acara
              </p>
              <h2
                className="text-3xl @lg:text-4xl font-medium"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
              >
                Jadwal &amp; Peta Lokasi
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
                  <Theme3DTiltCard accent={brass} maxTilt={8} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="sage-linen"
                      backingSheet
                      backingTilt={idx === 0 ? -1.4 : 1.4}
                      innerFrame
                      className="h-full"
                      innerClassName="p-6 space-y-4 flex flex-col justify-between"
                    >
                      <div className="space-y-2 text-center">
                        <p className="text-[11px] font-semibold uppercase tracking-[0.22em]" style={{ color: accent }}>
                          {ev.label}
                        </p>
                        <p
                          className="text-2xl font-medium"
                          style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                        >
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
                          className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-full text-xs font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 shadow-sm"
                          style={{
                            background: 'linear-gradient(135deg, #4E6350 0%, #304032 100%)',
                            color: '#FFFFFF',
                            outlineColor: accent,
                          }}
                        >
                          <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: '#E8D2A3' }} />
                          {feat.mapsButtonLabel}
                          <ExternalLink className="w-3 h-3 opacity-80 shrink-0" />
                        </a>
                      )}
                    </LayeredStationeryCard>
                  </Theme3DTiltCard>
                </Theme3DReveal>
              ))}
            </div>

            <Theme3DTiltCard accent={brass} gentle glare={false} className="rounded-3xl">
              <LayeredStationeryCard
                id="inv-sec-maps"
                variant="sage-linen"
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
                  Pratinjau Lokasi: {invitation.resepsi.venue || invitation.akad.venue}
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
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: brassInk }}>
                  Perjalanan Cinta
                </p>
                <h2
                  className="text-3xl sm:text-4xl font-medium"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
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
                          style={{ backgroundColor: idx === 0 ? 'transparent' : `${brass}90` }}
                        />
                        <span
                          aria-hidden="true"
                          className="w-3 h-3 rounded-full border-2 shrink-0 shadow-xs"
                          style={{ backgroundColor: brass, borderColor: surface }}
                        />
                        <span
                          aria-hidden="true"
                          className="w-px flex-1 min-h-[16px]"
                          style={{ backgroundColor: isLast ? 'transparent' : `${brass}90` }}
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
                        <Theme3DTiltCard accent={brass} maxTilt={7} className="rounded-2xl">
                          <LayeredStationeryCard
                            variant="sage-linen"
                            backingSheet
                            backingTilt={idx % 2 === 0 ? 1.1 : -1.1}
                            innerFrame
                            radiusClass="rounded-2xl"
                            innerClassName="p-5 space-y-1.5"
                          >
                            <span className="inline-block text-[11px] font-mono-data font-bold tabular-nums" style={{ color: brassInk }}>
                              {item.year}
                            </span>
                            <h3
                              className="text-xl font-semibold"
                              style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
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

        {/* 6. Mounted HD Gallery */}
        {feat.showGallery && hdPhotos.length > 0 && (
          <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <section id="inv-sec-gallery" className="space-y-5">
              <div className="text-center space-y-1">
                <p className="text-[11px] uppercase tracking-[0.24em] font-semibold" style={{ color: brassInk }}>
                  Momen Abadi
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-medium"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  {feat.galleryHeading}
                </h2>
              </div>

              <div className="grid grid-cols-2 @lg:grid-cols-3 gap-2.5 @lg:gap-3.5">
                {hdPhotos.map((url, idx) => (
                  <Theme3DTiltCard
                    key={`${url}-${idx}`}
                    accent={brass}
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
                        background: 'linear-gradient(155deg, #FEFDFA 0%, #E7E9DE 100%)',
                        borderColor: `${brass}66`,
                        boxShadow: '0 18px 34px -16px rgba(35,48,37,0.3), inset 0 1px 0 rgba(255,255,255,0.9)',
                        outlineColor: accent,
                      }}
                    >
                      <div className="w-full h-full overflow-hidden rounded-xl">
                        <ResilientImage
                          src={url}
                          alt={`Galeri HD ${idx + 1}`}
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

        {/* 7. Digital Envelope — Botanical Brass Metal Cards + Physical Gift */}
        {(feat.showDigitalEnvelope || feat.showGiftRegistry) && (
          <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <section id="inv-sec-gift" className="space-y-5">
              <div className="text-center space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: brassInk }}>
                  Wedding Gift
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-medium"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  {feat.envelopeHeading}
                </h2>
              </div>

              {feat.showDigitalEnvelope && invitation.bankAccounts.length > 0 && (
                <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 items-stretch">
                  {invitation.bankAccounts.map((bank) => (
                    <Theme3DTiltCard key={bank.id} accent={brass} maxTilt={9} className="h-full rounded-2xl">
                      <MetallicBankCard
                        finish="botanical-brass"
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
                <Theme3DTiltCard accent={brass} maxTilt={6} className="rounded-3xl">
                  <LayeredStationeryCard
                    variant="sage-linen"
                    backingSheet
                    backingTilt={-1.0}
                    innerFrame
                    innerClassName="p-4 @lg:p-6 flex flex-col @lg:flex-row @lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: brassInk }}>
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
                      className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-full text-xs font-semibold cursor-pointer shadow-sm"
                      style={{
                        backgroundColor: copiedId === 'gift-address' ? accent : '#2C3E2F',
                        color: '#F5F2EA',
                      }}
                    >
                      {copiedId === 'gift-address' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === 'gift-address' ? 'Alamat Disalin' : feat.giftCopyLabel}</span>
                    </button>
                  </LayeredStationeryCard>
                </Theme3DTiltCard>
              )}
            </section>
          </Theme3DReveal>
        )}

        {/* 8. RSVP & Ucapan + Balasan & Stiker Ucapan */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <LayeredStationeryCard
            variant="sage-linen"
            backingSheet
            backingTilt={1.0}
            innerFrame={false}
            innerClassName="p-2.5 @lg:p-4"
          >
            <ThemeRsvpSection
              engine={engine}
              allowRepliesAndStickers
              surfaceBg="rgba(252,251,247,0.9)"
              altBg={alt}
              border={border}
              text={text}
              muted={muted}
              accent={accent}
              accentInk={accentInk}
              headingClass="font-display text-3xl @lg:text-4xl font-medium"
            />
          </LayeredStationeryCard>
        </Theme3DReveal>

        <LayeredStationeryCard
          id="inv-sec-footer"
          variant="sage-linen"
          innerFrame
          radiusClass="rounded-3xl"
          innerClassName="px-5 @lg:px-6 py-7 @lg:py-8 text-center space-y-3"
        >
          <BotanicalSprig color={brassInk} />
          <p
            className="text-3xl @lg:text-4xl font-medium"
            style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
          >
            {invitation.groom.nickname} &amp; {invitation.bride.nickname}
          </p>
          <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: muted }}>
            Kehadiran dan doa restu Anda adalah kebahagiaan terbesar bagi kami.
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
