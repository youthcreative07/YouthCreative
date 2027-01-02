import React from 'react';
import {
  CalendarPlus,
  ExternalLink,
  Instagram,
  MailOpen,
  MapPin,
} from 'lucide-react';
import jawaSoraBackdrop from '../../assets/images/jawa_sora_backdrop_1798545801157.jpg';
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
 * Sora Pendopo (Paket Sora — Adat Jawa Minimalis)
 * Warm ivory cotton paper with subtle embossed batik kawung, bronze-sogan accents,
 * Gunungan Wayang crest, and every single Paket Sora feature.
 */
export const SoraJawaTheme: React.FC<ThemeComponentProps> = (props) => {
  const { invitation, theme, embedded = false } = props;
  const engine = useInvitationEngine(props, 'sora');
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
    bg: '#FAF6EE',
    surface: '#FFFDF9',
    alt: '#F0E7D7',
    text: '#2E2016',
    muted: '#665240',
    accent: '#8F5E34',
    accentInk: '#FFFFFF',
    border: '#DFD0B7',
  });
  const gold = '#B8924A';
  const initials = `${(invitation.groom.nickname[0] || 'R').toUpperCase()}&${(invitation.bride.nickname[0] || 'S').toUpperCase()}`;

  const eventsList = [
    { key: 'akad', eyebrow: 'Ijab Qobul / Akad', ...invitation.akad },
    { key: 'resepsi', eyebrow: 'Pahargyan / Resepsi', ...invitation.resepsi },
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
        fontFamily,
      }}
    >
      {/* True 3D Double-Leaf Gapura Cover Gate — Ivory Kawung Stationery + Gunungan */}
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
        <div className="relative flex items-center justify-center w-full h-full px-5 py-8 text-center">
          <ThemeTextureBackdrop
            imageSrc={jawaSoraBackdrop}
            baseColor={bg}
            scrimColor="rgba(250, 246, 238, 0.56)"
            vignetteColor="rgba(182, 152, 108, 0.28)"
            imageOpacity={0.92}
            embedded
          />
          <LayeredStationeryCard
            variant="alabaster"
            backingSheet
            backingTilt={1.5}
            innerFrame
            radiusClass="rounded-[30px]"
            innerClassName="relative z-10 px-6 py-9 @lg:px-9 @lg:py-11 space-y-4 text-center max-w-md w-full"
          >
            <JavaneseCornerFrames color={accent} opacity={0.45} />
            <GununganCrest color={accent} secondaryColor={gold} size="sm" />

            <div className="space-y-1">
              <p
                className="text-[10.5px] font-semibold uppercase tracking-[0.32em]"
                style={{ color: accent }}
              >
                Serat Ulem · Pawiwahan
              </p>
              <p className="text-[11px]" style={{ color: muted }}>
                Nuwun Sewu · Assalamu&apos;alaikum Wr. Wb.
              </p>
            </div>

            <h1
              className="text-4xl @lg:text-5xl font-medium tracking-[-0.015em] leading-[1.06]"
              style={{ fontFamily: '"Cormorant Garamond", Georgia, serif', color: text }}
            >
              {invitation.groom.nickname}
              <span className="block text-xl @lg:text-2xl italic my-1" style={{ color: accent }}>
                &amp;
              </span>
              {invitation.bride.nickname}
            </h1>

            <p className="text-xs tracking-[0.06em]" style={{ color: muted }}>
              {formattedDate}
            </p>

            <div className="pt-1 flex justify-center">
              <EmbossedWaxSeal variant="champagne" initials={initials} size="sm" />
            </div>

            <div className="pt-1 space-y-1">
              <p className="text-[11px]" style={{ color: muted }}>
                Kepada Yth. Bapak/Ibu/Saudara/i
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
                background: `linear-gradient(135deg, ${accent} 0%, #5F3B1F 100%)`,
                color: accentInk,
                boxShadow: '0 10px 22px -8px rgba(95, 59, 31, 0.5)',
              }}
            >
              <MailOpen className="w-3.5 h-3.5" />
              <span>Buka Undangan</span>
            </button>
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
          imageSrc={jawaSoraBackdrop}
          baseColor={bg}
          scrimColor="rgba(250, 246, 238, 0.68)"
          vignetteColor="rgba(182, 152, 108, 0.24)"
          imageOpacity={0.68}
          embedded={embedded}
        />

        <Theme3DAmbientLayer
          variant="sora-minimal"
          accent={gold}
          secondary={accent}
          reducedMotion={prefersReducedMotion}
          embedded={embedded}
        />

        <main className="relative z-10 mx-auto max-w-2xl px-4 @lg:px-6 pt-6 pb-28 space-y-8 @lg:space-y-10">
          {/* 1. Hero — Pawiwahan Editorial Card */}
          <Theme3DReveal
            mode="depth-zoom"
            reducedMotion={prefersReducedMotion}
            rootRef={observerRootRef}
            active={isCoverOpen}
          >
            <LayeredStationeryCard
              id="inv-sec-hero"
              variant="alabaster"
              backingSheet
              backingTilt={-1.1}
              innerFrame
              radiusClass="rounded-[32px]"
              innerClassName="relative overflow-hidden px-5 @lg:px-9 py-8 @lg:py-10 text-center space-y-5"
            >
              <ParangBandStrip color={accent} opacity={0.18} className="absolute top-0 inset-x-0" />
              <JavaneseCornerFrames color={accent} opacity={0.35} />

              <div className="space-y-2 pt-2">
                <p
                  className="text-[10.5px] font-semibold uppercase tracking-[0.28em]"
                  style={{ color: accent }}
                >
                  Pawiwahan Ageng · Adat Jawa
                </p>
                <h1
                  className="text-4xl @lg:text-6xl font-medium tracking-[-0.015em] leading-[1.06]"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  {invitation.groom.nickname} &amp; {invitation.bride.nickname}
                </h1>
                <p className="text-xs tracking-[0.06em]" style={{ color: muted }}>
                  {formattedDate}
                </p>
              </div>

              {invitation.heroPhoto && (
                <Theme3DTiltCard accent={gold} maxTilt={8} className="mx-auto max-w-sm rounded-[26px]">
                  <div
                    className="relative aspect-[4/5] w-full overflow-hidden rounded-[26px] border p-1.5"
                    style={{
                      background: 'linear-gradient(155deg, #FFFDF9 0%, #EFE5D3 100%)',
                      borderColor: `${accent}55`,
                      boxShadow: '0 22px 44px -18px rgba(46,32,22,0.28)',
                    }}
                  >
                    <div className="h-full w-full overflow-hidden rounded-[20px]">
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
                <footer className="mt-2 not-italic text-[11px] font-semibold" style={{ color: accent }}>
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
              variant="alabaster"
              innerFrame
              radiusClass="rounded-3xl"
              innerClassName="px-5 @lg:px-8 py-6 @lg:py-7 text-center space-y-5"
            >
              <div className="space-y-1">
                <p
                  className="text-[10.5px] font-semibold uppercase tracking-[0.26em]"
                  style={{ color: accent }}
                >
                  Menuju Hari Bahagia
                </p>
                <h2
                  className="text-2xl @lg:text-3xl font-medium"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  Hitung Mundur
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
                      backgroundColor: alt,
                      borderColor: `${accent}36`,
                    }}
                  >
                    <Theme3DFlipDigit
                      value={String(unit.value).padStart(2, '0')}
                      className="block text-xl @lg:text-3xl font-semibold tabular-nums"
                      style={{ color: text, fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                    />
                    <span className="text-[10px] uppercase tracking-[0.14em]" style={{ color: muted }}>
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
                  className="inline-flex items-center justify-center gap-1.5 px-5 min-h-[42px] rounded-full text-xs font-semibold transition-transform hover:-translate-y-0.5"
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
                <p
                  className="text-[10.5px] font-semibold uppercase tracking-[0.26em]"
                  style={{ color: accent }}
                >
                  Putra &amp; Putri
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-medium"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  Mempelai
                </h2>
              </div>

              <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 items-stretch">
                {[invitation.groom, invitation.bride].map((person, idx) => (
                  <Theme3DTiltCard key={person.fullName} accent={gold} maxTilt={7} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="alabaster"
                      innerFrame
                      radiusClass="rounded-3xl"
                      innerClassName="h-full p-5 @lg:p-6 text-center space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div
                          className="mx-auto w-28 h-36 rounded-t-full rounded-b-2xl overflow-hidden border p-1"
                          style={{ borderColor: `${accent}55`, backgroundColor: alt }}
                        >
                          <ResilientImage
                            src={person.photoUrl || invitation.heroPhoto}
                            alt={person.fullName}
                            className="w-full h-full object-cover rounded-t-full rounded-b-xl"
                            objectPosition={person.photoPosition || '50% 20%'}
                          />
                        </div>
                        <div>
                          <p className="text-[10.5px] uppercase tracking-[0.18em]" style={{ color: accent }}>
                            {idx === 0 ? 'Mempelai Kakung' : 'Mempelai Putri'}
                          </p>
                          <h3
                            className="text-2xl font-medium mt-0.5"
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

          {/* 4. Event Schedule & Google Maps */}
          <Theme3DReveal
            mode="flip-up"
            reducedMotion={prefersReducedMotion}
            rootRef={observerRootRef}
            active={isCoverOpen}
          >
            <section id="inv-sec-events" className="space-y-4">
              <div className="text-center space-y-1">
                <p
                  className="text-[10.5px] font-semibold uppercase tracking-[0.26em]"
                  style={{ color: accent }}
                >
                  Reroncening Adicara
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-medium"
                  style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                >
                  Jadwal Acara
                </h2>
              </div>

              <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 items-stretch">
                {eventsList.map((evt) => (
                  <LayeredStationeryCard
                    key={evt.key}
                    variant="alabaster"
                    innerFrame
                    radiusClass="rounded-3xl"
                    innerClassName="h-full p-5 text-center flex flex-col justify-between space-y-3"
                  >
                    <div className="space-y-1.5">
                      <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em]" style={{ color: accent }}>
                        {evt.eyebrow}
                      </p>
                      <h3
                        className="text-2xl font-medium"
                        style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                      >
                        {evt.label}
                      </h3>
                      <p className="text-xs font-medium" style={{ color: text }}>
                        {formatIndonesianDate(evt.date)}
                      </p>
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
                        className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[40px] rounded-full border text-xs font-semibold"
                        style={{ borderColor: `${accent}55`, color: accent, backgroundColor: surface }}
                      >
                        <MapPin className="w-3.5 h-3.5" />
                        <span>Buka Google Maps</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </LayeredStationeryCard>
                ))}
              </div>

              <LayeredStationeryCard id="inv-sec-maps" variant="alabaster" innerFrame={false} innerClassName="p-2.5">
                <ThemeEmbeddedMap
                  mapsUrl={invitation.resepsi.mapsUrl || invitation.akad.mapsUrl}
                  venue={invitation.resepsi.venue || invitation.akad.venue}
                  address={invitation.resepsi.address || invitation.akad.address}
                  border={border}
                />
              </LayeredStationeryCard>
            </section>
          </Theme3DReveal>

          {/* 5. Gallery (Basic Sora — up to 6 photos) */}
          {basicPhotos.length > 0 && (
            <Theme3DReveal
              mode="flip-up"
              reducedMotion={prefersReducedMotion}
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
              <section id="inv-sec-gallery" className="space-y-4">
                <div className="text-center space-y-1">
                  <p
                    className="text-[10.5px] font-semibold uppercase tracking-[0.26em]"
                    style={{ color: accent }}
                  >
                    Potret Kebahagiaan
                  </p>
                  <h2
                    className="text-3xl @lg:text-4xl font-medium"
                    style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                  >
                    Galeri
                  </h2>
                </div>

                <div className="grid grid-cols-2 gap-2.5 @lg:gap-3.5">
                  {basicPhotos.map((url, idx) => (
                    <button
                      key={`${url}-${idx}`}
                      type="button"
                      onClick={() => setLightboxUrl(url)}
                      className={`group overflow-hidden rounded-2xl border p-1 cursor-pointer ${
                        hasOddPhotos && idx === 0 ? 'col-span-2 aspect-[16/10]' : 'aspect-[4/5]'
                      }`}
                      style={{
                        backgroundColor: surface,
                        borderColor: `${accent}44`,
                      }}
                    >
                      <div className="w-full h-full overflow-hidden rounded-xl">
                        <ResilientImage
                          src={url}
                          alt={`Galeri ${idx + 1}`}
                          className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                        />
                      </div>
                    </button>
                  ))}
                </div>
              </section>
            </Theme3DReveal>
          )}

          {/* 6. Digital Envelope (if enabled for Sora invitation) */}
          {feat.showDigitalEnvelope && invitation.bankAccounts.length > 0 && (
            <Theme3DReveal
              mode="flip-up"
              reducedMotion={prefersReducedMotion}
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
              <section id="inv-sec-gift" className="space-y-4">
                <div className="text-center space-y-1">
                  <p
                    className="text-[10.5px] font-semibold uppercase tracking-[0.26em]"
                    style={{ color: accent }}
                  >
                    Tandha Asih
                  </p>
                  <h2
                    className="text-3xl @lg:text-4xl font-medium"
                    style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
                  >
                    Amplop Digital
                  </h2>
                </div>
                <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 items-stretch">
                  {invitation.bankAccounts.map((bank) => (
                    <Theme3DTiltCard key={bank.id} accent={gold} maxTilt={8} className="h-full rounded-2xl">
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

          {/* 7. RSVP & Ucapan (Sora tier — basic without replies/stickers) */}
          <Theme3DReveal
            mode="flip-up"
            reducedMotion={prefersReducedMotion}
            rootRef={observerRootRef}
            active={isCoverOpen}
          >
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
                surfaceBg="rgba(255,253,249,0.92)"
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

          {/* Closing Card */}
          <LayeredStationeryCard
            id="inv-sec-footer"
            variant="alabaster"
            innerFrame
            radiusClass="rounded-3xl"
            innerClassName="relative overflow-hidden px-5 @lg:px-6 py-7 @lg:py-8 text-center space-y-3"
          >
            <MelatiSprigDivider color={accent} secondaryColor={gold} />
            <p
              className="text-3xl @lg:text-4xl font-medium"
              style={{ fontFamily: '"Cormorant Garamond", Georgia, serif' }}
            >
              {invitation.groom.nickname} &amp; {invitation.bride.nickname}
            </p>
            <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: muted }}>
              Matur nuwun sanget awit rawuh saha donga pangestu panjenengan sedaya.
            </p>
            <p className="text-[11px] opacity-65 pt-2" style={{ color: muted }}>
              Undangan digital oleh YouthCreative
            </p>
            <ParangBandStrip color={accent} opacity={0.18} className="absolute bottom-0 inset-x-0" />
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
