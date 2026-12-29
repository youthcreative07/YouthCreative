import React, { useRef, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import { copyTextToClipboard } from '../lib/storage';
import type {
  BankAccount,
  CouplePerson,
  EventDetail,
  Invitation,
  LoveStoryItem,
  MusicPresetId,
  PackageTier,
} from '../types';

interface CanvasInvitationDataTabProps {
  invitations: Invitation[];
  draft: Invitation | null;
  onSelectInvitation: (slug: string) => void;
  onChange: (next: Invitation) => void;
  onNotify: (msg: string) => void;
}

function readLocalImg(file: File, onDone: (dataUrl: string) => void, onErr: (msg: string) => void) {
  if (!file.type.startsWith('image/')) {
    onErr('Pilih file gambar (JPG, PNG, atau WebP).');
    return;
  }
  if (file.type === 'image/svg+xml' || file.size <= 500 * 1024) {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') onDone(reader.result);
    };
    reader.onerror = () => onErr('Gagal membaca gambar.');
    reader.readAsDataURL(file);
    return;
  }

  const objectUrl = URL.createObjectURL(file);
  const img = new Image();
  img.onload = () => {
    try {
      const maxDim = 2048;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const targetW = Math.max(1, Math.round(img.width * scale));
      const targetH = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        URL.revokeObjectURL(objectUrl);
        const reader = new FileReader();
        reader.onload = () => { if (typeof reader.result === 'string') onDone(reader.result); };
        reader.readAsDataURL(file);
        return;
      }
      ctx.drawImage(img, 0, 0, targetW, targetH);
      URL.revokeObjectURL(objectUrl);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
      onDone(dataUrl);
    } catch {
      URL.revokeObjectURL(objectUrl);
      const reader = new FileReader();
      reader.onload = () => { if (typeof reader.result === 'string') onDone(reader.result); };
      reader.readAsDataURL(file);
    }
  };
  img.onerror = () => {
    URL.revokeObjectURL(objectUrl);
    const reader = new FileReader();
    reader.onload = () => { if (typeof reader.result === 'string') onDone(reader.result); };
    reader.readAsDataURL(file);
  };
  img.src = objectUrl;
}

const MiniPhotoInput: React.FC<{
  label: string;
  value: string;
  onChange: (url: string) => void;
  onNotify: (msg: string) => void;
}> = ({ label, value, onChange, onNotify }) => {
  const ref = useRef<HTMLInputElement | null>(null);
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between gap-2">
        <label className="text-[10px] font-medium text-[#52607D]">{label}</label>
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[#2352C4]/30 bg-[#EEF3FB] text-[#192D73] text-[9.5px] font-semibold hover:bg-[#DCE5F4]/70 cursor-pointer transition-colors"
        >
          <Upload className="w-2.5 h-2.5" /> Upload
        </button>
      </div>
      <input
        ref={ref}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) {
            readLocalImg(
              f,
              (url) => {
                onChange(url);
                onNotify(`${label} diperbarui.`);
              },
              onNotify
            );
          }
          e.target.value = '';
        }}
      />
      <div className="flex items-center gap-2">
        {value?.trim() && (
          <img
            src={value.trim()}
            alt=""
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-md object-cover border border-[#DCE5F4] shrink-0"
          />
        )}
        <input
          type="text"
          value={value.startsWith('data:') ? '' : value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={value.startsWith('data:') ? '(Foto upload lokal)' : 'URL foto...'}
          className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE5F4] text-[10.5px] text-[#0F1B3D] placeholder:text-[#52607D]/60 focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 transition-all"
        />
      </div>
    </div>
  );
};

