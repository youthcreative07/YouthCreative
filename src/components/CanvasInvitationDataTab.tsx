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
        <label className="text-[10px] text-[#9ba1a6]">{label}</label>
        <button
          type="button"
          onClick={() => ref.current?.click()}
          className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-[#00c4cc]/15 text-[#00c4cc] text-[9.5px] font-semibold cursor-pointer"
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
            className="w-9 h-9 rounded-md object-cover border border-[#3a3f48] shrink-0"
          />
        )}
        <input
          type="text"
          value={value.startsWith('data:') ? '' : value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={value.startsWith('data:') ? '(Foto upload lokal)' : 'URL foto...'}
          className="flex-1 min-w-0 px-2 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-[10.5px] text-white placeholder:text-[#6f7680] focus:outline-none focus:border-[#00c4cc]"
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
      <div className="p-4 rounded-xl bg-[#26282c] border border-dashed border-[#3a3f48] text-center space-y-2">
        <p className="text-xs text-[#aeb4bc]">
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
        <h3 className="text-xs font-bold uppercase tracking-wider text-[#00c4cc]">
          Data Isi Undangan
        </h3>
        <p className="text-[10px] text-[#8f96a0] leading-snug">
          Semua perubahan nama, foto, acara, dan hadiah langsung tampil di kanvas.
        </p>
      </div>

      {/* Choose which invitation to edit */}
      <div className="space-y-1">
        <label className="text-[10px] text-[#aeb4bc]">Undangan Aktif</label>
        <select
          value={draft.slug}
          onChange={(e) => onSelectInvitation(e.target.value)}
          className="w-full px-2.5 py-1.5 rounded-lg bg-[#26282c] border border-[#353941] text-[11px] text-white focus:outline-none focus:border-[#00c4cc]"
        >
          {invitations.map((inv) => (
            <option key={inv.id} value={inv.slug}>
              /{inv.slug} — {inv.groom.nickname} &amp; {inv.bride.nickname}
            </option>
          ))}
        </select>
      </div>

      {/* Mini copy link bar */}
      <div className="flex items-center gap-1.5 p-2 rounded-lg bg-[#181a1f] border border-[#30343c]">
        <span className="flex-1 text-[10px] font-mono-data text-[#00c4cc] truncate">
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
          className="p-1 rounded bg-[#26282c] hover:bg-[#333740] text-white cursor-pointer"
          title="Salin link"
        >
          {copiedLink ? <Check className="w-3 h-3 text-[#00c4cc]" /> : <Copy className="w-3 h-3" />}
        </button>
        <a
          href={`#/${draft.slug}`}
          className="p-1 rounded bg-[#26282c] hover:bg-[#333740] text-white"
          title="Buka halaman undangan"
        >
          <ExternalLink className="w-3 h-3" />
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
                ? 'bg-[#00c4cc] text-[#0e1318] font-bold'
                : 'bg-[#26282c] text-[#aeb4bc] hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* SUB: UMUM */}
      {sub === 'umum' && (
        <div className="space-y-2.5 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
          <div className="space-y-1">
            <label className="text-[10px] text-[#9ba1a6]">Slug URL Undangan</label>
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
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-xs font-mono-data text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[10px] text-[#9ba1a6]">Paket</label>
              <select
                value={draft.packageTier}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    packageTier: e.target.value as PackageTier,
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full px-2 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-xs text-white"
              >
                <option value="Sora">Sora</option>
                <option value="Dalkom">Dalkom</option>
                <option value="Kintsugi">Kintsugi</option>
              </select>
            </div>
            <label className="flex flex-col justify-between p-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] cursor-pointer">
              <span className="text-[10px] text-[#9ba1a6]">Status</span>
              <span className="flex items-center gap-1.5 text-xs text-white">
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
                  className="accent-[#00c4cc]"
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
            <label className="text-[10px] text-[#9ba1a6]">Kutipan / Ayat Pembuka</label>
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
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-[11px] text-white resize-none"
            />
          </div>

          <div className="space-y-1">
            <label className="text-[10px] text-[#9ba1a6]">Sumber Kutipan</label>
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
              className="w-full px-2.5 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-[11px] text-white"
            />
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#343942]">
            <div className="space-y-1">
              <label className="text-[10px] text-[#9ba1a6]">Preset Musik</label>
              <select
                value={draft.music.preset}
                onChange={(e) =>
                  onChange({
                    ...draft,
                    music: { ...draft.music, preset: e.target.value as MusicPresetId },
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="w-full px-2 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-[11px] text-white"
              >
                <option value="romantic-piano">Piano Romantis</option>
                <option value="acoustic-harp">Harpa Akustik</option>
                <option value="classic-waltz">Waltz Klasik</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-[10px] text-[#9ba1a6]">Judul Lagu</label>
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
                className="w-full px-2 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-[11px] text-white"
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-[10px] text-[#9ba1a6]">URL Audio Custom (MP3/WAV)</label>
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
              className="w-full px-2 py-1.5 rounded-lg bg-[#1c1d20] border border-[#353941] text-[11px] text-white placeholder:text-[#6f7680]"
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
              <div key={roleKey} className="space-y-2 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
                <p className="text-[10px] font-bold uppercase tracking-wider text-[#00c4cc]">{label}</p>
                <div className="grid grid-cols-2 gap-1.5">
                  <div className="space-y-0.5">
                    <label className="text-[9.5px] text-[#9ba1a6]">Panggilan</label>
                    <input
                      type="text"
                      value={person.nickname}
                      onChange={(e) => updatePerson(roleKey, { nickname: e.target.value })}
                      className="w-full px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-xs text-white"
                    />
                  </div>
                  <div className="space-y-0.5">
                    <label className="text-[9.5px] text-[#9ba1a6]">Instagram</label>
                    <input
                      type="text"
                      value={person.instagram}
                      onChange={(e) => updatePerson(roleKey, { instagram: e.target.value })}
                      placeholder="@nama"
                      className="w-full px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-xs text-white"
                    />
                  </div>
                </div>
                <div className="space-y-0.5">
                  <label className="text-[9.5px] text-[#9ba1a6]">Nama Lengkap</label>
                  <input
                    type="text"
                    value={person.fullName}
                    onChange={(e) => updatePerson(roleKey, { fullName: e.target.value })}
                    className="w-full px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-xs text-white"
                  />
                </div>
                <div className="space-y-0.5">
                  <label className="text-[9.5px] text-[#9ba1a6]">Nama Orang Tua</label>
                  <input
                    type="text"
                    value={person.parentsLabel}
                    onChange={(e) => updatePerson(roleKey, { parentsLabel: e.target.value })}
                    className="w-full px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-[11px] text-white"
                  />
                </div>
                <MiniPhotoInput
                  label={`Foto ${label}`}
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
            return (
              <div key={evKey} className="space-y-2 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
                <input
                  type="text"
                  value={ev.label}
                  onChange={(e) => updateEvent(evKey, { label: e.target.value })}
                  className="w-full px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-xs font-bold text-[#00c4cc]"
                />
                <div className="grid grid-cols-3 gap-1.5">
                  <input
                    type="date"
                    value={ev.date}
                    onChange={(e) => updateEvent(evKey, { date: e.target.value })}
                    className="col-span-3 px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-[11px] text-white"
                  />
                  <input
                    type="time"
                    value={ev.startTime}
                    onChange={(e) => updateEvent(evKey, { startTime: e.target.value })}
                    className="px-1.5 py-1 rounded bg-[#1c1d20] border border-[#353941] text-[10.5px] text-white"
                  />
                  <input
                    type="text"
                    value={ev.endTime}
                    onChange={(e) => updateEvent(evKey, { endTime: e.target.value })}
                    placeholder="Selesai"
                    className="col-span-2 px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-[10.5px] text-white"
                  />
                </div>
                <input
                  type="text"
                  value={ev.venue}
                  onChange={(e) => updateEvent(evKey, { venue: e.target.value })}
                  placeholder="Nama Gedung / Lokasi"
                  className="w-full px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-xs text-white"
                />
                <textarea
                  rows={2}
                  value={ev.address}
                  onChange={(e) => updateEvent(evKey, { address: e.target.value })}
                  placeholder="Alamat lengkap..."
                  className="w-full px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-[11px] text-white resize-none"
                />
                <input
                  type="text"
                  value={ev.mapsUrl}
                  onChange={(e) => updateEvent(evKey, { mapsUrl: e.target.value })}
                  placeholder="Link Google Maps..."
                  className="w-full px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-[10.5px] text-white"
                />
              </div>
            );
          })}
        </div>
      )}

      {/* SUB: GALERI & KISAH CINTA */}
      {sub === 'galeri' && (
        <div className="space-y-3">
          <div className="space-y-2 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#00c4cc]">
                Foto Galeri ({draft.galleryPhotos.length})
              </p>
              <button
                type="button"
                onClick={() => galleryUploadRef.current?.click()}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#00c4cc]/15 text-[#00c4cc] text-[10px] font-semibold cursor-pointer"
              >
                <Upload className="w-3 h-3" /> Upload
              </button>
            </div>
            <input
              ref={galleryUploadRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                const files = e.target.files ? Array.from(e.target.files) : [];
                if (files.length > 0) {
                  const urls: string[] = [];
                  let done = 0;
                  files.forEach((f) => {
                    readLocalImg(
                      f,
                      (url) => {
                        urls.push(url);
                        done += 1;
                        if (done === files.length) {
                          onChange({
                            ...draft,
                            galleryPhotos: [...draft.galleryPhotos, ...urls],
                            updatedAt: new Date().toISOString(),
                          });
                          onNotify(`${urls.length} foto ditambahkan ke galeri.`);
                        }
                      },
                      (err) => {
                        done += 1;
                        onNotify(err);
                      }
                    );
                  });
                }
                e.target.value = '';
              }}
            />
            <div className="flex gap-1.5">
              <input
                type="text"
                value={newGalleryUrl}
                onChange={(e) => setNewGalleryUrl(e.target.value)}
                placeholder="Tambah via URL foto..."
                className="flex-1 min-w-0 px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-[10.5px] text-white"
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
                }}
                className="px-2.5 py-1 rounded bg-[#00c4cc] text-[#0e1318] text-[10px] font-bold cursor-pointer"
              >
                <Plus className="w-3 h-3" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-1.5 pt-1">
              {draft.galleryPhotos.map((url, idx) => (
                <div key={idx} className="relative aspect-square rounded-lg overflow-hidden border border-[#3a3f48] group">
                  {url?.trim() && (
                    <img src={url.trim()} alt="" referrerPolicy="no-referrer" className="w-full h-full object-cover" />
                  )}
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...draft,
                        galleryPhotos: draft.galleryPhotos.filter((_, i) => i !== idx),
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="absolute top-1 right-1 p-1 rounded bg-black/70 text-rose-300 opacity-0 group-hover:opacity-100 cursor-pointer"
                    title="Hapus foto"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-2 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#00c4cc]">
                Kisah Cinta ({draft.loveStory.length})
              </p>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...draft,
                    loveStory: [
                      ...draft.loveStory,
                      { id: `story-${Date.now()}`, year: '2025', title: 'Momen Baru', story: '' },
                    ],
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#00c4cc]/15 text-[#00c4cc] text-[10px] font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Tambah
              </button>
            </div>
            {draft.loveStory.map((story, idx) => (
              <div key={story.id} className="space-y-1.5 p-2 rounded-lg bg-[#1c1d20] border border-[#353941]">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={story.year}
                    onChange={(e) => updateStory(idx, { year: e.target.value })}
                    className="w-14 px-1.5 py-1 rounded bg-[#26282c] text-[10.5px] font-mono-data text-[#00c4cc]"
                  />
                  <input
                    type="text"
                    value={story.title}
                    onChange={(e) => updateStory(idx, { title: e.target.value })}
                    className="flex-1 min-w-0 px-2 py-1 rounded bg-[#26282c] text-[11px] text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...draft,
                        loveStory: draft.loveStory.filter((_, i) => i !== idx),
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="p-1 text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={story.story}
                  onChange={(e) => updateStory(idx, { story: e.target.value })}
                  placeholder="Ceritakan singkat momen ini..."
                  className="w-full px-2 py-1 rounded bg-[#26282c] text-[10.5px] text-white resize-none"
                />
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUB: HADIAH */}
      {sub === 'hadiah' && (
        <div className="space-y-3">
          <div className="space-y-2 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
            <div className="flex items-center justify-between">
              <p className="text-[10px] font-bold uppercase tracking-wider text-[#00c4cc]">
                Rekening Bank ({draft.bankAccounts.length})
              </p>
              <button
                type="button"
                onClick={() =>
                  onChange({
                    ...draft,
                    bankAccounts: [
                      ...draft.bankAccounts,
                      { id: `bank-${Date.now()}`, bankName: 'BCA', accountNumber: '', accountHolder: '' },
                    ],
                    updatedAt: new Date().toISOString(),
                  })
                }
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#00c4cc]/15 text-[#00c4cc] text-[10px] font-semibold cursor-pointer"
              >
                <Plus className="w-3 h-3" /> Tambah
              </button>
            </div>
            {draft.bankAccounts.map((b, idx) => (
              <div key={b.id} className="space-y-1.5 p-2 rounded-lg bg-[#1c1d20] border border-[#353941]">
                <div className="flex items-center gap-1.5">
                  <input
                    type="text"
                    value={b.bankName}
                    onChange={(e) => updateBank(idx, { bankName: e.target.value })}
                    placeholder="BCA / Mandiri"
                    className="w-24 px-2 py-1 rounded bg-[#26282c] text-[11px] text-white"
                  />
                  <input
                    type="text"
                    value={b.accountNumber}
                    onChange={(e) => updateBank(idx, { accountNumber: e.target.value })}
                    placeholder="No. Rekening"
                    className="flex-1 min-w-0 px-2 py-1 rounded bg-[#26282c] text-[11px] font-mono-data text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      onChange({
                        ...draft,
                        bankAccounts: draft.bankAccounts.filter((_, i) => i !== idx),
                        updatedAt: new Date().toISOString(),
                      })
                    }
                    className="p-1 text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
                <input
                  type="text"
                  value={b.accountHolder}
                  onChange={(e) => updateBank(idx, { accountHolder: e.target.value })}
                  placeholder="Atas Nama"
                  className="w-full px-2 py-1 rounded bg-[#26282c] text-[11px] text-white"
                />
              </div>
            ))}
          </div>

          <div className="space-y-1.5 p-2.5 rounded-xl bg-[#26282c] border border-[#353941]">
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#00c4cc]">
              Alamat Kirim Kado Fisik
            </p>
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
              placeholder="Nama Penerima"
              className="w-full px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-[11px] text-white"
            />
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
              placeholder="Nomor Telepon"
              className="w-full px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-[11px] text-white"
            />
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
              placeholder="Alamat pengiriman..."
              className="w-full px-2 py-1 rounded bg-[#1c1d20] border border-[#353941] text-[11px] text-white resize-none"
            />
          </div>
        </div>
      )}
    </div>
  );
};
