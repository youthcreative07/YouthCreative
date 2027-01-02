import React from 'react';
import {
  CalendarPlus,
  Check,
  Copy,
  ExternalLink,
  Instagram,
  MailOpen,
  MapPin,
  Package,
} from 'lucide-react';
import jawaDalkomBackdrop from '../../assets/images/jawa_dalkom_backdrop_1798545800142.jpg';
import { formatIndonesianDate } from '../../lib/storage';
import { ResilientImage } from '../ResilientImage';
import {
  GununganCrest,
  JavaneseCornerFrames,
  KawungDivider,
  MelatiSprigDivider,
  ParangBandStrip,
} from './JavaneseMotifs';
import {
  resolveThemeVisuals,
  ThemeEmbeddedMap,
  ThemeFloatingDock,
  ThemeRsvpSection,
  useInvitationEngine,
} from './shared';
import {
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
} from './ThemeMotion3D';
import type { ThemeComponentProps } from './types';

/**
 * Dalkom Joglo (Paket Dalkom — Adat Jawa Sogan & Batik Parang)
 * Warm teak parchment linen with authentic Batik Sogan Parang, jasmine melati,
 * antique brass accents, and EVERY Paket Dalkom feature (Love Story, 15 HD Gallery,
 * Amplop Digital, Kado Fisik + catatan, RSVP + Balasan + Stiker, Auto-Scroll & Music via Client Admin).
 */