export const CanvasInvitationDataTab: React.FC<CanvasInvitationDataTabProps> = ({
  invitations,
  draft,
  onSelectInvitation,
  onChange,
  onNotify,
}) => {
  const [sub, setSub] = useState<'umum' | 'mempelai' | 'acara' | 'galeri' | 'hadiah'>('umum');
  const [newGalleryUrl, setNewGalleryUrl] = useState('');
  const [copiedLink, setCopiedLink] = useState(false);
  const galleryUploadRef = useRef<HTMLInputElement | null>(null);

  if (!draft) {
    return (
      <div className="p-4 rounded-xl bg-white border border-dashed border-[#DCE5F4] text-center space-y-2">
        <p className="text-xs text-[#52607D]">
          Belum ada data undangan yang dipilih. Klik tombol <strong>+ Buat dari Nol</strong> di atas untuk membuat undangan baru.
        </p>
      </div>
    );
  }

  const updatePerson = (key: 'groom' | 'bride', patch: Partial<CouplePerson>) => {
    onChange({
      ...draft,
      [key]: { ...draft[key], ...patch },
      updatedAt: new Date().toISOString(),
    });
  };

  const updateEvent = (key: 'akad' | 'resepsi', patch: Partial<EventDetail>) => {
    onChange({
      ...draft,
      [key]: { ...draft[key], ...patch },
      updatedAt: new Date().toISOString(),
    });
  };

  const updateStory = (idx: number, patch: Partial<LoveStoryItem>) => {
    const next = draft.loveStory.map((s, i) => (i === idx ? { ...s, ...patch } : s));
    onChange({ ...draft, loveStory: next, updatedAt: new Date().toISOString() });
  };

  const updateBank = (idx: number, patch: Partial<BankAccount>) => {
    const next = draft.bankAccounts.map((b, i) => (i === idx ? { ...b, ...patch } : b));
    onChange({ ...draft, bankAccounts: next, updatedAt: new Date().toISOString() });
  };

  const liveUrl = `${window.location.origin}/#/${draft.slug}`;

  return (
    <div className="space-y-3">
      <div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#192D73]">
          Data Isi Undangan
        </h3>
        <p className="text-[10px] text-[#52607D] leading-snug">
          Semua perubahan nama, foto, acara, dan hadiah langsung tampil di kanvas.
        </p>
      </div>

      {/* Choose which invitation to edit */}
      <div className="space-y-1">
        <label className="text-[10px] font-medium text-[#52607D]">Undangan Aktif</label>
        <select
          value={draft.slug}
          onChange={(e) => onSelectInvitation(e.target.value)}
          className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE5F4] text-[11px] text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
        >
          {invitations.map((inv) => (
            <option key={inv.id} value={inv.slug}>
              /{inv.slug} — {inv.groom.nickname} &amp; {inv.bride.nickname}
            </option>
          ))}
        </select>
      </div>

      {/* Mini copy link bar */}
      <div className="flex items-center gap-1.5 p-2 rounded-lg bg-[#EEF3FB] border border-[#DCE5F4]">
        <span className="flex-1 text-[10px] font-mono-data text-[#192D73] truncate">
          /{draft.slug}
        </span>
        <button
          type="button"
          onClick={async () => {
            const ok = await copyTextToClipboard(liveUrl);
            if (ok) {
              setCopiedLink(true);
              onNotify('Link undangan disalin!');
              window.setTimeout(() => setCopiedLink(false), 1800);
            }
          }}
          className="p-1 rounded-lg border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] text-[#0F1B3D] cursor-pointer transition-colors"
          title="Salin link"
        >
          {copiedLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3 text-[#52607D]" />}
        </button>
        <a
          href={`#/${draft.slug}`}
          className="p-1 rounded-lg border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] text-[#0F1B3D] cursor-pointer transition-colors"
          title="Buka halaman undangan"
        >
          <ExternalLink className="w-3 h-3 text-[#52607D]" />
        </a>
      </div>

      {/* Sub tabs */}
      <div className="grid grid-cols-5 gap-1">
        {(
          [
            { id: 'umum', label: 'Umum' },
            { id: 'mempelai', label: 'Pasangan' },
            { id: 'acara', label: 'Acara' },
            { id: 'galeri', label: 'Galeri' },
            { id: 'hadiah', label: 'Hadiah' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setSub(t.id)}
            className={`py-1.5 rounded-md text-[9.5px] font-medium cursor-pointer transition-colors ${
              sub === t.id
                ? 'yc-brand-btn text-white font-bold shadow-sm'
                : 'bg-white text-[#52607D] border border-[#DCE5F4] hover:bg-[#EEF3FB] hover:text-[#0F1B3D]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* SUB: UMUM */}
      {sub === 'umum' && (
        <div className="space-y-2.5 p-3 rounded-xl bg-white border border-[#DCE5F4] shadow-xs">
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-[#52607D]">Slug URL Undangan</label>
            <input
              type="text"
              value={draft.slug}
              onChange={(e) =>
                onChange({
                  ...draft,
                  slug: e.target.value
                    .toLowerCase()
                    .replace(/[^a-z0-9-]/g, '-')
                    .replace(/-+/g, '-'),
                  updatedAt: new Date().toISOString(),
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE5F4] text-xs font-mono-data text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] font-medium text-[#52607D]">Paket</label>
              <select
                value={draft.packageTier}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    packageTier: e.target.value as PackageTier,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full px-2 py-1.5 rounded-lg bg-white border border-[#DCE5F4] text-xs text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
              >
                <option value="Sora">Sora</option>
                <option value="Dalkom">Dalkom</option>
                <option value="Kintsugi">Kintsugi</option>
              </select>
            </div>
            <label className="flex flex-col justify-between p-1.5 rounded-lg bg-white border border-[#DCE5F4] cursor-pointer hover:bg-[#EEF3FB]/50 transition-colors">
              <span className="text-[10px] font-medium text-[#52607D]">Status</span>
              <span className="flex items-center gap-1.5 text-xs text-[#0F1B3D] font-medium">
                <input
                  type="checkbox"
                  checked={draft.isPublished}
                  onChange={(e) =>
                    onChange({
                      ...draft,
                      isPublished: e.target.checked,
                      updatedAt: new Date().toISOString(),
                    })
                  }
                  className="accent-[#2352C4]"
                />
                {draft.isPublished ? 'Tayang' : 'Draft'}
              </span>
            </label>
          </div>

          <MiniPhotoInput
            label="Foto Hero / Utama"
            value={draft.heroPhoto}
            onChange={(url) => onChange({ ...draft, heroPhoto: url, updatedAt: new Date().toISOString() })}
            onNotify={onNotify}
          />

          <div className="space-y-1">
            <label className="text-[10px] font-medium text-[#52607D]">Kutipan / Ayat Pembuka</label>
            <textarea
              rows={3}
              value={draft.quote.text}
              onChange={(e) =>
                onChange({
                  ...draft,
                  quote: { ...draft.quote, text: e.target.value },
                  updatedAt: new Date().toISOString(),
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE5F4] text-[11px] text-[#0F1B3D] resize-none focus:outline-none focus:border-[#2352C4]"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-medium text-[#52607D]">Sumber Kutipan</label>
            <input
              type="text"
              value={draft.quote.source}
              onChange={(e) =>
                onChange({
                  ...draft,
                  quote: { ...draft.quote, source: e.target.value },
                  updatedAt: new Date().toISOString(),
                })
              }
              className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE5F4] text-[11px] text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#DCE5F4]">
            <div className="space-y-1">
              <label className="text-[10px] font-medium text-[#52607D]">Preset Musik</label>
              <select
                value={draft.music.preset}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    music: { ...draft.music, preset: e.target.value as MusicPresetId },
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full px-2 py-1.5 rounded-lg bg-white border border-[#DCE5F4] text-[11px] text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
              >
                <option value="romantic-piano">Piano Romantis</option>
                <option value="acoustic-harp">Harpa Akustik</option>
                <option value="classic-waltz">Waltz Klasik</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] font-medium text-[#52607D]">Judul Lagu</label>
              <input
                type="text"
                value={draft.music.title}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    music: { ...draft.music, title: e.target.value },
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full px-2 py-1.5 rounded-lg bg-white border border-[#DCE5F4] text-[11px] text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-[#52607D]">URL Audio Custom (MP3/WAV)</label>
            <input
              type="url"
              value={draft.music.customUrl ?? ''}
              onChange={(e) =>
                onChange({
                  ...draft,
                  music: { ...draft.music, customUrl: e.target.value },
                  updatedAt: new Date().toISOString(),
                })
              }
              placeholder="https://example.com/lagu.mp3"
              className="w-full px-2 py-1.5 rounded-lg bg-white border border-[#DCE5F4] text-[11px] text-[#0F1B3D] placeholder:text-[#52607D]/60 focus:outline-none focus:border-[#2352C4]"
            />
          </div>
        </div>
      )}

      {/* SUB: MEMPELAI */}
      {sub === 'mempelai' && (
        <div className="space-y-3">
          {(['groom', 'bride'] as const).map((roleKey) => {
            const person = draft[roleKey];
            const label = roleKey === 'groom' ? 'Mempelai Pria' : 'Mempelai Wanita';
            return (
              <div key={roleKey} className="space-y-2 p-3 rounded-xl bg-white border border-[#DCE5F4] shadow-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#192D73]">{label}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="space-y-0.5">
                    <label className="text-[9.5px] font-medium text-[#52607D]">Panggilan</label>
                    <input
                      type="text"
                      value={person.nickname}
                      onChange={(e) => updatePerson(roleKey, { nickname: e.target.value })}
                      className="w-full px-2 py-1 rounded-lg bg-white border border-[#DCE5F4] text-xs text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-[9.5px] font-medium text-[#52607D]">Instagram</label>
                    <input
                      type="text"
                      value={person.instagram}
                      onChange={(e) => updatePerson(roleKey, { instagram: e.target.value })}
                      className="w-full px-2 py-1 rounded-lg bg-white border border-[#DCE5F4] text-xs text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                      placeholder="@username"
                    />
                  </div>
                </div>
                <div className="space-y-0.5">
                  <label className="text-[9.5px] font-medium text-[#52607D]">Nama Lengkap</label>
                  <input
                    type="text"
                    value={person.fullName}
                    onChange={(e) => updatePerson(roleKey, { fullName: e.target.value })}
                    className="w-full px-2 py-1 rounded-lg bg-white border border-[#DCE5F4] text-xs text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                  />
                </div>
                <div className="space-y-0.5">
                  <label className="text-[9.5px] font-medium text-[#52607D]">Info Orang Tua</label>
                  <input
                    type="text"
                    value={person.parentsLabel}
                    onChange={(e) => updatePerson(roleKey, { parentsLabel: e.target.value })}
                    className="w-full px-2 py-1 rounded-lg bg-white border border-[#DCE5F4] text-[10.5px] text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                  />
                </div>
                <MiniPhotoInput
                  label="Foto Profil"
                  value={person.photoUrl}
                  onChange={(url) => updatePerson(roleKey, { photoUrl: url })}
                  onNotify={onNotify}
                />
              </div>
            );
          })}
        </div>
      )}

      {/* SUB: ACARA */}
      {sub === 'acara' && (
        <div className="space-y-3">
          {(['akad', 'resepsi'] as const).map((evKey) => {
            const ev = draft[evKey];
            const title = evKey === 'akad' ? 'Akad Nikah / Pemberkatan' : 'Resepsi Pernikahan';
            return (
              <div key={evKey} className="space-y-2 p-3 rounded-xl bg-white border border-[#DCE5F4] shadow-xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#192D73]">{title}</p>
                <div className="grid grid-cols-3 gap-1.5">
                  <div className="col-span-2 space-y-0.5">
                    <label className="text-[9.5px] font-medium text-[#52607D]">Label Acara</label>
                    <input
                      type="text"
                      value={ev.label}
                      onChange={(e) => updateEvent(evKey, { label: e.target.value })}
                      className="w-full px-2 py-1 rounded-lg bg-white border border-[#DCE5F4] text-xs text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-[9.5px] font-medium text-[#52607D]">Tanggal</label>
                    <input
                      type="date"
                      value={ev.date}
                      onChange={(e) => updateEvent(evKey, { date: e.target.value })}
                      className="w-full px-1.5 py-1 rounded-lg bg-white border border-[#DCE5F4] text-[10.5px] text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="space-y-0.5">
                    <label className="text-[9.5px] font-medium text-[#52607D]">Jam Mulai</label>
                    <input
                      type="time"
                      value={ev.startTime}
                      onChange={(e) => updateEvent(evKey, { startTime: e.target.value })}
                      className="w-full px-2 py-1 rounded-lg bg-white border border-[#DCE5F4] text-[10.5px] text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-[9.5px] font-medium text-[#52607D]">Jam Selesai</label>
                    <input
                      type="time"
                      value={ev.endTime}
                      onChange={(e) => updateEvent(evKey, { endTime: e.target.value })}
                      className="w-full px-2 py-1 rounded-lg bg-white border border-[#DCE5F4] text-[10.5px] text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                    />
                  </div>
                </div>
                <div className="space-y-0.5">
                  <label className="text-[9.5px] font-medium text-[#52607D]">Nama Gedung / Tempat</label>
                  <input
                    type="text"
                    value={ev.venue}
                    onChange={(e) => updateEvent(evKey, { venue: e.target.value })}
                    className="w-full px-2 py-1 rounded-lg bg-white border border-[#DCE5F4] text-xs text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                    placeholder="Contoh: Ballroom Hotel Mulia"
                  />
                </div>
                <div className="space-y-0.5">
                  <label className="text-[9.5px] font-medium text-[#52607D]">Alamat Lengkap</label>
                  <textarea
                    rows={2}
                    value={ev.address}
                    onChange={(e) => updateEvent(evKey, { address: e.target.value })}
                    className="w-full px-2 py-1 rounded-lg bg-white border border-[#DCE5F4] text-[11px] text-[#0F1B3D] resize-none focus:outline-none focus:border-[#2352C4]"
                  />
                </div>
                <div className="space-y-0.5">
                  <label className="text-[9.5px] font-medium text-[#52607D]">Link Google Maps</label>
                  <input
                    type="url"
                    value={ev.mapsUrl}
                    onChange={(e) => updateEvent(evKey, { mapsUrl: e.target.value })}
                    className="w-full px-2 py-1 rounded-lg bg-white border border-[#DCE5F4] text-[10.5px] text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SUB: GALERI */}
      {sub === 'galeri' && (
        <div className="space-y-3 p-3 rounded-xl bg-white border border-[#DCE5F4] shadow-xs">
          <div className="space-y-1">
            <label className="text-[10px] font-medium text-[#52607D]">Tambah Foto Galeri</label>
            <div className="flex gap-2">
              <input
                type="url"
                value={newGalleryUrl}
                onChange={(e) => setNewGalleryUrl(e.target.value)}
                placeholder="https://... (URL foto)"
                className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE5F4] text-[10.5px] text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newGalleryUrl.trim()) return;
                  onChange({
                    ...draft,
                    galleryPhotos: [...draft.galleryPhotos, newGalleryUrl.trim()],
                    updatedAt: new Date().toISOString(),
                  });
                  setNewGalleryUrl('');
                  onNotify('Foto galeri ditambahkan.');
                }}
                className="px-3 py-1 rounded-lg yc-brand-btn text-white text-[10px] font-bold cursor-pointer shadow-xs hover:opacity-95"
              >
                Tambah
              </button>
            </div>
            <div className="pt-1 flex gap-2">
              <button
                type="button"
                onClick={() => galleryUploadRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border border-[#2352C4]/30 bg-[#EEF3FB] text-[#192D73] text-[10px] font-semibold hover:bg-[#DCE5F4]/70 cursor-pointer transition-colors"
              >
                <Upload className="w-3 h-3" /> Upload dari Perangkat
              </button>
              <input
                ref={galleryUploadRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) {
                    readLocalImg(
                      f,
                      (url) => {
                        onChange({
                          ...draft,
                          galleryPhotos: [...draft.galleryPhotos, url],
                          updatedAt: new Date().toISOString(),
                        });
                        onNotify('Foto galeri berhasil diunggah.');
                      },
                      onNotify
                    );
                  }
                  e.target.value = '';
                }}
              />
            </div>
          </div>

          <div className="space-y-1.5 pt-2 border-t border-[#DCE5F4]">
            <label className="text-[10px] font-medium text-[#52607D]">
              Daftar Foto ({draft.galleryPhotos.length})
            </label>
            <div className="grid grid-cols-3 gap-2">
              {draft.galleryPhotos.map((photo, idx) => (
                <div key={idx} className="group relative aspect-square rounded-lg overflow-hidden border border-[#DCE5F4] bg-[#EEF3FB]">
                  <img src={photo} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={() => {
                      const next = draft.galleryPhotos.filter((_, i) => i !== idx);
                      onChange({ ...draft, galleryPhotos: next, updatedAt: new Date().toISOString() });
                      onNotify('Foto galeri dihapus.');
                    }}
                    className="absolute top-1 right-1 p-1 rounded bg-[#0F1B3D]/80 hover:bg-rose-600 text-white opacity-0 group-hover:opacity-100 cursor-pointer transition-opacity"
                    title="Hapus foto"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUB: HADIAH */}
      {sub === 'hadiah' && (
        <div className="space-y-3">
          <div className="space-y-2 p-3 rounded-xl bg-white border border-[#DCE5F4] shadow-xs">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#192D73]">Rekening Bank</p>
              <button
                type="button"
                onClick={() => {
                  const next = [
                    ...draft.bankAccounts,
                    { id: `bank-${Date.now()}`, bankName: 'BCA', accountNumber: '', accountHolder: '' },
                  ];
                  onChange({ ...draft, bankAccounts: next, updatedAt: new Date().toISOString() });
                }}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[#2352C4]/30 bg-[#EEF3FB] text-[#192D73] text-[10px] font-semibold hover:bg-[#DCE5F4]/70 cursor-pointer transition-colors"
              >
                <Plus className="w-3 h-3" /> Tambah Bank
              </button>
            </div>
            {draft.bankAccounts.map((b, idx) => (
              <div key={b.id || idx} className="space-y-1.5 p-2.5 rounded-lg bg-[#EEF3FB]/50 border border-[#DCE5F4]">
                <div className="flex items-center justify-between">
                  <input
                    type="text"
                    value={b.bankName}
                    onChange={(e) => updateBank(idx, { bankName: e.target.value })}
                    className="w-16 px-1.5 py-1 rounded bg-white border border-[#DCE5F4] text-[10.5px] font-mono-data text-[#192D73] focus:outline-none focus:border-[#2352C4]"
                    placeholder="BCA"
                  />
                  {draft.bankAccounts.length > 1 && (
                    <button
                      type="button"
                      onClick={() => {
                        const next = draft.bankAccounts.filter((_, i) => i !== idx);
                        onChange({ ...draft, bankAccounts: next, updatedAt: new Date().toISOString() });
                      }}
                      className="p-1 text-rose-600 hover:text-rose-800 cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  )}
                </div>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={b.accountNumber}
                    onChange={(e) => updateBank(idx, { accountNumber: e.target.value })}
                    placeholder="Nomor Rekening"
                    className="flex-1 min-w-0 px-2 py-1 rounded bg-white border border-[#DCE5F4] text-[11px] text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                  />
                  <input
                    type="text"
                    value={b.accountHolder}
                    onChange={(e) => updateBank(idx, { accountHolder: e.target.value })}
                    placeholder="Atas Nama"
                    className="flex-1 min-w-0 px-2 py-1 rounded bg-white border border-[#DCE5F4] text-[11px] text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="space-y-2 p-3 rounded-xl bg-white border border-[#DCE5F4] shadow-xs">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#192D73]">Alamat Kado Fisik</p>
            <div className="space-y-1">
              <label className="text-[9.5px] font-medium text-[#52607D]">Nama Penerima</label>
              <input
                type="text"
                value={draft.giftAddress.recipient}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    giftAddress: { ...draft.giftAddress, recipient: e.target.value },
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full px-2 py-1 rounded-lg bg-white border border-[#DCE5F4] text-[11px] text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[9.5px] font-medium text-[#52607D]">Nomor Telepon Penerima</label>
              <input
                type="text"
                value={draft.giftAddress.phone}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    giftAddress: { ...draft.giftAddress, phone: e.target.value },
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full px-2 py-1 rounded-lg bg-white border border-[#DCE5F4] text-[11px] text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[9.5px] font-medium text-[#52607D]">Alamat Lengkap</label>
              <textarea
                rows={2}
                value={draft.giftAddress.address}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    giftAddress: { ...draft.giftAddress, address: e.target.value },
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full px-2 py-1 rounded-lg bg-white border border-[#DCE5F4] text-[11px] text-[#0F1B3D] resize-none focus:outline-none focus:border-[#2352C4]"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
