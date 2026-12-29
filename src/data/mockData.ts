import type { OrderPaymentMethod } from '../lib/supabase';
import type { PackageTier, ThemeCategory } from '../types';

export interface KoreanPackageInfo {
  id: 'sora' | 'dalkom' | 'kintsugi';
  tier: PackageTier;
  name: string;
  hanja?: string;
  tagline: string;
  price: number;
  normalPrice: number;
  priceFormatted: string;
  normalPriceFormatted: string;
  badge?: string;
  isBestSeller?: boolean;
  features: string[];
  ctaLabel: string;
}

export const MOCK_PACKAGES: KoreanPackageInfo[] = [
  {
    id: 'sora',
    tier: 'Sora',
    name: 'Sora',
    hanja: 'Tier 01 · Clean Starter',
    tagline: 'Clean, sharp, siap kirim.',
    price: 59000,
    normalPrice: 99000,
    priceFormatted: 'Rp 59.000',
    normalPriceFormatted: 'Rp 99.000',
    features: [
      'Info acara & broadcast WhatsApp dasar',
      'Pilihan tema starter berkelas',
      'Unlimited nama tamu undangan (?to=)',
      'Masa aktif selamanya',
      'Hitung mundur hari H (Countdown) & Google Maps',
      'Buku tamu & konfirmasi kehadiran dasar',
      'Revisi teks & tanggal maks 2x',
    ],
    ctaLabel: 'Pilih Paket Sora',
  },
  {
    id: 'dalkom',
    tier: 'Dalkom',
    name: 'Dalkom',
    hanja: 'Tier 02 · Sweet Interaction',
    tagline: 'Interaksi penuh, amplop jalan.',
    price: 119000,
    normalPrice: 179000,
    priceFormatted: 'Rp 119.000',
    normalPriceFormatted: 'Rp 179.000',
    badge: 'Best Seller',
    isBestSeller: true,
    features: [
      'Semua fitur lengkap paket Sora',
      'RSVP & ucapan doa restu interaktif real-time',
      'Stiker ucapan visual interaktif',
      'Amplop digital & gift registry (nomor rekening & alamat)',
      'Galeri foto cinta (maksimal 15 foto)',
      'Kisah cinta (Love Story timeline)',
      'Auto scroll pelan & musik latar custom',
      'Revisi tanpa batas hingga hari H',
    ],
    ctaLabel: 'Pilih Paket Dalkom',
  },
  {
    id: 'kintsugi',
    tier: 'Kintsugi',
    name: 'Kintsugi',
    hanja: 'Tier 03 · Signature Luxury',
    tagline: 'Editorial, kontrol penuh, siap di venue.',
    price: 229000,
    normalPrice: 349000,
    priceFormatted: 'Rp 229.000',
    normalPriceFormatted: 'Rp 349.000',
    badge: 'Signature Luxury',
    features: [
      'Semua fitur lengkap paket Dalkom',
      'Akses eksklusif tema Dark Luxury & 3D Heritage',
      'Kustomisasi warna, font kustom & layout bebas',
      'Galeri premium 20+ foto & video prewedding',
      'Live streaming embed (YouTube/Zoom/IG)',
      'Panel Admin Mandiri Klien (Mobile-First)',
      'QR Code check-in tamu di lokasi resepsi',
      'Pengerjaan prioritas 1x24 jam & direct support',
    ],
    ctaLabel: 'Pilih Paket Kintsugi',
  },
];

export interface MockClientGuest {
  id: string;
  name: string;
  phone?: string;
  group: 'Keluarga' | 'Teman' | 'Rekan Kerja' | 'VIP';
  status: 'Hadir' | 'Tidak Hadir' | 'Belum Konfirmasi';
  guestCount: number;
  message?: string;
  checkedIn: boolean;
  checkedInAt?: string;
  updatedAt: string;
}

