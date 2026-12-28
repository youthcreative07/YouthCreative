import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  Database,
  Download,
  ExternalLink,
  Globe,
  KeyRound,
  Layers,
  LayoutDashboard,
  Link2,
  LogOut,
  Menu,
  MessageCircle,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ASSET_IMAGES, IMAGE_PRESET_OPTIONS, STUDIO_NAME } from '../data/seed';
import { MUSIC_PRESETS } from '../lib/audio';
import { supabase, type OrderItem } from '../lib/supabase';
import {
  buildClientDashboardUrl,
  buildGuestWhatsAppUrl,
  buildInvitationUrl,
  copyTextToClipboard,
  downloadJsonBackup,
  formatShortDate,
  generateClientAccessKey,
  mergeSiteContent,
  slugify,
  validateImportedDatabase,
} from '../lib/storage';
import type {
  AppDatabase,
  BankAccount,
  Invitation,
  LoveStoryItem,
  MusicPresetId,
  PackageTier,
  RsvpEntry,
  SiteContent,
  ThemeTemplate,
} from '../types';
import type { AdminSession } from './AdminLoginGate';
import { SiteContentEditor } from './SiteContentEditor';
import { ThemeDesignerStudio } from './ThemeDesignerStudio';
import { AdminOverviewTab } from './admin/AdminOverviewTab';
import { AdminOrdersTab } from './admin/AdminOrdersTab';
import { OrderDetailModal } from './admin/OrderDetailModal';
import { OrderDeleteModal } from './admin/OrderDeleteModal';

export const DEMO_PREVIEW_ORDERS: OrderItem[] = [
  {
    id: 'ord-demo-01',
    nama_klien: 'Aditya Pratama & Sarah Jessica',
    no_wa: '081234567890',
    paket_pilihan: 'Kintsugi',
    tema_pilihan: 'Modern Minimalis',
    tanggal_acara: '2027-11-20',
    catatan: 'Tolong ornamen floral gold dipertegas dan bismillah pakai kaligrafi elegan.',
    status: 'Pesanan Baru',
    created_at: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
  },
  {
    id: 'ord-demo-02',
    nama_klien: 'Bima Satria & Raisa Maharani',
    no_wa: '085712345678',
    paket_pilihan: 'Dalkom',
    tema_pilihan: 'Jawa Klasik Kasunanan',
    tanggal_acara: '2027-12-05',
    catatan: 'Nuansa cokelat tembaga khas keraton, musik latar gendhing ladrang pengantin.',
    status: 'Menunggu DP',
    created_at: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  },
  {
    id: 'ord-demo-03',
    nama_klien: 'Rian Hidayat & Nadia Salsabila',
    no_wa: '081398765432',
    paket_pilihan: 'Sora',
    tema_pilihan: 'Bunga Sakura Jepang',
    tanggal_acara: '2028-01-15',
    catatan: 'Paket Sora dengan countdown timer dan amplop digital aktif.',
    status: 'Diproses',
    created_at: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
  },
  {
    id: 'ord-demo-04',
    nama_klien: 'Fajar Nugraha & Putri Ayuningtyas',
    no_wa: '082155557788',
    paket_pilihan: 'Kintsugi',
    tema_pilihan: 'Minang Rumah Gadang',
    tanggal_acara: '2027-10-18',
    catatan: 'Sudah DP 50%, link draft sudah di-share dan disetujui pihak keluarga.',
    status: 'Selesai',
    created_at: new Date(Date.now() - 3 * 24 * 3600 * 1000).toISOString(),
  },
];

export function formatWhatsAppNumber(phone?: string | null): string {
  let cleaned = String(phone ?? '').replace(/\D/g, '');
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.slice(1);
  } else if (cleaned.startsWith('8')) {
    cleaned = '62' + cleaned;
  }
  return cleaned;
}

