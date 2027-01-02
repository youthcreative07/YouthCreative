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
import jawaKintsugiBackdrop from '../../assets/images/jawa_kintsugi_backdrop_1798545801292.jpg';
import { formatIndonesianDate } from '../../lib/storage';
import { ResilientImage } from '../ResilientImage';
import {
  GununganCrest,
  JavaneseCornerFrames,
  KawungDivider,
  ParangBandStrip,
} from './JavaneseMotifs';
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
 * Kintsugi Keraton (Paket Kintsugi — Adat Jawa Royal Emas Prada)
 * Deep royal espresso-obsidian velvet with emas prada kawung & ukiran Keraton gold foil,
 * Gunungan Wayang crest, and EVERY Paket Kintsugi feature (Live Streaming & Pre-wedding Video,
 * QR Check-in E-Ticket, 20+ HD Gallery, Love Story, Amplop Digital, Kado Fisik + catatan,
 * RSVP + Balasan + Stiker, Full Personalization via Client Admin, Auto-Scroll & Music).
 */
export const KintsugiJawaTheme: React.FC<ThemeComponentProps> = (props) => {
  const { invitation, theme, embedded = false } = props;
  const engine = useInvitationEngine(props, 'kintsugi');
  const {
    isCoverOpen,
    prefersReducedMotion,
    displayGuest,
    countdown,
    copiedId,
    feat,
    customAccent,
    activeFont,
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
    bg: '#120D09',
    surface: '#1C140E',
    alt: '#261C14',
    text: '#F6EFE2',
    muted: '#C7B69B',
    accent: customAccent || '#D4AF37',
    accentInk: '#120D09',
    border: '#3E2F1E',
    fontFamily: activeFont.bodyFont,
  });
  const initials = `${(invitation.groom.nickname[0] || 'K').toUpperCase()}&${(invitation.bride.nickname[0] || 'R').toUpperCase()}`;

  const eventsList = [
    { key: 'akad', eyebrow: 'Ijab Qobul / Akad', ...invitation.akad },
    { key: 'resepsi', eyebrow: 'Pahargyan Agung', ...invitation.resepsi },
  ];

  const kintsugiPhotos = invitation.galleryPhotos.filter(Boolean);
  const galleryUsesHeroSpan = kintsugiPhotos.length > 1 && kintsugiPhotos.length % 2 === 1;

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
      {/* True 3D Double-Leaf Royal Keraton Cover Gate — Emas Prada */}
      <Theme3DCoverStage
        isOpen={isCoverOpen}
        variant="kintsugi-obsidian"
        bgColor={bg}
        accent={accent}
        border={border}
        embedded={embedded}
        reducedMotion={prefersReducedMotion}
        monogram={initials}
      >
        <div className="relative flex items-center justify-center w-full h-full px-5 py-8 text-center">
          <ThemeTextureBackdrop
            imageSrc={jawaKintsugiBackdrop}
            baseColor={bg}
            scrimColor="rgba(18, 13, 9, 0.44)"
            vignetteColor="rgba(8, 5, 3, 0.82)"
            imageOpacity={0.96}
            isDark
            embedded
          />
          <LayeredStationeryCard
            variant="obsidian-velvet"
            backingSheet
            backingTilt={1.5}
            innerFrame
            cornerBrackets
            bracketColor={accent}
            accentColorOverride={accent}
            radiusClass="rounded-[30px]"
            innerClassName="relative z-10 overflow-hidden px-6 py-9 @lg:px-9 @lg:py-11 space-y-4 text-center max-w-md w-full"
          >
            <ParangBandStrip color={accent} opacity={0.26} className="absolute top-0 inset-x-0" />
            <GununganCrest color={accent} secondaryColor="#F1D68A" size="md" />

            <div className="space-y-1">
              <p
                className="text-[10.5px] font-semibold uppercase tracking-[0.32em]"
                style={{ color: accent }}
              >
                Dhawuh Pawiwahan Agung
              </p>
              <p className="text-[11px]" style={{ color: muted }}>
                Royal Keraton Jawa · Emas Prada
              </p>
            </div>

            <h1
              className="text-4xl @lg:text-5xl font-semibold tracking-[0.01em] leading-[1.06] yc-gold-text-foil"
              style={{ fontFamily: activeFont.displayFont }}
            >
              {invitation.groom.nickname}
              <span className="block text-xl @lg:text-2xl italic my-1" style={{ color: accent }}>
                &amp;
              </span>
              {invitation.bride.nickname}
            </h1>

            <p className="text-xs tracking-[0.08em]" style={{ color: muted }}>
              {formattedDate}
            </p>

            <div className="pt-1 flex justify-center">
              <EmbossedWaxSeal variant="obsidian-gold" initials={initials} size="sm" />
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
              className="mt-2 inline-flex items-center justify-center gap-2 px-7 min-h-[44px] rounded-full text-xs font-bold tracking-[0.08em] cursor-pointer transition-transform duration-200 hover:-translate-y-0.5 active:translate-y-0"
              style={{
                background: `linear-gradient(135deg, #F0D68A 0%, ${accent} 58%, #9A751E 100%)`,
                color: accentInk,
                boxShadow: '0 12px 28px -8px rgba(212, 175, 55, 0.5)',
              }}
            >
              <MailOpen className="w-3.5 h-3.5" />
              <span>Buka Undangan</span>
            </button>
            <ParangBandStrip color={accent} opacity={0.26} className="absolute bottom-0 inset-x-0" />
          </LayeredStationeryCard>
        </div>
      </Theme3DCoverStage>

      {/* Scrollable Royal Body */}
      <div
        ref={containerRef}
        className={`relative @container ${
          embedded ? 'h-full w-full overflow-y-auto overflow-x-hidden' : 'min-h-[100dvh]'
        }`}
      >
        <ThemeTextureBackdrop
          imageSrc={jawaKintsugiBackdrop}
          baseColor={bg}
          scrimColor="rgba(18, 13, 9, 0.62)"
          vignetteColor="rgba(7, 4, 2, 0.85)"
          imageOpacity={0.82}
          isDark
          embedded={embedded}
        />

        <Theme3DAmbientLayer
          variant="kintsugi-obsidian"
          accent={accent}
          secondary="#F1D68A"
          reducedMotion={prefersReducedMotion}
          embedded={embedded}
        />

        <main className="relative z-10 mx-auto max-w-2xl px-4 @lg:px-6 pt-6 pb-28 space-y-8 @lg:space-y-10">
          {/* 1. Royal Hero */}
          <Theme3DReveal
            mode="depth-zoom"
            reducedMotion={prefersReducedMotion}
            rootRef={observerRootRef}
            active={isCoverOpen}
          >
            <LayeredStationeryCard
              id="inv-sec-hero"
              variant="obsidian-velvet"
              backingSheet
              backingTilt={-1.1}
              innerFrame
              cornerBrackets
              bracketColor={accent}
              accentColorOverride={accent}
              radiusClass="rounded-[32px]"
              innerClassName="relative overflow-hidden px-5 @lg:px-9 py-8 @lg:py-10 text-center space-y-5"
            >
              <ParangBandStrip color={accent} opacity={0.24} className="absolute top-0 inset-x-0" />
              <div className="space-y-2 pt-2">
                <p
                  className="text-[10.5px] font-semibold uppercase tracking-[0.3em]"
                  style={{ color: accent }}
                >
                  Serat Sedhahan · Keraton Jawa
                </p>
                <h1
                  className="text-4xl @lg:text-6xl font-semibold tracking-[0.01em] leading-[1.06] yc-gold-text-foil"
                  style={{ fontFamily: activeFont.displayFont }}
                >
                  {invitation.groom.nickname} &amp; {invitation.bride.nickname}
                </h1>
                <p className="text-xs tracking-[0.08em]" style={{ color: muted }}>
                  {formattedDate}
                </p>
              </div>

              {invitation.heroPhoto && (
                <Theme3DTiltCard accent={accent} isDark maxTilt={10} className="mx-auto max-w-sm rounded-[26px]">
                  <div
                    className="relative aspect-[4/5] w-full overflow-hidden rounded-[26px] border p-1.5"
                    style={{
                      background: `linear-gradient(155deg, ${accent}55 0%, #1C140E 100%)`,
                      borderColor: `${accent}88`,
                      boxShadow: '0 26px 56px -18px rgba(0,0,0,0.88)',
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
              variant="obsidian-velvet"
              innerFrame
              accentColorOverride={accent}
              radiusClass="rounded-3xl"
              innerClassName="relative px-5 @lg:px-8 py-6 @lg:py-7 text-center space-y-5"
            >
              <JavaneseCornerFrames color={accent} opacity={0.48} />
              <div className="space-y-1">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.28em]" style={{ color: accent }}>
                  Wiwit Nganti Pungkas
                </p>
                <h2
                  className="text-2xl @lg:text-3xl font-semibold yc-gold-text-foil"
                  style={{ fontFamily: activeFont.displayFont }}
                >
                  Menuju Hari Agung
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
                    style={{ backgroundColor: alt, borderColor: `${accent}55` }}
                  >
                    <Theme3DFlipDigit
                      value={String(unit.value).padStart(2, '0')}
                      className="block text-xl @lg:text-3xl font-semibold tabular-nums"
                      style={{ color: accent, fontFamily: activeFont.displayFont }}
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
                  className="inline-flex items-center justify-center gap-1.5 px-5 min-h-[42px] rounded-full text-xs font-bold"
                  style={{
                    background: `linear-gradient(135deg, #F0D68A 0%, ${accent} 100%)`,
                    color: accentInk,
                  }}
                >
                  <CalendarPlus className="w-3.5 h-3.5" />
                  <span>Simpan ke Kalender</span>
                </a>
                <button
                  type="button"
                  onClick={downloadIcs}
                  className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-full border text-xs font-medium cursor-pointer"
                  style={{ borderColor: `${accent}66`, color: text, backgroundColor: alt }}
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
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.28em]" style={{ color: accent }}>
                  Putra &amp; Putri Dalem
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-semibold yc-gold-text-foil"
                  style={{ fontFamily: activeFont.displayFont }}
                >
                  Mempelai
                </h2>
              </div>

              <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 items-stretch">
                {[invitation.groom, invitation.bride].map((person, idx) => (
                  <Theme3DTiltCard key={person.fullName} accent={accent} isDark maxTilt={9} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="obsidian-velvet"
                      innerFrame
                      cornerBrackets
                      bracketColor={accent}
                      accentColorOverride={accent}
                      radiusClass="rounded-3xl"
                      innerClassName="h-full p-5 @lg:p-6 text-center space-y-3 flex flex-col justify-between"
                    >
                      <div className="space-y-3">
                        <div
                          className="mx-auto w-28 h-36 rounded-t-full rounded-b-2xl overflow-hidden border p-1"
                          style={{ borderColor: `${accent}88`, backgroundColor: alt }}
                        >
                          <ResilientImage
                            src={person.photoUrl || invitation.heroPhoto}
                            alt={person.fullName}
                            className="w-full h-full object-cover rounded-t-full rounded-b-xl"
                            objectPosition={person.photoPosition || '50% 20%'}
                          />
                        </div>
                        <div>
                          <p className="text-[10.5px] font-semibold uppercase tracking-[0.2em]" style={{ color: accent }}>
                            {idx === 0 ? 'Mempelai Kakung' : 'Mempelai Putri'}
                          </p>
                          <h3
                            className="text-2xl font-semibold mt-0.5 yc-gold-text-foil"
                            style={{ fontFamily: activeFont.displayFont }}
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

          {/* 4. Event Schedule & Embedded Google Maps */}
          <Theme3DReveal
            mode="flip-up"
            reducedMotion={prefersReducedMotion}
            rootRef={observerRootRef}
            active={isCoverOpen}
          >
            <section id="inv-sec-events" className="space-y-4">
              <div className="text-center space-y-1">
                <p className="text-[10.5px] font-semibold uppercase tracking-[0.28em]" style={{ color: accent }}>
                  Reroncening Adicara
                </p>
                <h2
                  className="text-3xl @lg:text-4xl font-semibold yc-gold-text-foil"
                  style={{ fontFamily: activeFont.displayFont }}
                >
                  Waktu &amp; Tempat
                </h2>
              </div>

              <div className="grid grid-cols-1 @lg:grid-cols-2 gap-4 items-stretch">
                {eventsList.map((evt) => (
                  <Theme3DTiltCard key={evt.key} accent={accent} isDark gentle glare={false} className="h-full rounded-3xl">
                    <LayeredStationeryCard
                      variant="obsidian-velvet"
                      innerFrame
                      accentColorOverride={accent}
                      radiusClass="rounded-3xl"
                      innerClassName="relative h-full p-5 text-center flex flex-col justify-between space-y-3"
                    >
                      <ParangBandStrip color={accent} opacity={0.22} />
                      <div className="space-y-1.5">
                        <p className="text-[10.5px] font-semibold uppercase tracking-[0.22em]" style={{ color: accent }}>
                          {evt.eyebrow}
                        </p>
                        <h3
                          className="text-2xl font-semibold yc-gold-text-foil"
                          style={{ fontFamily: activeFont.displayFont }}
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
                          className="inline-flex items-center justify-center gap-1.5 px-4 min-h-[40px] rounded-full border text-xs font-semibold"
                          style={{ borderColor: `${accent}77`, color: accent, backgroundColor: alt }}
                        >
                          <MapPin className="w-3.5 h-3.5" />
                          <span>Buka Google Maps</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </LayeredStationeryCard>
                  </Theme3DTiltCard>
                ))}
              </div>

              <Theme3DTiltCard accent={accent} isDark gentle glare={false} className="rounded-3xl">
                <LayeredStationeryCard
                  id="inv-sec-maps"
                  variant="obsidian-velvet"
                  innerFrame={false}
                  accentColorOverride={accent}
                  innerClassName="p-3"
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

          {/* 5. Live Streaming & Video Pre-wedding (Kintsugi) */}
          {(feat.showLiveStream || feat.showPreweddingVideo || invitation.features?.showLiveStream !== false) && (
            <Theme3DReveal
              mode="flip-up"
              reducedMotion={prefersReducedMotion}
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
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

          {/* 6. QR Check-in E-Ticket (Kintsugi) */}
          {feat.showQrCheckin && (
            <Theme3DReveal
              mode="depth-zoom"
              reducedMotion={prefersReducedMotion}
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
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

          {/* 7. Love Story (Carita Tresna) */}
          {feat.showLoveStory && invitation.loveStory.length > 0 && (
            <Theme3DReveal
              mode="flip-up"
              reducedMotion={prefersReducedMotion}
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
              <section id="inv-sec-story" className="space-y-5">
                <div className="text-center space-y-1">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.28em]" style={{ color: accent }}>
                    Carita Tresna
                  </p>
                  <h2
                    className="text-3xl @lg:text-4xl font-semibold yc-gold-text-foil"
                    style={{ fontFamily: activeFont.displayFont }}
                  >
                    Love Story
                  </h2>
                </div>

                <div className="space-y-3">
                  {invitation.loveStory.map((story, idx) => (
                    <Theme3DTiltCard key={story.id} accent={accent} isDark maxTilt={7} className="rounded-3xl">
                      <LayeredStationeryCard
                        variant="obsidian-velvet"
                        innerFrame
                        accentColorOverride={accent}
                        radiusClass="rounded-3xl"
                        innerClassName="p-5 flex gap-4 items-start"
                      >
                        <div
                          className="shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-xs font-bold tabular-nums border"
                          style={{ backgroundColor: alt, borderColor: `${accent}88`, color: accent }}
                        >
                          {String(idx + 1).padStart(2, '0')}
                        </div>
                        <div className="space-y-1 min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-[0.14em]" style={{ color: accent }}>
                            {story.year}
                          </p>
                          <h3
                            className="text-xl font-semibold yc-gold-text-foil"
                            style={{ fontFamily: activeFont.displayFont }}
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

          {/* 8. Expanded HD Gallery (20+ photos — Kintsugi) */}
          {kintsugiPhotos.length > 0 && (
            <Theme3DReveal
              mode="flip-up"
              reducedMotion={prefersReducedMotion}
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
              <section id="inv-sec-gallery" className="space-y-4">
                <div className="text-center space-y-1">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.28em]" style={{ color: accent }}>
                    Potret Agung
                  </p>
                  <h2
                    className="text-3xl @lg:text-4xl font-semibold yc-gold-text-foil"
                    style={{ fontFamily: activeFont.displayFont }}
                  >
                    {feat.galleryHeading}
                  </h2>
                </div>

                <div className="grid grid-cols-2 @lg:grid-cols-3 gap-2.5 @lg:gap-3.5">
                  {kintsugiPhotos.map((url, idx) => (
                    <Theme3DTiltCard
                      key={`${url}-${idx}`}
                      accent={accent}
                      isDark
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
                        className="group relative w-full h-full overflow-hidden rounded-2xl border p-1.5 cursor-pointer"
                        style={{
                          background: `linear-gradient(155deg, ${accent}38 0%, #16100B 100%)`,
                          borderColor: `${accent}66`,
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

          {/* 9. Amplop Digital & Kado Fisik (Kintsugi) */}
          {(feat.showDigitalEnvelope || feat.showGiftRegistry) && (
            <Theme3DReveal
              mode="flip-up"
              reducedMotion={prefersReducedMotion}
              rootRef={observerRootRef}
              active={isCoverOpen}
            >
              <section id="inv-sec-gift" className="space-y-5">
                <div className="text-center space-y-1">
                  <p className="text-[10.5px] font-semibold uppercase tracking-[0.28em]" style={{ color: accent }}>
                    Kado Pangestu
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
                        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.14em]" style={{ color: accent }}>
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
                        className="shrink-0 inline-flex items-center justify-center gap-1.5 px-4 min-h-[42px] rounded-full text-xs font-bold cursor-pointer"
                        style={{
                          background: `linear-gradient(135deg, #F0D68A 0%, ${accent} 100%)`,
                          color: accentInk,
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

          {/* 10. RSVP & Ucapan + Balasan + Stiker (Kintsugi) */}
          <Theme3DReveal
            mode="flip-up"
            reducedMotion={prefersReducedMotion}
            rootRef={observerRootRef}
            active={isCoverOpen}
          >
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
                surfaceBg="rgba(28,20,14,0.92)"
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
            variant="obsidian-velvet"
            innerFrame
            cornerBrackets
            bracketColor={accent}
            accentColorOverride={accent}
            radiusClass="rounded-3xl"
            innerClassName="relative overflow-hidden px-5 @lg:px-6 py-7 @lg:py-8 text-center space-y-3"
          >
            <KawungDivider color={accent} />
            <p
              className="text-3xl @lg:text-4xl font-semibold yc-gold-text-foil"
              style={{ fontFamily: activeFont.displayFont }}
            >
              {invitation.groom.nickname} &amp; {invitation.bride.nickname}
            </p>
            <p className="text-xs max-w-sm mx-auto leading-relaxed" style={{ color: muted }}>
              Matur nuwun sanget awit rawuh saha donga pangestu panjenengan sedaya.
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
          className="fixed inset-0 z-[70] bg-black/90 p-4 flex items-center justify-center"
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