export interface MockClientEvent {
  id: string;
  slug: string;
  coupleTitle: string;
  groomName: string;
  groomNickname: string;
  brideName: string;
  brideNickname: string;
  weddingDate: string; // YYYY-MM-DD
  weddingTime: string;
  venueName: string;
  venueAddress: string;
  mapsUrl: string;
  packageTier: PackageTier;
  themeName: string;
  clientEmail: string;
  clientPhone: string;
  magicToken: string;
  tokenActive: boolean;
  qrCheckinActive: boolean;
  photos: string[];
  paymentStatus?: 'Belum Bayar' | 'DP' | 'Lunas' | 'Menunggu Verifikasi';
  paymentMethod?: OrderPaymentMethod;
  totalAmount?: number;
  paidAmount?: number;
}

export interface MockOrderPipelineItem {
  id: string;
  clientName: string;
  slug: string;
  phone: string;
  email: string;
  packageName: PackageTier;
  themeName: string;
  eventDate: string;
  amount: number;
  amountFormatted: string;
  status: 'Baru' | 'Proses' | 'Live' | 'Selesai';
  paymentStatus: 'Belum Bayar' | 'DP' | 'Lunas' | 'Pending Payment';
  paymentMethod?: OrderPaymentMethod;
  createdAt: string;
  magicToken: string;
  tokenActive: boolean;
  clientAccountMode: 'email' | 'magic_link';
}

export interface MockCatalogThemeItem {
  id: string;
  name: string;
  koreanSub?: string;
  category: ThemeCategory;
  price: number;
  priceFormatted: string;
  thumbnail: string;
  activeInCatalog: boolean;
  featured: boolean;
  tag: string;
}

export interface MockOwnerKpi {
  monthlyRevenue: number;
  monthlyRevenueFormatted: string;
  revenueGrowth: string;
  activeOrders: number;
  activeOrdersTrend: string;
  pendingPayment: number;
  pendingPaymentAmountFormatted: string;
  averageOrderValue: number;
  averageOrderValueFormatted: string;
  topPackage: string;
}

// -------------------------------------------------------------
// CENTRALIZED MOCK DATA STORE
// -------------------------------------------------------------

export const MOCK_OWNER_KPI: MockOwnerKpi = {
  monthlyRevenue: 14850000,
  monthlyRevenueFormatted: 'Rp 14.850.000',
  revenueGrowth: '+24.5% vs bulan lalu',
  activeOrders: 28,
  activeOrdersTrend: '14 dalam antrean pengerjaan',
  pendingPayment: 5,
  pendingPaymentAmountFormatted: 'Rp 785.000',
  averageOrderValue: 142000,
  averageOrderValueFormatted: 'Rp 142.000',
  topPackage: 'Dalkom (Best Seller - 62%)',
};

export const INITIAL_CLIENT_EVENT: MockClientEvent = {
  id: 'ev-dimas-nadia',
  slug: 'dimas-nadia',
  coupleTitle: 'Dimas & Nadia',
  groomName: 'Dimas Aditya Pratama, S.T.',
  groomNickname: 'Dimas',
  brideName: 'Nadia Salsabila, S.Ds.',
  brideNickname: 'Nadia',
  weddingDate: '2027-11-20',
  weddingTime: '09:00 - 14:00 WIB',
  venueName: 'The Glass House Studio, Seoul Garden',
  venueAddress: 'Jl. Senopati No. 42, Kebayoran Baru, Jakarta Selatan',
  mapsUrl: 'https://maps.google.com',
  packageTier: 'Kintsugi',
  themeName: 'Modern Minimalis Seoul',
  clientEmail: 'dimas.nadia.wedding@gmail.com',
  clientPhone: '081234567890',
  magicToken: 'sec_kintsugi_8f9a2b1c4d',
  tokenActive: true,
  qrCheckinActive: true,
  paymentStatus: 'DP',
  paymentMethod: 'BCA',
  totalAmount: 229000,
  paidAmount: 114500,
  photos: [
    'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1000&q=80',
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
  ],
};

