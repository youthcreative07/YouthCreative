import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  ChevronsDown,
  Copy,
  ExternalLink,
  Lock,
  Music,
  Palette,
  RotateCcw,
  Send,
  Share2,
  SlidersHorizontal,
  Sparkles,
  Type,
} from 'lucide-react';
import { MUSIC_PRESETS } from '../lib/audio';
import {
  loadClientThemePrefs,
  saveClientThemePrefs,
  type ClientThemePrefs,
  type KintsugiFontId,
} from '../lib/clientThemePrefs';
import { copyTextToClipboard } from '../lib/storage';
import {
  KINTSUGI_ACCENT_PRESETS_IVORY,
  KINTSUGI_ACCENT_PRESETS_OBSIDIAN,
  KINTSUGI_FONT_OPTIONS,
} from './themes/shared';
import type { AutoScrollSpeed, MusicPresetId, PackageTier } from '../types';

const DEFAULT_SHARE_TEMPLATE =
  'Dengan penuh kebahagiaan, kami mengundang Anda menghadiri pernikahan {mempelai}. Buka undangan di: {url}';

const SPEED_OPTIONS: Array<{ id: AutoScrollSpeed; label: string; desc: string }> = [
  { id: 'lambat', label: 'Lambat', desc: 'Nyaman dibaca pelan' },
  { id: 'sedang', label: 'Sedang', desc: 'Seimbang (standar)' },
  { id: 'cepat', label: 'Cepat', desc: 'Gulir lebih ringkas' },
];

interface ClientThemeSettingsPanelProps {
  slug: string;
  coupleTitle: string;
  themeName?: string;
  packageTier?: PackageTier | string;
  isTopTier?: boolean;
  isMidTier?: boolean;
  isBasicTier?: boolean;
  initialAccentColor?: string;
  initialFontId?: string;
  initialMusicPreset?: MusicPresetId;
  initialAutoScrollEnabled?: boolean;
  initialAutoScrollSpeed?: AutoScrollSpeed;
  initialShareEnabled?: boolean;
  initialShareTemplate?: string;
  onChangePrefs?: (next: ClientThemePrefs) => void;
  onNotify?: (message: string) => void;
  onOpenInvitation?: () => void;
}