export const DalkomJawaTheme: React.FC<ThemeComponentProps> = (props) => {
  const { invitation, theme, embedded = false } = props;
  const engine = useInvitationEngine(props, 'dalkom');
  const {
    isCoverOpen,
    prefersReducedMotion,
    displayGuest,
    countdown,
    copiedId,
    feat,
    handleOpenInvitation,
    handleCopy,
    lightboxUrl,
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
    bg: '#F2E7D8',
    surface: '#FCF8F1',
    alt: '#E6D6C0',
    text: '#2B1B10',
    muted: '#614630',
    accent: '#8A4F25',
    accentInk: '#FFFDF9',
    border: '#D7C2A3',
  });
  const brass = '#B88B44';
  const brassInk = '#7A561E';
  const initials = `${(invitation.groom.nickname[0] || 'R').toUpperCase()}&${(invitation.bride.nickname[0] || 'S').toUpperCase()}`;

  const eventsList = [
    { key: 'akad', eyebrow: 'Ijab Qobul / Akad', ...invitation.akad },
    { key: 'resepsi', eyebrow: 'Pahargyan / Resepsi', ...invitation.resepsi },
  ];

  const hdPhotos = invitation.galleryPhotos.filter(Boolean).slice(0, 15);
  const galleryUsesHeroSpan = hdPhotos.length > 1 && hdPhotos.length % 2 === 1;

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
      {/* True 3D Double-Leaf Joglo Cover Gate — Batik Sogan & Gunungan */}
      <Theme3DCoverStage
        isOpen={isCoverOpen}
        variant="dalkom-terracotta"
        bgColor={bg}
        accent={brass}
        border={border}
        embedded={embedded}
        reducedMotion={prefersReducedMotion}
        monogram={initials}
      >
        <div className="relative flex items-center justify-center w-full h-full px-5 py-8 text-center">
          <ThemeTextureBackdrop
            imageSrc={jawaDalkomBackdrop}
            baseColor={bg}
            scrimColor="rgba(242, 231, 216, 0.52)"
            vignetteColor="rgba(97, 70, 48, 0.36)"
            imageOpacity={0.95}
            embedded
          />
          <LayeredStationeryCard
            variant="ivory-gilded"
            backingSheet
            backingTilt={1.7}
            innerFrame
            radiusClass="rounded-[30px]"
            innerClassName="relative z-10 overflow-hidden px-6 py-9 @lg:px-9 @lg:py-11 space-y-4 text-center max-w-md w-full"
          >
            <ParangBandStrip color={accent} opacity={0.28} className="absolute top-0 inset-x-0" />
            <JavaneseCornerFrames color={brassInk} opacity={0.55} />
            <GununganCrest color={accent} secondaryColor={brass} size="md" />

            <div className="space-y-1">
              <p
                className="text-[10.5px] font-semibold uppercase tracking-[0.3em]"
                style={{ color: accent }}
              >
                Serat Ulem · Pawiwahan Ageng
              </p>
              <p className="text-[11px]" style={{ color: muted }}>
                Adat Jawa Sogan · Joglo Heritage
              </p>
            </div>

            <h1
              className="text-4xl @lg:text-5xl font-semibold tracking-[-0.015em] leading-[1.06]"
              style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', color: text }}
            >
              {invitation.groom.nickname}
              <span className="block text-xl @lg:text-2xl italic my-1" style={{ color: brassInk }}>
                &amp;
              </span>
              {invitation.bride.nickname}
            </h1>

            <p className="text-xs font-medium tracking-[0.06em]" style={{ color: muted }}>
              {formattedDate}
            </p>

            <div className="pt-1 flex justify-center">
              <EmbossedWaxSeal variant="antique-bronze" initials={initials} size="sm" />
            </div>

            <div className="pt-1 space-y-1">
              <p className="text-[11px]" style={{ color: muted }}>
                Katur Dhumateng Bapak/Ibu/Saudara/i
              </p>
              <p className="text-sm font-semibold break-words" style={{ color: text }}>
                {displayGuest}
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenInvitation}
              className="mt-2 inline-flex items-center justify-center gap-2 px-7 min-h-[44px] rounded-full text-xs font-semibold tracking-[0.08em] cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0"
              style={{
                background: 'linear-gradient(135deg, #6E3D1C 0%, #3E2312 100%)',
                color: '#FBF4E8',
                boxShadow: '0 12px 24px -8px rgba(43, 27, 16, 0.52)',
              }}
            >
              <MailOpen className="w-3.5 h-3.5" />
              <span>Buka Undangan</span>
            </button>
            <ParangBandStrip color={accent} opacity={0.28} className="absolute bottom-0 inset-x-0" />
          </LayeredStationeryCard>
        </div>
      </Theme3DCoverStage>

      {/* Scrollable Invitation Body */}
      <div
        ref={containerRef}
        className={`relative @container ${
          embedded ? 'h-full w-full overflow-y-auto overflow-x-hidden' : 'min-h-[100dvh]'
        }`}
      >
        <ThemeTextureBackdrop
          imageSrc={jawaDalkomBackdrop}
          baseColor={bg}
          scrimColor="rgba(242, 231, 216, 0.68)"
          vignetteColor="rgba(97, 70, 48, 0.30)"
          imageOpacity={0.78}
          embedded={embedded}
        />

        <Theme3DAmbientLayer
          variant="dalkom-terracotta"
          accent={brass}
          secondary={accent}
          reducedMotion={prefersReducedMotion}
          embedded={embedded}
        />

        <main className="relative z-10 mx-auto max-w-2xl px-4 @lg:px-6 pt-6 pb-28 space-y-8 @lg:space-y-10">
          {/* 1. Hero Card */}
          <Theme3DReveal
            mode="depth-zoom"
            reducedMotion={prefersReducedMotion}
            rootRef={observerRootRef}
            active={isCoverOpen}
          >
            <LayeredStationeryCard
              id="inv-sec-hero"
              variant="ivory-gilded"
              backingSheet
              backingTilt={-1.2}
              innerFrame
              radiusClass="rounded-[32px]"
              innerClassName="relative overflow-hidden px-5 @lg:px-9 py-8 @lg:py-10 text-center space-y-5"
            >
              <ParangBandStrip color={accent} opacity={0.26} className="absolute top-0 inset-x-0" />
              <JavaneseCornerFrames color={brassInk} opacity={0.5} />

              <div className="space-y-2 pt-2">
                <p
                  className="text-[10.5px] font-semibold uppercase tracking-[0.28em]"
                  style={{ color: accent }}
                >
                  Pawiwahan Ageng · Joglo Sogan
                </p>
                <h1
                  className="text-4xl @lg:text-6xl font-semibold tracking-[-0.015em] leading-[1.06]"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  {invitation.groom.nickname} &amp; {invitation.bride.nickname}
                </h1>
                <p className="text-xs font-medium tracking-[0.06em]" style={{ color: muted }}>
                  {formattedDate}
                </p>
              </div>

              {invitation.heroPhoto && (
                <Theme3DTiltCard accent={brass} maxTilt={9} className="mx-auto max-w-sm rounded-t-full rounded-b-[24px]">
                  <div
                    className="relative aspect-[4/5] w-full overflow-hidden rounded-t-full rounded-b-[24px] border p-2"
                    style={{
                      background: 'linear-gradient(155deg, #FFFDF8 0%, #E7D5BA 100%)',
                      borderColor: `${brass}88`,
                      boxShadow: '0 22px 46px -18px rgba(43,27,16,0.34)',
                    }}
                  >
                    <div className="h-full w-full overflow-hidden rounded-t-full rounded-b-[18px]">
                      <ResilientImage
                        src={invitation.heroPhoto}
                        alt={`Foto ${invitation.groom.nickname} dan ${invitation.bride.nickname}`}
                        className="h-full w-full object-cover"
                        objectPosition={invitation.groom.photoPosition || '50% 20%'}
                      />
                    </div>
                  </div>
                </Theme3DTiltCard>
              )}

              <KawungDivider color={accent} />

              <blockquote
                className="text-xs @lg:text-sm italic leading-relaxed max-w-md mx-auto"
                style={{ fontFamily: '"Lora", Georgia, serif', color: muted }}
              >
                &ldquo;{invitation.quote.text}&rdquo;
                <footer className="mt-2 not-italic text-[11px] font-semibold" style={{ color: brassInk }}>
                  — {invitation.quote.source}
                </footer>
              </blockquote>
            </LayeredStationeryCard>
          </Theme3DReveal>

          {/* 2. Countdown & Save to Calendar */}
          <Theme3DReveal
            mode="flip-up"
            reducedMotion={prefersReducedMotion}
            rootRef={observerRootRef}
            active={isCoverOpen}
          >
            <LayeredStationeryCard
              id="inv-sec-countdown"
              variant="ivory-gilded"
              innerFrame
              radiusClass="rounded-3xl"
              innerClassName="relative overflow-hidden px-5 @lg:px-8 py-6 @lg:py-7 text-center space-y-5"
            >
              <div className="space-y-1">
                <p
                  className="text-[10.5px] font-semibold uppercase tracking-[0.26em]"
                  style={{ color: brassInk }}
                >
                  Wiwit Dinten Bahagia
                </p>
                <h2
                  className="text-2xl @lg:text-3xl font-semibold"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  Menuju Hari H
                </h2>
              </div>

              <div className="grid grid-cols-4 gap-2 @lg:gap-3">
                {[
                  { label: 'Hari', value: countdown.days },
                  { label: 'Jam', value: countdown.hours },
                  { label: 'Menit', value: countdown.minutes },
                  { label: 'Detik', value: countdown.seconds },
                ].map((unit) => (
                  <div
                    key={unit.label}
                    className="rounded-2xl border px-2 py-3 text-center"
                    style={{
                      background: 'linear-gradient(155deg, #4A2E1A 0%, #2B1B10 100%)',
                      borderColor: `${brass}77`,
                    }}
                  >
                    <Theme3DFlipDigit
                      value={String(unit.value).padStart(2, '0')}
                      className="block text-xl @lg:text-3xl font-semibold tabular-nums"
                      style={{ color: '#F5DFB0', fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                    />
                    <span className="text-[10px] uppercase tracking-[0.14em]" style={{ color: '#DEC9A6' }}>
                      {unit.label}
                    </span>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <a
                  href={googleCalUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 px-5 min-h-[42px] rounded-full text-xs font-semibold"
                  style={{ backgroundColor: accent, color: accentInk }}
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  <span>Simpan ke Kalender</span>
                </a>
                <button
                  type="button"
                  onClick={downloadIcs}
                  className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-full border text-xs font-medium cursor-pointer"
                  style={{ borderColor: `${accent}55`, color: text, backgroundColor: surface }}
                >
                  <span>Unduh .ICS</span>
                </button>
              </div>
            </LayeredStationeryCard>
          </Theme3DReveal>

          {/* 3. Bride & Groom Profiles */}
          <Theme3DReveal
            mode="flip-up"
            reducedMotion={prefersReducedMotion}
            rootRef={observerRootRef}
            active={isCoverOpen}
          >
            <section id="inv-sec-couple" className="space-y-4">
              <div className="text-center space-y-1">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.26em]" style={{ color: brassInk }}>
                  Mempelai Kakung &amp; Putri
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-semibold"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  Profil Pengantin
                </h2>
              </div>

              <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 items-stretch">
                {[invitation.groom, invitation.bride].map((person, idx) => (
                  <Theme3DTiltCard key={person.fullName} accent={brass} maxTilt={8} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="ivory-gilded"
                      innerFrame
                      radiusClass="rounded-3xl"
                      innerClassName="relative h-full p-5 @lg:p-6 text-center space-y-3 flex flex-col justify-between"
                    >
                      <JavaneseCornerFrames color={brassInk} opacity={0.42} />
                      <div className="space-y-3">
                        <div
                          className="mx-auto w-28 h-36 rounded-t-full rounded-b-2xl overflow-hidden border p-1"
                          style={{ borderColor: `${brass}88`, backgroundColor: alt }}
                        >
                          <ResilientImage
                            src={person.photoUrl || invitation.heroPhoto}
                            alt={person.fullName}
                            className="w-full h-full object-cover rounded-t-full rounded-b-xl"
                            objectPosition={person.photoPosition || '50% 20%'}
                          />
                        </div>
                        <div>
                          <p className="text-[10.5px] font-semibold uppercase tracking-[0.18em]" style={{ color: accent }}>
                            {idx === 0 ? 'Putra Kakung' : 'Putri Ayu'}
                          </p>
                          <h3
                            className="text-2xl font-semibold mt-0.5"
                            style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                          >
                            {person.fullName}
                          </h3>
                          <p className="text-xs mt-1 leading-relaxed" style={{ color: muted }}>
                            {person.parentsLabel}
                          </p>
                        </div>
                      </div>
                      {person.instagram && (
                        <a
                          href={`https://instagram.com/${person.instagram.replace(/^@/, '')}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-1.5 text-xs font-medium mt-2"
                          style={{ color: accent }}
                        >
                          <Instagram className="w-3.5 h-3.5" />
                          <span>@{person.instagram.replace(/^@/, '')}</span>
                        </a>
                      )}
                    </LayeredStationeryCard>
                  </Theme3DTiltCard>
                ))}
              </div>
            </section>
          </Theme3DReveal>

          {/* 4. Event Schedule & Embedded Maps */}
          <Theme3DReveal
            mode="flip-up"
            reducedMotion={prefersReducedMotion}
            rootRef={observerRootRef}
            active={isCoverOpen}
          >
            <section id="inv-sec-events" className="space-y-4">
              <div className="text-center space-y-1">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.26em]" style={{ color: brassInk }}>
                  Reroncening Adicara
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-semibold"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  Waktu &amp; Lokasi
                </h2>
              </div>

              <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 items-stretch">
                {eventsList.map((evt) => (
                  <LayeredStationeryCard
                    key={evt.key}
                    variant="ivory-gilded"
                    innerFrame
                    radiusClass="rounded-3xl"
                    innerClassName="relative h-full p-5 text-center flex flex-col justify-between space-y-3"
                  >
                    <ParangBandStrip color={accent} opacity={0.18} className="rounded-full" />
                    <div className="space-y-1.5">
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em]" style={{ color: accent }}>
                        {evt.eyebrow}
                      </p>
                      <h3
                        className="text-2xl font-semibold"
                        style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                      >
                        {evt.label}
                      </h3>
                      <p className="text-xs font-semibold">{formatIndonesianDate(evt.date)}</p>
                      <p className="text-xs tabular-nums" style={{ color: muted }}>
                        {evt.startTime} – {evt.endTime} WIB
                      </p>
                      <p className="text-xs font-semibold pt-1">{evt.venue}</p>
                      <p className="text-[11px] leading-relaxed" style={{ color: muted }}>
                        {evt.address}
                      </p>
                    </div>
                    {evt.mapsUrl && (
                      <a
                        href={evt.mapsUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[40px] rounded-full text-xs font-semibold"
                        style={{ backgroundColor: '#3B2516', color: '#FBF4E8' }}
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>Buka Google Maps</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </LayeredStationeryCard>
                ))}
              </div>

              <LayeredStationeryCard id="inv-sec-maps" variant="ivory-gilded" innerFrame={false} innerClassName="p-2.5">
                <ThemeEmbeddedMap
                  mapsUrl={invitation.resepsi.mapsUrl || invitation.akad.mapsUrl}
                  venue={invitation.resepsi.venue || invitation.akad.venue}
                  address={invitation.resepsi.address || invitation.akad.address}
                  border={border}
                />
              </LayeredStationeryCard>
            </section>
          </Theme3DReveal>

          {/* 5. Love Story Timeline (Carita Tresna — Dalkom) */}
          {feat.showLoveStory && invitation.loveStory.length > 0 && (
            <Theme3DReveal
              mode="flip-up"
              reducedMotion={prefersReducedMotion}
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
              <section id="inv-sec-story" className="space-y-5">
                <div className="text-center space-y-1">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.26em]" style={{ color: brassInk }}>
                    Carita Tresna
                  </p>
                  <h2
                    className="text-3xl @lg:text-4xl font-semibold"
                    style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                  >
                    Love Story
                  </h2>
                </div>

                <div className="space-y-3">
                  {invitation.loveStory.map((story, idx) => (
                    <Theme3DTiltCard key={story.id} accent={brass} maxTilt={6} className="rounded-3xl">
                      <LayeredStationeryCard
                        variant="ivory-gilded"
                        innerFrame
                        radiusClass="rounded-3xl"
                        innerClassName="p-5 flex gap-4 items-start"
                      >
                        <div
                          className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold tabular-nums"
                          style={{ backgroundColor: '#3B2516', color: '#F5DFB0' }}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </div>
                        <div className="space-y-1 min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: accent }}>
                            {story.year}
                          </p>
                          <h3
                            className="text-xl font-semibold"
                            style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                          >
                            {story.title}
                          </h3>
                          <p className="text-xs leading-relaxed" style={{ color: muted }}>
                            {story.story}
                          </p>
                        </div>
                      </LayeredStationeryCard>
                    </Theme3DTiltCard>
                  ))}
                </div>
              </section>
            </Theme3DReveal>
          )}

          {/* 6. Gallery HD (up to 15 photos — Dalkom) */}
          {hdPhotos.length > 0 && (
            <Theme3DReveal
              mode="flip-up"
              reducedMotion={prefersReducedMotion}
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
              <section id="inv-sec-gallery" className="space-y-4">
                <div className="text-center space-y-1">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.26em]" style={{ color: brassInk }}>
                    Potret Kebahagiaan
                  </p>
                  <h2
                    className="text-3xl @lg:text-4xl font-semibold"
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
                      maxTilt={9}
                      className={`rounded-2xl ${
                        galleryUsesHeroSpan && idx === 0
                          ? 'col-span-2 aspect-[16/10]'
                          : 'aspect-[4/5]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxUrl(url)}
                        className="group relative w-full h-full overflow-hidden rounded-2xl border p-1.5 cursor-pointer"
                        style={{
                          background: 'linear-gradient(155deg, #FFFDF8 0%, #E7D5BA 100%)',
                          borderColor: `${brass}77`,
                        }}
                      >
                        <div className="w-full h-full overflow-hidden rounded-xl">
                          <ResilientImage
                            src={url}
                            alt={`Galeri HD ${idx + 1}`}
                            className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                          />
                        </div>
                      </button>
                    </Theme3DTiltCard>
                  ))}
                </div>
              </section>
            </Theme3DReveal>
          )}

          {/* 7. Amplop Digital & Kado Fisik (Dalkom) */}
          {(feat.showDigitalEnvelope || feat.showGiftRegistry) && (
            <Theme3DReveal
              mode="flip-up"
              reducedMotion={prefersReducedMotion}
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
              <section id="inv-sec-gift" className="space-y-5">
                <div className="text-center space-y-1">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.26em]" style={{ color: brassInk }}>
                    Tandha Asih
                  </p>
                  <h2
                    className="text-3xl @lg:text-4xl font-semibold"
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
                  <Theme3DTiltCard accent={brass} maxTilt={6} className="rounded-3xl">
                    <LayeredStationeryCard
                      variant="ivory-gilded"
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
                        className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-full text-xs font-semibold cursor-pointer"
                        style={{
                          backgroundColor: copiedId === 'gift-address' ? accent : '#3B2516',
                          color: '#FBF4E8',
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

          {/* 8. RSVP & Ucapan + Balasan + Stiker (Dalkom) */}
          <Theme3DReveal
            mode="flip-up"
            reducedMotion={prefersReducedMotion}
            rootRef={observerRootRef}
            active={isCoverOpen}
          >
            <LayeredStationeryCard
              variant="ivory-gilded"
              backingSheet
              backingTilt={1.0}
              innerFrame={false}
              innerClassName="p-2.5 @lg:p-4"
            >
              <ThemeRsvpSection
                engine={engine}
                allowRepliesAndStickers
                surfaceBg="rgba(252,248,241,0.92)"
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

          {/* Closing Card */}
          <LayeredStationeryCard
            id="inv-sec-footer"
            variant="ivory-gilded"
            innerFrame
            radiusClass="rounded-3xl"
            innerClassName="relative overflow-hidden px-5 @lg:px-6 py-7 @lg:py-8 text-center space-y-3"
          >
            <MelatiSprigDivider color={brassInk} secondaryColor={brass} />
            <p
              className="text-3xl @lg:text-4xl font-semibold"
              style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
            >
              {invitation.groom.nickname} &amp; {invitation.bride.nickname}
            </p>
            <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: muted }}>
              Matur sembah nuwun awit rawuh saha donga pangestu panjenengan sedaya.
            </p>
            <p className="text-[11px] opacity-65 pt-2" style={{ color: muted }}>
              Undangan digital oleh YouthCreative
            </p>
            <ParangBandStrip color={accent} opacity={0.24} className="absolute bottom-0 inset-x-0" />
          </LayeredStationeryCard>
        </main>
      </div>

      {/* Lightbox */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-[70] bg-black/85 p-4 flex items-center justify-center"
          onClick={() => setLightboxUrl(null)}
        >
          <img
            src={lightboxUrl}
            alt="Foto diperbesar"
            className="max-h-[88vh] max-w-full rounded-xl object-contain"
          />
        </div>
      )}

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