export const INITIAL_MOCK_GUESTS: MockClientGuest[] = [
  {
    id: 'g-01',
    name: 'Bpk. Hendra Gunawan & Partner',
    phone: '081289001122',
    group: 'VIP',
    status: 'Hadir',
    guestCount: 2,
    message: 'Selamat untuk Dimas dan Nadia, semoga berbahagia selalu hingga kakek nenek!',
    checkedIn: true,
    checkedInAt: '09:45 WIB',
    updatedAt: '2026-10-12 14:20',
  },
  {
    id: 'g-02',
    name: 'Sarah Jessica & Keluarga',
    phone: '081377889900',
    group: 'Teman',
    status: 'Hadir',
    guestCount: 2,
    message: 'Happy wedding Nadia sayang! Lancar sampai hari H yaa.',
    checkedIn: false,
    updatedAt: '2026-10-14 09:12',
  },
  {
    id: 'g-03',
    name: 'Bima Satria',
    phone: '085711223344',
    group: 'Teman',
    status: 'Belum Konfirmasi',
    guestCount: 1,
    checkedIn: false,
    updatedAt: '2026-10-15 11:00',
  },
  {
    id: 'g-04',
    name: 'Keluarga Besar dr. Bambang Soediro',
    phone: '081122334455',
    group: 'Keluarga',
    status: 'Hadir',
    guestCount: 4,
    message: 'Insya Allah kami sekeluarga hadir memberi doa restu langsung.',
    checkedIn: true,
    checkedInAt: '10:15 WIB',
    updatedAt: '2026-10-16 16:45',
  },
  {
    id: 'g-05',
    name: 'Kevin Wijaya & Rekan',
    phone: '081799887766',
    group: 'Rekan Kerja',
    status: 'Tidak Hadir',
    guestCount: 0,
    message: 'Mohon maaf belum bisa hadir karena dinas di luar kota. Selamat ya bro!',
    checkedIn: false,
    updatedAt: '2026-10-17 18:30',
  },
  {
    id: 'g-06',
    name: 'drg. Anissa Paramitha',
    phone: '081233445566',
    group: 'Teman',
    status: 'Belum Konfirmasi',
    guestCount: 1,
    checkedIn: false,
    updatedAt: '2026-10-18 10:20',
  },
  {
    id: 'g-07',
    name: 'Reza Rahardian',
    phone: '081988776655',
    group: 'VIP',
    status: 'Hadir',
    guestCount: 1,
    message: 'Selamat menempuh hidup baru!',
    checkedIn: false,
    updatedAt: '2026-10-18 12:10',
  },
  {
    id: 'g-08',
    name: 'Maya Indah & Suami',
    phone: '085612348765',
    group: 'Keluarga',
    status: 'Belum Konfirmasi',
    guestCount: 2,
    checkedIn: false,
    updatedAt: '2026-10-19 08:45',
  },
];