export const ClientThemeSettingsPanel: React.FC<ClientThemeSettingsPanelProps> = ({
  slug,
  coupleTitle,
  themeName = '',
  packageTier,
  isTopTier = false,
  isMidTier = false,
  isBasicTier = false,
  initialAccentColor,
  initialFontId,
  initialMusicPreset = 'romantic-piano',
  initialAutoScrollEnabled = true,
  initialAutoScrollSpeed = 'sedang',
  initialShareEnabled = true,
  initialShareTemplate,
  onChangePrefs,
  onNotify,
  onOpenInvitation,
}) => {
  const isDarkTheme = /obsidian|midnight|dark|noir/i.test(themeName);
  const accentPresets = isDarkTheme
    ? KINTSUGI_ACCENT_PRESETS_OBSIDIAN
    : KINTSUGI_ACCENT_PRESETS_IVORY;

  const [prefs, setPrefs] = useState<ClientThemePrefs>(() => {
    const saved = loadClientThemePrefs(slug);
    return {
      accentColor: initialAccentColor || saved.accentColor || accentPresets[0].hex,
      fontId: (initialFontId as KintsugiFontId | undefined) || saved.fontId || 'editorial-serif',
      musicPreset: initialMusicPreset || saved.musicPreset || 'romantic-piano',
      enableAutoScroll: initialAutoScrollEnabled ?? saved.enableAutoScroll ?? true,
      autoScrollSpeed: initialAutoScrollSpeed || saved.autoScrollSpeed || 'sedang',
      showShareButton: initialShareEnabled ?? saved.showShareButton ?? true,
      shareMessageTemplate:
        initialShareTemplate ?? saved.shareMessageTemplate ?? DEFAULT_SHARE_TEMPLATE,
    };
  });

  const [copiedLink, setCopiedLink] = useState(false);
  const isEditingTemplateRef = useRef(false);
  const templateDebounceTimerRef = useRef<number | null>(null);
  const latestPrefsRef = useRef(prefs);
  latestPrefsRef.current = prefs;
  const onChangePrefsRef = useRef(onChangePrefs);
  onChangePrefsRef.current = onChangePrefs;

  useEffect(() => {
    if (isEditingTemplateRef.current) return;
    const saved = loadClientThemePrefs(slug);
    setPrefs({
      accentColor: initialAccentColor || saved.accentColor || accentPresets[0].hex,
      fontId: (initialFontId as KintsugiFontId | undefined) || saved.fontId || 'editorial-serif',
      musicPreset: initialMusicPreset || saved.musicPreset || 'romantic-piano',
      enableAutoScroll: initialAutoScrollEnabled ?? saved.enableAutoScroll ?? true,
      autoScrollSpeed: initialAutoScrollSpeed || saved.autoScrollSpeed || 'sedang',
      showShareButton: initialShareEnabled ?? saved.showShareButton ?? true,
      shareMessageTemplate:
        initialShareTemplate ?? saved.shareMessageTemplate ?? DEFAULT_SHARE_TEMPLATE,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    slug,
    initialAccentColor,
    initialFontId,
    initialMusicPreset,
    initialAutoScrollEnabled,
    initialAutoScrollSpeed,
    initialShareEnabled,
    initialShareTemplate,
  ]);

  useEffect(() => {
    return () => {
      if (templateDebounceTimerRef.current !== null) {
        window.clearTimeout(templateDebounceTimerRef.current);
        templateDebounceTimerRef.current = null;
        onChangePrefsRef.current?.(latestPrefsRef.current);
      }
    };
  }, []);

  const updatePrefs = (patch: Partial<ClientThemePrefs>, feedback?: string) => {
    const next: ClientThemePrefs = { ...prefs, ...patch };
    setPrefs(next);
    saveClientThemePrefs(slug, patch);
    onChangePrefs?.(next);
    if (feedback) {
      onNotify?.(feedback);
    }
  };

  const updateShareTemplateSmooth = (nextTemplate: string) => {
    isEditingTemplateRef.current = true;
    const next: ClientThemePrefs = { ...prefs, shareMessageTemplate: nextTemplate };
    setPrefs(next);
    saveClientThemePrefs(slug, { shareMessageTemplate: nextTemplate });
    if (templateDebounceTimerRef.current !== null) {
      window.clearTimeout(templateDebounceTimerRef.current);
    }
    templateDebounceTimerRef.current = window.setTimeout(() => {
      templateDebounceTimerRef.current = null;
      onChangePrefsRef.current?.(latestPrefsRef.current);
    }, 450);
  };

  const flushShareTemplate = () => {
    isEditingTemplateRef.current = false;
    if (templateDebounceTimerRef.current !== null) {
      window.clearTimeout(templateDebounceTimerRef.current);
      templateDebounceTimerRef.current = null;
      onChangePrefsRef.current?.(latestPrefsRef.current);
    }
  };

  const publicUrl =
    typeof window !== 'undefined' ? `${window.location.origin}/${slug}` : `/${slug}`;
  const resolvedShareText = (
    (prefs.shareMessageTemplate ?? DEFAULT_SHARE_TEMPLATE).trim()
      ? (prefs.shareMessageTemplate ?? DEFAULT_SHARE_TEMPLATE)
      : DEFAULT_SHARE_TEMPLATE
  )
    .replaceAll('{mempelai}', coupleTitle)
    .replaceAll('{url}', publicUrl);
  const waShareUrl = `https://wa.me/?text=${encodeURIComponent(resolvedShareText)}`;

  const handleCopyLink = async () => {
    const ok = await copyTextToClipboard(publicUrl);
    if (ok) {
      setCopiedLink(true);
      onNotify?.('Tautan undangan berhasil disalin!');
      window.setTimeout(() => setCopiedLink(false), 2200);
    } else {
      onNotify?.('Gagal menyalin tautan.');
    }
  };

  const handleQuickShare = async () => {
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: `Undangan ${coupleTitle}`,
          text: resolvedShareText,
          url: publicUrl,
        });
        return;
      } catch {
        // Fallback to clipboard copy if dismissed or unavailable
      }
    }
    const ok = await copyTextToClipboard(resolvedShareText);
    onNotify?.(ok ? 'Pesan & tautan undangan disalin!' : 'Gagal menyalin pesan.');
  };

  const handleResetDefaults = () => {
    const defaults: ClientThemePrefs = {
      accentColor: accentPresets[0].hex,
      fontId: 'editorial-serif',
      musicPreset: initialMusicPreset,
      enableAutoScroll: true,
      autoScrollSpeed: 'sedang',
      showShareButton: true,
      shareMessageTemplate: DEFAULT_SHARE_TEMPLATE,
    };
    setPrefs(defaults);
    saveClientThemePrefs(slug, defaults);
    onChangePrefs?.(defaults);
    onNotify?.('Pengaturan gaya, auto scroll, dan bagikan dikembalikan ke bawaan.');
  };

  const isBasic = Boolean(isBasicTier || (!isTopTier && !isMidTier));

  return (
    <div className="space-y-4">
      {/* Header Summary Card */}
      <div className="yc-elevated-card rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <SlidersHorizontal className="w-4 h-4 text-[#2352C4]" />
            <h3 className="text-base font-bold tracking-[-0.01em] text-[#0F1B3D]">
              {isBasic
                ? 'Pengaturan Bagikan & Info Tema'
                : isMidTier
                ? 'Kustomisasi Musik, Auto Scroll & Bagikan'
                : 'Kustomisasi Gaya, Font, Musik & Bagikan'}
            </h3>
            {packageTier && (
              <span
                className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                  isTopTier
                    ? 'bg-gradient-to-r from-[#192D73] to-[#2352C4] text-white border-transparent'
                    : isMidTier
                    ? 'bg-[#EEF3FB] text-[#192D73] border-[#2352C4]/30'
                    : 'bg-[#EEF3FB] text-[#52607D] border-[#DCE5F4]'
                }`}
              >
                Paket {packageTier}
              </span>
            )}
          </div>
          <p className="text-xs text-[#52607D] leading-relaxed">
            {isBasic
              ? 'Kelola template pesan WhatsApp dan bagikan link undangan digital tamu Anda dengan mudah.'
              : isMidTier
              ? 'Atur musik latar pilihan, kecepatan auto scroll, dan template pesan WhatsApp untuk tamu.'
              : 'Semua fitur kustomisasi warna aksen, font, musik latar, auto scroll, dan template WhatsApp aktif penuh.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          {!isBasic && (
            <button
              type="button"
              onClick={handleResetDefaults}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] text-xs font-medium text-[#52607D] hover:text-[#192D73] cursor-pointer transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          )}
          {onOpenInvitation && (
            <button
              type="button"
              onClick={onOpenInvitation}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl yc-brand-btn text-xs font-semibold cursor-pointer"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              <span>Lihat Undangan</span>
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* 1. KUSTOMISASI GAYA & MUSIK */}
        <section className="yc-elevated-card rounded-2xl p-5 space-y-5 lg:col-span-2">
          <div className="flex items-start justify-between gap-3 flex-wrap">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <Palette className="w-4 h-4 text-[#2352C4]" />
                <h4 className="text-sm font-bold text-[#0F1B3D]">
                  {isTopTier
                    ? 'Kustomisasi Gaya, Tipografi & Musik Latar'
                    : isMidTier
                    ? 'Musik Latar Undangan (Paket Dalkom)'
                    : 'Gaya & Musik Undangan (Paket Sora)'}
                </h4>
              </div>
              <p className="text-xs text-[#52607D]">
                {isTopTier
                  ? 'Semua opsi warna aksen, gaya tipografi, dan musik latar aktif penuh untuk undangan Anda.'
                  : isMidTier
                  ? 'Pilih musik latar custom undangan Anda. Kustomisasi warna aksen & tipografi tersedia di Paket Kintsugi.'
                  : 'Paket Sora menggunakan aransemen lagu latar dan tipografi elegan bawaan tema standar.'}
              </p>
            </div>
          </div>

          {isTopTier ? (
            /* Full Controls for Kintsugi */
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              {/* Accent Color */}
              <div className="space-y-2.5">
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F1B3D]">
                  <Palette className="w-3.5 h-3.5 text-[#2352C4]" />
                  Warna Aksen Tema
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {accentPresets.map((preset) => {
                    const active =
                      (prefs.accentColor || '').toLowerCase() === preset.hex.toLowerCase();
                    return (
                      <button
                        key={preset.hex}
                        type="button"
                        onClick={() =>
                          updatePrefs(
                            { accentColor: preset.hex },
                            `Warna aksen diubah ke ${preset.label}.`
                          )
                        }
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-medium cursor-pointer transition-all ${
                          active
                            ? 'border-[#2352C4] bg-[#EEF3FB] text-[#192D73] ring-1 ring-[#2352C4]/30'
                            : 'border-[#DCE5F4] bg-[#F8FAFC] text-[#52607D] hover:bg-[#EEF3FB]'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full border border-black/15 shrink-0"
                          style={{ backgroundColor: preset.hex }}
                        />
                        <span>{preset.label}</span>
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <input
                    type="color"
                    value={prefs.accentColor || accentPresets[0].hex}
                    onChange={(e) => updatePrefs({ accentColor: e.target.value })}
                    className="w-9 h-9 rounded-lg border border-[#DCE5F4] bg-white p-0.5 cursor-pointer"
                    aria-label="Pilih warna aksen kustom"
                  />
                  <span className="text-xs font-mono-data text-[#52607D] uppercase">
                    {prefs.accentColor || accentPresets[0].hex}
                  </span>
                </div>
              </div>

              {/* Font Pairing */}
              <div className="space-y-2.5">
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F1B3D]">
                  <Type className="w-3.5 h-3.5 text-[#2352C4]" />
                  Gaya Tipografi
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {KINTSUGI_FONT_OPTIONS.map((f) => {
                    const active = prefs.fontId === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() =>
                          updatePrefs(
                            { fontId: f.id as KintsugiFontId },
                            `Tipografi diubah ke ${f.label}.`
                          )
                        }
                        className={`px-3 py-2.5 rounded-xl border text-left cursor-pointer transition-all ${
                          active
                            ? 'yc-brand-btn border-transparent text-white shadow-xs'
                            : 'border-[#DCE5F4] bg-[#F8FAFC] text-[#0F1B3D] hover:bg-[#EEF3FB]'
                        }`}
                      >
                        <span
                          className="block text-sm font-semibold leading-tight"
                          style={{ fontFamily: f.displayFont }}
                        >
                          {f.label}
                        </span>
                        <span
                          className={`block text-[10px] mt-0.5 ${
                            active ? 'text-white/80' : 'text-[#52607D]'
                          }`}
                        >
                          Aa Bb Cc
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Music Preset */}
              <div className="space-y-2.5">
                <label
                  htmlFor={`client-music-${slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F1B3D]"
                >
                  <Music className="w-3.5 h-3.5 text-[#2352C4]" />
                  Musik Latar Undangan
                </label>
                <select
                  id={`client-music-${slug}`}
                  value={prefs.musicPreset || initialMusicPreset}
                  onChange={(e) => {
                    const nextPreset = e.target.value as MusicPresetId;
                    const found = MUSIC_PRESETS.find((m) => m.id === nextPreset);
                    updatePrefs(
                      { musicPreset: nextPreset },
                      found ? `Musik latar diubah ke ${found.title}.` : 'Musik latar diperbarui.'
                    );
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE5F4] bg-[#F8FAFC] text-xs font-medium text-[#0F1B3D] focus:bg-white focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 cursor-pointer"
                >
                  {MUSIC_PRESETS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title} ({m.mood})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#52607D] leading-relaxed">
                  Tamu tetap melihat tombol Putar/Jeda musik minimalis di pojok kanan bawah undangan.
                </p>
              </div>
            </div>
          ) : isMidTier ? (
            /* Dalkom: Music active, color & font info note */
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div className="space-y-2.5">
                <label
                  htmlFor={`client-music-${slug}`}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0F1B3D]"
                >
                  <Music className="w-3.5 h-3.5 text-[#2352C4]" />
                  Pilih Musik Latar Undangan (Paket Dalkom)
                </label>
                <select
                  id={`client-music-${slug}`}
                  value={prefs.musicPreset || initialMusicPreset}
                  onChange={(e) => {
                    const nextPreset = e.target.value as MusicPresetId;
                    const found = MUSIC_PRESETS.find((m) => m.id === nextPreset);
                    updatePrefs(
                      { musicPreset: nextPreset },
                      found ? `Musik latar diubah ke ${found.title}.` : 'Musik latar diperbarui.'
                    );
                  }}
                  className="w-full px-3 py-2.5 rounded-xl border border-[#DCE5F4] bg-white text-xs font-medium text-[#0F1B3D] focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 cursor-pointer"
                >
                  {MUSIC_PRESETS.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.title} ({m.mood})
                    </option>
                  ))}
                </select>
                <p className="text-[11px] text-[#52607D] leading-relaxed">
                  Aransemen musik latar diputar otomatis saat tamu membuka undangan digital Anda.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-[#DCE5F4] bg-[#EEF3FB]/70 space-y-1.5 self-start">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#192D73]">
                  <Sparkles className="w-3.5 h-3.5 text-[#2352C4]" />
                  <span>Kustomisasi Font &amp; Warna Tema</span>
                </div>
                <p className="text-xs text-[#52607D] leading-relaxed">
                  Pilihan warna tema kustom dan berbagai tipografi estetis tersedia eksklusif pada Paket Kintsugi.
                </p>
              </div>
            </div>
          ) : (
            /* Sora: Standard music & styling info */
            <div className="p-4 rounded-xl border border-[#DCE5F4] bg-[#F8FAFC] space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0F1B3D]">
                <Music className="w-4 h-4 text-[#2352C4]" />
                <span>Musik Latar &amp; Tipografi Tema Standar (Paket Sora)</span>
              </div>
              <p className="text-xs text-[#52607D] leading-relaxed">
                Undangan Anda telah dilengkapi lagu romantis bawaan dan tipografi standar tema terpilih.
                Pilihan musik latar custom tersedia mulai Paket Dalkom, dan kustomisasi tipografi/warna tema lengkap ada pada Paket Kintsugi.
              </p>
            </div>
          )}
        </section>

        {/* 2. AUTO SCROLL */}
        <section className="yc-elevated-card rounded-2xl p-5 space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-2">
                <ChevronsDown className="w-4 h-4 text-[#2352C4]" />
                <h4 className="text-sm font-bold text-[#0F1B3D]">Auto Scroll Undangan</h4>
              </div>
              <p className="text-xs text-[#52607D]">
                {isBasic
                  ? 'Fitur gulir otomatis undangan (Auto Scroll) aktif mulai Paket Dalkom & Kintsugi.'
                  : 'Atur kecepatan gulir otomatis undangan dari portal admin tanpa memenuhi layar tamu.'}
              </p>
            </div>

            {!isBasic && (
              <button
                type="button"
                role="switch"
                aria-checked={Boolean(prefs.enableAutoScroll)}
                onClick={() => {
                  const next = !prefs.enableAutoScroll;
                  updatePrefs(
                    { enableAutoScroll: next },
                    next ? 'Auto Scroll diaktifkan.' : 'Auto Scroll dinonaktifkan.'
                  );
                }}
                className={`relative inline-flex h-6 w-11 shrink-0 rounded-full border-2 border-transparent transition-colors cursor-pointer ${
                  prefs.enableAutoScroll ? 'bg-[#2352C4]' : 'bg-[#CBD5E1]'
                }`}
                aria-label="Aktifkan atau matikan Auto Scroll"
              >
                <span
                  className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                    prefs.enableAutoScroll ? 'translate-x-5' : 'translate-x-0'
                  }`}
                />
              </button>
            )}
          </div>

          {!isBasic ? (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#0F1B3D]">Kecepatan Gulir</p>
              <div className="grid grid-cols-3 gap-2">
                {SPEED_OPTIONS.map((opt) => {
                  const active = prefs.autoScrollSpeed === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={!prefs.enableAutoScroll}
                      onClick={() =>
                        updatePrefs(
                          { autoScrollSpeed: opt.id },
                          `Kecepatan Auto Scroll diatur ke ${opt.label}.`
                        )
                      }
                      className={`p-2.5 rounded-xl border text-center transition-all ${
                        !prefs.enableAutoScroll
                          ? 'opacity-50 cursor-not-allowed border-[#DCE5F4] bg-[#F8FAFC] text-[#52607D]'
                          : active
                          ? 'yc-brand-btn border-transparent text-white cursor-pointer'
                          : 'border-[#DCE5F4] bg-[#F8FAFC] text-[#0F1B3D] hover:bg-[#EEF3FB] cursor-pointer'
                      }`}
                    >
                      <span className="block text-xs font-semibold">{opt.label}</span>
                      <span
                        className={`block text-[10px] mt-0.5 leading-tight ${
                          active && prefs.enableAutoScroll ? 'text-white/80' : 'text-[#52607D]'
                        }`}
                      >
                        {opt.desc}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="p-3.5 rounded-xl border border-[#DCE5F4] bg-[#EEF3FB]/60 text-xs text-[#52607D]">
              <span className="font-semibold text-[#192D73]">Paket Sora:</span> Navigasi gulir manual oleh tamu. Fitur gulir otomatis bebas sentuh tersedia pada Paket Dalkom &amp; Kintsugi.
            </div>
          )}
        </section>

        {/* 3. BAGIKAN UNDANGAN */}
        <section className="yc-elevated-card rounded-2xl p-5 space-y-4">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              <Share2 className="w-4 h-4 text-[#2352C4]" />
              <h4 className="text-sm font-bold text-[#0F1B3D]">Bagikan Undangan</h4>
            </div>
            <p className="text-xs text-[#52607D]">
              Salin tautan publik atau bagikan langsung pesan undangan ke keluarga dan sahabat.
            </p>
          </div>

          <div className="p-3 rounded-xl bg-[#EEF3FB] border border-[#DCE5F4] flex items-center justify-between gap-2">
            <span className="text-xs font-mono-data text-[#0F1B3D] truncate select-all">
              {publicUrl}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyLink()}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE5F4] hover:border-[#2352C4]/40 text-xs font-medium text-[#192D73] shrink-0 cursor-pointer transition-colors"
            >
              {copiedLink ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copiedLink ? 'Disalin' : 'Salin'}</span>
            </button>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor={`client-share-tpl-${slug}`}
              className="block text-xs font-semibold text-[#0F1B3D]"
            >
              Template Pesan Bagikan
            </label>
            <textarea
              id={`client-share-tpl-${slug}`}
              rows={3}
              value={prefs.shareMessageTemplate ?? DEFAULT_SHARE_TEMPLATE}
              onChange={(e) => updateShareTemplateSmooth(e.target.value)}
              onBlur={flushShareTemplate}
              className="w-full px-3 py-2 rounded-xl border border-[#DCE5F4] bg-[#F8FAFC] text-xs leading-relaxed text-[#0F1B3D] focus:bg-white focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 resize-none"
            />
            <p className="text-[10px] text-[#52607D]">
              Variabel: <code className="px-1 rounded bg-[#EEF3FB]">{'{mempelai}'}</code> &amp;{' '}
              <code className="px-1 rounded bg-[#EEF3FB]">{'{url}'}</code>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => void handleQuickShare()}
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl yc-brand-btn text-xs font-semibold cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>Bagikan Cepat</span>
            </button>
            <a
              href={waShareUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 min-w-[140px] inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition-colors shadow-xs"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Kirim WhatsApp</span>
            </a>
          </div>
        </section>
      </div>
    </div>
  );
};
