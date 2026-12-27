import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Database,
  Download,
  ExternalLink,
  Globe,
  KeyRound,
  LayoutDashboard,
  Link2,
  Loader2,
  LogOut,
  MessageCircle,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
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

interface AdminPanelProps {
  db: AppDatabase;
  onSaveSiteContent: (content: SiteContent) => void;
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

type AdminTab = 'orders' | 'invitations' | 'website' | 'designer' | 'generator' | 'rsvps' | 'backup';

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
    packageTier: 'Eksklusif',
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
  onUpdateSession,
  onLogout,
}) => {
  const siteContent = useMemo(() => mergeSiteContent(db.siteContent), [db.siteContent]);
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [editing, setEditing] = useState<Invitation | null>(null);
  const [originalSlug, setOriginalSlug] = useState<string | null>(null);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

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

  // Orders state (Pure Supabase)
  const [orders, setOrders] = useState<OrderItem[]>([]);
  const [ordersLoading, setOrdersLoading] = useState(false);
  const [ordersError, setOrdersError] = useState<string>('');
  const [orderSearch, setOrderSearch] = useState('');
  const [orderStatusFilter, setOrderStatusFilter] = useState<string>('all');

  const fetchOrders = async () => {
    setOrdersLoading(true);
    setOrdersError('');
    try {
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
  }, []);

  const handleUpdateOrderStatus = async (id: string, newStatus: OrderItem['status']) => {
    if (!supabase) {
      showToast('Koneksi Supabase belum terkonfigurasi.');
      return;
    }
    const previousStatus = orders.find((o) => o.id === id)?.status;
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: newStatus } : o)));

    const { error } = await supabase.from('orders').update({ status: newStatus }).eq('id', id);
    if (error) {
      if (previousStatus) {
        setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, status: previousStatus } : o)));
      }
      showToast(`Gagal update status: ${error.message}`);
    } else {
      showToast(`Status pesanan berhasil diubah ke "${newStatus}".`);
    }
  };

  const handleDeleteOrder = async (id: string) => {
    if (!window.confirm('Yakin ingin menghapus pesanan ini secara permanen dari database Supabase?')) return;
    if (!supabase) {
      showToast('Koneksi Supabase belum terkonfigurasi.');
      return;
    }
    const previousOrders = [...orders];
    setOrders((prev) => prev.filter((o) => o.id !== id));

    const { error } = await supabase.from('orders').delete().eq('id', id);
    if (error) {
      setOrders(previousOrders);
      showToast(`Gagal menghapus pesanan: ${error.message}`);
    } else {
      showToast('Pesanan berhasil dihapus dari Supabase.');
    }
  };

  const filteredOrders = useMemo(() => {
    return orders
      .filter((o) => {
        if (orderStatusFilter === 'all') return true;
        return o.status === orderStatusFilter;
      })
      .filter((o) => {
        if (!orderSearch.trim()) return true;
        const q = orderSearch.toLowerCase();
        return (
          o.nama_klien.toLowerCase().includes(q) ||
          o.tema_pilihan.toLowerCase().includes(q) ||
          o.no_wa.toLowerCase().includes(q)
        );
      });
  }, [orders, orderStatusFilter, orderSearch]);

  const orderStats = useMemo(() => {
    return {
      total: orders.length,
      baru: orders.filter((o) => o.status === 'Pesanan Baru').length,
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

  // Change password modal state
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [pwEmail, setPwEmail] = useState(adminSession.email === 'admin' ? '' : adminSession.email);
  const [pwError, setPwError] = useState('');
  const [pwSubmitting, setPwSubmitting] = useState(false);

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError('');
    if (!currentPassword) {
      setPwError('Masukkan password lama Anda.');
      return;
    }
    if (newPassword.length < 8) {
      setPwError('Password baru minimal 8 karakter.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      setPwError('Konfirmasi password baru tidak cocok.');
      return;
    }
    setPwSubmitting(true);
    try {
      const res = await fetch('/api/admin/change-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminSession.token}`,
        },
        body: JSON.stringify({
          currentPassword,
          newPassword,
          email: pwEmail.trim().toLowerCase(),
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        email?: string;
        expiresAt?: number;
        code?: string;
        error?: string;
      };
      if (!res.ok) {
        if (data.code === 'SESSION_EXPIRED') {
          onLogout();
          return;
        }
        setPwError(data.error || 'Gagal mengganti password.');
        return;
      }
      if (data.token) {
        onUpdateSession({
          ...adminSession,
          token: data.token,
          email: data.email || pwEmail.trim().toLowerCase() || 'admin',
          expiresAt: typeof data.expiresAt === 'number' ? data.expiresAt : adminSession.expiresAt,
        });
      }
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      setShowPasswordModal(false);
      showToast('Password admin berhasil diperbarui.');
    } catch {
      setPwError('Gagal terhubung ke server.');
    } finally {
      setPwSubmitting(false);
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((prev) => (prev === msg ? null : prev)), 2800);
  };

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
    <div className="min-h-screen bg-[#F5F3EE] text-[#181715]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 bg-[#FAF9F6] border-b border-[#E5DFD5]">
        <div className="max-w-6xl mx-auto px-5 sm:px-8 h-16 flex items-center justify-between gap-6">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#57524A] hover:text-[#181715] cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              Katalog
            </button>
            <span className="text-[#D8D1C6]" aria-hidden="true">
              /
            </span>
            <h1 className="font-display text-xl sm:text-2xl font-semibold truncate inline-flex items-center gap-2">
              {siteContent.studioLogoUrl && (
                <img
                  src={siteContent.studioLogoUrl}
                  alt={`Logo ${siteContent.studioName || STUDIO_NAME}`}
                  referrerPolicy="no-referrer"
                  className="h-6 sm:h-7 w-auto max-w-[56px] object-contain shrink-0"
                />
              )}
              <span className="truncate">{siteContent.studioName || STUDIO_NAME} Admin</span>
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                setActiveTab('invitations');
                handleStartCreate();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs font-medium hover:bg-[#2F2D29] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" />
              Undangan Baru
            </button>

            {!adminSession.configuredViaEnv && (
              <button
                type="button"
                onClick={() => {
                  setPwError('');
                  setCurrentPassword('');
                  setNewPassword('');
                  setConfirmNewPassword('');
                  setPwEmail(adminSession.email === 'admin' ? '' : adminSession.email);
                  setShowPasswordModal(true);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#D8D1C6] bg-white text-[#3E3A34] text-xs font-medium hover:bg-[#EFECE5] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                title="Ubah Password Admin"
              >
                <KeyRound className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Password</span>
              </button>
            )}

            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-[#E5CFCB] bg-white text-rose-700 text-xs font-medium hover:bg-rose-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Keluar & Kunci Panel Admin"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Keluar</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-5 sm:px-8 py-8 space-y-6">
        {/* Sub-navigation Tabs */}
        <div
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#EAE6DC] border border-[#DDD7CB] overflow-x-auto max-w-full"
          role="tablist"
        >
          {(
            [
              { id: 'orders', label: `Pesanan (${orderStats.total})`, icon: ShoppingBag },
              { id: 'website', label: 'Edit Website', icon: Globe },
              { id: 'invitations', label: `Undangan (${db.invitations.length})`, icon: Link2 },
              { id: 'designer', label: 'Studio Desain (Canva)', icon: Sparkles },
              { id: 'generator', label: 'Generator Link Tamu', icon: MessageCircle },
              { id: 'rsvps', label: `RSVP (${db.rsvps.length})`, icon: MessageSquare },
              { id: 'backup', label: 'Backup JSON', icon: Database },
            ] as const
          ).map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (tab.id !== 'invitations' && tab.id !== 'designer') setEditing(null);
                }}
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-white text-[#181715] shadow-xs'
                    : 'text-[#5C574E] hover:text-[#181715]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Toast feedback */}
        {toast && (
          <div className="px-4 py-3 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs flex items-center gap-2 animate-fade-in">
            <Check className="w-4 h-4 text-[#C5A880] shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* TAB 0: ORDERS WORKSPACE */}
        {activeTab === 'orders' && (
          <section className="bg-white rounded-xl border border-[#E5DFD5] overflow-hidden space-y-6">
            <div className="p-5 sm:p-6 border-b border-[#E5DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-medium">Daftar Pesanan Masuk (Supabase)</h2>
                <p className="text-xs text-[#665F55]">
                  Kelola pesanan dari calon klien, perbarui status, dan hubungi via WhatsApp.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 text-[#8C8375] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    placeholder="Cari nama, tema, No. WA..."
                    className="w-full sm:w-56 pl-9 pr-3 py-2 rounded-lg border border-[#D8D1C6] text-xs focus:outline-none focus:border-[#7D6540]"
                  />
                </div>

                <select
                  value={orderStatusFilter}
                  onChange={(e) => setOrderStatusFilter(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-[#D8D1C6] text-xs bg-white text-[#181715]"
                >
                  <option value="all">Semua Status</option>
                  <option value="Pesanan Baru">Pesanan Baru</option>
                  <option value="Menunggu DP">Menunggu DP</option>
                  <option value="Diproses">Diproses</option>
                  <option value="Selesai">Selesai</option>
                </select>

                <button
                  type="button"
                  onClick={() => void fetchOrders()}
                  className="p-2 rounded-lg border border-[#D8D1C6] bg-white hover:bg-[#FAF9F6] text-[#57524A] cursor-pointer"
                  title="Muat Ulang Pesanan"
                >
                  <RefreshCw className={`w-4 h-4 ${ordersLoading ? 'animate-spin' : ''}`} />
                </button>
              </div>
            </div>

            {/* Summary Stat Cards */}
            <div className="px-5 sm:px-6 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="p-4 rounded-xl bg-[#FAF9F6] border border-[#E5DFD5] space-y-1">
                <p className="text-xs text-[#665F55]">Total Pesanan</p>
                <p className="font-display text-2xl font-semibold text-[#181715]">{orderStats.total}</p>
              </div>
              <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200 space-y-1">
                <p className="text-xs text-amber-800">Pesanan Baru</p>
                <p className="font-display text-2xl font-semibold text-amber-900">{orderStats.baru}</p>
              </div>
              <div className="p-4 rounded-xl bg-blue-50/60 border border-blue-200 space-y-1">
                <p className="text-xs text-blue-800">Sedang Dikerjakan</p>
                <p className="font-display text-2xl font-semibold text-blue-900">{orderStats.diproses}</p>
              </div>
              <div className="p-4 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1">
                <p className="text-xs text-emerald-800">Selesai</p>
                <p className="font-display text-2xl font-semibold text-emerald-900">{orderStats.selesai}</p>
              </div>
            </div>

            {ordersError && (
              <div className="mx-5 sm:mx-6 p-4 rounded-xl border border-amber-300 bg-amber-50 text-xs text-amber-900 flex items-center justify-between gap-3">
                <span className="leading-relaxed">{ordersError}</span>
                <button
                  type="button"
                  onClick={() => void fetchOrders()}
                  className="px-3 py-1.5 rounded-lg bg-amber-200/80 hover:bg-amber-300 text-xs font-medium cursor-pointer shrink-0"
                >
                  Muat Ulang
                </button>
              </div>
            )}

            {ordersLoading ? (
              <div className="p-12 text-center text-xs text-[#665F55] flex items-center justify-center gap-2">
                <Loader2 className="w-4 h-4 animate-spin" /> Memuat data pesanan dari Supabase...
              </div>
            ) : filteredOrders.length === 0 ? (
              <div className="p-12 text-center text-xs text-[#665F55]">
                Belum ada pesanan yang ditemukan.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[760px]">
                  <thead>
                    <tr className="border-b border-[#E5DFD5] text-xs text-[#665F55] bg-[#FAF9F6]">
                      <th className="py-3 px-5 font-medium">Klien &amp; WhatsApp</th>
                      <th className="py-3 px-5 font-medium">Paket &amp; Tema</th>
                      <th className="py-3 px-5 font-medium">Tanggal Acara</th>
                      <th className="py-3 px-5 font-medium">Catatan</th>
                      <th className="py-3 px-5 font-medium">Status</th>
                      <th className="py-3 px-5 font-medium text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE5] text-sm">
                    {filteredOrders.map((ord) => {
                      const waChatUrl = `https://wa.me/${ord.no_wa.replace(/\D/g, '')}?text=${encodeURIComponent(
                        `Halo ${ord.nama_klien}, terima kasih telah memesan undangan digital di ${siteContent.studioName || STUDIO_NAME} untuk tema ${ord.tema_pilihan}. Berikut kami informasikan detail kelanjutan proses pemesanannya.`
                      )}`;
                      return (
                        <tr key={ord.id} className="hover:bg-[#FAF9F6]">
                          <td className="py-3.5 px-5">
                            <p className="font-medium text-[#181715]">{ord.nama_klien}</p>
                            <p className="font-mono-data text-xs text-[#665F55]">{ord.no_wa}</p>
                          </td>
                          <td className="py-3.5 px-5">
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-semibold bg-[#EAE6DC] text-[#4A463F] mb-1">
                              {ord.paket_pilihan}
                            </span>
                            <p className="text-xs font-medium text-[#181715]">{ord.tema_pilihan}</p>
                          </td>
                          <td className="py-3.5 px-5 font-mono-data text-xs text-[#4A463F]">
                            {ord.tanggal_acara}
                          </td>
                          <td className="py-3.5 px-5 text-xs text-[#57524A] max-w-xs truncate">
                            {ord.catatan || '-'}
                          </td>
                          <td className="py-3.5 px-5">
                            <select
                              value={ord.status}
                              onChange={(e) =>
                                void handleUpdateOrderStatus(
                                  ord.id,
                                  e.target.value as OrderItem['status']
                                )
                              }
                              className={`px-2.5 py-1 rounded-lg text-xs font-medium border focus:outline-none cursor-pointer ${
                                ord.status === 'Pesanan Baru'
                                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                                  : ord.status === 'Menunggu DP'
                                    ? 'bg-purple-50 text-purple-800 border-purple-300'
                                    : ord.status === 'Diproses'
                                      ? 'bg-blue-50 text-blue-800 border-blue-300'
                                      : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              }`}
                            >
                              <option value="Pesanan Baru">Pesanan Baru</option>
                              <option value="Menunggu DP">Menunggu DP</option>
                              <option value="Diproses">Diproses</option>
                              <option value="Selesai">Selesai</option>
                            </select>
                          </td>
                          <td className="py-3.5 px-5 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <a
                                href={waChatUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-medium hover:bg-emerald-100"
                                title="Chat WA ke klien"
                              >
                                <MessageCircle className="w-3.5 h-3.5" />
                                Chat WA
                              </a>
                              <button
                                type="button"
                                onClick={() => void handleDeleteOrder(ord.id)}
                                className="p-1.5 rounded-md border border-[#E5DFD5] text-rose-700 hover:bg-rose-50 cursor-pointer"
                                title="Hapus pesanan"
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

        {/* TAB: EDIT SELURUH WEBSITE (MANUAL) */}
        {activeTab === 'website' && (
          <SiteContentEditor
            siteContent={siteContent}
            themes={db.themes}
            invitations={db.invitations}
            onSaveSiteContent={onSaveSiteContent}
            onSaveTheme={onSaveTheme}
            onDeleteTheme={onDeleteTheme}
            onPreviewHome={onNavigateHome}
            onNotify={showToast}
          />
        )}

        {/* TAB DESIGNER STUDIO (CANVA-STYLE) */}
        {activeTab === 'designer' && (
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
        )}

        {/* TAB 1: INVITATIONS LIST OR EDITOR */}
        {activeTab === 'invitations' && !editing && (
          <section className="bg-white rounded-xl border border-[#E5DFD5] overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[#E5DFD5] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-medium">Daftar Undangan Klien</h2>
                <p className="text-xs text-[#665F55]">
                  Kelola slug URL, tema, detail acara, rekening bank, dan musik setiap klien.
                </p>
              </div>
            </div>

            {db.invitations.length === 0 ? (
              <div className="p-12 text-center space-y-4">
                <p className="text-sm text-[#665F55]">Belum ada undangan klien tersimpan.</p>
                <button
                  type="button"
                  onClick={handleStartCreate}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs font-medium cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Buat Undangan Pertama
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[680px]">
                  <thead>
                    <tr className="border-b border-[#E5DFD5] text-xs text-[#665F55] bg-[#FAF9F6]">
                      <th className="py-3 px-5 font-medium">Mempelai &amp; Slug</th>
                      <th className="py-3 px-5 font-medium">Tema</th>
                      <th className="py-3 px-5 font-medium">Paket</th>
                      <th className="py-3 px-5 font-medium">Tanggal Acara</th>
                      <th className="py-3 px-5 font-medium text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EFECE5] text-sm">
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
                        <tr key={inv.id} className="hover:bg-[#FAF9F6]">
                          <td className="py-3.5 px-5">
                            <p className="font-medium text-[#181715]">
                              {inv.groom.nickname} &amp; {inv.bride.nickname}
                            </p>
                            <p className="font-mono-data text-xs text-[#665F55]">/{inv.slug}</p>
                            <p className="text-[11px] text-[#7D6540] mt-0.5 font-mono-data">
                              {(inv.guestList ?? []).length} tamu ·{' '}
                              {db.rsvps.filter((r) => r.invitationSlug === inv.slug).length} RSVP
                            </p>
                          </td>
                          <td className="py-3.5 px-5 text-xs text-[#4A463F]">
                            {theme?.name ?? inv.themeId}
                          </td>
                          <td className="py-3.5 px-5 text-xs text-[#57524A]">
                            {inv.packageTier}
                          </td>
                          <td className="py-3.5 px-5 font-mono-data text-xs text-[#4A463F]">
                            {formatShortDate(inv.akad.date)}
                          </td>
                          <td className="py-3.5 px-5">
                            <div className="flex flex-wrap items-center justify-end gap-1.5">
                              {/* Link 1: Link Tamu */}
                              <button
                                type="button"
                                onClick={() => onNavigateInvitation(inv.slug)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#DDD7CB] text-xs hover:bg-[#EFECE5] cursor-pointer whitespace-nowrap"
                                title="Buka Link Tamu (publik)"
                              >
                                <ExternalLink className="w-3.5 h-3.5" />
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
                                className="p-1.5 rounded-md border border-[#DDD7CB] hover:bg-[#EFECE5] cursor-pointer"
                                title="Salin Link Tamu"
                              >
                                {copiedKey === `inv-${inv.id}` ? (
                                  <Check className="w-3.5 h-3.5 text-[#7D6540]" />
                                ) : (
                                  <Copy className="w-3.5 h-3.5" />
                                )}
                              </button>

                              {/* Link 2: Link Dashboard Klien */}
                              {accessKey && (
                                <>
                                  <button
                                    type="button"
                                    onClick={() => onNavigateClientDashboard(inv.slug, accessKey)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border border-[#7D6540]/40 bg-[#7D6540]/10 text-[#5E4A2C] text-xs font-medium hover:bg-[#7D6540]/20 cursor-pointer whitespace-nowrap"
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
                                    className="p-1.5 rounded-md border border-[#7D6540]/40 text-[#5E4A2C] hover:bg-[#7D6540]/10 cursor-pointer"
                                    title="Salin Link Dashboard Klien"
                                  >
                                    {copiedKey === `dash-${inv.id}` ? (
                                      <Check className="w-3.5 h-3.5 text-[#7D6540]" />
                                    ) : (
                                      <Link2 className="w-3.5 h-3.5" />
                                    )}
                                  </button>
                                  <a
                                    href={waShareToClient}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="p-1.5 rounded-md border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100"
                                    title="Kirim 2 link ke WhatsApp klien"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                  </a>
                                </>
                              )}

                              <button
                                type="button"
                                onClick={() => handleStartEdit(inv)}
                                className="px-2.5 py-1.5 rounded-md bg-[#181715] text-[#FAF9F6] text-xs hover:bg-[#2F2D29] cursor-pointer"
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
                                className="p-1.5 rounded-md border border-[#E5DFD5] text-rose-700 hover:bg-rose-50 cursor-pointer"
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

        {/* TAB 1 EDITOR FORM */}
        {activeTab === 'invitations' && editing && (
          <form
            onSubmit={handleSaveEditor}
            className="bg-white rounded-xl border border-[#E5DFD5] p-6 sm:p-8 space-y-8 animate-fade-in"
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
                  <option value="Basic">Basic</option>
                  <option value="Eksklusif">Eksklusif</option>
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

        {/* TAB 2: BULK GUEST LINK GENERATOR */}
        {activeTab === 'generator' && (
          <section className="grid lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-5 bg-white rounded-xl border border-[#E5DFD5] p-6 space-y-5">
              <div>
                <h2 className="font-display text-2xl font-medium">Generator Link Tamu</h2>
                <p className="text-xs text-[#665F55]">
                  Masukkan banyak nama tamu (satu per baris) untuk membuat link personal dan teks
                  pengantar WhatsApp otomatis.
                </p>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#4A463F]">Pilih Undangan</label>
                <select
                  value={genSlug}
                  onChange={(e) => setGenSlug(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#D8D1C6] text-sm bg-white"
                >
                  {db.invitations.map((inv) => (
                    <option key={inv.id} value={inv.slug}>
                      {inv.groom.nickname} &amp; {inv.bride.nickname} (/{inv.slug})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#4A463F]">
                  Daftar Nama Tamu (pisahkan dengan baris baru)
                </label>
                <textarea
                  rows={5}
                  value={guestLines}
                  onChange={(e) => setGuestLines(e.target.value)}
                  placeholder={'Budi Santoso\nRani Prameswari\nKeluarga Besar Bapak Adi'}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] text-sm leading-relaxed"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#4A463F]">
                  Template Pesan WhatsApp
                </label>
                <textarea
                  rows={7}
                  value={waTemplate}
                  onChange={(e) => setWaTemplate(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#D8D1C6] text-xs leading-relaxed"
                />
                <p className="text-[11px] text-[#736C62] font-mono-data">
                  Variabel: {'{nama_tamu}'} · {'{mempelai}'} · {'{tanggal}'} · {'{link}'}
                </p>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white rounded-xl border border-[#E5DFD5] overflow-hidden">
              <div className="p-5 border-b border-[#E5DFD5] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-2xl font-medium">
                    Hasil Link ({generatedGuests.length} Tamu)
                  </h3>
                  <p className="text-xs text-[#665F55]">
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
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-xs font-medium hover:bg-[#F5F3EE] cursor-pointer"
                  >
                    {copiedKey === 'all-links' ? (
                      <Check className="w-3.5 h-3.5 text-[#7D6540]" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                    Salin Semua Link
                  </button>
                )}
              </div>

              {generatedGuests.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#665F55]">
                  Ketik minimal satu nama tamu di sebelah kiri untuk menghasilkan tautan.
                </div>
              ) : (
                <div className="divide-y divide-[#EFECE5]">
                  {generatedGuests.map((g) => (
                    <div
                      key={g.id}
                      className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF9F6]"
                    >
                      <div className="min-w-0 space-y-1">
                        <p className="text-sm font-medium text-[#181715]">{g.name}</p>
                        <p className="text-xs font-mono-data text-[#665F55] truncate">{g.link}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy(`link-${g.id}`, g.link, `Link untuk ${g.name} tersalin.`)
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#D8D1C6] text-xs font-medium hover:bg-[#EFECE5] cursor-pointer whitespace-nowrap"
                        >
                          {copiedKey === `link-${g.id}` ? (
                            <Check className="w-3.5 h-3.5 text-[#7D6540]" />
                          ) : (
                            <Link2 className="w-3.5 h-3.5" />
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
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-[#D8D1C6] text-xs font-medium hover:bg-[#EFECE5] cursor-pointer whitespace-nowrap"
                        >
                          {copiedKey === `wa-${g.id}` ? (
                            <Check className="w-3.5 h-3.5 text-[#7D6540]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          Salin Teks WA
                        </button>

                        <a
                          href={g.waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#181715] text-[#FAF9F6] text-xs font-medium hover:bg-[#2F2D29] whitespace-nowrap"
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

        {/* TAB 3: RSVP LIST */}
        {activeTab === 'rsvps' && (
          <section className="space-y-5">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Total Ucapan', value: rsvpStats.totalEntries },
                { label: 'Konfirmasi Hadir', value: rsvpStats.hadir },
                { label: 'Estimasi Jumlah Tamu', value: rsvpStats.totalPeople },
                { label: 'Tidak Hadir / Ragu', value: rsvpStats.tidakHadir + rsvpStats.ragu },
              ].map((stat) => (
                <div
                  key={stat.label}
                  className="bg-white rounded-xl border border-[#E5DFD5] p-5 space-y-1"
                >
                  <p className="text-xs text-[#665F55]">{stat.label}</p>
                  <p className="font-mono-data text-2xl font-medium">{stat.value}</p>
                </div>
              ))}
            </div>

            <div className="bg-white rounded-xl border border-[#E5DFD5] overflow-hidden">
              <div className="p-5 border-b border-[#E5DFD5] flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-2xl font-medium">Daftar RSVP &amp; Ucapan</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={rsvpSlugFilter}
                    onChange={(e) => setRsvpSlugFilter(e.target.value)}
                    className="px-3 py-1.5 rounded-lg border border-[#D8D1C6] text-xs bg-white"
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
                    className="px-3 py-1.5 rounded-lg border border-[#D8D1C6] text-xs bg-white"
                  >
                    <option value="all">Semua Status</option>
                    <option value="Hadir">Hadir</option>
                    <option value="Tidak Hadir">Tidak Hadir</option>
                    <option value="Masih Ragu">Masih Ragu</option>
                  </select>
                </div>
              </div>

              {filteredRsvps.length === 0 ? (
                <div className="p-10 text-center text-sm text-[#665F55]">
                  Belum ada data RSVP yang cocok dengan filter ini.
                </div>
              ) : (
                <div className="divide-y divide-[#EFECE5]">
                  {filteredRsvps.map((r: RsvpEntry) => (
                    <div
                      key={r.id}
                      className="p-5 flex items-start justify-between gap-4 hover:bg-[#FAF9F6]"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-medium">{r.guestName}</p>
                          <span className="text-xs text-[#665F55]">
                            · /{r.invitationSlug} · {r.status}
                            {r.status === 'Hadir' ? ` (${r.guestCount} orang)` : ''}
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#4A463F] leading-relaxed">
                          {r.message}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteRsvp(r.id);
                          showToast('Ucapan dihapus.');
                        }}
                        className="p-1.5 rounded-md border border-[#E5DFD5] text-rose-700 hover:bg-rose-50 cursor-pointer shrink-0"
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

        {/* TAB 4: BACKUP / IMPORT JSON */}
        {activeTab === 'backup' && (
          <section className="grid md:grid-cols-2 gap-6 items-start">
            <div className="bg-white rounded-xl border border-[#E5DFD5] p-6 sm:p-7 space-y-5">
              <div className="space-y-1">
                <h2 className="font-display text-2xl font-medium">Export &amp; Import Backup</h2>
                <p className="text-xs text-[#665F55] leading-relaxed">
                  Simpan seluruh data katalog tema, undangan klien, dan ucapan RSVP ke file JSON
                  lokal untuk pencadangan atau migrasi ke Supabase.
                </p>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  type="button"
                  onClick={() => {
                    downloadJsonBackup(db);
                    showToast('File backup JSON berhasil diunduh.');
                  }}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs font-medium hover:bg-[#2F2D29] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  Export JSON Backup
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg border border-[#D8D1C6] text-xs font-medium hover:bg-[#F5F3EE] cursor-pointer"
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
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg p-3">
                  {importError}
                </p>
              )}

              <div className="pt-4 border-t border-[#EFECE5] flex items-center justify-between gap-4">
                <p className="text-xs text-[#665F55]">
                  Ingin mengembalikan contoh data awal YouthCreative?
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onResetDatabase();
                    showToast('Data dikembalikan ke contoh awal.');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#D8D1C6] text-xs font-medium hover:bg-[#EFECE5] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo
                </button>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-[#E5DFD5] p-6 sm:p-7 space-y-4">
              <div className="space-y-1">
                <h3 className="font-display text-2xl font-medium">Siap Terhubung ke Supabase</h3>
                <p className="text-xs text-[#665F55] leading-relaxed">
                  Struktur data lokal sudah dipisahkan per entitas agar migrasi ke tabel database
                  Supabase dapat dilakukan tanpa mengubah komponen UI:
                </p>
              </div>

              <div className="space-y-2 text-xs font-mono-data text-[#3E3A34] bg-[#FAF9F6] border border-[#E5DFD5] rounded-lg p-4">
                <p>themes       → {db.themes.length} baris</p>
                <p>invitations  → {db.invitations.length} baris</p>
                <p>rsvps        → {db.rsvps.length} baris</p>
                <p>schemaVersion → v{db.schemaVersion}</p>
              </div>
            </div>
          </section>
        )}
      </main>

      {/* Change Password Modal */}
      {showPasswordModal && (
        <div
          className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="change-pw-title"
        >
          <div className="w-full max-w-md bg-[#FAF9F6] text-[#181715] rounded-2xl border border-[#E5DFD5] shadow-2xl p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 id="change-pw-title" className="font-display text-2xl font-medium">
                  Ubah Kredensial Admin
                </h2>
                <p className="text-xs text-[#665F55] mt-0.5">
                  Sesi perangkat lain akan otomatis dikeluarkan setelah password diganti.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowPasswordModal(false)}
                className="p-1.5 rounded-lg text-[#665F55] hover:bg-[#EFECE5] cursor-pointer"
                aria-label="Tutup"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-3.5">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#3E3A34]">
                  Email Admin (Opsional)
                </label>
                <input
                  type="email"
                  value={pwEmail}
                  onChange={(e) => setPwEmail(e.target.value)}
                  placeholder="nama@email.com"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] bg-white text-sm focus:outline-none focus:border-[#181715]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#3E3A34]">
                  Password Lama
                </label>
                <input
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] bg-white text-sm focus:outline-none focus:border-[#181715]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#3E3A34]">
                  Password Baru (min. 8 karakter)
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] bg-white text-sm focus:outline-none focus:border-[#181715]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#3E3A34]">
                  Konfirmasi Password Baru
                </label>
                <input
                  type="password"
                  autoComplete="new-password"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-lg border border-[#D8D1C6] bg-white text-sm focus:outline-none focus:border-[#181715]"
                />
              </div>

              {pwError && (
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2">
                  {pwError}
                </p>
              )}

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowPasswordModal(false)}
                  className="px-4 py-2 rounded-lg border border-[#D8D1C6] text-xs font-medium hover:bg-[#EFECE5] cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={pwSubmitting}
                  className="px-4 py-2 rounded-lg bg-[#181715] text-[#FAF9F6] text-xs font-medium hover:bg-[#2F2D29] disabled:opacity-60 cursor-pointer"
                >
                  {pwSubmitting ? 'Menyimpan...' : 'Simpan Password'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