export const INITIAL_PIPELINE_ORDERS: MockOrderPipelineItem[] = [
  {
    id: 'YC-2027-081',
    clientName: 'Aditya Pratama & Sarah Jessica',
    slug: 'aditya-sarah',
    phone: '081234567890',
    email: 'aditya.sarah@gmail.com',
    packageName: 'Kintsugi',
    themeName: 'Editorial Dark Luxury',
    eventDate: '2027-11-20',
    amount: 229000,
    amountFormatted: 'Rp 229.000',
    status: 'Baru',
    paymentStatus: 'Lunas',
    paymentMethod: 'BCA',
    createdAt: 'Baru saja (30 menit lalu)',
    magicToken: 'sec_tok_99182a',
    tokenActive: true,
    clientAccountMode: 'email',
  },
  {
    id: 'YC-2027-080',
    clientName: 'Dimas Aditya & Nadia Salsabila',
    slug: 'dimas-nadia',
    phone: '081298765432',
    email: 'dimas.nadia.wedding@gmail.com',
    packageName: 'Kintsugi',
    themeName: 'Modern Minimalis Seoul',
    eventDate: '2027-11-20',
    amount: 229000,
    amountFormatted: 'Rp 229.000',
    status: 'Live',
    paymentStatus: 'Lunas',
    paymentMethod: 'QRIS',
    createdAt: '2 hari lalu',
    magicToken: 'sec_kintsugi_8f9a2b1c4d',
    tokenActive: true,
    clientAccountMode: 'email',
  },
  {
    id: 'YC-2027-079',
    clientName: 'Bima Satria & Raisa Maharani',
    slug: 'bima-raisa',
    phone: '085712345678',
    email: 'bima.raisa@yahoo.com',
    packageName: 'Dalkom',
    themeName: 'Jawa Kasunanan Surakarta',
    eventDate: '2027-12-05',
    amount: 119000,
    amountFormatted: 'Rp 119.000',
    status: 'Proses',
    paymentStatus: 'DP',
    paymentMethod: 'Mandiri',
    createdAt: '3 jam lalu',
    magicToken: 'sec_tok_bima7721',
    tokenActive: true,
    clientAccountMode: 'magic_link',
  },
  {
    id: 'YC-2027-078',
    clientName: 'Rian Hidayat & Fani Lestari',
    slug: 'rian-fani',
    phone: '081398765432',
    email: 'rian.lestari@gmail.com',
    packageName: 'Sora',
    themeName: 'Sakura Breeze Garden',
    eventDate: '2028-01-15',
    amount: 59000,
    amountFormatted: 'Rp 59.000',
    status: 'Proses',
    paymentStatus: 'Belum Bayar',
    paymentMethod: 'GoPay',
    createdAt: '1 hari lalu',
    magicToken: 'sec_tok_rian9901',
    tokenActive: true,
    clientAccountMode: 'magic_link',
  },
  {
    id: 'YC-2027-077',
    clientName: 'Fajar Nugraha & Putri Ayuningtyas',
    slug: 'fajar-putri',
    phone: '082155557788',
    email: 'fajar.putri@gmail.com',
    packageName: 'Kintsugi',
    themeName: 'Minang Rumah Gadang',
    eventDate: '2027-10-18',
    amount: 229000,
    amountFormatted: 'Rp 229.000',
    status: 'Selesai',
    paymentStatus: 'Lunas',
    paymentMethod: 'BCA',
    createdAt: '5 hari lalu',
    magicToken: 'sec_tok_fajar4421',
    tokenActive: false,
    clientAccountMode: 'email',
  },
];

export const INITIAL_CATALOG_THEMES: MockCatalogThemeItem[] = [
  {
    id: 'theme-seoul-minimal',
    name: 'Modern Minimalis Seoul',
    koreanSub: '서울 모던 · Studio Lookbook',
    category: 'Minimalis',
    price: 119000,
    priceFormatted: 'Rp 119.000',
    thumbnail: 'https://images.unsplash.com/photo-1519741497674-611481863552?auto=format&fit=crop&w=1000&q=80',
    activeInCatalog: true,
    featured: true,
    tag: 'Lookbook Edition',
  },
  {
    id: 'theme-dark-luxury',
    name: 'Editorial Dark Luxury',
    koreanSub: '블랙 골드 · High Contrast',
    category: 'Luxury',
    price: 229000,
    priceFormatted: 'Rp 229.000',
    thumbnail: 'https://images.unsplash.com/photo-1583939003579-730e3918a45a?auto=format&fit=crop&w=1000&q=80',
    activeInCatalog: true,
    featured: true,
    tag: 'Kintsugi Exclusive',
  },
  {
    id: 'theme-jawa-kasunanan',
    name: 'Jawa Kasunanan Surakarta',
    koreanSub: '헤리티지 · Adat Royal',
    category: 'Adat',
    price: 119000,
    priceFormatted: 'Rp 119.000',
    thumbnail: 'https://images.unsplash.com/photo-1511285560929-80b456fea0bc?auto=format&fit=crop&w=1000&q=80',
    activeInCatalog: true,
    featured: false,
    tag: 'Nusantara 3D',
  },
  {
    id: 'theme-sakura-breeze',
    name: 'Sakura Breeze Hanami',
    koreanSub: '벚꽃 바람 · Pastel Soft',
    category: 'Animasi',
    price: 59000,
    priceFormatted: 'Rp 59.000',
    thumbnail: 'https://images.unsplash.com/photo-1520854221256-17451cc331bf?auto=format&fit=crop&w=1000&q=80',
    activeInCatalog: true,
    featured: false,
    tag: 'Sora Starter',
  },
  {
    id: 'theme-minang-gadang',
    name: 'Minang Rumah Gadang',
    koreanSub: '전통 미낭 · Songket Gold',
    category: 'Adat',
    price: 229000,
    priceFormatted: 'Rp 229.000',
    thumbnail: 'https://images.unsplash.com/photo-1519225421980-715cb0215aed?auto=format&fit=crop&w=1000&q=80',
    activeInCatalog: true,
    featured: false,
    tag: 'Songket Emas',
  },
  {
    id: 'theme-cinematic-film',
    name: 'Cinematic 35mm Film',
    koreanSub: '필름 시네마 · Grain Editorial',
    category: 'Minimalis',
    price: 119000,
    priceFormatted: 'Rp 119.000',
    thumbnail: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=800&q=80',
    activeInCatalog: true,
    featured: false,
    tag: 'Seoul Indie',
  },
];