export function buildOrderWhatsAppUrl(order: OrderItem, studioName = STUDIO_NAME): string {
  const phone = formatWhatsAppNumber(order.no_wa);
  const text = `Halo Kak ${order.nama_klien || ''},\n\nTerima kasih telah memesan undangan digital di ${studioName}.\n\nDetail Pesanan Anda:\n• Paket: ${order.paket_pilihan || '-'}\n• Tema: ${order.tema_pilihan || '-'}\n• Tanggal Acara: ${order.tanggal_acara || '-'}\n• Catatan: ${order.catatan || '-'}\n• Status Saat Ini: ${order.status || 'Pesanan Baru'}\n\nKami siap membantu pembuatan dan penyesuaian undangan digital terbaik untuk hari bahagia Anda. Silakan kabari kami jika ada detail tambahan yang ingin disampaikan. Terima kasih!`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

interface AdminPanelProps {
  db: AppDatabase;
  onSaveSiteContent: (content: SiteContent) => boolean | void;
  onSaveInvitation: (inv: Invitation, previousSlug?: string) => void;
  onSaveTheme: (theme: ThemeTemplate) => void;
  onDeleteTheme: (themeId: string) => void;
  onDeleteInvitation: (slug: string) => void;
  onDeleteRsvp: (id: string) => void;
  onReplaceDatabase: (nextDb: AppDatabase) => void;
  onResetDatabase: () => void;
  onNavigateHome: () => void;
  onNavigateInvitation: (slug: string) => void;
  onNavigateClientDashboard: (slug: string, accessKey: string) => void;
  adminSession: AdminSession;
  onUpdateSession: (session: AdminSession) => void;
  onLogout: () => void;
}

export type AdminSection =
  | 'overview'
  | 'orders'
  | 'website'
  | 'themes'
  | 'invitations'
  | 'designer'
  | 'generator'
  | 'rsvps'
  | 'backup'
  | 'account';

const DEFAULT_WA_TEMPLATE = `Kepada Yth.
Bapak/Ibu/Saudara/i {nama_tamu}

Tanpa mengurangi rasa hormat, perkenankan kami mengundang Anda untuk menghadiri acara pernikahan kami:

{mempelai}
Tanggal: {tanggal}

Berikut tautan undangan digital kami:
{link}

Merupakan suatu kebahagiaan bagi kami apabila Bapak/Ibu/Saudara/i berkenan hadir dan memberikan doa restu.

Terima kasih.`;

function createBlankInvitation(defaultThemeId: string): Invitation {
  const uid = `inv-${Date.now()}`;
  return {
    id: uid,
    slug: '',
    themeId: defaultThemeId,
    packageTier: 'Dalkom',
    isPublished: true,
    clientAccessKey: generateClientAccessKey(),
    guestList: [],
    heroPhoto: ASSET_IMAGES.modernMinimalis,
    galleryPhotos: [ASSET_IMAGES.modernMinimalis, ASSET_IMAGES.coupleRings],
    quote: {
      text: 'Dan di antara tanda-tanda kekuasaan-Nya ialah Dia menciptakan untukmu pasangan hidup dari jenismu sendiri, supaya kamu merasa tenteram kepadanya.',
      source: 'QS. Ar-Rum: 21',
    },
    groom: {
      nickname: '',
      fullName: '',
      parentsLabel: 'Putra dari Bapak ... & Ibu ...',
      instagram: '',
      photoUrl: ASSET_IMAGES.modernMinimalis,
      photoPosition: '69% 18%',
    },
    bride: {
      nickname: '',
      fullName: '',
      parentsLabel: 'Putri dari Bapak ... & Ibu ...',
      instagram: '',
      photoUrl: ASSET_IMAGES.modernMinimalis,
      photoPosition: '36% 18%',
    },
    akad: {
      label: 'Akad Nikah',
      date: '2027-10-10',
      startTime: '08:30',
      endTime: '10:30',
      venue: '',
      address: '',
      mapsUrl: 'https://maps.google.com',
    },
    resepsi: {
      label: 'Resepsi',
      date: '2027-10-10',
      startTime: '11:30',
      endTime: '14:30',
      venue: '',
      address: '',
      mapsUrl: 'https://maps.google.com',
    },
    liveStreamUrl: '',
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
    music: {
      preset: 'romantic-piano',
      title: 'Warm Sanctuary Piano',
      customUrl: '',
    },
    updatedAt: new Date().toISOString(),
  };
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  db,
  onSaveSiteContent,
  onSaveInvitation,
  onSaveTheme,
  onDeleteTheme,
  onDeleteInvitation,
  onDeleteRsvp,
  onReplaceDatabase,
  onResetDatabase,
  onNavigateHome,
  onNavigateInvitation,
  onNavigateClientDashboard,
  adminSession,
  onLogout,
}) => {
  const siteContent = useMemo(() => mergeSiteContent(db.siteContent), [db.siteContent]);
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const navigateToSection = (section: AdminSection) => {
    setActiveSection(section);
    setEditing(null);
    setSidebarOpen(false);
  };

  // Selected modals state
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<OrderItem | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<OrderItem | null>(null);
  const [deletingOrder, setDeletingOrder] = useState(false);

  const [editing, setEditing] = useState<Invitation | null>(null);
  const [originalSlug, setOriginalSlug] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Luxury Toast System
  const [toast, setToast] = useState<{ id: number; message: string; type: 'success' | 'error' | 'info' } | null>(null);

  const showToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
    const id = Date.now();
    setToast({ id, message, type });
    window.setTimeout(() => setToast((prev) => (prev?.id === id ? null : prev)), 3500);
  };

  // SEO Noindex / Nofollow for Admin
  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'noindex, nofollow');
    return () => {
      meta?.setAttribute('content', 'index, follow');
    };
  }, []);

  // Orders state (Pure Supabase when authenticated, Demo Preview orders when in Preview Mode)
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string>('');

  const fetchOrders = async () => {
    setOrdersLoading(true);
    setOrdersError('');
    try {
      if (!adminSession.configuredViaEnv) {
        setOrders(DEMO_PREVIEW_ORDERS);
        return;
      }
      if (!supabase) {
        setOrders([]);
        setOrdersError(
          'Supabase belum terkonfigurasi. Pastikan variabel VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY telah diatur.'
        );
        return;
      }
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        setOrdersError(error.message || 'Gagal memuat daftar pesanan dari tabel Supabase.');
        setOrders([]);
      } else if (data) {
        setOrders(data as OrderItem[]);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Terjadi gangguan saat mengambil data pesanan.';
      setOrdersError(msg);
      setOrders([]);
    } finally {
      setOrdersLoading(false);
    }
  };

  useEffect(() => {
    void fetchOrders();
  }, [adminSession.configuredViaEnv, adminSession.token]);

  const handleUpdateOrderStatus = async (id: string, newStatus: OrderItem['status']) => {
    const previousStatus = orders.find((o) => o.id === id)?.status;
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: newStatus } : o)));
    if (selectedOrderDetail?.id === id) {
      setSelectedOrderDetail((prev) => (prev ? { ...prev, status: newStatus } : null));
    }

    if (!adminSession.configuredViaEnv) {
      showToast(`Status pesanan (Demo) diubah menjadi "${newStatus}".`, 'success');
      return;
    }

    if (!supabase) {
      showToast('Koneksi Supabase belum terkonfigurasi.', 'error');
      return;
    }

    const { data, error } = await supabase
      .from('orders')
      .update({ status: newStatus })
      .eq('id', id)
      .select('id');

    if (error || (Array.isArray(data) && data.length === 0)) {
      if (previousStatus) {
        setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: previousStatus } : o)));
        if (selectedOrderDetail?.id === id) {
          setSelectedOrderDetail((prev) => (prev ? { ...prev, status: previousStatus } : null));
        }
      }
      showToast(
        error
          ? `Gagal memperbarui status: ${error.message}`
          : 'Status tidak berubah. Periksa izin UPDATE (RLS) pada tabel orders di Supabase.',
        'error'
      );
      return;
    }
    showToast(`Status pesanan berhasil diubah menjadi "${newStatus}".`, 'success');
  };

  const handleConfirmDeleteOrder = async () => {
    if (!orderToDelete) return;
    const targetId = orderToDelete.id;
    setDeletingOrder(true);
    const previousOrders = [...orders];
    setOrders((prev) => prev.filter((o) => o.id !== targetId));
    if (selectedOrderDetail?.id === targetId) {
      setSelectedOrderDetail(null);
    }

    if (!adminSession.configuredViaEnv) {
      setDeletingOrder(false);
      setOrderToDelete(null);
      showToast('Pesanan (Demo) berhasil dihapus.', 'success');
      return;
    }

    if (!supabase) {
      setOrders(previousOrders);
      setDeletingOrder(false);
      setOrderToDelete(null);
      showToast('Koneksi Supabase belum terkonfigurasi.', 'error');
      return;
    }

    const { data, error } = await supabase
      .from('orders')
      .delete()
      .eq('id', targetId)
      .select('id');

    if (error || (Array.isArray(data) && data.length === 0)) {
      setOrders(previousOrders);
      showToast(
        error
          ? `Gagal menghapus pesanan: ${error.message}`
          : 'Pesanan gagal dihapus. Periksa izin DELETE (RLS) pada tabel orders di Supabase.',
        'error'
      );
      setDeletingOrder(false);
      setOrderToDelete(null);
      return;
    }
    setDeletingOrder(false);
    setOrderToDelete(null);
    showToast('Pesanan berhasil dihapus dari database Supabase.', 'success');
  };

  const getWhatsAppUrl = (order: OrderItem) =>
    buildOrderWhatsAppUrl(order, siteContent.studioName || STUDIO_NAME);

  const orderStats = useMemo(() => {
    return {
      total: orders.length,
      baru: orders.filter((o) => (o.status || 'Pesanan Baru') === 'Pesanan Baru').length,
      diproses: orders.filter((o) => o.status === 'Menunggu DP' || o.status === 'Diproses').length,
      selesai: orders.filter((o) => o.status === 'Selesai').length,
    };
  }, [orders]);

  // Guest link generator state
  const [genSlug, setGenSlug] = useState<string>(db.invitations[0]?.slug ?? '');
  const [guestLines, setGuestLines] = useState<string>(
    'Budi Santoso\nSiti Rahma & Partner\nKeluarga Besar Bapak Hendra'
  );
  const [waTemplate, setWaTemplate] = useState<string>(DEFAULT_WA_TEMPLATE);

  // RSVP filters
  const [rsvpSlugFilter, setRsvpSlugFilter] = useState<string>('all');
  const [rsvpStatusFilter, setRsvpStatusFilter] = useState<string>('all');

  // Backup import state
  const [importError, setImportError] = useState('');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleCopy = async (key: string, text: string, label?: string) => {
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      if (label) showToast(label);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 2000);
    }
  };

  const themeMap = useMemo(() => {
    const map = new Map<string, ThemeTemplate>();
    db.themes.forEach((t) => map.set(t.id, t));
    return map;
  }, [db.themes]);

  const activeGenInvitation = useMemo(
    () => db.invitations.find((inv) => inv.slug === genSlug) ?? db.invitations[0] ?? null,
    [db.invitations, genSlug]
  );

  const generatedGuests = useMemo(() => {
    if (!activeGenInvitation) return [];
    const names = guestLines
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);
    const couple = `${activeGenInvitation.groom.nickname} & ${activeGenInvitation.bride.nickname}`;
    const tanggal = formatShortDate(activeGenInvitation.akad.date);
    return names.map((name, idx) => {
      const link = buildInvitationUrl(activeGenInvitation.slug, name);
      const waText = waTemplate
        .replace(/\{nama_tamu\}/g, name)
        .replace(/\{mempelai\}/g, couple)
        .replace(/\{tanggal\}/g, tanggal)
        .replace(/\{link\}/g, link);
      return {
        id: `${idx}-${name}`,
        name,
        link,
        waText,
        waUrl: buildGuestWhatsAppUrl(waText),
      };
    });
  }, [activeGenInvitation, guestLines, waTemplate]);

  const filteredRsvps = useMemo(() => {
    return db.rsvps
      .filter((r) => (rsvpSlugFilter === 'all' ? true : r.invitationSlug === rsvpSlugFilter))
      .filter((r) => (rsvpStatusFilter === 'all' ? true : r.status === rsvpStatusFilter))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [db.rsvps, rsvpSlugFilter, rsvpStatusFilter]);

  const rsvpStats = useMemo(() => {
    const attending = filteredRsvps.filter((r) => r.status === 'Hadir');
    return {
      totalEntries: filteredRsvps.length,
      hadir: attending.length,
      totalPeople: attending.reduce((acc, item) => acc + (Number(item.guestCount) || 0), 0),
      tidakHadir: filteredRsvps.filter((r) => r.status === 'Tidak Hadir').length,
      ragu: filteredRsvps.filter((r) => r.status === 'Masih Ragu').length,
    };
  }, [filteredRsvps]);

  const handleStartCreate = () => {
    setFormError('');
    setOriginalSlug(null);
    setEditing(createBlankInvitation(db.themes[0]?.id ?? 'modern-minimalis'));
  };

  const handleStartEdit = (inv: Invitation) => {
    setFormError('');
    setOriginalSlug(inv.slug);
    const cloned = structuredClone(inv);
    if (!cloned.clientAccessKey || cloned.clientAccessKey.length < 8) {
      cloned.clientAccessKey = generateClientAccessKey();
    }
    if (!Array.isArray(cloned.guestList)) {
      cloned.guestList = [];
    }
    setEditing(cloned);
  };

  const handleSaveEditor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setFormError('');

    const cleanSlug = slugify(
      editing.slug || `${editing.groom.nickname}-${editing.bride.nickname}`
    );
    if (!cleanSlug) {
      setFormError('Slug URL wajib diisi (contoh: dimas-nadia).');
      return;
    }
    if (!editing.groom.nickname.trim() || !editing.bride.nickname.trim()) {
      setFormError('Nama panggilan mempelai pria dan wanita wajib diisi.');
      return;
    }
    if (cleanSlug === 'admin') {
      setFormError('Slug "admin" digunakan oleh sistem. Silakan pilih slug lain.');
      return;
    }
    const duplicate = db.invitations.find(
      (i) => i.slug === cleanSlug && i.slug !== originalSlug
    );
    if (duplicate) {
      setFormError(`Slug "${cleanSlug}" sudah dipakai klien lain.`);
      return;
    }

    const selectedMusic =
      MUSIC_PRESETS.find((m) => m.id === editing.music.preset) ?? MUSIC_PRESETS[0];

    const finalInvitation: Invitation = {
      ...editing,
      slug: cleanSlug,
      clientAccessKey:
        editing.clientAccessKey && editing.clientAccessKey.length >= 8
          ? editing.clientAccessKey
          : generateClientAccessKey(),
      guestList: Array.isArray(editing.guestList) ? editing.guestList : [],
      galleryPhotos: editing.galleryPhotos.map((u) => u.trim()).filter(Boolean),
      bankAccounts: editing.bankAccounts.filter(
        (b) => b.bankName.trim() || b.accountNumber.trim()
      ),
      loveStory: editing.loveStory.filter((s) => s.title.trim() || s.story.trim()),
      music: {
        preset: selectedMusic.id,
        title: selectedMusic.title,
        customUrl: editing.music.customUrl?.trim() || '',
      },
      updatedAt: new Date().toISOString(),
    };

    onSaveInvitation(finalInvitation, originalSlug ?? undefined);
    setGenSlug(finalInvitation.slug);
    setEditing(null);
    setOriginalSlug(null);
    showToast(`Undangan "/${cleanSlug}" berhasil disimpan.`);
  };

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const result = validateImportedDatabase(content);
      if (result.error || !result.data) {
        setImportError(result.error ?? 'File tidak dapat diimpor.');
        return;
      }
      onReplaceDatabase(result.data);
      if (result.data.invitations[0]) {
        setGenSlug(result.data.invitations[0].slug);
      }
      showToast('Backup JSON berhasil diimpor.');
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const updateEditing = (patch: Partial<Invitation>) => {
    setEditing((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const addBankAccount = () => {
    if (!editing) return;
    const next: BankAccount = {
      id: `bank-${Date.now()}`,
      bankName: 'BCA',
      accountNumber: '',
      accountHolder: '',
    };
    updateEditing({ bankAccounts: [...editing.bankAccounts, next] });
  };

  const addLoveStory = () => {
    if (!editing) return;
    const next: LoveStoryItem = {
      id: `ls-${Date.now()}`,
      year: String(new Date().getFullYear()),
      title: '',
      story: '',
    };
    updateEditing({ loveStory: [...editing.loveStory, next] });
  };

  return (
    <div className="min-h-screen bg-[#0C0B0A] text-[#F5F2EB] flex flex-col md:flex-row font-sans selection:bg-[#D4B475]/30 selection:text-[#F5F2EB]">
      {/* Floating Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl border shadow-2xl text-xs flex items-center gap-2.5 animate-fade-in backdrop-blur-md ${
            toast.type === 'error'
              ? 'bg-rose-950/90 border-rose-500/40 text-rose-200'
              : toast.type === 'info'
                ? 'bg-[#181614]/95 border-[#D4B475]/40 text-[#D4B475]'
                : 'bg-[#121C16]/95 border-emerald-500/40 text-emerald-200'
          }`}
          role="status"
        >
          {toast.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
          ) : (
            <Check className="w-4 h-4 text-[#D4B475] shrink-0" />
          )}
          <span className="font-medium">{toast.message}</span>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-2 text-current opacity-60 hover:opacity-100 p-0.5 cursor-pointer"
            aria-label="Tutup notifikasi"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Desktop Left Sidebar */}
      <aside className="hidden md:flex flex-col w-60 shrink-0 bg-[#12100E] border-r border-[#221F1B] min-h-screen sticky top-0 h-screen overflow-y-auto justify-between p-4 z-20">
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="flex items-center gap-3 px-2 py-1.5">
            {siteContent.studioLogoUrl?.trim() ? (
              <img
                src={siteContent.studioLogoUrl.trim()}
                alt={`Logo ${siteContent.studioName || STUDIO_NAME}`}
                referrerPolicy="no-referrer"
                className="h-8 w-auto max-w-[44px] object-contain rounded-md"
              />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-[#D4B475]/15 border border-[#D4B475]/30 flex items-center justify-center text-[#D4B475] shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-display text-lg font-medium tracking-wide text-[#F5F2EB] truncate leading-tight">
                {siteContent.studioName || STUDIO_NAME}
              </h1>
              <span className="text-[10px] font-mono-data tracking-wider uppercase text-[#D4B475] font-semibold block">
                Panel Studio
              </span>
            </div>
          </div>

          {/* Grouped Separated Navigation List */}
          <nav className="space-y-4" aria-label="Menu Admin">
            {(
              [
                {
                  group: 'Utama',
                  items: [
                    { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
                    { id: 'orders', label: 'Pesanan Masuk', icon: ShoppingBag, badge: orderStats.baru },
                  ],
                },
                {
                  group: 'Website Publik',
                  items: [
                    { id: 'website', label: 'Edit Website Publik', icon: Globe },
                    { id: 'themes', label: 'Katalog Tema', icon: Layers, count: db.themes.length },
                  ],
                },
                {
                  group: 'Klien & Undangan',
                  items: [
                    { id: 'invitations', label: 'Undangan Klien', icon: Link2, count: db.invitations.length },
                    { id: 'designer', label: 'Studio Desain', icon: Sparkles },
                    { id: 'generator', label: 'Generator Link Tamu', icon: MessageCircle },
                    { id: 'rsvps', label: 'Daftar RSVP', icon: MessageSquare, count: db.rsvps.length },
                  ],
                },
                {
                  group: 'Sistem & Akun',
                  items: [
                    { id: 'backup', label: 'Backup & Restore', icon: Database },
                    { id: 'account', label: 'Akun & Keamanan', icon: KeyRound },
                  ],
                },
              ] as Array<{
                group: string;
                items: Array<{
                  id: AdminSection;
                  label: string;
                  icon: React.ComponentType<{ className?: string }>;
                  badge?: number;
                  count?: number;
                }>;
              }>
            ).map((grp) => (
              <div key={grp.group} className="space-y-1">
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#6E675B]">
                  {grp.group}
                </p>
                {grp.items.map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateToSection(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        active
                          ? 'bg-[#D4B475] text-[#0D0C0B] font-semibold shadow-sm'
                          : 'text-[#A89F91] hover:text-[#F5F2EB] hover:bg-[#1A1815]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{item.label}</span>
                      </div>
                      {item.badge && item.badge > 0 ? (
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-bold leading-none ${
                            active
                              ? 'bg-[#0D0C0B] text-[#D4B475]'
                              : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          }`}
                        >
                          {item.badge}
                        </span>
                      ) : typeof item.count === 'number' ? (
                        <span
                          className={`text-[10px] font-mono-data ${
                            active ? 'text-[#0D0C0B]/75' : 'text-[#736B5E]'
                          }`}
                        >
                          {item.count}
                        </span>
                      ) : active ? (
                        <ChevronRight className="w-3.5 h-3.5 text-[#0D0C0B]" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Profile & Logout */}
        <div className="pt-4 border-t border-[#221F1B] space-y-2.5">
          <div className="p-2.5 rounded-xl bg-[#171512] border border-[#24211D] flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#D4B475]/10 border border-[#D4B475]/25 flex items-center justify-center text-[#D4B475] shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#F5F2EB] truncate" title={adminSession.email}>
                {adminSession.email}
              </p>
              <span className="text-[10px] text-[#736B5E] block">
                {adminSession.configuredViaEnv ? 'Supabase Auth' : 'Demo Preview'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-300 text-xs font-medium hover:bg-rose-500/10 hover:border-rose-500/30 transition-colors cursor-pointer"
            title="Keluar dari Panel Admin"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between px-4 h-14 bg-[#12100E] border-b border-[#221F1B] sticky top-0 z-30">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="p-2 rounded-lg bg-[#1A1815] text-[#C4BCB0] hover:text-[#F5F2EB] cursor-pointer"
          aria-label="Buka Menu Sidebar"
        >
          <Menu className="w-4 h-4" />
        </button>

        <span className="font-display text-base font-medium text-[#D4B475] truncate">
          {siteContent.studioName || STUDIO_NAME}
        </span>

        <button
          type="button"
          onClick={onLogout}
          className="p-2 rounded-lg text-rose-400 hover:bg-rose-500/10 cursor-pointer"
          title="Keluar"
          aria-label="Logout"
        >
          <LogOut className="w-4 h-4" />
        </button>
      </div>

      {/* Mobile Sidebar Drawer */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm md:hidden animate-fade-in"
          onClick={() => setSidebarOpen(false)}
        >
          <div
            className="w-64 bg-[#12100E] border-r border-[#221F1B] h-full flex flex-col justify-between p-4 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#221F1B]">
                <div className="min-w-0">
                  <h2 className="font-display text-base font-medium text-[#F5F2EB] truncate">
                    {siteContent.studioName || STUDIO_NAME}
                  </h2>
                  <span className="text-[10px] text-[#D4B475] font-mono-data">Panel Admin</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="p-1.5 rounded-lg bg-[#1A1815] text-[#A89F91] hover:text-[#F5F2EB] cursor-pointer"
                  aria-label="Tutup Menu"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <nav className="space-y-3 overflow-y-auto flex-1 pr-1">
                {(
                  [
                    { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
                    { id: 'orders', label: 'Pesanan Masuk', icon: ShoppingBag, badge: orderStats.baru },
                    { id: 'website', label: 'Edit Website Publik', icon: Globe },
                    { id: 'themes', label: 'Katalog Tema', icon: Layers, count: db.themes.length },
                    { id: 'invitations', label: 'Undangan Klien', icon: Link2, count: db.invitations.length },
                    { id: 'designer', label: 'Studio Desain', icon: Sparkles },
                    { id: 'generator', label: 'Generator Link Tamu', icon: MessageCircle },
                    { id: 'rsvps', label: 'Daftar RSVP', icon: MessageSquare, count: db.rsvps.length },
                    { id: 'backup', label: 'Backup & Restore', icon: Database },
                    { id: 'account', label: 'Akun & Keamanan', icon: KeyRound },
                  ] as Array<{
                    id: AdminSection;
                    label: string;
                    icon: React.ComponentType<{ className?: string }>;
                    badge?: number;
                    count?: number;
                  }>
                ).map((item) => {
                  const Icon = item.icon;
                  const active = activeSection === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => navigateToSection(item.id)}
                      className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium cursor-pointer ${
                        active
                          ? 'bg-[#D4B475] text-[#0D0C0B] font-semibold'
                          : 'text-[#A89F91] hover:text-[#F5F2EB]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && item.badge > 0 ? (
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-500/20 text-amber-300 leading-none">
                          {item.badge}
                        </span>
                      ) : typeof item.count === 'number' ? (
                        <span className={`text-[10px] font-mono-data ${active ? 'text-[#0D0C0B]/70' : 'text-[#736B5E]'}`}>
                          {item.count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-[#221F1B] space-y-2">
              <button
                type="button"
                onClick={onNavigateHome}
                className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-xl border border-[#2C2822] bg-[#1A1815] text-[#C4BCB0] text-xs font-medium cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#D4B475]" />
                <span>Lihat Katalog Publik</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-xl border border-rose-500/20 bg-rose-500/5 text-rose-300 text-xs font-medium cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top desktop header bar */}
        <header className="hidden md:flex items-center justify-between px-6 lg:px-8 h-16 border-b border-[#221F1B] bg-[#12100E]/90 backdrop-blur-sm sticky top-0 z-10">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#7D7568]">
              {activeSection === 'overview' || activeSection === 'orders'
                ? 'Utama'
                : activeSection === 'website' || activeSection === 'themes'
                  ? 'Website Publik'
                  : activeSection === 'invitations' ||
                      activeSection === 'designer' ||
                      activeSection === 'generator' ||
                      activeSection === 'rsvps'
                    ? 'Klien & Undangan'
                    : 'Sistem & Akun'}
            </span>
            <span className="text-[#4A453E]">/</span>
            <span className="text-[#F5F2EB] font-medium">
              {activeSection === 'overview'
                ? 'Ringkasan Studio'
                : activeSection === 'orders'
                  ? 'Pesanan Masuk'
                  : activeSection === 'website'
                    ? 'Edit Website Publik'
                    : activeSection === 'themes'
                      ? 'Katalog Tema'
                      : activeSection === 'invitations'
                        ? 'Undangan Klien'
                        : activeSection === 'designer'
                          ? 'Studio Desain'
                          : activeSection === 'generator'
                            ? 'Generator Link Tamu'
                            : activeSection === 'rsvps'
                              ? 'Daftar RSVP'
                              : activeSection === 'backup'
                                ? 'Backup & Restore'
                                : 'Akun & Keamanan'}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {!adminSession.configuredViaEnv && (
              <span className="h-7 inline-flex items-center px-2.5 rounded-lg bg-[#D4B475]/12 border border-[#D4B475]/30 text-[11px] font-medium text-[#D4B475]">
                Demo Preview
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveSection('invitations');
                handleStartCreate();
              }}
              className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg bg-[#D4B475] text-[#0D0C0B] text-xs font-semibold hover:bg-[#E0C38A] transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Undangan Baru</span>
            </button>

            <button
              type="button"
              onClick={onNavigateHome}
              className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#2C2822] bg-[#181614] text-[#C4BCB0] hover:text-[#F5F2EB] hover:bg-[#221F1B] text-xs font-medium transition-colors cursor-pointer"
              title="Buka Halaman Publik"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#D4B475]" />
              <span>Lihat Katalog</span>
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 md:pb-8 space-y-6 max-w-7xl w-full mx-auto">
          {/* 1. OVERVIEW */}
          {activeSection === 'overview' && (
            <AdminOverviewTab
              orders={orders}
              ordersLoading={ordersLoading}
              orderStats={orderStats}
              db={db}
              onNavigateTab={(tab) => navigateToSection(tab)}
              onOpenWebsiteEditor={() => navigateToSection('website')}
              onStartCreateInvitation={() => {
                setActiveSection('invitations');
                handleStartCreate();
              }}
              onSelectOrderDetail={(ord) => setSelectedOrderDetail(ord)}
              getWhatsAppUrl={getWhatsAppUrl}
              onRefreshOrders={() => void fetchOrders()}
              onNavigateHome={onNavigateHome}
            />
          )}

          {/* 2. ORDERS (LEMBAR KERJA UTAMA) */}
          {activeSection === 'orders' && (
            <AdminOrdersTab
              orders={orders}
              ordersLoading={ordersLoading}
              ordersError={ordersError}
              onRefreshOrders={() => void fetchOrders()}
              onUpdateStatus={handleUpdateOrderStatus}
              onSelectOrderDetail={(ord) => setSelectedOrderDetail(ord)}
              onSelectOrderToDelete={(ord) => setOrderToDelete(ord)}
              getWhatsAppUrl={getWhatsAppUrl}
            />
          )}

          {/* 3. WEBSITE EDITOR (STAND-ALONE) */}
          {activeSection === 'website' && (
            <div className="bg-[#FAF9F6] text-[#181715] rounded-2xl p-4 sm:p-6 border border-[#24211D] animate-fade-in">
              <SiteContentEditor
                mode="website-only"
                siteContent={siteContent}
                themes={db.themes}
                invitations={db.invitations}
                onSaveSiteContent={onSaveSiteContent}
                onSaveTheme={onSaveTheme}
                onDeleteTheme={onDeleteTheme}
                onPreviewHome={onNavigateHome}
                onNotify={(msg, type) => showToast(msg, type ?? 'success')}
              />
            </div>
          )}

          {/* 4. CATALOG THEMES MANAGER (STAND-ALONE) */}
          {activeSection === 'themes' && (
            <div className="space-y-4 animate-fade-in">
              <div className="bg-[#141210] rounded-2xl border border-[#24211D] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-medium text-[#F5F2EB]">
                    Katalog Tema Publik
                  </h2>
                  <p className="text-xs text-[#8C8375]">
                    Kelola koleksi tema undangan yang tampil pada halaman katalog depan secara terpisah.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-[#2C2822] bg-[#181614] text-xs font-medium text-[#D4B475] hover:bg-[#221F1B] cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Lihat di Beranda
                </button>
              </div>
              <div className="bg-[#FAF9F6] text-[#181715] rounded-2xl p-4 sm:p-6 border border-[#24211D]">
                <SiteContentEditor
                  mode="themes-only"
                  siteContent={siteContent}
                  themes={db.themes}
                  invitations={db.invitations}
                  onSaveSiteContent={onSaveSiteContent}
                  onSaveTheme={onSaveTheme}
                  onDeleteTheme={onDeleteTheme}
                  onPreviewHome={onNavigateHome}
                  onNotify={(msg, type) => showToast(msg, type ?? 'success')}
                />
              </div>
            </div>
          )}

          {/* 5. DESIGNER STUDIO (STAND-ALONE) */}
          {activeSection === 'designer' && (
            <div className="bg-[#FAF9F6] text-[#181715] rounded-2xl p-4 sm:p-6 border border-[#24211D] animate-fade-in">
              <ThemeDesignerStudio
                existingThemes={db.themes}
                existingInvitations={db.invitations}
                onSaveTheme={onSaveTheme}
                onSaveInvitation={onSaveInvitation}
                onSelectCreatedTheme={(name) => showToast(`Tema "${name}" berhasil dibuat.`)}
                onSetAsHeroMockup={(theme) => {
                  onSaveTheme(theme);
                  onSaveSiteContent({
                    ...siteContent,
                    hero: {
                      ...siteContent.hero,
                      visualMode: 'latest-mockup',
                      mockupThemeId: 'latest',
                    },
                  });
                  showToast(`Mockup "${theme.name}" aktif ditampilkan di Hero utama!`);
                }}
              />
            </div>
          )}

          {/* 6. INVITATIONS LIST OR EDITOR (STAND-ALONE) */}
          {activeSection === 'invitations' && !editing && (
                <section className="bg-[#141210] text-[#F5F2EB] rounded-2xl border border-[#24211D] overflow-hidden">
                  <div className="p-5 sm:p-6 border-b border-[#221F1B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl font-medium text-[#F5F2EB]">
                        Daftar Undangan Klien
                      </h2>
                      <p className="text-xs text-[#8C8375]">
                        Kelola slug URL, tema, detail acara, rekening bank, dan musik setiap klien.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleStartCreate}
                      className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl bg-[#D4B475] text-[#0D0C0B] text-xs font-semibold hover:bg-[#E0C38A] transition-colors cursor-pointer self-start sm:self-auto"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Undangan
                    </button>
                  </div>

                  {db.invitations.length === 0 ? (
                    <div className="p-12 text-center space-y-4">
                      <p className="text-sm text-[#8C8375]">Belum ada undangan klien tersimpan.</p>
                      <button
                        type="button"
                        onClick={handleStartCreate}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4B475] text-[#0D0C0B] text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Buat Undangan Pertama
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[680px]">
                        <thead>
                          <tr className="border-b border-[#221F1B] text-[11px] uppercase tracking-wider font-semibold text-[#7D7568] bg-[#110F0D]">
                            <th className="py-3 px-5">Mempelai &amp; Slug</th>
                            <th className="py-3 px-5">Tema</th>
                            <th className="py-3 px-5">Paket</th>
                            <th className="py-3 px-5">Tanggal Acara</th>
                            <th className="py-3 px-5 text-right">Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#1E1C18] text-sm">
                          {db.invitations.map((inv) => {
                            const theme = themeMap.get(inv.themeId);
                            const fullLink = buildInvitationUrl(inv.slug);
                            const accessKey = inv.clientAccessKey ?? '';
                            const clientDashUrl = accessKey
                              ? buildClientDashboardUrl(inv.slug, accessKey)
                              : '';
                            const waShareToClient = clientDashUrl
                              ? buildGuestWhatsAppUrl(
                                  `Halo Kak ${inv.groom.nickname} & ${inv.bride.nickname},\n\nBerikut 2 link undangan digital dari ${siteContent.studioName || STUDIO_NAME}:\n\n1. Link Tamu (untuk disebarkan):\n${fullLink}\n\n2. Link Dashboard Mempelai (cek hadir/RSVP, tambah nama tamu, kirim WA):\n${clientDashUrl}\n\nMohon simpan link dashboard dengan aman karena bersifat privat khusus mempelai.`
                                )
                              : '';
                            return (
                              <tr key={inv.id} className="hover:bg-[#181614] transition-colors">
                                <td className="py-3.5 px-5">
                                  <p className="font-medium text-[#F5F2EB]">
                                    {inv.groom.nickname} &amp; {inv.bride.nickname}
                                  </p>
                                  <p className="font-mono-data text-xs text-[#8C8375]">/{inv.slug}</p>
                                  <p className="text-[11px] text-[#D4B475] mt-0.5 font-mono-data">
                                    {(inv.guestList ?? []).length} tamu ·{' '}
                                    {db.rsvps.filter((r) => r.invitationSlug === inv.slug).length} RSVP
                                  </p>
                                </td>
                                <td className="py-3.5 px-5 text-xs text-[#C4BCB0]">
                                  {theme?.name ?? inv.themeId}
                                </td>
                                <td className="py-3.5 px-5 text-xs">
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#D4B475]/12 text-[#D4B475] border border-[#D4B475]/25">
                                    {inv.packageTier}
                                  </span>
                                </td>
                                <td className="py-3.5 px-5 font-mono-data text-xs text-[#A89F91] whitespace-nowrap">
                                  {formatShortDate(inv.akad.date)}
                                </td>
                                <td className="py-3.5 px-5">
                                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => onNavigateInvitation(inv.slug)}
                                      className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#2C2822] bg-[#181614] text-xs text-[#E5DEC9] hover:bg-[#221F1B] cursor-pointer whitespace-nowrap"
                                      title="Buka Link Tamu (publik)"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5 text-[#D4B475]" />
                                      Tamu
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleCopy(
                                          `inv-${inv.id}`,
                                          fullLink,
                                          `Link tamu /${inv.slug} tersalin.`
                                        )
                                      }
                                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#2C2822] bg-[#181614] text-[#C4BCB0] hover:bg-[#221F1B] cursor-pointer"
                                      title="Salin Link Tamu"
                                    >
                                      {copiedKey === `inv-${inv.id}` ? (
                                        <Check className="w-3.5 h-3.5 text-[#D4B475]" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                    </button>

                                    {accessKey && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => onNavigateClientDashboard(inv.slug, accessKey)}
                                          className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#D4B475]/35 bg-[#D4B475]/10 text-[#D4B475] text-xs font-medium hover:bg-[#D4B475]/20 cursor-pointer whitespace-nowrap"
                                          title="Buka Dashboard Mempelai (RSVP & Daftar Tamu)"
                                        >
                                          <LayoutDashboard className="w-3.5 h-3.5" />
                                          Klien
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() =>
                                            void handleCopy(
                                              `dash-${inv.id}`,
                                              clientDashUrl,
                                              `Link Dashboard Klien /${inv.slug} tersalin.`
                                            )
                                          }
                                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#D4B475]/35 text-[#D4B475] hover:bg-[#D4B475]/10 cursor-pointer"
                                          title="Salin Link Dashboard Klien"
                                        >
                                          {copiedKey === `dash-${inv.id}` ? (
                                            <Check className="w-3.5 h-3.5 text-[#D4B475]" />
                                          ) : (
                                            <Link2 className="w-3.5 h-3.5" />
                                          )}
                                        </button>
                                        <a
                                          href={waShareToClient}
                                          target="_blank"
                                          rel="noopener noreferrer"
                                          className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20"
                                          title="Kirim 2 link ke WhatsApp klien"
                                        >
                                          <MessageCircle className="w-3.5 h-3.5" />
                                        </a>
                                      </>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => handleStartEdit(inv)}
                                      className="h-8 px-2.5 rounded-lg bg-[#D4B475] text-[#0D0C0B] text-xs font-semibold hover:bg-[#E0C38A] cursor-pointer"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        if (db.invitations.length <= 1) {
                                          showToast('Minimal harus ada 1 undangan aktif.');
                                          return;
                                        }
                                        onDeleteInvitation(inv.slug);
                                        showToast(`Undangan "/${inv.slug}" dihapus.`);
                                      }}
                                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#2C2822] bg-[#181614] text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/30 cursor-pointer"
                                      title="Hapus undangan"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              )}

        {/* INVITATION EDITOR FORM */}
        {activeSection === 'invitations' && editing && (
          <form
            onSubmit={handleSaveEditor}
            className="bg-[#FAF9F6] text-[#181715] rounded-2xl border border-[#24211D] p-6 sm:p-8 space-y-8 animate-fade-in"
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#EFECE5]">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-medium">
                  {originalSlug ? `Edit Undangan /${originalSlug}` : 'Tambah Undangan Klien'}
                </h2>
                <p className="text-xs text-[#665F55]">
                  Semua perubahan langsung tersimpan di state &amp; localStorage aplikasi.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-xs font-medium hover:bg-[#F5F3EE] cursor-pointer"
              >
                Batal
              </button>
            </div>

            {formError && (
              <div className="p-3.5 rounded-lg border border-rose-200 bg-rose-50 text-xs text-rose-700">
                {formError}
              </div>
            )}

            {/* Slug, Tema, Paket */}
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#4A463F]">Slug URL</label>
                <input
                  type="text"
                  value={editing.slug}
                  onChange={(e) => updateEditing({ slug: slugify(e.target.value) })}
                  placeholder="cth: rian-sinta"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] text-sm font-mono-data"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#4A463F]">Pilihan Tema</label>
                <select
                  value={editing.themeId}
                  onChange={(e) => updateEditing({ themeId: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#D8D1C6] text-sm bg-white"
                >
                  {db.themes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#4A463F]">Paket</label>
                <select
                  value={editing.packageTier}
                  onChange={(e) => updateEditing({ packageTier: e.target.value as PackageTier })}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#D8D1C6] text-sm bg-white"
                >
                  <option value="Sora">Sora</option>
                  <option value="Dalkom">Dalkom</option>
                  <option value="Kintsugi">Kintsugi</option>
                </select>
              </div>
            </div>

            {/* Mempelai */}
            <div className="grid md:grid-cols-2 gap-6 pt-5 border-t border-[#EFECE5]">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Mempelai Pria</h3>
                <input
                  type="text"
                  value={editing.groom.nickname}
                  onChange={(e) =>
                    updateEditing({ groom: { ...editing.groom, nickname: e.target.value } })
                  }
                  placeholder="Nama panggilan (cth: Dimas)"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                />
                <input
                  type="text"
                  value={editing.groom.fullName}
                  onChange={(e) =>
                    updateEditing({ groom: { ...editing.groom, fullName: e.target.value } })
                  }
                  placeholder="Nama lengkap & gelar"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                />
                <input
                  type="text"
                  value={editing.groom.parentsLabel}
                  onChange={(e) =>
                    updateEditing({ groom: { ...editing.groom, parentsLabel: e.target.value } })
                  }
                  placeholder="Putra dari Bapak ... & Ibu ..."
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                />
                <input
                  type="text"
                  value={editing.groom.instagram}
                  onChange={(e) =>
                    updateEditing({ groom: { ...editing.groom, instagram: e.target.value } })
                  }
                  placeholder="@instagram"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                />
              </div>

              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Mempelai Wanita</h3>
                <input
                  type="text"
                  value={editing.bride.nickname}
                  onChange={(e) =>
                    updateEditing({ bride: { ...editing.bride, nickname: e.target.value } })
                  }
                  placeholder="Nama panggilan (cth: Nadia)"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                />
                <input
                  type="text"
                  value={editing.bride.fullName}
                  onChange={(e) =>
                    updateEditing({ bride: { ...editing.bride, fullName: e.target.value } })
                  }
                  placeholder="Nama lengkap & gelar"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                />
                <input
                  type="text"
                  value={editing.bride.parentsLabel}
                  onChange={(e) =>
                    updateEditing({ bride: { ...editing.bride, parentsLabel: e.target.value } })
                  }
                  placeholder="Putri dari Bapak ... & Ibu ..."
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                />
                <input
                  type="text"
                  value={editing.bride.instagram}
                  onChange={(e) =>
                    updateEditing({ bride: { ...editing.bride, instagram: e.target.value } })
                  }
                  placeholder="@instagram"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                />
              </div>
            </div>

            {/* Acara */}
            <div className="grid md:grid-cols-2 gap-6 pt-5 border-t border-[#EFECE5]">
              {(['akad', 'resepsi'] as const).map((key) => {
                const ev = editing[key];
                return (
                  <div key={key} className="space-y-3">
                    <h3 className="text-sm font-semibold">
                      {key === 'akad' ? 'Detail Akad / Pemberkatan' : 'Detail Resepsi'}
                    </h3>
                    <input
                      type="text"
                      value={ev.label}
                      onChange={(e) =>
                        updateEditing({ [key]: { ...ev, label: e.target.value } })
                      }
                      placeholder="Judul sesi acara"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="date"
                        value={ev.date}
                        onChange={(e) =>
                          updateEditing({ [key]: { ...ev, date: e.target.value } })
                        }
                        className="w-full px-2.5 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data"
                      />
                      <input
                        type="time"
                        value={ev.startTime}
                        onChange={(e) =>
                          updateEditing({ [key]: { ...ev, startTime: e.target.value } })
                        }
                        className="w-full px-2.5 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data"
                      />
                      <input
                        type="text"
                        value={ev.endTime}
                        onChange={(e) =>
                          updateEditing({ [key]: { ...ev, endTime: e.target.value } })
                        }
                        placeholder="Selesai"
                        className="w-full px-2.5 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data"
                      />
                    </div>
                    <input
                      type="text"
                      value={ev.venue}
                      onChange={(e) =>
                        updateEditing({ [key]: { ...ev, venue: e.target.value } })
                      }
                      placeholder="Nama gedung / venue"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                    />
                    <textarea
                      rows={2}
                      value={ev.address}
                      onChange={(e) =>
                        updateEditing({ [key]: { ...ev, address: e.target.value } })
                      }
                      placeholder="Alamat lengkap"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm resize-none"
                    />
                    <input
                      type="url"
                      value={ev.mapsUrl}
                      onChange={(e) =>
                        updateEditing({ [key]: { ...ev, mapsUrl: e.target.value } })
                      }
                      placeholder="Link Google Maps"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data"
                    />
                  </div>
                );
              })}
            </div>

            {/* Kutipan, Foto & Musik */}
            <div className="space-y-4 pt-5 border-t border-[#EFECE5]">
              <h3 className="text-sm font-semibold">Kutipan, Media &amp; Musik Latar</h3>
              <div className="grid sm:grid-cols-3 gap-4">
                <textarea
                  rows={2}
                  value={editing.quote.text}
                  onChange={(e) =>
                    updateEditing({ quote: { ...editing.quote, text: e.target.value } })
                  }
                  placeholder="Kutipan atau ayat"
                  className="sm:col-span-2 w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm resize-none"
                />
                <input
                  type="text"
                  value={editing.quote.source}
                  onChange={(e) =>
                    updateEditing({ quote: { ...editing.quote, source: e.target.value } })
                  }
                  placeholder="Sumber (cth: QS. Ar-Rum: 21)"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#4A463F]">
                    Foto Sampul / Hero URL
                  </label>
                  <input
                    type="text"
                    value={editing.heroPhoto}
                    onChange={(e) => updateEditing({ heroPhoto: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data"
                  />
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) updateEditing({ heroPhoto: e.target.value });
                    }}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#E5DFD5] text-xs text-[#57524A] bg-[#FAF9F6]"
                  >
                    <option value="">Atau pilih preset foto studio...</option>
                    {IMAGE_PRESET_OPTIONS.map((opt) => (
                      <option key={opt.url} value={opt.url}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#4A463F]">
                    Link Live Streaming (Opsional)
                  </label>
                  <input
                    type="url"
                    value={editing.liveStreamUrl}
                    onChange={(e) => updateEditing({ liveStreamUrl: e.target.value })}
                    placeholder="https://youtube.com/..."
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#4A463F]">
                  Link Foto Galeri (satu URL per baris)
                </label>
                <textarea
                  rows={3}
                  value={editing.galleryPhotos.join('\n')}
                  onChange={(e) =>
                    updateEditing({ galleryPhotos: e.target.value.split('\n') })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#4A463F]">
                    Preset Musik Latar
                  </label>
                  <select
                    value={editing.music.preset}
                    onChange={(e) => {
                      const preset = e.target.value as MusicPresetId;
                      const meta = MUSIC_PRESETS.find((m) => m.id === preset);
                      updateEditing({
                        music: {
                          ...editing.music,
                          preset,
                          title: meta?.title ?? editing.music.title,
                        },
                      });
                    }}
                    className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm bg-white"
                  >
                    {MUSIC_PRESETS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} — {m.mood}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#4A463F]">
                    URL Audio MP3 Kustom (Opsional)
                  </label>
                  <input
                    type="url"
                    value={editing.music.customUrl ?? ''}
                    onChange={(e) =>
                      updateEditing({
                        music: { ...editing.music, customUrl: e.target.value },
                      })
                    }
                    placeholder="Kosongkan untuk memakai musik bawaan"
                    className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data"
                  />
                </div>
              </div>
            </div>

            {/* Love Story */}
            <div className="space-y-3 pt-5 border-t border-[#EFECE5]">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Love Story</h3>
                <button
                  type="button"
                  onClick={addLoveStory}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#7D6540] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Cerita
                </button>
              </div>
              {editing.loveStory.map((story, idx) => (
                <div key={story.id} className="grid sm:grid-cols-[90px_1fr_auto] gap-2.5 items-start">
                  <input
                    type="text"
                    value={story.year}
                    onChange={(e) => {
                      const next = [...editing.loveStory];
                      next[idx] = { ...story, year: e.target.value };
                      updateEditing({ loveStory: next });
                    }}
                    placeholder="Tahun"
                    className="px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs font-mono-data"
                  />
                  <div className="space-y-2">
                    <input
                      type="text"
                      value={story.title}
                      onChange={(e) => {
                        const next = [...editing.loveStory];
                        next[idx] = { ...story, title: e.target.value };
                        updateEditing({ loveStory: next });
                      }}
                      placeholder="Judul momen"
                      className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                    />
                    <textarea
                      rows={2}
                      value={story.story}
                      onChange={(e) => {
                        const next = [...editing.loveStory];
                        next[idx] = { ...story, story: e.target.value };
                        updateEditing({ loveStory: next });
                      }}
                      placeholder="Kisah singkat"
                      className="w-full px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs resize-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateEditing({
                        loveStory: editing.loveStory.filter((s) => s.id !== story.id),
                      })
                    }
                    className="p-2 rounded-lg border border-[#E5DFD5] text-rose-700 hover:bg-rose-50 cursor-pointer"
                    aria-label="Hapus cerita"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Rekening & Alamat Kado */}
            <div className="space-y-4 pt-5 border-t border-[#EFECE5]">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Rekening Bank &amp; Kado Fisik</h3>
                <button
                  type="button"
                  onClick={addBankAccount}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#7D6540] hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Tambah Rekening
                </button>
              </div>

              <div className="space-y-2.5">
                {editing.bankAccounts.map((bank, idx) => (
                  <div
                    key={bank.id}
                    className="grid sm:grid-cols-[120px_1fr_1fr_auto] gap-2.5 items-center"
                  >
                    <input
                      type="text"
                      value={bank.bankName}
                      onChange={(e) => {
                        const next = [...editing.bankAccounts];
                        next[idx] = { ...bank, bankName: e.target.value };
                        updateEditing({ bankAccounts: next });
                      }}
                      placeholder="Bank"
                      className="px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                    />
                    <input
                      type="text"
                      value={bank.accountNumber}
                      onChange={(e) => {
                        const next = [...editing.bankAccounts];
                        next[idx] = { ...bank, accountNumber: e.target.value };
                        updateEditing({ bankAccounts: next });
                      }}
                      placeholder="Nomor Rekening"
                      className="px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm font-mono-data"
                    />
                    <input
                      type="text"
                      value={bank.accountHolder}
                      onChange={(e) => {
                        const next = [...editing.bankAccounts];
                        next[idx] = { ...bank, accountHolder: e.target.value };
                        updateEditing({ bankAccounts: next });
                      }}
                      placeholder="Atas Nama"
                      className="px-3 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateEditing({
                          bankAccounts: editing.bankAccounts.filter((b) => b.id !== bank.id),
                        })
                      }
                      className="p-2 rounded-lg border border-[#E5DFD5] text-rose-700 hover:bg-rose-50 cursor-pointer"
                      aria-label="Hapus rekening"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              <div className="grid sm:grid-cols-3 gap-3 pt-2">
                <input
                  type="text"
                  value={editing.giftAddress.recipient}
                  onChange={(e) =>
                    updateEditing({
                      giftAddress: { ...editing.giftAddress, recipient: e.target.value },
                    })
                  }
                  placeholder="Nama penerima kado"
                  className="px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                />
                <input
                  type="text"
                  value={editing.giftAddress.phone}
                  onChange={(e) =>
                    updateEditing({
                      giftAddress: { ...editing.giftAddress, phone: e.target.value },
                    })
                  }
                  placeholder="No. telepon penerima"
                  className="px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                />
                <input
                  type="text"
                  value={editing.giftAddress.address}
                  onChange={(e) =>
                    updateEditing({
                      giftAddress: { ...editing.giftAddress, address: e.target.value },
                    })
                  }
                  placeholder="Alamat kirim kado fisik"
                  className="px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-sm"
                />
              </div>
            </div>

            {/* 2-Link & Kode Akses Dashboard Klien */}
            <div className="space-y-3 pt-5 border-t border-[#EFECE5]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-[#7D6540]" />
                  <h3 className="text-sm font-semibold">
                    Link Dashboard Klien &amp; Kode Akses Privat
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    updateEditing({ clientAccessKey: generateClientAccessKey() });
                    showToast('Kode akses baru dibuat. Simpan undangan agar berlaku.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#D8D1C6] text-xs font-medium text-[#4A463F] hover:bg-[#F5F3EE] cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Reset Kode Akses
                </button>
              </div>
              <p className="text-xs text-[#665F55]">
                Link ini hanya untuk mempelai melihat daftar hadir/RSVP, menambahkan nama tamu,
                dan mengirim link WhatsApp personal tanpa akses ke panel admin.
              </p>
              <div className="grid sm:grid-cols-[1fr_auto] gap-2.5 items-center">
                <input
                  type="text"
                  readOnly
                  value={buildClientDashboardUrl(
                    slugify(
                      editing.slug ||
                        `${editing.groom.nickname}-${editing.bride.nickname}` ||
                        'slug-undangan'
                    ),
                    editing.clientAccessKey ?? ''
                  )}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] bg-[#FAF9F6] text-xs font-mono-data text-[#4A463F]"
                />
                <button
                  type="button"
                  onClick={() => {
                    const url = buildClientDashboardUrl(
                      slugify(
                        editing.slug ||
                          `${editing.groom.nickname}-${editing.bride.nickname}` ||
                          'slug-undangan'
                      ),
                      editing.clientAccessKey ?? ''
                    );
                    void handleCopy('editor-dash-url', url, 'Link Dashboard Klien tersalin.');
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[#7D6540]/40 bg-[#7D6540]/10 text-[#5E4A2C] text-xs font-medium hover:bg-[#7D6540]/20 cursor-pointer whitespace-nowrap"
                >
                  {copiedKey === 'editor-dash-url' ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  Salin Link Klien
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-5 border-t border-[#EFECE5]">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-5 py-2.5 rounded-lg border border-[#D8D1C6] text-sm font-medium hover:bg-[#F5F3EE] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-sm font-medium hover:bg-[#2F2D29] cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Simpan Undangan
              </button>
            </div>
          </form>
        )}

              {/* 7. BULK GUEST LINK GENERATOR (STAND-ALONE) */}
              {activeSection === 'generator' && (
                <section className="grid lg:grid-cols-12 gap-5 items-start text-[#F5F2EB]">
                  <div className="lg:col-span-5 bg-[#141210] rounded-2xl border border-[#24211D] p-5 sm:p-6 space-y-4">
                    <div className="space-y-1">
                      <h2 className="font-display text-2xl font-medium">Generator Link Tamu</h2>
                      <p className="text-xs text-[#8C8375] leading-relaxed">
                        Masukkan banyak nama tamu (satu per baris) untuk membuat link personal dan teks
                        pengantar WhatsApp otomatis.
                      </p>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#C4BCB0]">Pilih Undangan</label>
                      <select
                        value={genSlug}
                        onChange={(e) => setGenSlug(e.target.value)}
                        className="w-full px-3 py-2.5 rounded-xl border border-[#2C2822] text-xs bg-[#1A1815] text-[#F5F2EB] focus:outline-none focus:border-[#D4B475]"
                      >
                        {db.invitations.map((inv) => (
                          <option key={inv.id} value={inv.slug}>
                            {inv.groom.nickname} &amp; {inv.bride.nickname} (/{inv.slug})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#C4BCB0]">
                        Daftar Nama Tamu (pisahkan dengan baris baru)
                      </label>
                      <textarea
                        rows={5}
                        value={guestLines}
                        onChange={(e) => setGuestLines(e.target.value)}
                        placeholder={'Budi Santoso\nRani Prameswari\nKeluarga Besar Bapak Adi'}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#2C2822] bg-[#1A1815] text-xs text-[#F5F2EB] placeholder:text-[#635E54] leading-relaxed focus:outline-none focus:border-[#D4B475]"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#C4BCB0]">
                        Template Pesan WhatsApp
                      </label>
                      <textarea
                        rows={7}
                        value={waTemplate}
                        onChange={(e) => setWaTemplate(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl border border-[#2C2822] bg-[#1A1815] text-xs text-[#F5F2EB] leading-relaxed focus:outline-none focus:border-[#D4B475]"
                      />
                      <p className="text-[11px] text-[#7D7568] font-mono-data">
                        Variabel: {'{nama_tamu}'} · {'{mempelai}'} · {'{tanggal}'} · {'{link}'}
                      </p>
                    </div>
                  </div>

                  <div className="lg:col-span-7 bg-[#141210] rounded-2xl border border-[#24211D] overflow-hidden">
                    <div className="p-5 border-b border-[#221F1B] flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-display text-2xl font-medium text-[#F5F2EB]">
                          Hasil Link ({generatedGuests.length} Tamu)
                        </h3>
                        <p className="text-xs text-[#8C8375]">
                          Siap disalin atau langsung dikirim ke WhatsApp tamu.
                        </p>
                      </div>

                      {generatedGuests.length > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(
                              'all-links',
                              generatedGuests.map((g) => `${g.name}: ${g.link}`).join('\n'),
                              'Semua link tamu tersalin.'
                            )
                          }
                          className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#2C2822] bg-[#181614] text-xs font-medium text-[#D4B475] hover:bg-[#221F1B] cursor-pointer"
                        >
                          {copiedKey === 'all-links' ? (
                            <Check className="w-3.5 h-3.5 text-[#D4B475]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          Salin Semua Link
                        </button>
                      )}
                    </div>

                    {generatedGuests.length === 0 ? (
                      <div className="p-10 text-center text-xs text-[#8C8375]">
                        Ketik minimal satu nama tamu di sebelah kiri untuk menghasilkan tautan.
                      </div>
                    ) : (
                      <div className="divide-y divide-[#1E1C18]">
                        {generatedGuests.map((g) => (
                          <div
                            key={g.id}
                            className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-[#181614] transition-colors"
                          >
                            <div className="min-w-0 space-y-1">
                              <p className="text-sm font-medium text-[#F5F2EB]">{g.name}</p>
                              <p className="text-xs font-mono-data text-[#8C8375] truncate">{g.link}</p>
                            </div>

                            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopy(`link-${g.id}`, g.link, `Link untuk ${g.name} tersalin.`)
                                }
                                className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-[#2C2822] bg-[#181614] text-xs text-[#E5DEC9] hover:bg-[#221F1B] cursor-pointer whitespace-nowrap"
                              >
                                {copiedKey === `link-${g.id}` ? (
                                  <Check className="w-3.5 h-3.5 text-[#D4B475]" />
                                ) : (
                                  <Link2 className="w-3.5 h-3.5 text-[#D4B475]" />
                                )}
                                Salin Link
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopy(
                                    `wa-${g.id}`,
                                    g.waText,
                                    `Teks WhatsApp untuk ${g.name} tersalin.`
                                  )
                                }
                                className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-[#2C2822] bg-[#181614] text-xs text-[#E5DEC9] hover:bg-[#221F1B] cursor-pointer whitespace-nowrap"
                              >
                                {copiedKey === `wa-${g.id}` ? (
                                  <Check className="w-3.5 h-3.5 text-[#D4B475]" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                                Teks WA
                              </button>

                              <a
                                href={g.waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-medium hover:bg-emerald-500/20 whitespace-nowrap"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                Kirim WA
                              </a>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )}

          {/* 8. RSVP LIST (STAND-ALONE) */}
          {activeSection === 'rsvps' && (
                <section className="space-y-5 text-[#F5F2EB]">
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
                    {[
                      { label: 'Total Ucapan', value: rsvpStats.totalEntries },
                      { label: 'Konfirmasi Hadir', value: rsvpStats.hadir },
                      { label: 'Estimasi Jumlah Tamu', value: rsvpStats.totalPeople },
                      { label: 'Tidak Hadir / Ragu', value: rsvpStats.tidakHadir + rsvpStats.ragu },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="bg-[#141210] rounded-2xl border border-[#24211D] p-4 sm:p-5 space-y-1"
                      >
                        <p className="text-xs text-[#8C8375]">{stat.label}</p>
                        <p className="font-sans text-2xl font-semibold tabular-nums text-[#F5F2EB]">
                          {stat.value}
                        </p>
                      </div>
                    ))}
                  </div>

                  <div className="bg-[#141210] rounded-2xl border border-[#24211D] overflow-hidden">
                    <div className="p-5 border-b border-[#221F1B] flex flex-wrap items-center justify-between gap-3">
                      <h2 className="font-display text-2xl font-medium text-[#F5F2EB]">
                        Daftar RSVP &amp; Ucapan
                      </h2>
                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={rsvpSlugFilter}
                          onChange={(e) => setRsvpSlugFilter(e.target.value)}
                          className="h-8 px-3 rounded-lg border border-[#2C2822] text-xs bg-[#1A1815] text-[#F5F2EB]"
                        >
                          <option value="all">Semua Undangan</option>
                          {db.invitations.map((inv) => (
                            <option key={inv.slug} value={inv.slug}>
                              /{inv.slug}
                            </option>
                          ))}
                        </select>
                        <select
                          value={rsvpStatusFilter}
                          onChange={(e) => setRsvpStatusFilter(e.target.value)}
                          className="h-8 px-3 rounded-lg border border-[#2C2822] text-xs bg-[#1A1815] text-[#F5F2EB]"
                        >
                          <option value="all">Semua Status</option>
                          <option value="Hadir">Hadir</option>
                          <option value="Tidak Hadir">Tidak Hadir</option>
                          <option value="Masih Ragu">Masih Ragu</option>
                        </select>
                      </div>
                    </div>

                    {filteredRsvps.length === 0 ? (
                      <div className="p-10 text-center text-xs text-[#8C8375]">
                        Belum ada data RSVP yang cocok dengan filter ini.
                      </div>
                    ) : (
                      <div className="divide-y divide-[#1E1C18]">
                        {filteredRsvps.map((r: RsvpEntry) => (
                          <div
                            key={r.id}
                            className="p-4 sm:p-5 flex items-start justify-between gap-4 hover:bg-[#181614] transition-colors"
                          >
                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <p className="text-sm font-medium text-[#F5F2EB]">{r.guestName}</p>
                                <span className="text-xs text-[#8C8375]">
                                  · <span className="font-mono-data">/{r.invitationSlug}</span> ·{' '}
                                  <span className="text-[#D4B475]">{r.status}</span>
                                  {r.status === 'Hadir' ? ` (${r.guestCount} orang)` : ''}
                                </span>
                              </div>
                              <p className="text-xs sm:text-sm text-[#C4BCB0] leading-relaxed">
                                {r.message}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteRsvp(r.id);
                                showToast('Ucapan dihapus.');
                              }}
                              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#2C2822] bg-[#181614] text-rose-400 hover:bg-rose-500/10 hover:border-rose-500/30 cursor-pointer shrink-0"
                              aria-label="Hapus ucapan"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>
              )}

        {/* 9. BACKUP / IMPORT JSON (STAND-ALONE) */}
        {activeSection === 'backup' && (
          <section className="grid md:grid-cols-2 gap-6 items-start">
            <div className="bg-[#141210] rounded-2xl border border-[#24211D] p-6 sm:p-7 space-y-5 text-[#F5F2EB]">
              <div className="space-y-1">
                <h2 className="font-display text-2xl font-medium">Export &amp; Import Backup</h2>
                <p className="text-xs text-[#8C8375] leading-relaxed">
                  Simpan seluruh data katalog tema, undangan klien, dan ucapan RSVP ke file JSON
                  lokal untuk pencadangan atau migrasi.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => {
                    downloadJsonBackup(db);
                    showToast('File backup JSON berhasil diunduh.', 'success');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#D4B475] text-[#0D0C0B] text-xs font-semibold hover:bg-[#E0C38A] cursor-pointer shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  Export JSON Backup
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#2F2B25] bg-[#1A1815] text-[#F5F2EB] text-xs font-medium hover:bg-[#25221D] cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  Import JSON
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileImport}
                  className="hidden"
                />
              </div>

              {importError && (
                <p className="text-xs text-rose-300 bg-rose-950/40 border border-rose-500/30 rounded-xl p-3">
                  {importError}
                </p>
              )}

              <div className="pt-4 border-t border-[#221F1B] flex items-center justify-between gap-4">
                <p className="text-xs text-[#8C8375]">
                  Ingin mengembalikan contoh data awal YouthCreative?
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onResetDatabase();
                    showToast('Data dikembalikan ke contoh awal.', 'info');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#2F2B25] text-xs font-medium text-[#C4BCB0] hover:text-[#F5F2EB] hover:bg-[#1A1815] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo
                </button>
              </div>
            </div>

            <div className="bg-[#141210] rounded-2xl border border-[#24211D] p-6 sm:p-7 space-y-4 text-[#F5F2EB]">
              <div className="space-y-1">
                <h3 className="font-display text-2xl font-medium">Status Database &amp; Sinkronisasi</h3>
                <p className="text-xs text-[#8C8375] leading-relaxed">
                  Ringkasan data pesanan Supabase dan katalog tema lokal YouthCreative:
                </p>
              </div>

              <div className="space-y-2 text-xs font-mono-data text-[#C4BCB0] bg-[#12100E] border border-[#221F1B] rounded-xl p-4">
                <p>orders       → {orders.length} pesanan ({adminSession.configuredViaEnv ? 'Supabase' : 'Demo Preview'})</p>
                <p>themes       → {db.themes.length} baris</p>
                <p>invitations  → {db.invitations.length} baris</p>
                <p>rsvps        → {db.rsvps.length} baris</p>
                <p>schemaVersion → v{db.schemaVersion}</p>
              </div>
            </div>
          </section>
        )}

        {/* 10. ACCOUNT & SECURITY (STAND-ALONE) */}
        {activeSection === 'account' && (
          <div className="max-w-2xl bg-[#141210] rounded-2xl border border-[#24211D] p-6 sm:p-8 space-y-6 text-[#F5F2EB]">
            <div className="space-y-1">
              <h3 className="font-display text-2xl font-medium text-[#F5F2EB]">
                Pengaturan Akun &amp; Keamanan Admin
              </h3>
              <p className="text-xs text-[#8C8375]">
                Informasi otentikasi login studio YouthCreative dan hak akses panel admin.
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-[#181614] border border-[#26231E] space-y-1">
                <span className="text-[11px] text-[#8C8375]">Email Login Aktif</span>
                <p className="text-sm font-medium text-[#F5F2EB]">{adminSession.email}</p>
              </div>

              <div className="p-4 rounded-xl bg-[#181614] border border-[#26231E] space-y-2">
                <span className="text-[11px] text-[#8C8375]">Metode Otentikasi</span>
                <div>
                  <span className="inline-block px-2.5 py-1 rounded-md text-xs font-semibold bg-[#D4B475]/15 text-[#D4B475] border border-[#D4B475]/30">
                    {adminSession.configuredViaEnv
                      ? 'Supabase Auth (signInWithPassword)'
                      : 'Demo Preview Mode (AI Studio)'}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-[#221F1B] flex items-center justify-between">
                <p className="text-xs text-[#8C8375]">Keluar dari sesi admin saat ini</p>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300 text-xs font-medium hover:bg-rose-500/20 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Logout Sekarang
                </button>
              </div>
            </div>
          </div>
        )}
        </main>

        {/* Mobile Bottom Navigation Bar */}
        <nav
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#12100E]/95 backdrop-blur-md border-t border-[#221F1B] grid grid-cols-5 h-16 px-1"
          aria-label="Navigasi Mobile"
        >
          {(
            [
              { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard },
              { id: 'orders', label: 'Pesanan', icon: ShoppingBag, badge: orderStats.baru },
              { id: 'website', label: 'Website', icon: Globe },
              { id: 'invitations', label: 'Undangan', icon: Link2 },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigateToSection(item.id)}
                className={`flex flex-col items-center justify-center gap-1 text-[10px] font-medium cursor-pointer transition-colors ${
                  active ? 'text-[#D4B475]' : 'text-[#8C8375] hover:text-[#F5F2EB]'
                }`}
              >
                <span className="relative inline-flex">
                  <Icon className="w-4 h-4" />
                  {'badge' in item && item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 px-1 min-w-[15px] h-[15px] rounded-full bg-amber-500 text-[#0D0C0B] text-[9px] font-bold flex items-center justify-center leading-none">
                      {item.badge}
                    </span>
                  ) : null}
                </span>
                <span>{item.label}</span>
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="flex flex-col items-center justify-center gap-1 text-[10px] font-medium cursor-pointer text-[#8C8375] hover:text-[#F5F2EB] transition-colors"
          >
            <Menu className="w-4 h-4" />
            <span>Semua</span>
          </button>
        </nav>
      </div>

      {/* Order Detail Modal */}
      <OrderDetailModal
        order={selectedOrderDetail}
        onClose={() => setSelectedOrderDetail(null)}
        onUpdateStatus={handleUpdateOrderStatus}
        getWhatsAppUrl={getWhatsAppUrl}
      />

      {/* Order Delete Confirmation Modal */}
      <OrderDeleteModal
        order={orderToDelete}
        onClose={() => setOrderToDelete(null)}
        onConfirm={() => void handleConfirmDeleteOrder()}
        deleting={deletingOrder}
      />
    </div>
  );
};
