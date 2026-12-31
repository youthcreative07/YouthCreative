import { ASSET_IMAGES, STUDIO_NAME } from '../data/seed';
import { MUSIC_PRESETS } from './audio';
import { normalizePhoneForWhatsApp, slugify } from './storage';
import {
  deriveOrderStatusFromPaymentStatus,
  extractOrderAdminMetaFromCatatan,
  hydrateOrderRecord,
  mergeOrderAdminMetaIntoCatatan,
  ORDER_META_MARKER,
  stripOrderMetaFromCatatan,
  type OrderAdminMeta,
} from './orderMeta';
import type { BankAccount, LoveStoryItem, MusicPresetId, PackageTier } from '../types';

export interface OrderInvitationDraftData {
  orderCode?: string;
  slug: string;
  themeId: string;
  temaPilihan: string;
  packageTier: PackageTier;
  paketPilihan: string;
  groom: {
    nickname: string;
    fullName: string;
    parentsLabel: string;
    instagram: string;
  };
  bride: {
    nickname: string;
    fullName: string;
    parentsLabel: string;
    instagram: string;
  };
  akad: {
    label: string;
    date: string;
    startTime: string;
    endTime: string;
    venue: string;
    address: string;
    mapsUrl: string;
  };
  resepsi: {
    label: string;
    date: string;
    startTime: string;
    endTime: string;
    venue: string;
    address: string;
    mapsUrl: string;
  };
  quote: {
    text: string;
    source: string;
  };
  heroPhoto: string;
  liveStreamUrl: string;
  galleryPhotos: string[];
  music: {
    preset: MusicPresetId;
    title: string;
    customUrl: string;
  };
  loveStory: LoveStoryItem[];
  bankAccounts: BankAccount[];
  giftAddress: {
    recipient: string;
    phone: string;
    address: string;
  };
  notes: string;
}

const JSON_MARKER = '---DATA_UNDANGAN_JSON---';
export const DEMO_ORDERS_STORAGE_KEY = 'youthcreative_demo_orders_v1';

export {
  ORDER_META_MARKER,
  stripOrderMetaFromCatatan,
  extractOrderAdminMetaFromCatatan,
  mergeOrderAdminMetaIntoCatatan,
  hydrateOrderRecord,
  deriveOrderStatusFromPaymentStatus,
  type OrderAdminMeta,
};

export function createBlankOrderInvitationDraft(params: {
  orderCode?: string;
  themeId?: string;
  temaPilihan?: string;
  packageTier?: PackageTier;
  paketPilihan?: string;
}): OrderInvitationDraftData {
  return {
    orderCode: params.orderCode,
    slug: '',
    themeId: params.themeId || 'sora-minimal',
    temaPilihan: params.temaPilihan || 'Sora Minimal',
    packageTier: params.packageTier || 'Dalkom',
    paketPilihan: params.paketPilihan || 'Dalkom',
    groom: {
      nickname: '',
      fullName: '',
      parentsLabel: '',
      instagram: '',
    },
    bride: {
      nickname: '',
      fullName: '',
      parentsLabel: '',
      instagram: '',
    },
    akad: {
      label: 'Akad Nikah',
      date: '',
      startTime: '08:30',
      endTime: '10:30',
      venue: '',
      address: '',
      mapsUrl: '',
    },
    resepsi: {
      label: 'Resepsi',
      date: '',
      startTime: '11:30',
      endTime: '14:30',
      venue: '',
      address: '',
      mapsUrl: '',
    },
    quote: {
      text: 'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu merasa tenteram kepadanya.',
      source: 'QS. Ar-Rum: 21',
    },
    heroPhoto: '',
    liveStreamUrl: '',
    galleryPhotos: [],
    music: {
      preset: 'romantic-piano',
      title: MUSIC_PRESETS[0]?.title || 'Warm Sanctuary Piano',
      customUrl: '',
    },
    loveStory: [],
    bankAccounts: [
      {
        id: `bank-${Date.now()}`,
        bankName: 'BCA',
        accountNumber: '',
        accountHolder: '',
      },
    ],
    giftAddress: {
      recipient: '',
      phone: '',
      address: '',
    },
    notes: '',
  };
}

