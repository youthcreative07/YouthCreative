import React, { useState } from 'react';
import { Sparkles, X } from 'lucide-react';
import type { Invitation, PackageTier, ThemeCategory, ThemeTemplate } from '../types';

type StarterMode = 'blank-light' | 'blank-dark' | 'copy-current';

interface CreateFromScratchModalProps {
  currentTheme: ThemeTemplate;
  existingSlugs: string[];
  onClose: () => void;
  onCreate: (newTheme: ThemeTemplate, newInvitation: Invitation) => void;
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export const CreateFromScratchModal: React.FC<CreateFromScratchModalProps> = ({
  currentTheme,
  existingSlugs,
  onClose,
  onCreate,
}) => {
  const [starterMode, setStarterMode] = useState<StarterMode>('blank-light');
  const [themeName, setThemeName] = useState('');
  const [category, setCategory] = useState<ThemeCategory>('Minimalis');
  const [groomNick, setGroomNick] = useState('');
  const [brideNick, setBrideNick] = useState('');
  const [slugInput, setSlugInput] = useState('');
  const [eventDate, setEventDate] = useState('2027-08-22');
  const [venue, setVenue] = useState('Grand Ballroom Hotel');
  const [packageTier, setPackageTier] = useState<PackageTier>('Eksklusif');
  const [error, setError] = useState('');

  const handleNickChange = (nextGroom: string, nextBride: string) => {
    setGroomNick(nextGroom);
    setBrideNick(nextBride);
    if (!slugInput || slugInput === slugify(`${groomNick} ${brideNick}`)) {
      setSlugInput(slugify(`${nextGroom} ${nextBride}`));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanGroom = groomNick.trim() || 'Rizky';
    const cleanBride = brideNick.trim() || 'Amanda';
    const baseSlug = slugify(slugInput || `${cleanGroom}-${cleanBride}`) || `undangan-${Date.now()}`;

    let finalSlug = baseSlug;
    let counter = 2;
    while (existingSlugs.includes(finalSlug)) {
      finalSlug = `${baseSlug}-${counter++}`;
    }

    const finalThemeName =
      themeName.trim() ||
      (starterMode === 'blank-dark'
        ? `Desain Gelap · ${cleanGroom} & ${cleanBride}`
        : `Desain Kustom · ${cleanGroom} & ${cleanBride}`);

    const ts = Date.now();
    const newThemeId = `theme-scratch-${ts}`;

    const newTheme: ThemeTemplate =
      starterMode === 'copy-current'
        ? {
            ...structuredClone(currentTheme),
            id: newThemeId,
            name: finalThemeName,
            category,
            sampleSlug: finalSlug,
            featured: false,
          }
        : starterMode === 'blank-dark'
          ? {
              id: newThemeId,
              name: finalThemeName,
              category,
              priceBasic: 150000,
              priceExclusive: 299000,
              description: `Desain kustom gelap yang dibuat dari nol di Canva Studio untuk ${cleanGroom} & ${cleanBride}.`,
              thumbnail: '',
              swatches: ['#0F1929', '#D4AF6A', '#F6F2EA'],
              palette: {
                bg: '#0F1929',
                surface: '#16243B',
                surfaceAlt: '#1D2F4C',
                text: '#F6F2EA',
                muted: '#A8B5C9',
                accent: '#D4AF6A',
                accentInk: '#0F1929',
                border: '#324663',
                coverOverlay:
                  'linear-gradient(to top, rgba(15,25,41,0.92) 0%, rgba(15,25,41,0.3) 60%, transparent 100%)',
                isDark: true,
              },
              sampleSlug: finalSlug,
              featured: false,
              typographyStyle: 'serif-clean',
              animationPreset: 'none',
              motionLevel: 'Tenang',
              customDesign: {
                blankBackdrop: true,
                badgeLabel: 'Kustom',
                coverEyebrow: 'The Wedding of',
                portraitFrameStyle: 'arch-starlight',
                coverButtonRounded: 'rounded-full',
                rsvpIvoryCard: false,
                backdropOpacity: 0.2,
                canvasElements: [],
                sections: {},
              },
            }
          : {
              id: newThemeId,
              name: finalThemeName,
              category,
              priceBasic: 150000,
              priceExclusive: 299000,
              description: `Desain kustom polos yang dibuat dari nol di Canva Studio untuk ${cleanGroom} & ${cleanBride}.`,
              thumbnail: '',
              swatches: ['#FAF8F4', '#384A61', '#1E1B18'],
              palette: {
                bg: '#FAF8F4',
                surface: '#FFFFFF',
                surfaceAlt: '#F1ECE4',
                text: '#1E1B18',
                muted: '#6E665C',
                accent: '#384A61',
                accentInk: '#FFFFFF',
                border: '#DDD5C7',
                coverOverlay:
                  'linear-gradient(to top, rgba(250,248,244,0.92) 0%, rgba(250,248,244,0.35) 60%, transparent 100%)',
                isDark: false,
              },
              sampleSlug: finalSlug,
              featured: false,
              typographyStyle: 'serif-clean',
              animationPreset: 'none',
              motionLevel: 'Tenang',
              customDesign: {
                blankBackdrop: true,
                badgeLabel: 'Kustom',
                coverEyebrow: 'The Wedding of',
                portraitFrameStyle: 'arch-floral',
                coverButtonRounded: 'rounded-full',
                rsvpIvoryCard: false,
                backdropOpacity: 0.2,
                canvasElements: [],
                sections: {},
              },
            };

    const newInvitation: Invitation = {
      id: `inv-scratch-${ts}`,
      slug: finalSlug,
      themeId: newThemeId,
      packageTier,
      isPublished: true,
      heroPhoto: '',
      galleryPhotos: [],
      quote: {
        text: 'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan pasangan hidup untukmu agar kamu merasa tenteram bersamanya.',
        source: 'QS. Ar-Rum: 21',
      },
      groom: {
        nickname: cleanGroom,
        fullName: cleanGroom,
        parentsLabel: 'Putra dari Bapak & Ibu',
        instagram: '',
        photoUrl: '',
      },
      bride: {
        nickname: cleanBride,
        fullName: cleanBride,
        parentsLabel: 'Putri dari Bapak & Ibu',
        instagram: '',
        photoUrl: '',
      },
      akad: {
        label: 'Akad Nikah',
        date: eventDate,
        startTime: '08:00',
        endTime: '10:00',
        venue: venue.trim() || 'Gedung Acara Utama',
        address: 'Indonesia',
        mapsUrl: 'https://maps.google.com',
      },
      resepsi: {
        label: 'Resepsi',
        date: eventDate,
        startTime: '11:00',
        endTime: '14:00',
        venue: venue.trim() || 'Gedung Acara Utama',
        address: 'Indonesia',
        mapsUrl: 'https://maps.google.com',
      },
      liveStreamUrl: '',
      loveStory: [],
      bankAccounts: [],
      giftAddress: {
        recipient: `${cleanGroom} & ${cleanBride}`,
        phone: '',
        address: '',
      },
      music: {
        preset: 'romantic-piano',
        title: 'Romantic Piano',
      },
      updatedAt: new Date().toISOString(),
    };

    onCreate(newTheme, newInvitation);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Buat undangan digital dari nol"
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-2xl bg-[#1a1d23] border border-[#323741] text-white shadow-2xl overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#2b303a] flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-[#00c4cc] text-[#0e1318] flex items-center justify-center">
              <Sparkles className="w-4 h-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold">Buat Undangan dari Nol</h2>
              <p className="text-[11px] text-[#9ba1a6]">
                Otomatis membuat tema baru &amp; link undangan siap desain.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9ba1a6] hover:text-white hover:bg-[#2a2f39] cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 max-h-[72vh] overflow-y-auto">
          {/* Starter mode cards */}
          <div className="space-y-1.5">
            <label className="text-[11px] font-semibold text-[#c7cdd6]">Pilih Kanvas Awal</label>
            <div className="grid grid-cols-3 gap-2">
              {(
                [
                  { id: 'blank-light', title: 'Kosong Terang', desc: 'Putih gading polos', swatch: '#FAF8F4' },
                  { id: 'blank-dark', title: 'Kosong Gelap', desc: 'Navy malam polos', swatch: '#0F1929' },
                  { id: 'copy-current', title: 'Salin Tema Ini', desc: 'Pakai desain aktif', swatch: currentTheme.palette.bg },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setStarterMode(opt.id)}
                  className={`p-2.5 rounded-xl border text-left transition-colors cursor-pointer space-y-1.5 ${
                    starterMode === opt.id
                      ? 'bg-[#00c4cc]/15 border-[#00c4cc]'
                      : 'bg-[#23272f] border-[#343944] hover:border-[#4b5261]'
                  }`}
                >
                  <span
                    className="block w-full h-7 rounded-md border border-white/15"
                    style={{ backgroundColor: opt.swatch }}
                  />
                  <span className="block text-[11px] font-bold text-white leading-tight">{opt.title}</span>
                  <span className="block text-[9.5px] text-[#9ba1a6] leading-tight">{opt.desc}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-[#aeb4bc]">Nama Panggilan Pria</label>
              <input
                type="text"
                value={groomNick}
                onChange={(e) => handleNickChange(e.target.value, brideNick)}
                placeholder="Contoh: Rizky"
                className="w-full px-3 py-2 rounded-lg bg-[#252932] border border-[#363c48] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-[#aeb4bc]">Nama Panggilan Wanita</label>
              <input
                type="text"
                value={brideNick}
                onChange={(e) => handleNickChange(groomNick, e.target.value)}
                placeholder="Contoh: Amanda"
                className="w-full px-3 py-2 rounded-lg bg-[#252932] border border-[#363c48] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-[11px] text-[#aeb4bc]">Nama Tema Baru</label>
              <input
                type="text"
                value={themeName}
                onChange={(e) => setThemeName(e.target.value)}
                placeholder="Contoh: Minimalis Putih"
                className="w-full px-3 py-2 rounded-lg bg-[#252932] border border-[#363c48] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-[#aeb4bc]">Slug Link Undangan</label>
              <input
                type="text"
                value={slugInput}
                onChange={(e) => setSlugInput(slugify(e.target.value))}
                placeholder="rizky-amanda"
                className="w-full px-3 py-2 rounded-lg bg-[#252932] border border-[#363c48] text-xs font-mono-data text-[#00c4cc] focus:outline-none focus:border-[#00c4cc]"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] text-[#aeb4bc]">Kategori</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ThemeCategory)}
                className="w-full px-2 py-2 rounded-lg bg-[#252932] border border-[#363c48] text-xs text-white"
              >
                <option value="Minimalis">Minimalis</option>
                <option value="Adat">Adat</option>
                <option value="Modern">Modern</option>
                <option value="Luxury">Luxury</option>
                <option value="Animasi">Animasi</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-[#aeb4bc]">Tanggal Acara</label>
              <input
                type="date"
                value={eventDate}
                onChange={(e) => setEventDate(e.target.value)}
                className="w-full px-2 py-2 rounded-lg bg-[#252932] border border-[#363c48] text-xs text-white"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] text-[#aeb4bc]">Paket</label>
              <select
                value={packageTier}
                onChange={(e) => setPackageTier(e.target.value as PackageTier)}
                className="w-full px-2 py-2 rounded-lg bg-[#252932] border border-[#363c48] text-xs text-white"
              >
                <option value="Eksklusif">Eksklusif</option>
                <option value="Basic">Basic</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] text-[#aeb4bc]">Lokasi / Gedung Utama</label>
            <input
              type="text"
              value={venue}
              onChange={(e) => setVenue(e.target.value)}
              placeholder="Contoh: Pendopo Agung / Hotel Mulia"
              className="w-full px-3 py-2 rounded-lg bg-[#252932] border border-[#363c48] text-xs text-white focus:outline-none focus:border-[#00c4cc]"
            />
          </div>

          {error && <p className="text-xs text-rose-400">{error}</p>}
        </div>

        <div className="px-5 py-3.5 border-t border-[#2b303a] flex items-center justify-end gap-2 bg-[#14171d]">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-[#252932] hover:bg-[#313642] text-xs font-medium text-[#d1d5db] cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            className="px-4 py-2 rounded-lg bg-[#00c4cc] hover:bg-[#00d8e0] text-[#0e1318] text-xs font-bold cursor-pointer inline-flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5" />
            Buat &amp; Mulai Desain
          </button>
        </div>
      </form>
    </div>
  );
};