// Helper functions for WA message generator
export function buildClientShareMessage(
  guestName: string,
  event: MockClientEvent,
  style: 'formal' | 'santai'
): { message: string; fullUrl: string } {
  const host = typeof window !== 'undefined' ? window.location.origin : 'https://youthcreative.id';
  const cleanTo = guestName.trim();
  const query = cleanTo ? `?to=${encodeURIComponent(cleanTo)}` : '';
  const fullUrl = `${host}/${event.slug}${query}`;

  if (style === 'formal') {
    const text = `Kepada Yth.
Bapak/Ibu/Saudara/i *${cleanTo || 'Tamu Undangan'}*

Tanpa mengurangi rasa hormat, perkenankan kami mengundang Anda untuk menghadiri momen sakral pernikahan kami:

*${event.coupleTitle}*
📅 ${event.weddingDate} (${event.weddingTime})
📍 ${event.venueName} - ${event.venueAddress}

Buka tautan undangan digital resmi kami berikut:
${fullUrl}

Merupakan suatu kehormatan dan kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir serta memberikan doa restu.

Hormat kami yang berbahagia,
*${event.coupleTitle} & Keluarga*`;
    return { message: text, fullUrl };
  }

  const santaiText = `Halo *${cleanTo || 'Teman-teman'}*! 👋

Dengan penuh rasa syukur dan bahagia, kami ingin mengajak kamu untuk hadir merayakan hari pernikahan kami:

*${event.coupleTitle}*
📅 ${event.weddingDate}
📍 ${event.venueName}

Lihat detail acara, peta lokasi, dan konfirmasi kehadiran kamu di link undangan digital ini ya:
${fullUrl}

Kehadiran dan doa restu dari kamu sangat berarti bagi kami. Sampai jumpa di hari bahagia kami ya! ✨

Warm regards,
*${event.groomNickname} & ${event.brideNickname}*`;

  return { message: santaiText, fullUrl };
}

export function buildOwnerClientAccessWaText(
  order: MockOrderPipelineItem,
  resolvedPackageName?: string
): string {
  const host = typeof window !== 'undefined' ? window.location.origin : 'https://youthcreative.id';
  const manageUrl = `${host}/manage/${order.slug}?token=${order.magicToken}`;
  const lowerPkg = String(order.packageName).toLowerCase();
  const isTopTier = lowerPkg.includes('kintsugi');
  const pkgLabel = resolvedPackageName !== undefined ? resolvedPackageName : order.packageName;

  return `Halo Kak *${order.clientName}*! 👋

Terima kasih telah mempercayakan pembuatan undangan digital${pkgLabel ? ` (Paket ${pkgLabel})` : ''} di YouthCreative.
Berikut adalah tautan akses khusus untuk mengelola undangan Anda (Dashboard Klien):

🔐 *Link Kelola Undangan (Private Access):*
${manageUrl}

📌 *Fitur yang dapat Anda gunakan di Dashboard:*
• Input nama tamu & generate link undangan otomatis (?to=)
• Pantau konfirmasi kehadiran (RSVP) & ucapan doa restu
• Salin pesan WhatsApp siap kirim dengan 1-klik
• ${isTopTier ? 'QR Code check-in tamu di lokasi resepsi & Gallery Uploader' : 'Preview galeri & hitung mundur hari H'}

Jika ada pertanyaan atau butuh bantuan penyesuaian, tim YouthCreative siap membantu kapan saja. Selamat mempersiapkan hari bahagia! ✨`;
}