export function buildReadableOrderSummary(
  namaPemesan: string,
  noWa: string,
  draft: OrderInvitationDraftData
): string {
  const cleanSlug =
    slugify(draft.slug || `${draft.groom.nickname}-${draft.bride.nickname}`) || '-';
  const coupleDisplay =
    [draft.groom.nickname.trim(), draft.bride.nickname.trim()].filter(Boolean).join(' & ') || '-';

  const lines: string[] = [
    `[PESANAN LANGSUNG — DATA UNDANGAN LENGKAP]`,
    draft.orderCode?.trim() ? `Kode Order: ${draft.orderCode.trim()}` : '',
    `Pemesan: ${namaPemesan} (${noWa})`,
    `Slug URL: /${cleanSlug}`,
    `Paket: ${draft.paketPilihan} | Tema: ${draft.temaPilihan}`,
    ``,
    `Mempelai Pria: ${draft.groom.fullName || draft.groom.nickname || '-'} (Panggilan: ${draft.groom.nickname || '-'})`,
    `Orang Tua Pria: ${draft.groom.parentsLabel || '-'} | IG: ${draft.groom.instagram || '-'}`,
    `Mempelai Wanita: ${draft.bride.fullName || draft.bride.nickname || '-'} (Panggilan: ${draft.bride.nickname || '-'})`,
    `Orang Tua Wanita: ${draft.bride.parentsLabel || '-'} | IG: ${draft.bride.instagram || '-'}`,
    ``,
    `${draft.akad.label || 'Akad Nikah'}: ${draft.akad.date || '-'} (${draft.akad.startTime || '-'} - ${draft.akad.endTime || '-'})`,
    `Lokasi Akad: ${draft.akad.venue || '-'} — ${draft.akad.address || '-'}`,
    draft.akad.mapsUrl ? `Maps Akad: ${draft.akad.mapsUrl}` : '',
    `${draft.resepsi.label || 'Resepsi'}: ${draft.resepsi.date || '-'} (${draft.resepsi.startTime || '-'} - ${draft.resepsi.endTime || '-'})`,
    `Lokasi Resepsi: ${draft.resepsi.venue || '-'} — ${draft.resepsi.address || '-'}`,
    draft.resepsi.mapsUrl ? `Maps Resepsi: ${draft.resepsi.mapsUrl}` : '',
    ``,
    `Kutipan: "${draft.quote.text || '-'}" (${draft.quote.source || '-'})`,
    `Musik: ${draft.music.title}${draft.music.customUrl ? ` | Audio Kustom: ${draft.music.customUrl}` : ''}`,
    draft.heroPhoto ? `Foto Sampul: ${draft.heroPhoto}` : '',
    draft.liveStreamUrl ? `Live Streaming: ${draft.liveStreamUrl}` : '',
    draft.galleryPhotos.length > 0
      ? `Galeri (${draft.galleryPhotos.length} foto): ${draft.galleryPhotos.join(', ')}`
      : '',
    `Mempelai: ${coupleDisplay}`,
  ];

  const validLoveStories = draft.loveStory.filter((s) => s.title.trim() || s.story.trim());
  if (validLoveStories.length > 0) {
    lines.push(``);
    lines.push(`Love Story:`);
    validLoveStories.forEach((s, i) => {
      lines.push(`${i + 1}. [${s.year || '-'}] ${s.title || '-'}: ${s.story || '-'}`);
    });
  }

  const validBanks = draft.bankAccounts.filter(
    (b) => b.bankName.trim() || b.accountNumber.trim() || b.accountHolder.trim()
  );
  if (validBanks.length > 0) {
    lines.push(``);
    lines.push(`Rekening Amplop Digital:`);
    validBanks.forEach((b) => {
      lines.push(`• ${b.bankName || '-'} - ${b.accountNumber || '-'} (a.n. ${b.accountHolder || '-'})`);
    });
  }

  if (
    draft.giftAddress.recipient.trim() ||
    draft.giftAddress.phone.trim() ||
    draft.giftAddress.address.trim()
  ) {
    lines.push(
      `Kado Fisik: ${draft.giftAddress.recipient || '-'} (${draft.giftAddress.phone || '-'}) — ${draft.giftAddress.address || '-'}`
    );
  }

  if (draft.notes.trim()) {
    lines.push(``);
    lines.push(`Catatan Tambahan: ${draft.notes.trim()}`);
  }

  return lines.filter((line, idx, arr) => {
    if (line !== '') return true;
    return arr[idx - 1] !== '';
  }).join('\n');
}

