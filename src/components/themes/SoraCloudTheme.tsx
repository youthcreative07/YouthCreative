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
import texSoraCloud from '../../assets/images/tex_sora_cloud_1798542349922.jpg';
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

export const SoraCloudTheme: React.FC<ThemeComponentProps> = (props) => {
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

  const bg = '#F2F6FC';
  const surface = '#FFFFFF';
  const alt = '#E6EFFB';
  const text = '#16263F';
  const muted = '#445978';
  const accent = theme.customDesign?.accentColor || '#2E5390';
  const pastelBlue = '#8FB2E4';
  const accentInk = '#FFFFFF';
  const border = '#C9DAF0';
  const initials = `${(invitation.groom.nickname[0] || 'S').toUpperCase()}&${(invitation.bride.nickname[0] || 'C').toUpperCase()}`;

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
      } antialiased`}
      style={{
        backgroundColor: bg,
        color: text,
        fontFamily: '"Plus Jakarta Sans", system-ui, sans-serif',
      }}
    >
      {/* Bespoke Silk Organza & Pastel Sky Cloud Backdrop */}
      <ThemeTextureBackdrop
        imageSrc={texSoraCloud}
        baseColor={bg}
        scrimColor="rgba(244,248,255,0.52)"
        vignetteColor="rgba(206,222,245,0.44)"
        imageOpacity={0.84}
        embedded={embedded}
      />

      <ThemeScrollDepthBar
        rootRef={observerRootRef}
        accent={accent}
        secondary={pastelBlue}
        embedded={embedded}
      />

      <Theme3DAmbientLayer
        variant="sora-cloud"
        accent={accent}
        secondary={pastelBlue}
        reducedMotion={prefersReducedMotion}
        embedded={embedded}
      />

      {/* Opening 3D Gatefold Cover over billowing silk organza */}
      <Theme3DCoverStage
        isOpen={isCoverOpen}
        variant="sora-cloud"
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
            src={texSoraCloud}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(66% 56% at 50% 48%, rgba(247,250,255,0.7) 0%, rgba(220,234,252,0.34) 72%, rgba(176,204,240,0.48) 100%)',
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
            <span
              className="text-[10px] font-semibold uppercase tracking-[0.28em]"
              style={{ color: accent }}
            >
              Sora Cloud
            </span>
            <span className="w-10" />
          </div>

          <div className={`relative z-10 max-w-sm @lg:max-w-md w-full my-auto ${embedded ? 'py-1.5 px-1' : 'py-3'}`}>
            <LayeredStationeryCard
              variant="cloud-glass"
              backingSheet
              backingTilt={1.6}
              innerFrame
              radiusClass="rounded-3xl"
              innerClassName={embedded ? 'p-4 @lg:p-8 space-y-3 @lg:space-y-5' : 'p-6 sm:p-8 space-y-4 sm:space-y-5'}
            >
              <div className={`relative mx-auto ${embedded ? 'w-[92px] @lg:w-32' : 'w-28 sm:w-32'}`}>
                <div
                  className="aspect-square rounded-2xl overflow-hidden border-2 p-1 shadow-[0_16px_32px_-12px_rgba(22,38,63,0.32)]"
                  style={{ borderColor: pastelBlue, backgroundColor: surface }}
                >
                  <ResilientImage
                    src={invitation.heroPhoto}
                    alt={`${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                    className="w-full h-full object-cover object-top rounded-xl"
                  />
                </div>
                <div className="absolute -bottom-2.5 -right-2.5">
                  <EmbossedWaxSeal initials={initials} variant="sapphire" size="sm" />
                </div>
              </div>

              <div className="space-y-1 pt-0.5">
                <p className="text-[10px] font-semibold uppercase tracking-[0.26em]" style={{ color: accent }}>
                  Wedding Invitation
                </p>
                <h1
                  className="text-[28px] @lg:text-4xl font-semibold tracking-tight leading-[1.06] [text-wrap:balance]"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', color: text }}
                >
                  {invitation.groom.nickname} &amp; {invitation.bride.nickname}
                </h1>
                <p className="text-[11px] font-medium tabular-nums" style={{ color: muted }}>
                  {formattedDate}
                </p>
              </div>

              <div
                className={`rounded-2xl border px-4 space-y-0.5 shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] ${
                  embedded ? 'py-2' : 'py-3'
                }`}
                style={{
                  background: 'linear-gradient(155deg, rgba(235,244,255,0.9) 0%, rgba(220,234,252,0.85) 100%)',
                  borderColor: border,
                }}
              >
                <p className="text-[10px] uppercase tracking-[0.2em]" style={{ color: muted }}>
                  Kepada Yth.
                </p>
                <p className="text-base font-semibold truncate" style={{ color: text }}>
                  {displayGuest}
                </p>
              </div>

              <button
                type="button"
                onClick={handleOpenInvitation}
                className={`btn-luxury-sheen w-full inline-flex items-center justify-center gap-2 px-6 rounded-2xl text-xs font-semibold tracking-wide cursor-pointer transition-transform duration-200 hover:scale-[1.03] shadow-[0_14px_30px_-8px_rgba(22,38,63,0.46)] focus-visible:outline-2 focus-visible:outline-offset-2 ${
                  embedded ? 'min-h-[42px]' : 'min-h-[46px]'
                }`}
                style={{
                  backgroundImage: `linear-gradient(135deg, ${text} 0%, ${accent} 100%)`,
                  color: accentInk,
                  border: '1px solid rgba(176,208,248,0.4)',
                  outlineColor: accent,
                }}
              >
                <MailOpen className="w-4 h-4 shrink-0" />
                <span>Buka Undangan</span>
              </button>
            </LayeredStationeryCard>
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
        <main className="relative mx-auto w-full max-w-xl @lg:max-w-2xl px-4 @lg:px-8 pt-8 @lg:pt-10 pb-28 space-y-12 @lg:space-y-14">
        {onNavigateHome && !embedded && isCoverOpen && (
          <div>
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 min-h-[36px] px-3.5 rounded-full text-xs font-medium hover:opacity-80 cursor-pointer border backdrop-blur-md"
              style={{
                color: text,
                backgroundColor: 'rgba(255,255,255,0.78)',
                borderColor: border,
              }}
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Kembali ke Katalog
            </button>
          </div>
        )}

        {/* 1. Fresh Cloud Layered Glass Hero */}
        <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section className="space-y-6">
            <Theme3DTiltCard accent={pastelBlue} maxTilt={8} className="rounded-3xl">
              <EditorialPhotoStack
                src={invitation.heroPhoto}
                alt={`${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                frameBg="linear-gradient(155deg, rgba(255,255,255,0.92) 0%, rgba(226,238,253,0.88) 100%)"
                frameBorder="rgba(143,178,228,0.6)"
                backingBg="linear-gradient(135deg, rgba(162,194,240,0.78) 0%, rgba(112,150,206,0.66) 100%)"
                backingBorder="rgba(46,83,144,0.32)"
                aspectClass="aspect-[16/11]"
                imageClassName={prefersReducedMotion ? '' : 'animate-ken-burns'}
                seal={<EmbossedWaxSeal initials={initials} variant="sapphire" size="lg" />}
                sealPositionClass="-bottom-4 -right-2"
              />
            </Theme3DTiltCard>

            <LayeredStationeryCard
              variant="cloud-glass"
              backingSheet
              backingTilt={-1.2}
              innerFrame
              className="mt-4"
              innerClassName="p-5 @lg:p-6 text-center space-y-2.5"
            >
              <p className="text-[10px] font-semibold uppercase tracking-[0.26em] tabular-nums" style={{ color: accent }}>
                Save The Date · {formattedDate}
              </p>
              <h1
                className="text-3xl @lg:text-5xl font-semibold leading-[1.06] [text-wrap:balance]"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', color: text }}
              >
                {invitation.groom.nickname}{' '}
                <span className="italic font-normal" style={{ color: accent }}>
                  &amp;
                </span>{' '}
                {invitation.bride.nickname}
              </h1>
              {invitation.quote.text && (
                <p className="text-xs @lg:text-sm leading-relaxed italic max-w-md mx-auto pt-1" style={{ color: muted }}>
                  &ldquo;{invitation.quote.text}&rdquo;
                </p>
              )}
              {invitation.quote.source && (
                <p className="text-[11px] font-semibold uppercase tracking-[0.18em]" style={{ color: accent }}>
                  {invitation.quote.source}
                </p>
              )}
            </LayeredStationeryCard>
          </section>
        </Theme3DReveal>

        {/* Airy Cloud Horizon Wave Divider */}
        <svg viewBox="0 0 360 22" fill="none" className="w-48 h-6 mx-auto opacity-85" aria-hidden="true">
          <path d="M4 11C38 2 72 20 106 11C140 2 174 20 208 11C242 2 276 20 310 11C328 6 344 7 356 11" stroke={accent} strokeOpacity="0.45" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M44 16C74 10 104 22 134 16C164 10 194 22 224 16C254 10 284 22 316 16" stroke={pastelBlue} strokeWidth="1.1" strokeLinecap="round" />
        </svg>

        {/* 2. Couple Frosted Glass Cards */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section className="space-y-6">
            <div className="text-center space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
                The Couple
              </p>
              <h2
                className="text-3xl @lg:text-4xl font-semibold"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
              >
                Mempelai Pria &amp; Wanita
              </h2>
            </div>

            <div className="grid grid-cols-1 @lg:grid-cols-2 gap-5 items-stretch">
              {[
                { label: 'Putra', person: invitation.groom, tilt: -1.4 },
                { label: 'Putri', person: invitation.bride, tilt: 1.4 },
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
                  <Theme3DTiltCard accent={pastelBlue} maxTilt={9} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="cloud-glass"
                      backingSheet
                      backingTilt={tilt}
                      innerFrame
                      className="h-full"
                      innerClassName="p-6 flex flex-col items-center justify-between text-center gap-4"
                    >
                      <div className="space-y-3.5">
                        <div
                          className="w-28 h-28 mx-auto rounded-2xl overflow-hidden border-2 p-1 shadow-[0_12px_26px_-10px_rgba(22,38,63,0.28)]"
                          style={{ borderColor: pastelBlue, backgroundColor: surface }}
                        >
                          <ResilientImage
                            src={person.photoUrl}
                            alt={person.fullName}
                            objectPosition={person.photoPosition || '50% 20%'}
                            className="w-full h-full object-cover rounded-xl"
                          />
                        </div>
                        <div className="space-y-1">
                          <p
                            className="text-[10px] font-semibold uppercase tracking-[0.22em]"
                            style={{ color: accent }}
                          >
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
                          className="inline-flex items-center gap-1.5 min-h-[34px] px-3.5 rounded-full border text-xs font-medium hover:opacity-85"
                          style={{
                            color: accent,
                            borderColor: border,
                            backgroundColor: 'rgba(255,255,255,0.72)',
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

        {/* 3. Rich Contrast Statement Band — Deep Sapphire-Navy Countdown */}
        {feat.showCountdown && (
          <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <ContrastStatementBand
              bgGradient="linear-gradient(150deg, #1B3359 0%, #132542 58%, #0E1B31 100%)"
              borderColor="rgba(160,196,245,0.46)"
              glowColor="rgba(143,178,228,0.34)"
              accentColor="#A8CCF7"
              backdropSrc={texSoraCloud}
              backdropOpacity={0.18}
              className="space-y-6 text-white"
            >
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em]" style={{ color: '#B4D1F7' }}>
                  Countdown Acara
                </p>
                <p
                  className="text-2xl @lg:text-4xl font-semibold text-white"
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
                    className="rounded-xl @lg:rounded-2xl border py-3 @lg:py-3.5 px-1 @lg:px-2 backdrop-blur-sm shadow-[0_12px_24px_-12px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.22)]"
                    style={{
                      background: 'linear-gradient(180deg, rgba(255,255,255,0.14) 0%, rgba(255,255,255,0.05) 100%)',
                      borderColor: 'rgba(176,208,248,0.34)',
                    }}
                  >
                    <Theme3DFlipDigit
                      value={String(unit.val).padStart(2, '0')}
                      className="text-xl @lg:text-3xl font-bold text-white"
                    />
                    <p className="text-[9.5px] @lg:text-[10px] uppercase tracking-[0.06em] @lg:tracking-wider font-medium text-[#C5D9F5]">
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
                      background: 'linear-gradient(135deg, #FFFFFF 0%, #DCEAFB 100%)',
                      color: '#132542',
                      outlineColor: '#B4D1F7',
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
                      borderColor: 'rgba(176,208,248,0.44)',
                      color: '#FFFFFF',
                      outlineColor: '#B4D1F7',
                    }}
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" style={{ color: '#B4D1F7' }} />
                    {feat.icsButtonLabel}
                  </button>
                </div>
              )}
            </ContrastStatementBand>
          </Theme3DReveal>
        )}

        {/* 4. Events & Location Maps */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section className="space-y-5">
            <div className="text-center space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
                Jadwal &amp; Lokasi
              </p>
              <h2
                className="text-3xl @lg:text-4xl font-semibold"
                style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
              >
                Rangkaian Acara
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
                  <Theme3DTiltCard accent={pastelBlue} maxTilt={8} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="cloud-glass"
                      backingSheet
                      backingTilt={idx === 0 ? -1.4 : 1.4}
                      innerFrame
                      className="h-full"
                      innerClassName="p-6 space-y-4 flex flex-col justify-between text-center"
                    >
                      <div className="space-y-2">
                        <p
                          className="text-[11px] font-semibold uppercase tracking-[0.22em]"
                          style={{ color: accent }}
                        >
                          {ev.label}
                        </p>
                        <p className="text-sm font-semibold tabular-nums">{formatIndonesianDate(ev.date)}</p>
                        <p className="text-xs font-mono-data tabular-nums" style={{ color: muted }}>
                          Pukul {ev.startTime} – {ev.endTime} WIB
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
                            backgroundImage: `linear-gradient(135deg, ${text} 0%, ${accent} 100%)`,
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
          </section>
        </Theme3DReveal>

        {/* 5. Framed Glass Gallery */}
        {feat.showGallery && basicPhotos.length > 0 && (
          <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <section className="space-y-5">
              <div className="text-center space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
                  Momen Bahagia
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-semibold"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  Galeri Foto
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2.5 @lg:gap-3.5">
                {basicPhotos.map((url, idx) => (
                  <Theme3DTiltCard
                    key={`${url}-${idx}`}
                    accent={pastelBlue}
                    maxTilt={10}
                    className={`rounded-2xl ${hasOddPhotos && idx === 0 ? 'col-span-2 aspect-[16/10]' : 'aspect-square'}`}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(url)}
                      className="group relative w-full h-full overflow-hidden rounded-2xl border p-1.5 backdrop-blur-md cursor-pointer focus-visible:outline-2"
                      style={{
                        background: 'linear-gradient(155deg, rgba(255,255,255,0.88) 0%, rgba(220,234,252,0.78) 100%)',
                        borderColor: 'rgba(143,178,228,0.55)',
                        boxShadow: '0 18px 34px -16px rgba(22,38,63,0.28), inset 0 1px 0 rgba(255,255,255,0.95)',
                        outlineColor: accent,
                      }}
                    >
                      <div className="w-full h-full overflow-hidden rounded-xl">
                        <ResilientImage
                          src={url}
                          alt={`Momen ${idx + 1}`}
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

        {/* 6. Digital Envelope — Sapphire Metallic Privilege Cards */}
        {feat.showDigitalEnvelope && invitation.bankAccounts.length > 0 && (
          <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <section className="space-y-5">
              <div className="text-center space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.24em]" style={{ color: accent }}>
                  Wedding Gift
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-semibold"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  Amplop Digital
                </h2>
              </div>

              <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 items-stretch">
                {invitation.bankAccounts.map((bank) => (
                  <Theme3DTiltCard key={bank.id} accent={pastelBlue} maxTilt={9} className="h-full rounded-2xl">
                    <MetallicBankCard
                      finish="sapphire-mist"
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

        {/* 7. RSVP & Wishes inside frosted glass stationery */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <LayeredStationeryCard
            variant="cloud-glass"
            backingSheet
            backingTilt={1.0}
            innerFrame={false}
            innerClassName="p-2.5 @lg:p-4"
          >
            <ThemeRsvpSection
              engine={engine}
              allowRepliesAndStickers={false}
              surfaceBg="rgba(255,255,255,0.88)"
              altBg={alt}
              border={border}
              text={text}
              muted={muted}
              accent={accent}
              accentInk={accentInk}
              headingClass="font-display text-3xl @lg:text-4xl font-semibold"
            />
          </LayeredStationeryCard>
        </Theme3DReveal>

        <LayeredStationeryCard
          variant="cloud-glass"
          innerFrame
          radiusClass="rounded-3xl"
          innerClassName="px-5 @lg:px-6 py-7 @lg:py-8 text-center space-y-2.5"
        >
          <Heart className="w-4 h-4 mx-auto" style={{ color: accent }} />
          <p
            className="text-3xl @lg:text-4xl font-semibold"
            style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
          >
            {invitation.groom.nickname} &amp; {invitation.bride.nickname}
          </p>
          <p className="text-xs max-w-sm mx-auto" style={{ color: muted }}>
            Terima kasih atas doa restu serta kehadiran Anda di hari istimewa kami.
          </p>
          <div className="pt-1">
            <ThemeShareFooterButton
              engine={engine}
              bg="rgba(255,255,255,0.85)"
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
