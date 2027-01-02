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
import texKintsugiIvory from '../../assets/images/tex_kintsugi_ivory_1798542352473.jpg';
import { formatIndonesianDate } from '../../lib/storage';
import { ResilientImage } from '../ResilientImage';
import {
  KINTSUGI_ACCENT_PRESETS_IVORY,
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

const IvoryCrestOrnament: React.FC<{ color: string }> = ({ color }) => (
  <svg
    viewBox="0 0 180 32"
    fill="none"
    className="w-40 h-7 mx-auto"
    aria-hidden="true"
  >
    <path d="M10 16H72M108 16H170" stroke={color} strokeWidth="1" strokeOpacity="0.68" />
    <path
      d="M90 4L98 16L90 28L82 16L90 4Z"
      stroke={color}
      strokeWidth="1.3"
      fill={color}
      fillOpacity="0.18"
    />
    <circle cx="90" cy="16" r="2.2" fill={color} />
  </svg>
);

export const KintsugiIvoryTheme: React.FC<ThemeComponentProps> = (props) => {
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
    bg: '#F7F1E5',
    surface: '#FFFDF7',
    alt: '#ECE2CD',
    text: '#231B11',
    muted: '#584B39',
    accent: customAccent === '#B58E43' ? '#916B24' : customAccent || '#916B24',
    accentInk: '#FFFFFF',
    border: '#D7C49E',
    fontFamily: activeFont.bodyFont,
  });
  const initials = `${(invitation.groom.nickname[0] || 'K').toUpperCase()}&${(invitation.bride.nickname[0] || 'I').toUpperCase()}`;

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
      {/* Bespoke Opulent Ivory Silk & Gilded Antique Marble Backdrop */}
      <ThemeTextureBackdrop
        imageSrc={texKintsugiIvory}
        baseColor={bg}
        scrimColor="rgba(252,247,236,0.56)"
        vignetteColor="rgba(218,200,165,0.52)"
        imageOpacity={0.86}
        embedded={embedded}
      />

      <ThemeScrollDepthBar rootRef={observerRootRef} accent={accent} secondary="#E0D3B8" embedded={embedded} />
      <Theme3DAmbientLayer
        variant="kintsugi-ivory"
        accent={accent}
        secondary="#E0D3B8"
        reducedMotion={prefersReducedMotion}
        embedded={embedded}
      />

      {/* 3D Double-Leaf Ivory & Gold Opening Cover Gate */}
      <Theme3DCoverStage
        isOpen={isCoverOpen}
        variant="kintsugi-ivory"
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
            src={texKintsugiIvory}
            alt=""
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 w-full h-full object-cover object-center select-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'radial-gradient(64% 58% at 50% 48%, rgba(253,249,240,0.8) 0%, rgba(238,225,198,0.44) 72%, rgba(196,172,126,0.56) 100%)',
            }}
          />

          {/* Double Gilded Border Frame + 4-Corner Mitered Brackets */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-3 @lg:inset-6 rounded-2xl border"
            style={{ borderColor: accent, opacity: 0.56 }}
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-4.5 @lg:inset-8 rounded-xl border"
            style={{ borderColor: border }}
          />
          <span aria-hidden="true" className="pointer-events-none absolute top-3 left-3 @lg:top-6 @lg:left-6 w-5 h-5 border-t-2 border-l-2 rounded-tl-xl" style={{ borderColor: accent }} />
          <span aria-hidden="true" className="pointer-events-none absolute top-3 right-3 @lg:top-6 @lg:right-6 w-5 h-5 border-t-2 border-r-2 rounded-tr-xl" style={{ borderColor: accent }} />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3 left-3 @lg:bottom-6 @lg:left-6 w-5 h-5 border-b-2 border-l-2 rounded-bl-xl" style={{ borderColor: accent }} />
          <span aria-hidden="true" className="pointer-events-none absolute bottom-3 right-3 @lg:bottom-6 @lg:right-6 w-5 h-5 border-b-2 border-r-2 rounded-br-xl" style={{ borderColor: accent }} />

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
            <span className="text-[10px] font-mono-data font-semibold uppercase tracking-[0.28em]" style={{ color: accent }}>
              Kintsugi Ivory
            </span>
            <span className="w-10" />
          </div>

          <div className={`relative z-10 max-w-sm w-full my-auto ${embedded ? 'space-y-3 py-1.5' : 'space-y-4 py-2'}`}>
            <div className="flex flex-col items-center gap-1.5">
              <EmbossedWaxSeal initials={initials} variant="antique-bronze" size={embedded ? 'sm' : 'md'} fontFamily={activeFont.displayFont} />
              <IvoryCrestOrnament color={accent} />
            </div>

            <div className="space-y-1">
              <p className="text-[10px] font-semibold uppercase tracking-[0.28em]" style={{ color: accent }}>
                The Royal Wedding of
              </p>
              <h1
                className="text-[36px] @lg:text-6xl font-semibold tracking-tight leading-[1.02] [text-wrap:balance]"
                style={{ fontFamily: activeFont.displayFont, color: text }}
              >
                {invitation.groom.nickname}
                <span className="block text-xl @lg:text-2xl italic font-normal my-0.5" style={{ color: accent }}>
                  &amp;
                </span>
                {invitation.bride.nickname}
              </h1>
              <p className="text-[11px] uppercase tracking-[0.18em] font-medium pt-0.5 tabular-nums" style={{ color: muted }}>
                {formattedDate}
              </p>
            </div>

            <LayeredStationeryCard
              variant="ivory-gilded"
              backingSheet
              backingTilt={-1.4}
              innerFrame={false}
              radiusClass="rounded-2xl"
              innerClassName={embedded ? 'px-4 py-2.5 space-y-0.5' : 'px-4 py-3 space-y-0.5'}
              className="mx-auto max-w-[260px] @lg:max-w-xs"
              accentColorOverride={accent}
            >
              <p className="text-[10px] uppercase tracking-[0.22em]" style={{ color: muted }}>
                Dengan Hormat Mengundang
              </p>
              <p
                className="text-xl font-semibold truncate"
                style={{ fontFamily: activeFont.displayFont }}
              >
                {displayGuest}
              </p>
            </LayeredStationeryCard>

            <button
              type="button"
              onClick={handleOpenInvitation}
              className={`btn-luxury-sheen w-full max-w-[260px] @lg:max-w-xs mx-auto inline-flex items-center justify-center gap-2 px-6 rounded-full text-xs font-semibold uppercase tracking-[0.18em] cursor-pointer transition-transform duration-200 hover:scale-[1.03] shadow-[0_14px_32px_-8px_rgba(42,30,14,0.45)] focus-visible:outline-2 focus-visible:outline-offset-2 ${
                embedded ? 'min-h-[42px]' : 'min-h-[46px]'
              }`}
              style={{
                background: 'linear-gradient(135deg, #3A2C1A 0%, #231A0F 100%)',
                color: '#F7E7C0',
                border: '1px solid rgba(214,176,94,0.55)',
                outlineColor: accent,
              }}
            >
              <MailOpen className="w-3.5 h-3.5 shrink-0" style={{ color: '#E8CC88' }} />
              <span>Buka Undangan</span>
            </button>
          </div>

          <p className="relative z-10 text-[10px] font-medium uppercase tracking-[0.22em] pb-0.5 shrink-0" style={{ color: text }}>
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
                backgroundColor: 'rgba(255,253,247,0.84)',
              }}
            >
              <ArrowLeft className="w-3.5 h-3.5" style={{ color: accent }} />
              Kembali ke Katalog
            </button>
          </div>
        )}

        {/* 1. Classic Ivory & Antique Gold Regal Hero */}
        <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section id="inv-sec-hero" className="text-center space-y-7">
            <IvoryCrestOrnament color={accent} />

            <div className="space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-[0.32em]" style={{ color: accent }}>
                Undangan Pernikahan
              </p>
              <h1
                className="text-4xl @lg:text-6xl font-semibold tracking-tight leading-[1.04] [text-wrap:balance]"
                style={{ fontFamily: activeFont.displayFont }}
              >
                {invitation.groom.nickname}{' '}
                <span className="italic font-normal" style={{ color: accent }}>
                  &amp;
                </span>{' '}
                {invitation.bride.nickname}
              </h1>
              <p className="text-[11px] @lg:text-xs font-medium uppercase tracking-[0.18em] tabular-nums" style={{ color: muted }}>
                {formattedDate} · {invitation.akad.venue}
              </p>
            </div>

            <Theme3DTiltCard accent={accent} maxTilt={9} className="max-w-md mx-auto rounded-3xl">
              <EditorialPhotoStack
                src={invitation.heroPhoto}
                alt={`${invitation.groom.nickname} & ${invitation.bride.nickname}`}
                frameBg="linear-gradient(155deg, #FFFDF7 0%, #EFE4CC 100%)"
                frameBorder={accent}
                backingBg="linear-gradient(145deg, #DFCEAA 0%, #C7AF80 100%)"
                backingBorder={`${accent}66`}
                aspectClass="aspect-[4/5]"
                imageClassName={prefersReducedMotion ? '' : 'animate-ken-burns'}
                caption={`${invitation.groom.nickname} & ${invitation.bride.nickname} · ${formattedDate}`}
                captionColor={accent}
                captionFont={activeFont.displayFont}
                seal={<EmbossedWaxSeal initials={initials} variant="antique-bronze" size="lg" fontFamily={activeFont.displayFont} />}
                sealPositionClass="-bottom-4 -right-2"
              />
            </Theme3DTiltCard>

            {invitation.quote.text && (
              <LayeredStationeryCard
                id="inv-sec-quote"
                variant="ivory-gilded"
                innerFrame
                cornerBrackets
                bracketColor={accent}
                accentColorOverride={accent}
                className="max-w-md mx-auto mt-4"
                innerClassName="px-5 @lg:px-6 py-4 @lg:py-5 space-y-2"
              >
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

        {/* 2. Couple Section */}
        <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
          <section id="inv-sec-couple" className="space-y-6 text-center">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em]" style={{ color: accent }}>
                Mempelai Berbahagia
              </p>
              <h2
                className="text-3xl @lg:text-5xl font-semibold"
                style={{ fontFamily: activeFont.displayFont }}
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
                  delayMs={idx * 100}
                  reducedMotion={prefersReducedMotion}
                  rootRef={observerRootRef}
                  active={isCoverOpen}
                  className="h-full"
                >
                  <Theme3DTiltCard accent={accent} maxTilt={10} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="ivory-gilded"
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
                          className="w-28 h-28 mx-auto rounded-full overflow-hidden border-2 p-1 shadow-[0_14px_26px_-10px_rgba(42,30,14,0.34)]"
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
                          <p className="text-[10px] font-semibold uppercase tracking-[0.22em]" style={{ color: accent }}>
                            {label}
                          </p>
                          <h3
                            className="text-2xl font-semibold [text-wrap:balance]"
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
                          className="inline-flex items-center gap-1.5 min-h-[34px] px-3.5 rounded-full border text-xs font-medium hover:opacity-80"
                          style={{
                            color: accent,
                            borderColor: border,
                            backgroundColor: 'rgba(236,226,205,0.68)',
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

        {/* 3. Royal Espresso-Bronze Contrast Statement Band for Countdown */}
        {feat.showCountdown && (
          <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <ContrastStatementBand
              id="inv-sec-countdown"
              bgGradient="linear-gradient(155deg, #3C2D1B 0%, #271D11 58%, #18110A 100%)"
              borderColor="rgba(222,193,128,0.52)"
              glowColor="rgba(214,176,94,0.34)"
              accentColor="#E5C57B"
              backdropSrc={texKintsugiIvory}
              backdropOpacity={0.16}
              className="space-y-6 text-[#FDF6E7]"
            >
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.28em]" style={{ color: '#E8CB86' }}>
                  Save The Date
                </p>
                <p
                  className="text-2xl @lg:text-4xl font-semibold text-[#FFFBF0]"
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
                    className="rounded-xl @lg:rounded-2xl border py-3 @lg:py-3.5 px-1 @lg:px-2 shadow-[0_14px_26px_-12px_rgba(0,0,0,0.68),inset_0_1px_0_rgba(255,240,200,0.24)]"
                    style={{
                      background: 'linear-gradient(180deg, rgba(255,244,214,0.13) 0%, rgba(255,244,214,0.04) 100%)',
                      borderColor: 'rgba(229,197,123,0.36)',
                    }}
                  >
                    <p
                      className="text-xl @lg:text-3xl font-semibold"
                      style={{ fontFamily: activeFont.displayFont, color: '#F9E3A6' }}
                    >
                      <Theme3DFlipDigit value={String(unit.val).padStart(2, '0')} />
                    </p>
                    <p className="text-[9.5px] @lg:text-[10px] uppercase tracking-[0.06em] @lg:tracking-wider text-[#DACAA6]">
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
                    className="btn-luxury-sheen inline-flex items-center gap-1.5 px-5 min-h-[42px] rounded-full text-xs font-semibold hover:scale-[1.02] transition-transform focus-visible:outline-2 focus-visible:outline-offset-2 shadow-md"
                    style={{
                      background: 'linear-gradient(135deg, #F4DC9F 0%, #C8A04E 100%)',
                      color: '#231A0F',
                      outlineColor: '#F4DC9F',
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
                      borderColor: 'rgba(229,197,123,0.46)',
                      color: '#FDF6E7',
                      outlineColor: '#F4DC9F',
                    }}
                  >
                    <Download className="w-3.5 h-3.5 shrink-0" style={{ color: '#E8CB86' }} />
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
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em]" style={{ color: accent }}>
                Rangkaian Acara
              </p>
              <h2
                className="text-3xl @lg:text-5xl font-semibold"
                style={{ fontFamily: activeFont.displayFont }}
              >
                Jadwal &amp; Lokasi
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
                  <Theme3DTiltCard accent={accent} maxTilt={9} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="ivory-gilded"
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
                          className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-full text-xs font-semibold hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 shadow-sm"
                          style={{
                            background: 'linear-gradient(135deg, #3A2C1A 0%, #231A0F 100%)',
                            color: '#F7E7C0',
                            outlineColor: accent,
                          }}
                        >
                          <MapPin className="w-3.5 h-3.5 shrink-0" style={{ color: '#E8CB86' }} />
                          {feat.mapsButtonLabel}
                          <ExternalLink className="w-3 h-3 opacity-80 shrink-0" />
                        </a>
                      )}
                    </LayeredStationeryCard>
                  </Theme3DTiltCard>
                </Theme3DReveal>
              ))}
            </div>

            <Theme3DTiltCard accent={accent} gentle glare={false} className="rounded-3xl">
              <LayeredStationeryCard
                id="inv-sec-maps"
                variant="ivory-gilded"
                innerFrame={false}
                accentColorOverride={accent}
                innerClassName="p-3"
              >
                <ThemeEmbeddedMap
                  mapsUrl={invitation.resepsi.mapsUrl || invitation.akad.mapsUrl}
                  venue={invitation.resepsi.venue || invitation.akad.venue}
                  address={invitation.resepsi.address || invitation.akad.address}
                  border={border}
                />
              </LayeredStationeryCard>
            </Theme3DTiltCard>
          </section>
        </Theme3DReveal>

        {/* 5. Live Streaming & Video */}
        {(feat.showLiveStream || feat.showPreweddingVideo || invitation.features?.showLiveStream !== false) && (
          <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <Theme3DTiltCard accent={accent} gentle glare={false} className="rounded-3xl">
              <div id="inv-sec-livestream" className="rounded-3xl shadow-[0_22px_48px_-18px_rgba(48,34,14,0.24)]">
                <ThemeLiveStreamCard
                  invitation={invitation}
                  bg={surface}
                  border={border}
                  text={text}
                  muted={muted}
                  accent={accent}
                  accentInk={accentInk}
                />
              </div>
            </Theme3DTiltCard>
          </Theme3DReveal>
        )}

        {/* 6. QR E-Ticket / Check-In (3D Gold-Foil Pass!) */}
        {feat.showQrCheckin && (
          <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <Theme3DTiltCard accent={accent} maxTilt={11} className="rounded-3xl">
              <div id="inv-sec-qr" className="rounded-3xl shadow-[0_26px_54px_-18px_rgba(48,34,14,0.3)]">
                <ThemeQrTicketCard
                  invitation={invitation}
                  guestName={displayGuest}
                  bg={surface}
                  outerBg={bg}
                  border={`${accent}66`}
                  text={text}
                  muted={muted}
                  accent={accent}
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
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em]" style={{ color: accent }}>
                  Kisah Kami
                </p>
                <h2
                  className="text-3xl @lg:text-5xl font-semibold"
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
                          style={{ backgroundColor: accent, borderColor: surface }}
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
                        <Theme3DTiltCard accent={accent} maxTilt={8} className="rounded-2xl">
                          <LayeredStationeryCard
                            variant="ivory-gilded"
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

        {/* 8. Gilded Mounted HD Gallery */}
        {feat.showGallery && hdPhotos.length > 0 && (
          <Theme3DReveal mode="depth-zoom" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <section id="inv-sec-gallery" className="space-y-5">
              <div className="text-center space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em]" style={{ color: accent }}>
                  Galeri Editorial
                </p>
                <h2
                  className="text-3xl @lg:text-5xl font-semibold"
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
                    maxTilt={11}
                    className={`rounded-2xl ${galleryUsesHeroSpan && idx === 0 ? 'col-span-2 aspect-[16/10]' : 'aspect-[4/5]'}`}
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxUrl(url)}
                      className="group relative w-full h-full overflow-hidden rounded-2xl border p-1.5 cursor-pointer focus-visible:outline-2"
                      style={{
                        background: 'linear-gradient(155deg, #FFFDF7 0%, #EFE2C6 100%)',
                        borderColor: `${accent}66`,
                        boxShadow: '0 20px 38px -16px rgba(48,34,14,0.3), inset 0 1px 0 rgba(255,253,244,0.95)',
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

        {/* 9. Digital Envelope — Antique Gold Metallic Cards & Physical Gift */}
        {(feat.showDigitalEnvelope || feat.showGiftRegistry) && (
          <Theme3DReveal mode="flip-up" reducedMotion={prefersReducedMotion} rootRef={observerRootRef} active={isCoverOpen}>
            <section id="inv-sec-gift" className="space-y-5">
              <div className="text-center space-y-1">
                <p className="text-[11px] font-semibold uppercase tracking-[0.26em]" style={{ color: accent }}>
                  Tanda Kasih
                </p>
                <h2
                  className="text-3xl @lg:text-5xl font-semibold"
                  style={{ fontFamily: activeFont.displayFont }}
                >
                  {feat.envelopeHeading}
                </h2>
              </div>

              {feat.showDigitalEnvelope && invitation.bankAccounts.length > 0 && (
                <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 items-stretch">
                  {invitation.bankAccounts.map((bank) => (
                    <Theme3DTiltCard key={bank.id} accent={accent} maxTilt={10} className="h-full rounded-2xl">
                      <MetallicBankCard
                        finish="ivory-antique-gold"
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
                <Theme3DTiltCard accent={accent} maxTilt={7} className="rounded-3xl">
                  <LayeredStationeryCard
                    variant="ivory-gilded"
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
                      className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-full text-xs font-semibold cursor-pointer shadow-sm"
                      style={{
                        backgroundColor: copiedId === 'gift-address' ? accent : '#2C2012',
                        color: '#FBF2DC',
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
            variant="ivory-gilded"
            backingSheet
            backingTilt={1.0}
            innerFrame={false}
            accentColorOverride={accent}
            innerClassName="p-2.5 @lg:p-4"
          >
            <ThemeRsvpSection
              engine={engine}
              allowRepliesAndStickers
              surfaceBg="rgba(255,253,247,0.9)"
              altBg={alt}
              border={border}
              text={text}
              muted={muted}
              accent={accent}
              accentInk={accentInk}
              headingClass="text-3xl @lg:text-5xl font-semibold"
            />
          </LayeredStationeryCard>
        </Theme3DReveal>

        <LayeredStationeryCard
          id="inv-sec-footer"
          variant="ivory-gilded"
          innerFrame
          cornerBrackets
          bracketColor={accent}
          accentColorOverride={accent}
          radiusClass="rounded-3xl"
          innerClassName="px-5 @lg:px-6 py-7 @lg:py-8 text-center space-y-3"
        >
          <IvoryCrestOrnament color={accent} />
          <p className="text-3xl @lg:text-4xl font-semibold" style={{ fontFamily: activeFont.displayFont }}>
            {invitation.groom.nickname} &amp; {invitation.bride.nickname}
          </p>
          <p className="text-xs max-w-sm mx-auto" style={{ color: muted }}>
            Merupakan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.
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
        kintsugiAccentPresets={KINTSUGI_ACCENT_PRESETS_IVORY}
      />
    </div>
  );
};