export function serializeOrderDraftToCatatan(
  namaPemesan: string,
  noWa: string,
  draft: OrderInvitationDraftData
): string {
  const readable = buildReadableOrderSummary(namaPemesan, noWa, draft);
  const compactDraft: OrderInvitationDraftData = {
    ...draft,
    slug: slugify(draft.slug || `${draft.groom.nickname}-${draft.bride.nickname}`),
    heroPhoto: draft.heroPhoto.trim() || ASSET_IMAGES.modernMinimalis,
    galleryPhotos: draft.galleryPhotos.map((u) => u.trim()).filter(Boolean),
    loveStory: draft.loveStory.filter((s) => s.title.trim() || s.story.trim()),
    bankAccounts: draft.bankAccounts.filter(
      (b) => b.bankName.trim() || b.accountNumber.trim() || b.accountHolder.trim()
    ),
  };
  return `${readable}\n\n${JSON_MARKER}\n${JSON.stringify(compactDraft)}`;
}

export function parseOrderDraftFromCatatan(rawCatatan?: string | null): {
  summaryText: string;
  draft: OrderInvitationDraftData | null;
} {
  const raw = stripOrderMetaFromCatatan(rawCatatan);
  if (!raw) return { summaryText: '', draft: null };

  const markerIdx = raw.indexOf(JSON_MARKER);
  if (markerIdx === -1) {
    return { summaryText: raw, draft: null };
  }

  const summaryText = raw.slice(0, markerIdx).trim();
  const jsonPart = raw.slice(markerIdx + JSON_MARKER.length).trim();
  try {
    const parsed = JSON.parse(jsonPart) as OrderInvitationDraftData;
    if (parsed && typeof parsed === 'object' && parsed.groom && parsed.bride) {
      return { summaryText, draft: parsed };
    }
  } catch {
    // Ignore malformed JSON
  }
  return { summaryText: summaryText || raw, draft: null };
}

export function getOrderCatatanDisplayText(rawCatatan?: string | null): string {
  return parseOrderDraftFromCatatan(rawCatatan).summaryText;
}

export function buildDirectOrderConfirmWhatsAppUrl(params: {
  whatsappNumber: string;
  studioName?: string;
  namaPemesan: string;
  noWa: string;
  draft: OrderInvitationDraftData;
}): string {
  const waNumber = normalizePhoneForWhatsApp(params.whatsappNumber) || '6281234567890';
  const brand = params.studioName?.trim() || STUDIO_NAME;
  const summary = buildReadableOrderSummary(params.namaPemesan, params.noWa, params.draft);
  const text = `Halo ${brand}, saya sudah mengisi formulir pemesanan undangan digital lengkap:\n\n${summary}\n\nMohon konfirmasi proses selanjutnya ya!`;
  return `https://wa.me/${waNumber}?text=${encodeURIComponent(text)}`;
}

export function buildInquiryWhatsAppUrl(params: {
  whatsappNumber: string;
  studioName?: string;
  nama: string;
  noWa?: string;
  temaPilihan?: string;
  paketPilihan?: string;
  pertanyaan: string;
}): string {
  const waNumber = normalizePhoneForWhatsApp(params.whatsappNumber) || '6281234567890';
  const brand = params.studioName?.trim() || STUDIO_NAME;
  const lines = [
    `Halo ${brand}, saya ingin bertanya perihal undangan digital:`,
    params.nama.trim() ? `• Nama: ${params.nama.trim()}` : '',
    params.noWa?.trim() ? `• No. WhatsApp: ${params.noWa.trim()}` : '',
    params.temaPilihan?.trim() ? `• Tema Diminati: ${params.temaPilihan.trim()}` : '',
    params.paketPilihan?.trim() ? `• Paket Diminati: ${params.paketPilihan.trim()}` : '',
    ``,
    `Pertanyaan saya:`,
    params.pertanyaan.trim() || 'Boleh minta informasi detail pemesanan, fitur, dan estimasi pengerjaan?',
  ].filter(Boolean);

  return `https://wa.me/${waNumber}?text=${encodeURIComponent(lines.join('\n'))}`;
}
