import React, { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  MailOpen,
  MessageCircle,
  MessageSquare,
  Monitor,
  RotateCcw,
  Smartphone,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { audioEngine } from '../lib/audio';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';
import { buildWhatsAppOrderUrl, formatRupiah } from '../lib/storage';
import { resolveThemePricing } from '../lib/packages';
import type { Invitation, RsvpEntry, SiteContent, ThemeTemplate } from '../types';
import { InvitationView } from './InvitationView';

interface LivePreviewModalProps {
  theme: ThemeTemplate | null;
  invitation: Invitation | null;
  rsvps: RsvpEntry[];
  pricing?: SiteContent['pricing'];
  whatsappNumber?: string;
  studioName?: string;
  initialGuestName?: string;
  onSubmitRsvp: (entry: Omit<RsvpEntry, 'id' | 'createdAt'>) => void;
  onClose: () => void;
  onOpenFullPage: (slug: string, guestName: string) => void;
  onSelectThemeForOrder: (themeName: string) => void;
}

export const LivePreviewModal: React.FC<LivePreviewModalProps> = ({
  theme,
  invitation,
  rsvps,
  pricing,
  whatsappNumber,
  studioName,
  initialGuestName,
  onSubmitRsvp,
  onClose,
  onOpenFullPage,
  onSelectThemeForOrder,
}) => {
  const [guestName, setGuestName] = useState(() => initialGuestName?.trim() || 'Budi Santoso');
  const [coverOpen, setCoverOpen] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [viewportMode, setViewportMode] = useState<'mobile' | 'desktop'>('mobile');
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useBodyScrollLock(Boolean(theme && invitation));

  useEffect(() => {
    if (initialGuestName && initialGuestName.trim()) {
      setGuestName(initialGuestName.trim());
    }
  }, [initialGuestName]);

  useEffect(() => {
    if (!theme) return;
    setCoverOpen(false);
    setIsPlaying(false);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      audioEngine.stop();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [theme?.id]);

  if (!theme || !invitation) return null;

  const handleClose = () => {
    audioEngine.stop();
    setIsPlaying(false);
    onClose();
  };

  const handleJumpToRsvp = () => {
    if (!coverOpen) {
      setCoverOpen(true);
    }
    window.setTimeout(() => {
      const container = scrollRef.current;
      const target = container?.querySelector('#preview-rsvp-section');
      if (container && target instanceof HTMLElement) {
        const containerTop = container.getBoundingClientRect().top;
        const targetTop = target.getBoundingClientRect().top;
        container.scrollTo({
          top: Math.max(0, container.scrollTop + (targetTop - containerTop) - 20),
          behavior: 'smooth',
        });
      }
    }, 240);
  };

  const handleToggleAudio = () => {
    if (isPlaying) {
      audioEngine.stop();
      setIsPlaying(false);
    } else {
      const started = audioEngine.start(invitation.music.preset, invitation.music.customUrl);
      setIsPlaying(started);
    }
  };

  const waUrl = buildWhatsAppOrderUrl(theme.name, undefined, whatsappNumber, studioName);

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1B3D]/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fade-in"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Live Preview tema ${theme.name}`}
    >
      <div
        className={`w-full ${
          viewportMode === 'desktop' ? 'max-w-6xl' : 'max-w-5xl'
        } max-h-[94dvh] bg-white/95 backdrop-blur-md text-[#0F1B3D] rounded-2xl border border-[#DCE5F4] shadow-[0_24px_64px_-12px_rgba(15,27,61,0.28)] overflow-y-auto lg:overflow-hidden modal-scroll flex flex-col lg:flex-row animate-scale-in transition-[max-width] duration-300`}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Controls Panel */}
        <div className="w-full lg:w-[360px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#DCE5F4] p-5 sm:p-7 flex flex-col justify-between gap-6 lg:overflow-y-auto lg:modal-scroll bg-white/80">
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-[#52607D]">
                  Live Preview · {theme.category}
                </p>
                <h2 className="font-display text-3xl leading-tight tracking-tight text-[#0F1B3D]">{theme.name}</h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="p-2 -mr-2 -mt-1 rounded-lg text-[#52607D] hover:text-[#0F1B3D] hover:bg-[#EEF3FB] transition-colors duration-200 cursor-pointer"
                aria-label="Tutup preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#52607D] leading-relaxed">{theme.description}</p>

            <div className="flex items-center gap-3 pt-1">
              <span className="text-xs text-[#52607D]">Palet:</span>
              <div className="flex items-center gap-2">
                {theme.swatches.map((hex) => (
                  <span
                    key={hex}
                    className="inline-flex items-center gap-1.5 text-xs font-mono-data text-[#52607D]"
                    title={hex}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-[#0F1B3D]/15"
                      style={{ backgroundColor: hex }}
                    />
                  </span>
                ))}
              </div>
            </div>

            <div className="border-t border-[#DCE5F4] pt-5 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="preview-guest-input"
                  className="block text-xs font-medium text-[#0F1B3D]"
                >
                  Simulasi Nama Tamu (<span className="font-mono-data">?to=</span>)
                </label>
                <input
                  id="preview-guest-input"
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Masukkan nama tamu"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] bg-[#F8FAFC] text-sm text-[#0F1B3D] placeholder:text-[#52607D]/60 focus:outline-none focus:border-[#2352C4] focus:bg-white focus:ring-2 focus:ring-[#2352C4]/20 transition-all duration-200"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    if (!coverOpen) {
                      setCoverOpen(true);
                      const ok = audioEngine.start(
                        invitation.music.preset,
                        invitation.music.customUrl
                      );
                      setIsPlaying(ok);
                    } else {
                      setCoverOpen(false);
                      scrollRef.current?.scrollTo({ top: 0 });
                    }
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-xs font-medium text-[#0F1B3D] hover:bg-[#EEF3FB] hover:border-[#2352C4]/40 transition-all duration-200 cursor-pointer whitespace-nowrap"
                >
                  {coverOpen ? (
                    <>
                      <RotateCcw className="w-3.5 h-3.5" />
                      Lihat Sampul
                    </>
                  ) : (
                    <>
                      <MailOpen className="w-3.5 h-3.5" />
                      Buka Undangan
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleJumpToRsvp}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-xs font-medium text-[#0F1B3D] hover:bg-[#EEF3FB] hover:border-[#2352C4]/40 transition-all duration-200 cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Cek RSVP
                </button>
              </div>

              <button
                type="button"
                onClick={handleToggleAudio}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-xs font-medium text-[#0F1B3D] hover:bg-[#EEF3FB] hover:border-[#2352C4]/40 transition-all duration-200 cursor-pointer"
              >
                {isPlaying ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    Matikan Musik ({invitation.music.title})
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    Putar Musik ({invitation.music.title})
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="space-y-3 border-t border-[#DCE5F4] pt-5">
            {(() => {
              const tp = resolveThemePricing(theme, pricing);
              return (
                <div className="space-y-0.5">
                  <div className="flex items-baseline justify-between gap-2 text-sm">
                    <span className="text-[#52607D]">Mulai dari</span>
                    <div className="flex items-baseline gap-2 tabular-nums">
                      {tp.hasPromo && (
                        <span className="font-mono-data text-xs line-through text-[#52607D]/70">
                          {formatRupiah(tp.basic.normalPrice)}
                        </span>
                      )}
                      <span className="font-mono-data font-semibold text-[#0F1B3D]">
                        {formatRupiah(tp.basic.finalPrice)}
                      </span>
                      {tp.hasPromo && (
                        <span className="px-1.5 py-0.5 rounded bg-[#EEF3FB] text-[#2352C4] text-[10px] font-semibold">
                          -{tp.discountPercent}%
                        </span>
                      )}
                    </div>
                  </div>
                  {tp.hasPromo && (
                    <p className="text-right text-[11px] font-medium text-[#2352C4]">
                      Hemat {formatRupiah(tp.basic.savings)}
                    </p>
                  )}
                </div>
              );
            })()}

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onSelectThemeForOrder(theme.name)}
              className="yc-brand-btn w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg text-sm font-medium"
            >
              <MessageCircle className="w-4 h-4" />
              Pesan Tema Ini via WhatsApp
            </a>

            <button
              type="button"
              onClick={() => {
                audioEngine.stop();
                onOpenFullPage(invitation.slug, guestName);
              }}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-xs font-medium text-[#0F1B3D] hover:bg-[#EEF3FB] hover:border-[#2352C4]/40 transition-all duration-200 cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Buka Halaman Penuh (/{invitation.slug})
            </button>
          </div>
        </div>

        {/* Right: Interactive HP & Desktop Preview Stage */}
        <div className="flex-1 shrink-0 lg:shrink bg-[#EEF3FB] flex flex-col items-center justify-center gap-3 p-4 sm:p-6 min-h-[560px] lg:min-h-[680px]">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-white/90 border border-[#DCE5F4] shadow-sm">
            <button
              type="button"
              onClick={() => setViewportMode('mobile')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                viewportMode === 'mobile'
                  ? 'bg-gradient-to-r from-[#192D73] to-[#2352C4] text-white shadow-sm'
                  : 'text-[#52607D] hover:text-[#0F1B3D]'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>HP</span>
            </button>
            <button
              type="button"
              onClick={() => setViewportMode('desktop')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer ${
                viewportMode === 'desktop'
                  ? 'bg-gradient-to-r from-[#192D73] to-[#2352C4] text-white shadow-sm'
                  : 'text-[#52607D] hover:text-[#0F1B3D]'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              <span>Desktop</span>
            </button>
          </div>

          {viewportMode === 'mobile' ? (
            <div className="relative w-[316px] sm:w-[360px] h-[590px] sm:h-[636px] lg:h-[656px] rounded-[46px] bg-gradient-to-b from-[#2A3142] via-[#171C28] to-[#0F131D] p-[10px] shadow-[0_28px_70px_-14px_rgba(15,27,61,0.34),0_6px_18px_rgba(15,27,61,0.18)] ring-1 ring-white/25">
              {/* Sleek Dynamic Island pill (compact & clean above cover padding) */}
              <div
                aria-hidden="true"
                className="absolute top-[16px] left-1/2 -translate-x-1/2 w-[78px] h-[18px] rounded-full bg-[#090C14] z-50 pointer-events-none flex items-center justify-end pr-2 shadow-inner ring-1 ring-white/10"
              >
                <span className="w-2 h-2 rounded-full bg-[#1C2742] ring-1 ring-[#3D5280]/40" />
              </div>
              <div className="w-full h-full rounded-[36px] overflow-hidden relative bg-white shadow-inner">
                <InvitationView
                  invitation={invitation}
                  theme={theme}
                  guestName={guestName}
                  rsvps={rsvps}
                  onSubmitRsvp={onSubmitRsvp}
                  embedded
                  externalCoverOpen={coverOpen}
                  onCoverOpenChange={setCoverOpen}
                  externalPlaying={isPlaying}
                  onPlayingChange={setIsPlaying}
                  scrollContainerRef={scrollRef}
                />
              </div>
              {/* Bottom home indicator bar */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute bottom-[15px] left-1/2 -translate-x-1/2 w-24 h-1 rounded-full bg-black/25 mix-blend-difference z-50"
              />
            </div>
          ) : (
            <div className="w-full max-w-[780px] h-[590px] sm:h-[636px] lg:h-[656px] rounded-2xl border border-[#DCE5F4] bg-white shadow-[0_24px_60px_rgba(15,27,61,0.18)] flex flex-col overflow-hidden">
              <div className="px-4 py-2.5 bg-[#F8FAFC] border-b border-[#DCE5F4] flex items-center gap-3 shrink-0">
                <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FF5F56]/75" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#FFBD2E]/75" />
                  <span className="w-2.5 h-2.5 rounded-full bg-[#27C93F]/75" />
                </div>
                <div className="flex-1 min-w-0 text-center">
                  <span className="inline-block max-w-full truncate px-3 py-0.5 rounded-md bg-white border border-[#DCE5F4] text-[11px] font-mono-data text-[#52607D] align-middle">
                    /{invitation.slug}?to={encodeURIComponent(guestName || 'Tamu Undangan')}
                  </span>
                </div>
                <span className="w-10 shrink-0" aria-hidden="true" />
              </div>
              <div className="relative flex-1 min-h-0 overflow-hidden bg-white">
                <InvitationView
                  invitation={invitation}
                  theme={theme}
                  guestName={guestName}
                  rsvps={rsvps}
                  onSubmitRsvp={onSubmitRsvp}
                  embedded
                  externalCoverOpen={coverOpen}
                  onCoverOpenChange={setCoverOpen}
                  externalPlaying={isPlaying}
                  onPlayingChange={setIsPlaying}
                  scrollContainerRef={scrollRef}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
