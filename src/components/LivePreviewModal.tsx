import React, { useEffect, useRef, useState } from 'react';
import {
  ExternalLink,
  MailOpen,
  MessageCircle,
  MessageSquare,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { audioEngine } from '../lib/audio';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';
import { buildWhatsAppOrderUrl, formatRupiah } from '../lib/storage';
import type { Invitation, RsvpEntry, ThemeTemplate } from '../types';
import { InvitationView } from './InvitationView';

interface LivePreviewModalProps {
  theme: ThemeTemplate | null;
  invitation: Invitation | null;
  rsvps: RsvpEntry[];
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
        container.scrollTo({ top: target.offsetTop - 16, behavior: 'smooth' });
      }
    }, 180);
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
      className="fixed inset-0 z-50 bg-[#141311]/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 animate-fade-in"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label={`Live Preview tema ${theme.name}`}
    >
      <div
        className="w-full max-w-5xl max-h-[94dvh] bg-[#FAF9F6] text-[#181715] rounded-2xl border border-[#E5DFD5] overflow-y-auto lg:overflow-hidden modal-scroll flex flex-col lg:flex-row animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Left: Controls Panel */}
        <div className="w-full lg:w-[380px] shrink-0 border-b lg:border-b-0 lg:border-r border-[#E5DFD5] p-5 sm:p-7 flex flex-col justify-between gap-6 lg:overflow-y-auto lg:modal-scroll">
          <div className="space-y-6">
            <div className="flex items-start justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs text-[#665F55]">
                  Live Preview · {theme.category}
                </p>
                <h2 className="font-display text-3xl leading-tight">{theme.name}</h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="p-2 -mr-2 -mt-1 rounded-lg hover:bg-[#EFECE5] transition-colors cursor-pointer"
                aria-label="Tutup preview"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-sm text-[#57524A] leading-relaxed">{theme.description}</p>

            <div className="flex items-center gap-3 pt-1">
              <span className="text-xs text-[#665F55]">Palet:</span>
              <div className="flex items-center gap-2">
                {theme.swatches.map((hex) => (
                  <span
                    key={hex}
                    className="inline-flex items-center gap-1.5 text-xs font-mono-data text-[#57524A]"
                    title={hex}
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-black/15"
                      style={{ backgroundColor: hex }}
                    />
                  </span>
                ))}
              </div>
            </div>

            <div className="border-t border-[#E5DFD5] pt-5 space-y-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="preview-guest-input"
                  className="block text-xs font-medium text-[#4A463F]"
                >
                  Simulasi Nama Tamu (<span className="font-mono-data">?to=</span>)
                </label>
                <input
                  id="preview-guest-input"
                  type="text"
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="Masukkan nama tamu"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] bg-white text-sm focus:outline-none focus:ring-2 focus:ring-[#C5A880]"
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
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#D8D1C6] bg-white text-xs font-medium hover:bg-[#F3F0EA] transition-colors cursor-pointer whitespace-nowrap"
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
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border border-[#D8D1C6] bg-white text-xs font-medium hover:bg-[#F3F0EA] transition-colors cursor-pointer whitespace-nowrap"
                >
                  <MessageSquare className="w-3.5 h-3.5" />
                  Cek RSVP
                </button>
              </div>

              <button
                type="button"
                onClick={handleToggleAudio}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#D8D1C6] bg-white text-xs font-medium hover:bg-[#F3F0EA] transition-colors cursor-pointer"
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

          <div className="space-y-3 border-t border-[#E5DFD5] pt-5">
            <div className="flex items-baseline justify-between text-sm">
              <span className="text-[#665F55]">Mulai dari</span>
              <span className="font-mono-data font-medium text-[#181715]">
                {formatRupiah(theme.priceBasic)}
              </span>
            </div>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onSelectThemeForOrder(theme.name)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-[#181715] text-[#FAF9F6] text-sm font-medium hover:bg-[#2F2D29] transition-colors"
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
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-[#D8D1C6] text-xs font-medium text-[#3C3832] hover:bg-[#EFECE5] transition-colors cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Buka Halaman Penuh (/{invitation.slug})
            </button>
          </div>
        </div>

        {/* Right: Realistic White Mobile Phone Mockup matching catalog cards */}
        <div className="flex-1 shrink-0 lg:shrink bg-[#E5DFD6] flex items-center justify-center p-4 sm:p-8 min-h-[560px] lg:min-h-[680px]">
          <div className="relative w-[304px] sm:w-[344px] h-[548px] sm:h-[640px] lg:h-[664px] rounded-[42px] bg-[#FAF9F7] p-[9px] shadow-[0_24px_60px_rgba(24,23,21,0.18)] border border-white ring-1 ring-black/10">
            {/* Subtle top earpiece speaker & camera notch */}
            <div className="absolute top-[15px] left-1/2 -translate-x-1/2 w-24 h-4 bg-[#FAF9F7] border border-black/5 rounded-b-xl z-50 pointer-events-none flex items-center justify-center gap-2">
              <span className="w-8 h-1 rounded-full bg-black/15" />
              <span className="w-1.5 h-1.5 rounded-full bg-black/20" />
            </div>
            <div className="w-full h-full rounded-[33px] overflow-hidden relative bg-white border border-black/5">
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
        </div>
      </div>
    </div>
  );
};
