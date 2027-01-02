import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronRight,
  Clock,
  Copy,
  Database,
  Download,
  ExternalLink,
  Globe,
  KeyRound,
  Layers,
  LayoutDashboard,
  Link2,
  Lock,
  LogOut,
  Maximize2,
  Menu,
  MessageCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Trash2,
  Upload,
  UserPlus,
  X,
} from 'lucide-react';
import { ASSET_IMAGES, IMAGE_PRESET_OPTIONS, STUDIO_NAME } from '../data/seed';
import { MUSIC_PRESETS } from '../lib/audio';
import {
  createBlankOrderInvitationDraft,
  deriveOrderStatusFromPaymentStatus,
  getOrderCatatanDisplayText,
  hydrateOrderRecord,
  parseOrderDraftFromCatatan,
  type OrderInvitationDraftData,
} from '../lib/orderPayload';
import { extractOrderDisplayCode, extractSlugFromOrderCatatan } from '../lib/orderCodes';
import { supabase, type OrderItem, type OrderPaymentMethod, type OrderPaymentStatus } from '../lib/supabase';
import { adaptiveClientUpdateOrderRow } from '../lib/supabaseEvents';
import { runAdaptiveEventSelect } from '../lib/supabaseSchema';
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
import { resolvePackageSlot } from '../lib/packages';
import {
  approveInvitationPendingDraft,
  discardInvitationPendingDraft,
  formatDraftTimestamp,
} from '../lib/studioDraftApproval';
import type {
  AppDatabase,
  BankAccount,
  Invitation,
  LoveStoryItem,
  MusicPresetId,
  PackageTier,
  SiteContent,
  ThemeTemplate,
} from '../types';
import type { AdminSession } from './AdminLoginGate';
import { SiteContentEditor } from './SiteContentEditor';
import { ThemeDesignerStudio } from './ThemeDesignerStudio';
import { AdminOverviewTab } from './admin/AdminOverviewTab';
import { AdminOrdersTab } from './admin/AdminOrdersTab';
import { OrderDetailModal } from './admin/OrderDetailModal';
import { buildReceiptFromOrderItem, downloadPaymentReceiptPdf } from '../lib/receiptPdf';
import { OrderDeleteModal } from './admin/OrderDeleteModal';
import { ClientAccountModal, type ClientAccountModalTarget } from './admin/ClientAccountModal';

export const DEMO_PREVIEW_ORDERS: OrderItem[] = [
  {
    id: 'ord-demo-01',
    nama_klien: 'Aditya Pratama & Sarah Jessica',
    no_wa: '081234567890',
    paket_pilihan: 'Kintsugi',
    tema_pilihan: 'Kintsugi Ivory',
    tanggal_acara: '2027-11-20',
    catatan: 'Tolong ornamen editorial gold dipertegas dan bismillah pakai kaligrafi elegan.',
    status: 'Pesanan Baru',
    created_at: new Date(Date.now() - 35 * 60 * 1000).toISOString(),
  },
  {
    id: 'ord-demo-02',
    nama_klien: 'Bima Satria & Raisa Maharani',
    no_wa: '085712345678',
    paket_pilihan: 'Dalkom',
    tema_pilihan: 'Dalkom Sage',
    tanggal_acara: '2027-12-05',
    catatan: 'Nuansa botani sage green & brass, dilengkapi Love Story dan galeri HD.',
    status: 'Menunggu DP',
    created_at: new Date(Date.now() - 3 * 3600 * 1000).toISOString(),
  },
  {
    id: 'ord-demo-03',
    nama_klien: 'Rian Hidayat & Nadia Salsabila',
    no_wa: '081398765432',
    paket_pilihan: 'Sora',
    tema_pilihan: 'Sora Minimal',
    tanggal_acara: '2028-01-15',
    catatan: 'Paket Sora dengan countdown timer dan amplop digital aktif.',
    status: 'Diproses',
    created_at: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
  },
  {
    id: 'ord-demo-04',
    nama_klien: 'Fajar Nugraha & Putri Ayuningtyas',
    no_wa: '082155557788',
    paket_pilihan: 'Dalkom',
    tema_pilihan: 'Dalkom Terracotta',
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
  const cleanNote = getOrderCatatanDisplayText(order.catatan);
  const isPaid = String(order.payment_status ?? '').trim().toLowerCase() === 'lunas';
  const paidInfo =
    isPaid && typeof order.paid_amount === 'number' && order.paid_amount > 0
      ? `\n• Nominal Lunas: Rp ${Math.round(order.paid_amount).toLocaleString('id-ID')}`
      : isPaid && typeof order.total_amount === 'number' && order.total_amount > 0
        ? `\n• Nominal Lunas: Rp ${Math.round(order.total_amount).toLocaleString('id-ID')}`
        : '';
  const text = isPaid
    ? `Halo Kak ${order.nama_klien || ''},\n\nPembayaran pesanan undangan digital Kakak di ${studioName} telah kami terima dan berstatus *LUNAS*. Terima kasih!\n\nDetail Transaksi:\n• Paket: ${order.paket_pilihan || '-'}\n• Tema: ${order.tema_pilihan || '-'}\n• Tanggal Acara: ${order.tanggal_acara || '-'}${paidInfo}\n• Metode Bayar: ${order.payment_method || '-'}\n• Status Pesanan: ${order.status || 'Selesai'}\n\nBerikut kami lampirkan Kwitansi Pembayaran resmi (PDF) sebagai bukti transaksi yang sah. Silakan kabari kami jika ada detail tambahan yang ingin disesuaikan. Terima kasih!`
    : `Halo Kak ${order.nama_klien || ''},\n\nTerima kasih telah memesan undangan digital di ${studioName}.\n\nDetail Pesanan Anda:\n• Paket: ${order.paket_pilihan || '-'}\n• Tema: ${order.tema_pilihan || '-'}\n• Tanggal Acara: ${order.tanggal_acara || '-'}\n• Catatan: ${cleanNote || '-'}\n• Status Saat Ini: ${order.status || 'Pesanan Baru'}\n\nKami siap membantu pembuatan dan penyesuaian undangan digital terbaik untuk hari bahagia Anda. Silakan kabari kami jika ada detail tambahan yang ingin disampaikan. Terima kasih!`;
  return `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
}

interface AdminPanelProps {
  db: AppDatabase;
  onSaveSiteContent: (content: SiteContent) => boolean | void | Promise<boolean | void>;
  onSaveInvitation: (inv: Invitation, previousSlug?: string) => boolean | void | Promise<boolean | void>;
  onSaveTheme: (theme: ThemeTemplate) => boolean | void | Promise<boolean | void>;
  onDeleteTheme: (themeId: string) => boolean | void | Promise<boolean | void>;
  onDeleteInvitation: (slug: string) => boolean | void | Promise<boolean | void>;
  onReplaceDatabase: (nextDb: AppDatabase) => void;
  onResetDatabase: () => void;
  onNavigateHome: () => void;
  onNavigateInvitation: (slug: string) => void;
  onNavigateClientDashboard: (slug: string, accessKey: string) => void;
  onNavigateClientManage?: (slug: string) => void;
  onNavigateOwnerDashboard?: () => void;
  onNavigateDesignStudio?: () => void;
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
  | 'backup'
  | 'account';

function buildClientDeliveryMessage(params: {
  studioName: string;
  groomNickname: string;
  brideNickname: string;
  invitationUrl: string;
  dashboardUrl: string;
}): string {
  const couple = [params.groomNickname.trim(), params.brideNickname.trim()]
    .filter(Boolean)
    .join(' & ');
  return `Halo Kak ${couple || 'Mempelai'},\n\nUndangan digital Anda dari ${params.studioName} sudah selesai dan aktif! Berikut 2 link penting untuk Anda:\n\n1. Link Undangan (untuk dibagikan ke tamu):\n${params.invitationUrl}\n\n2. Link Dashboard Klien (atur nama tamu, kirim WA, galeri & pantau RSVP):\n${params.dashboardUrl}\n\nMohon simpan Link Dashboard dengan aman karena bersifat privat khusus mempelai.`;
}

function createBlankInvitation(defaultThemeId: string): Invitation {
  const uid =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `inv-${Date.now()}`;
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
  onReplaceDatabase,
  onResetDatabase,
  onNavigateHome,
  onNavigateInvitation,
  onNavigateClientDashboard,
  onNavigateClientManage,
  onNavigateOwnerDashboard,
  onNavigateDesignStudio,
  adminSession,
  onUpdateSession,
  onLogout,
}) => {
  const siteContent = useMemo(() => mergeSiteContent(db.siteContent), [db.siteContent]);
  const [activeSection, setActiveSection] = useState<AdminSection>('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);

  useEffect(() => {
    setLogoImgFailed(false);
  }, [siteContent.studioLogoUrl]);

  const navigateToSection = (section: AdminSection) => {
    if (section === 'designer' && onNavigateDesignStudio) {
      setSidebarOpen(false);
      onNavigateDesignStudio();
      return;
    }
    setActiveSection(section);
    setEditing(null);
    setSidebarOpen(false);
  };

  // Selected modals state
  const [selectedOrderDetail, setSelectedOrderDetail] = useState<OrderItem | null>(null);
  const [orderToDelete, setOrderToDelete] = useState<OrderItem | null>(null);
  const [deletingOrder, setDeletingOrder] = useState(false);
  const [clientAccountTarget, setClientAccountTarget] = useState<ClientAccountModalTarget | null>(
    null
  );
  const [linkedAccountsBySlug, setLinkedAccountsBySlug] = useState<
    Record<string, { email: string; userId: string }>
  >({});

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
  const [updatingOrderIds, setUpdatingOrderIds] = useState<Record<string, boolean>>({});
  const ordersRef = useRef<OrderItem[]>([]);
  ordersRef.current = orders;
  const orderPatchQueueRef = useRef<Map<string, Promise<void>>>(new Map());

  const [studioSyncedOrder, setStudioSyncedOrder] = useState<OrderItem | null>(() => {
    try {
      const raw = localStorage.getItem('yc_active_studio_order');
      if (raw) return JSON.parse(raw);
    } catch {}
    return null;
  });

  useEffect(() => {
    if (orders.length > 0) {
      try {
        localStorage.setItem('yc_cached_orders', JSON.stringify(orders));
      } catch {}
    }
  }, [orders]);

  const buildFreshAdminHeaders = async (withJson = true): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {};
    if (withJson) headers['Content-Type'] = 'application/json';
    let token = '';
    if (supabase) {
      try {
        const { data } = await supabase.auth.getSession();
        let activeSession = data?.session ?? null;
        const expiresAtMs = activeSession?.expires_at ? activeSession.expires_at * 1000 : 0;
        if (!activeSession?.access_token || (expiresAtMs > 0 && expiresAtMs <= Date.now() + 60_000)) {
          const { data: refreshed } = await supabase.auth.refreshSession().catch(() => ({ data: null }));
          if (refreshed?.session?.access_token) {
            activeSession = refreshed.session;
            onUpdateSession({
              token: refreshed.session.access_token,
              email: refreshed.session.user?.email || adminSession.email,
              expiresAt: refreshed.session.expires_at
                ? refreshed.session.expires_at * 1000
                : Date.now() + 24 * 3600 * 1000,
              configuredViaEnv: true,
            });
          }
        }
        if (activeSession?.access_token) {
          token = activeSession.access_token;
        }
      } catch {
        // fallback below
      }
    }
    if (!token && adminSession.token && adminSession.token.trim()) {
      token = adminSession.token.trim();
    }
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
    return headers;
  };

  const fetchOrders = async () => {
    setOrdersLoading(true);
    setOrdersError('');
    try {
      let apiErrorMsg = '';
      try {
        const res = await fetch('/api/admin/orders', { headers: await buildFreshAdminHeaders(false) });
        const resData = await res.json().catch(() => null);
        if (res.ok && resData?.ok && Array.isArray(resData.orders)) {
          setOrders((resData.orders as OrderItem[]).map((row) => hydrateOrderRecord(row)));
          return;
        }
        if (resData?.error) {
          apiErrorMsg = String(resData.error);
        }
      } catch {
        // Fallback to client SDK or preview
      }

      if (!adminSession.configuredViaEnv) {
        setOrders([...DEMO_PREVIEW_ORDERS]);
        return;
      }
      if (!supabase) {
        setOrders([]);
        setOrdersError(
          apiErrorMsg ||
            'Supabase belum terkonfigurasi. Pastikan variabel VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY telah diatur.'
        );
        return;
      }
      const sb = supabase;
      const { data, error } = await runAdaptiveEventSelect<OrderItem[]>('*', 'created_at', (cols, orderCol) => {
        let query = sb.from('orders').select(cols);
        if (orderCol) {
          query = query.order(orderCol, { ascending: false });
        }
        return query as unknown as PromiseLike<{ data: OrderItem[] | null; error: { message?: string } | null }>;
      });

      if (error) {
        setOrdersError(apiErrorMsg || error.message || 'Gagal memuat daftar pesanan dari tabel Supabase.');
        setOrders([]);
      } else if (Array.isArray(data)) {
        setOrders(data.map((row) => hydrateOrderRecord(row)));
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

  type OrderAdminPatch = Partial<
    Pick<OrderItem, 'status' | 'payment_status' | 'payment_method' | 'total_amount' | 'paid_amount'>
  >;

  const persistOrderAdminPatch = async (
    id: string,
    patch: OrderAdminPatch,
    successMessage: string,
    errorPrefix: string
  ) => {
    const preOptimisticOrder = ordersRef.current.find((o) => o.id === id) || null;
    const revertFields: OrderAdminPatch = {};
    if (preOptimisticOrder) {
      if ('status' in patch) revertFields.status = preOptimisticOrder.status;
      if ('payment_status' in patch) revertFields.payment_status = preOptimisticOrder.payment_status;
      if ('payment_method' in patch) revertFields.payment_method = preOptimisticOrder.payment_method;
      if ('total_amount' in patch) revertFields.total_amount = preOptimisticOrder.total_amount;
      if ('paid_amount' in patch) revertFields.paid_amount = preOptimisticOrder.paid_amount;
    }

    // Optimistically update UI immediately
    setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
    setSelectedOrderDetail((prev) => (prev && prev.id === id ? { ...prev, ...patch } : prev));

    // Serialize network writes per order ID so consecutive changes never race or overwrite ORDER_META_JSON
    const priorTask = orderPatchQueueRef.current.get(id) ?? Promise.resolve();
    const nextTask = priorTask
      .catch(() => {})
      .then(async () => {
        setUpdatingOrderIds((prev) => ({ ...prev, [id]: true }));
        try {
          let apiOk = false;
          let persistedOrder: OrderItem | undefined;
          let errMsg = '';
          try {
            const res = await fetch(`/api/admin/orders/${encodeURIComponent(id)}`, {
              method: 'PATCH',
              headers: await buildFreshAdminHeaders(true),
              body: JSON.stringify(patch),
            });
            const data = await res.json().catch(() => null);
            if (res.ok && data?.ok) {
              apiOk = true;
              if (data.order) {
                persistedOrder = hydrateOrderRecord(data.order as OrderItem);
              }
            } else if (data?.error) {
              errMsg = String(data.error);
            }
          } catch (err) {
            errMsg = err instanceof Error ? err.message : '';
          }

          if (!apiOk && supabase) {
            const fallbackRes = await adaptiveClientUpdateOrderRow(id, patch);
            if (fallbackRes.ok) {
              apiOk = true;
              persistedOrder = fallbackRes.order;
            } else if (fallbackRes.error) {
              errMsg = fallbackRes.error;
            }
          }

          if (!apiOk && adminSession.configuredViaEnv) {
            if (Object.keys(revertFields).length > 0) {
              setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...revertFields } : o)));
              setSelectedOrderDetail((prev) =>
                prev && prev.id === id ? { ...prev, ...revertFields } : prev
              );
            }
            showToast(`${errorPrefix}: ${errMsg || 'Koneksi Supabase gagal'}`, 'error');
            return;
          }

          if (persistedOrder) {
            const merged = { ...persistedOrder, ...patch };
            setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...merged } : o)));
            setSelectedOrderDetail((prev) => (prev && prev.id === id ? { ...prev, ...merged } : prev));
          }
          showToast(successMessage, 'success');
        } finally {
          setUpdatingOrderIds((prev) => {
            const copy = { ...prev };
            delete copy[id];
            return copy;
          });
        }
      });

    orderPatchQueueRef.current.set(id, nextTask);
    await nextTask;
  };

  const handleUpdateOrderStatus = async (id: string, newStatus: OrderItem['status']) => {
    const clean = String(newStatus || '').trim();
    if (!clean) return;
    await persistOrderAdminPatch(
      id,
      { status: clean },
      `Status pesanan berhasil diubah menjadi "${clean}".`,
      'Gagal memperbarui status pesanan'
    );
  };

  const handleUpdateOrderPaymentStatus = async (
    id: string,
    newPaymentStatus: OrderPaymentStatus
  ) => {
    const clean = String(newPaymentStatus || '').trim();
    if (!clean) return;
    const currentOrder = ordersRef.current.find((o) => o.id === id);
    const derivedStatus = deriveOrderStatusFromPaymentStatus(clean);
    const shouldSyncStatus = Boolean(derivedStatus && derivedStatus !== currentOrder?.status);
    const patch: OrderAdminPatch = shouldSyncStatus
      ? { payment_status: clean, status: derivedStatus }
      : { payment_status: clean };
    const successMsg = shouldSyncStatus
      ? `Status pembayaran diubah menjadi "${clean}" & status pesanan otomatis disesuaikan menjadi "${derivedStatus}".`
      : `Status pembayaran diperbarui menjadi "${clean}".`;
    await persistOrderAdminPatch(
      id,
      patch,
      successMsg,
      'Gagal memperbarui status pembayaran'
    );
  };

  const handleUpdateOrderPaymentMethod = async (
    id: string,
    newPaymentMethod: OrderPaymentMethod
  ) => {
    const clean = String(newPaymentMethod || '').trim();
    if (!clean) return;
    await persistOrderAdminPatch(
      id,
      { payment_method: clean },
      `Metode pembayaran diperbarui menjadi "${clean}".`,
      'Gagal memperbarui metode pembayaran'
    );
  };

  const handleUpdateOrderPaymentAmounts = async (
    id: string,
    amounts: { total_amount?: number; paid_amount?: number }
  ) => {
    await persistOrderAdminPatch(
      id,
      amounts,
      'Nominal pembayaran pesanan berhasil diperbarui.',
      'Gagal memperbarui nominal pembayaran'
    );
  };

  const handleConfirmDeleteOrder = async () => {
    if (!orderToDelete) return;
    const targetOrder = orderToDelete;
    const targetId = targetOrder.id;
    setDeletingOrder(true);

    let apiOk = false;
    let errMsg = '';
    try {
      const res = await fetch(`/api/admin/orders/${encodeURIComponent(targetId)}`, {
        method: 'DELETE',
        headers: await buildFreshAdminHeaders(false),
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        apiOk = true;
      } else if (data?.error) {
        errMsg = String(data.error);
      }
    } catch (err) {
      errMsg = err instanceof Error ? err.message : '';
    }

    if (!apiOk && supabase) {
      const { error } = await supabase.from('orders').delete().eq('id', targetId);
      if (!error) {
        apiOk = true;
      } else {
        errMsg = error.message;
      }
    }

    setDeletingOrder(false);
    if (!apiOk && adminSession.configuredViaEnv) {
      showToast(`Gagal menghapus pesanan: ${errMsg || 'Koneksi Supabase gagal'}`, 'error');
      return;
    }

    setOrders((prev) => prev.filter((o) => o.id !== targetId));
    if (selectedOrderDetail?.id === targetId) {
      setSelectedOrderDetail(null);
    }
    setOrderToDelete(null);
    showToast('Pesanan berhasil dihapus dari database.', 'success');
  };

  const getWhatsAppUrl = (order: OrderItem) =>
    buildOrderWhatsAppUrl(order, siteContent.studioName || STUDIO_NAME);

  const handleDownloadOrderReceipt = async (order: OrderItem) => {
    try {
      const payload = buildReceiptFromOrderItem(order, {
        studioName: siteContent.studioName || STUDIO_NAME,
        studioWhatsapp: siteContent.whatsappNumber,
        studioWebsite: typeof window !== 'undefined' ? window.location.origin : undefined,
      });
      const filename = await downloadPaymentReceiptPdf(payload);
      showToast(`Kwitansi PDF berhasil diunduh (${filename}).`, 'success');
    } catch (err) {
      console.error('Failed to generate receipt PDF:', err);
      showToast('Gagal membuat file PDF kwitansi. Silakan coba lagi.', 'error');
    }
  };

  const orderStats = useMemo(() => {
    return {
      total: orders.length,
      baru: orders.filter((o) => (o.status || 'Pesanan Baru') === 'Pesanan Baru').length,
      diproses: orders.filter((o) => o.status === 'Menunggu DP' || o.status === 'Diproses').length,
      selesai: orders.filter((o) => o.status === 'Selesai').length,
    };
  }, [orders]);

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

  const handleStartCreate = () => {
    setFormError('');
    setOriginalSlug(null);
    setEditing(createBlankInvitation(db.themes[0]?.id ?? 'sora-minimal'));
  };

  const handleCustomInvitationFromOrder = (order: OrderItem) => {
    setStudioSyncedOrder(order);
    try {
      localStorage.setItem('yc_active_studio_order', JSON.stringify(order));
      localStorage.setItem('yc_active_studio_order_id', order.id);
    } catch {}
    const parsed = parseOrderDraftFromCatatan(order.catatan);
    const draft = parsed.draft || createBlankOrderInvitationDraft({
      orderCode: extractOrderDisplayCode(order),
      temaPilihan: order.tema_pilihan || 'Sora Minimal',
      packageTier: resolvePackageSlot(order.paket_pilihan, siteContent.pricing),
      paketPilihan: order.paket_pilihan || 'Sora',
    });
    if (!draft.groom.nickname && order.nama_klien) {
      const parts = order.nama_klien.split('&').map((s) => s.trim());
      draft.groom.nickname = parts[0] || order.nama_klien;
      if (parts[1]) draft.bride.nickname = parts[1];
      draft.slug = slugify(order.nama_klien);
    }
    if (!draft.akad.date && order.tanggal_acara) {
      draft.akad.date = order.tanggal_acara;
      draft.resepsi.date = order.tanggal_acara;
    }
    handleCreateInvitationFromOrder(order, draft);
  };

  const handleOpenStudioWithOrder = (order: OrderItem) => {
    setStudioSyncedOrder(order);
    try {
      localStorage.setItem('yc_active_studio_order', JSON.stringify(order));
      localStorage.setItem('yc_active_studio_order_id', order.id);
    } catch {}
    setSelectedOrderDetail(null);
    if (onNavigateDesignStudio) {
      onNavigateDesignStudio();
    } else {
      navigateToSection('designer');
    }
    showToast(`✨ Studio Desain dibuka & disinkronkan dengan pesanan ${order.nama_klien || order.id}!`);
  };

  const handleCreateInvitationFromOrder = (
    order: OrderItem,
    draft: OrderInvitationDraftData
  ) => {
    const matchedTheme =
      db.themes.find((t) => t.id === draft.themeId) ??
      db.themes.find(
        (t) => t.name.toLowerCase() === String(draft.temaPilihan || order.tema_pilihan || '').toLowerCase()
      ) ??
      db.themes[0];

    const blank = createBlankInvitation(matchedTheme?.id ?? 'sora-minimal');
    const resolvedSlug = slugify(
      draft.slug || `${draft.groom.nickname}-${draft.bride.nickname}`
    );
    const resolvedOrderCode =
      draft.orderCode?.trim() || extractOrderDisplayCode(order) || undefined;

    const prefilled: Invitation = {
      ...blank,
      orderCode: resolvedOrderCode,
      slug: resolvedSlug,
      themeId: matchedTheme?.id ?? blank.themeId,
      packageTier: draft.packageTier || blank.packageTier,
      heroPhoto: draft.heroPhoto?.trim() || blank.heroPhoto,
      galleryPhotos:
        Array.isArray(draft.galleryPhotos) && draft.galleryPhotos.length > 0
          ? draft.galleryPhotos
          : blank.galleryPhotos,
      quote: {
        text: draft.quote?.text?.trim() || blank.quote.text,
        source: draft.quote?.source?.trim() || blank.quote.source,
      },
      groom: {
        ...blank.groom,
        nickname: draft.groom.nickname || blank.groom.nickname,
        fullName: draft.groom.fullName || blank.groom.fullName,
        parentsLabel: draft.groom.parentsLabel || blank.groom.parentsLabel,
        instagram: draft.groom.instagram || blank.groom.instagram,
      },
      bride: {
        ...blank.bride,
        nickname: draft.bride.nickname || blank.bride.nickname,
        fullName: draft.bride.fullName || blank.bride.fullName,
        parentsLabel: draft.bride.parentsLabel || blank.bride.parentsLabel,
        instagram: draft.bride.instagram || blank.bride.instagram,
      },
      akad: {
        label: draft.akad.label || blank.akad.label,
        date: draft.akad.date || order.tanggal_acara || blank.akad.date,
        startTime: draft.akad.startTime || blank.akad.startTime,
        endTime: draft.akad.endTime || blank.akad.endTime,
        venue: draft.akad.venue || blank.akad.venue,
        address: draft.akad.address || blank.akad.address,
        mapsUrl: draft.akad.mapsUrl || blank.akad.mapsUrl,
      },
      resepsi: {
        label: draft.resepsi.label || blank.resepsi.label,
        date: draft.resepsi.date || draft.akad.date || order.tanggal_acara || blank.resepsi.date,
        startTime: draft.resepsi.startTime || blank.resepsi.startTime,
        endTime: draft.resepsi.endTime || blank.resepsi.endTime,
        venue: draft.resepsi.venue || draft.akad.venue || blank.resepsi.venue,
        address: draft.resepsi.address || draft.akad.address || blank.resepsi.address,
        mapsUrl: draft.resepsi.mapsUrl || draft.akad.mapsUrl || blank.resepsi.mapsUrl,
      },
      liveStreamUrl: draft.liveStreamUrl || '',
      loveStory: Array.isArray(draft.loveStory) ? draft.loveStory : [],
      bankAccounts:
        Array.isArray(draft.bankAccounts) && draft.bankAccounts.length > 0
          ? draft.bankAccounts
          : blank.bankAccounts,
      giftAddress: {
        recipient: draft.giftAddress?.recipient || '',
        phone: draft.giftAddress?.phone || '',
        address: draft.giftAddress?.address || '',
      },
      music: {
        preset: draft.music?.preset || blank.music.preset,
        title: draft.music?.title || blank.music.title,
        customUrl: draft.music?.customUrl || '',
      },
    };

    setSelectedOrderDetail(null);
    setFormError('');
    setOriginalSlug(null);
    setActiveSection('invitations');
    setEditing(prefilled);
    showToast('Data pesanan dimuat ke form Tambah Undangan Klien!');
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

  const handleSaveEditor = async (e: React.FormEvent) => {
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
    const RESERVED_SLUGS = new Set([
      'admin',
      'dashboard',
      'client-admin',
      'manage',
      'api',
      'katalog',
      'harga',
      '_site_config_',
    ]);
    if (RESERVED_SLUGS.has(cleanSlug)) {
      setFormError(`Slug "${cleanSlug}" digunakan oleh sistem. Silakan pilih slug lain.`);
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

    try {
      await onSaveInvitation(finalInvitation, originalSlug ?? undefined);
      setEditing(null);
      setOriginalSlug(null);
      showToast(`Undangan "/${cleanSlug}" berhasil disimpan ke database Supabase.`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan undangan ke Supabase.';
      setFormError(msg);
      showToast(msg, 'error');
    }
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
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F1B3D] flex flex-col md:flex-row font-sans selection:bg-[#2352C4]/20 selection:text-[#0F1B3D]">
      {/* Floating Toast Notification */}
      {toast && (
        <div
          className={`fixed top-4 right-4 z-50 px-4 py-3 rounded-xl border shadow-2xl text-xs flex items-center gap-2.5 animate-fade-in backdrop-blur-md ${
            toast.type === 'error'
              ? 'bg-rose-50/95 border-rose-500/40 text-rose-900'
              : toast.type === 'info'
                ? 'bg-white/95 border-[#2352C4]/40 text-[#2352C4]'
                : 'bg-emerald-50/95 border-emerald-500/40 text-emerald-900'
          }`}
          role="status"
        >
          {toast.type === 'error' ? (
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
          ) : (
            <Check className={`w-4 h-4 shrink-0 ${toast.type === 'info' ? 'text-[#2352C4]' : 'text-emerald-600'}`} />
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
      <aside className="hidden md:flex flex-col w-60 shrink-0 bg-white border-r border-[#DCE5F4] min-h-screen sticky top-0 h-screen overflow-y-auto justify-between p-4 z-20">
        <div className="space-y-6">
          {/* Brand Header */}
          <div className="flex items-center gap-3 px-2 py-1.5">
            {siteContent.studioLogoUrl?.trim() && !logoImgFailed ? (
              <img
                src={siteContent.studioLogoUrl.trim()}
                alt={`Logo ${siteContent.studioName || STUDIO_NAME}`}
                referrerPolicy="no-referrer"
                onError={() => setLogoImgFailed(true)}
                className="h-8 w-auto max-w-[44px] object-contain rounded-md"
              />
            ) : (
              <div className="w-8 h-8 rounded-lg bg-[#EEF3FB] border border-[#2352C4]/30 flex items-center justify-center text-[#2352C4] shrink-0">
                <Sparkles className="w-4 h-4" />
              </div>
            )}
            <div className="min-w-0">
              <h1 className="font-display text-lg font-medium tracking-wide text-[#0F1B3D] truncate leading-tight">
                {siteContent.studioName || STUDIO_NAME}
              </h1>
              <span className="text-[10px] font-mono-data tracking-wider uppercase text-[#2352C4] font-semibold block">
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
                <p className="px-3 pb-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#52607D]">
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
                          ? 'yc-brand-btn font-semibold shadow-sm'
                          : 'text-[#52607D] hover:text-[#0F1B3D] hover:bg-[#EEF3FB]'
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
                              ? 'bg-white/20 text-white'
                              : 'bg-amber-50 text-amber-800 border border-amber-200'
                          }`}
                        >
                          {item.badge}
                        </span>
                      ) : typeof item.count === 'number' ? (
                        <span
                          className={`text-[10px] font-mono-data ${
                            active ? 'text-white/75' : 'text-[#52607D]'
                          }`}
                        >
                          {item.count}
                        </span>
                      ) : item.id === 'designer' && onNavigateDesignStudio ? (
                        <Maximize2 className="w-3 h-3 text-[#2352C4]/70 shrink-0" />
                      ) : active ? (
                        <ChevronRight className="w-3.5 h-3.5 text-white" />
                      ) : null}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>
        </div>

        {/* Bottom Profile & Logout */}
        <div className="pt-4 border-t border-[#DCE5F4] space-y-2.5">
          <div className="p-2.5 rounded-xl bg-[#EEF3FB] border border-[#DCE5F4] flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#EEF3FB] border border-[#DCE5F4] flex items-center justify-center text-[#2352C4] shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#0F1B3D] truncate" title={adminSession.email}>
                {adminSession.email}
              </p>
              <span className="text-[10px] text-[#52607D] block">
                {adminSession.configuredViaEnv ? 'Supabase Auth' : 'Demo Preview'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-medium hover:bg-rose-100 hover:border-rose-300 transition-colors cursor-pointer"
            title="Keluar dari Panel Admin"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div className="md:hidden flex items-center justify-between px-4 h-14 bg-white border-b border-[#DCE5F4] sticky top-0 z-30">
        <button
          type="button"
          onClick={() => setSidebarOpen(true)}
          className="p-2 rounded-lg bg-[#EEF3FB] text-[#52607D] hover:text-[#0F1B3D] cursor-pointer"
          aria-label="Buka Menu Sidebar"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          {siteContent.studioLogoUrl?.trim() && !logoImgFailed && (
            <img
              src={siteContent.studioLogoUrl.trim()}
              alt={`Logo ${siteContent.studioName || STUDIO_NAME}`}
              referrerPolicy="no-referrer"
              onError={() => setLogoImgFailed(true)}
              className="h-6 w-auto max-w-[32px] object-contain rounded shrink-0"
            />
          )}
          <span className="font-display text-base font-medium text-[#2352C4] truncate">
            {siteContent.studioName || STUDIO_NAME}
          </span>
        </div>

        <button
          type="button"
          onClick={onLogout}
          className="p-2 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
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
            className="w-64 bg-white border-r border-[#DCE5F4] h-full flex flex-col justify-between p-4 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-[#DCE5F4]">
                <div className="flex items-center gap-2.5 min-w-0">
                  {siteContent.studioLogoUrl?.trim() && !logoImgFailed && (
                    <img
                      src={siteContent.studioLogoUrl.trim()}
                      alt={`Logo ${siteContent.studioName || STUDIO_NAME}`}
                      referrerPolicy="no-referrer"
                      onError={() => setLogoImgFailed(true)}
                      className="h-7 w-auto max-w-[36px] object-contain rounded-md shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <h2 className="font-display text-base font-medium text-[#0F1B3D] truncate">
                      {siteContent.studioName || STUDIO_NAME}
                    </h2>
                    <span className="text-[10px] text-[#2352C4] font-mono-data">Panel Admin</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSidebarOpen(false)}
                  className="p-1.5 rounded-lg bg-[#EEF3FB] text-[#52607D] hover:text-[#0F1B3D] cursor-pointer"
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
                          ? 'yc-brand-btn font-semibold'
                          : 'text-[#52607D] hover:text-[#0F1B3D]'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <Icon className="w-4 h-4" />
                        <span>{item.label}</span>
                      </div>
                      {item.badge && item.badge > 0 ? (
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold leading-none ${active ? 'bg-white/20 text-white' : 'bg-amber-50 text-amber-800 border border-amber-200'}`}>
                          {item.badge}
                        </span>
                      ) : typeof item.count === 'number' ? (
                        <span className={`text-[10px] font-mono-data ${active ? 'text-white/70' : 'text-[#52607D]'}`}>
                          {item.count}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </nav>
            </div>

            <div className="pt-4 border-t border-[#DCE5F4] space-y-2">
              {onNavigateOwnerDashboard && (
                <button
                  type="button"
                  onClick={() => {
                    setSidebarOpen(false);
                    onNavigateOwnerDashboard();
                  }}
                  className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-xl border border-[#2352C4]/30 bg-[#EEF3FB] text-[#192D73] text-xs font-semibold cursor-pointer"
                >
                  <LayoutDashboard className="w-3.5 h-3.5 text-[#2352C4]" />
                  <span>Owner Dashboard</span>
                </button>
              )}
              <button
                type="button"
                onClick={onNavigateHome}
                className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-xl border border-[#DCE5F4] bg-[#EEF3FB] text-[#52607D] text-xs font-medium cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5 text-[#2352C4]" />
                <span>Lihat Katalog Publik</span>
              </button>
              <button
                type="button"
                onClick={onLogout}
                className="w-full h-9 flex items-center justify-center gap-2 px-3 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-medium hover:bg-rose-100 cursor-pointer"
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
        <header className="hidden md:flex items-center justify-between px-6 lg:px-8 h-16 border-b border-[#DCE5F4] bg-white/90 backdrop-blur-sm sticky top-0 z-10">
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[#52607D]">
              {activeSection === 'overview' || activeSection === 'orders'
                ? 'Utama'
                : activeSection === 'website' || activeSection === 'themes'
                  ? 'Website Publik'
                  : activeSection === 'invitations' || activeSection === 'designer'
                    ? 'Klien & Undangan'
                    : 'Sistem & Akun'}
            </span>
            <span className="text-[#52607D]/45">/</span>
            <span className="text-[#0F1B3D] font-medium">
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
                          : activeSection === 'backup'
                            ? 'Backup & Restore'
                            : 'Akun & Keamanan'}
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            {!adminSession.configuredViaEnv && (
              <span className="h-7 inline-flex items-center px-2.5 rounded-lg bg-[#EEF3FB] border border-[#2352C4]/30 text-[11px] font-medium text-[#192D73]">
                Demo Preview
              </span>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveSection('invitations');
                handleStartCreate();
              }}
              className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg yc-brand-btn text-xs font-semibold hover:opacity-95 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Undangan Baru</span>
            </button>

            {onNavigateDesignStudio && (
              <button
                type="button"
                onClick={onNavigateDesignStudio}
                className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#2352C4]/30 bg-[#EEF3FB] hover:bg-[#DCE5F4]/70 text-[#192D73] text-xs font-semibold transition-colors cursor-pointer"
                title="Buka Studio Desain layar penuh (/admin/studio-desain)"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#2352C4]" />
                <span>Studio Desain</span>
              </button>
            )}

            {onNavigateOwnerDashboard && (
              <button
                type="button"
                onClick={onNavigateOwnerDashboard}
                className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#2352C4]/30 bg-[#EEF3FB] hover:bg-[#DCE5F4]/70 text-[#192D73] text-xs font-semibold transition-colors cursor-pointer"
                title="Buka Owner Dashboard (/dashboard)"
              >
                <LayoutDashboard className="w-3.5 h-3.5 text-[#2352C4]" />
                <span>Owner Dashboard</span>
              </button>
            )}

            <button
              type="button"
              onClick={onNavigateHome}
              className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#DCE5F4] bg-white text-[#52607D] hover:text-[#0F1B3D] hover:bg-[#EEF3FB] text-xs font-medium transition-colors cursor-pointer"
              title="Buka Halaman Publik"
            >
              <ExternalLink className="w-3.5 h-3.5 text-[#2352C4]" />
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
              updatingOrderIds={updatingOrderIds}
              paymentMethods={siteContent.paymentMethods}
              onRefreshOrders={() => void fetchOrders()}
              onUpdateStatus={handleUpdateOrderStatus}
              onUpdatePaymentStatus={handleUpdateOrderPaymentStatus}
              onUpdatePaymentMethod={handleUpdateOrderPaymentMethod}
              onSelectOrderDetail={(ord) => setSelectedOrderDetail(ord)}
              onSelectOrderToDelete={(ord) => setOrderToDelete(ord)}
              getWhatsAppUrl={getWhatsAppUrl}
              onDownloadReceipt={(ord) => void handleDownloadOrderReceipt(ord)}
              onCustomInvitation={handleCustomInvitationFromOrder}
              onOpenStudioWithOrder={handleOpenStudioWithOrder}
            />
          )}

          {/* 3. WEBSITE EDITOR (STAND-ALONE) */}
          {activeSection === 'website' && (
            <div className="bg-white text-[#0F1B3D] rounded-2xl p-4 sm:p-6 border border-[#DCE5F4] animate-fade-in">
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
              <div className="bg-white rounded-2xl border border-[#DCE5F4] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-medium text-[#0F1B3D]">
                    Katalog Tema Publik
                  </h2>
                  <p className="text-xs text-[#52607D]">
                    Kelola koleksi tema undangan yang tampil pada halaman katalog depan secara terpisah.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl border border-[#DCE5F4] bg-white text-xs font-medium text-[#2352C4] hover:bg-[#EEF3FB] cursor-pointer"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Lihat di Beranda
                </button>
              </div>
              <div className="bg-white text-[#0F1B3D] rounded-2xl p-4 sm:p-6 border border-[#DCE5F4]">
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
            <div className="bg-white text-[#0F1B3D] rounded-2xl p-4 sm:p-6 border border-[#DCE5F4] animate-fade-in">
              <ThemeDesignerStudio
                existingThemes={db.themes}
                existingInvitations={db.invitations}
                incomingOrders={orders}
                syncedOrder={studioSyncedOrder}
                onSelectSyncedOrder={(ord) => setStudioSyncedOrder(ord)}
                onSaveTheme={onSaveTheme}
                onSaveInvitation={onSaveInvitation}
                onSelectCreatedTheme={(name) => showToast(`Tema "${name}" berhasil dibuat.`)}
                onSetAsHeroMockup={async (theme) => {
                  try {
                    await onSaveTheme(theme);
                    await onSaveSiteContent({
                      ...siteContent,
                      hero: {
                        ...siteContent.hero,
                        visualMode: 'latest-mockup',
                        mockupThemeId: 'latest',
                      },
                    });
                    showToast(`Mockup "${theme.name}" aktif ditampilkan di Hero utama!`);
                  } catch (err) {
                    showToast(
                      err instanceof Error ? err.message : 'Gagal menyimpan Hero Mockup ke Supabase.',
                      'error'
                    );
                  }
                }}
              />
            </div>
          )}

          {/* 6. INVITATIONS LIST OR EDITOR (STAND-ALONE) */}
          {activeSection === 'invitations' && !editing && (
                <section className="bg-white text-[#0F1B3D] rounded-2xl border border-[#DCE5F4] overflow-hidden">
                  <div className="p-5 sm:p-6 border-b border-[#DCE5F4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <h2 className="font-display text-2xl font-medium text-[#0F1B3D]">
                        Daftar Undangan Klien
                      </h2>
                      <p className="text-xs text-[#52607D]">
                        Kelola undangan klien, lalu salin atau kirim Link Undangan dan Link Dashboard Klien saat undangan sudah jadi.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleStartCreate}
                      className="h-9 inline-flex items-center gap-1.5 px-3.5 rounded-xl yc-brand-btn text-xs font-semibold hover:opacity-95 transition-colors cursor-pointer self-start sm:self-auto"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Undangan
                    </button>
                  </div>

                  {db.invitations.length === 0 ? (
                    <div className="p-12 text-center space-y-4">
                      <p className="text-sm text-[#52607D]">Belum ada undangan klien tersimpan.</p>
                      <button
                        type="button"
                        onClick={handleStartCreate}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl yc-brand-btn text-xs font-semibold cursor-pointer"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        Buat Undangan Pertama
                      </button>
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse min-w-[740px]">
                        <thead>
                          <tr className="border-b border-[#DCE5F4] text-[11px] uppercase tracking-wider font-semibold text-[#52607D] bg-[#EEF3FB]">
                            <th className="py-3 px-5">Mempelai &amp; Slug</th>
                            <th className="py-3 px-5">Tema</th>
                            <th className="py-3 px-5">Paket</th>
                            <th className="py-3 px-5">Tanggal Acara</th>
                            <th className="py-3 px-5 text-right">Kirim Link &amp; Aksi</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#DCE5F4] text-sm">
                          {db.invitations.map((inv) => {
                            const theme = themeMap.get(inv.themeId);
                            const fullLink = buildInvitationUrl(inv.slug);
                            const accessKey = inv.clientAccessKey ?? '';
                            const clientDashUrl = accessKey
                              ? buildClientDashboardUrl(inv.slug, accessKey)
                              : '';
                            const waMessageText = clientDashUrl
                              ? buildClientDeliveryMessage({
                                  studioName: siteContent.studioName || STUDIO_NAME,
                                  groomNickname: inv.groom.nickname,
                                  brideNickname: inv.bride.nickname,
                                  invitationUrl: fullLink,
                                  dashboardUrl: clientDashUrl,
                                })
                              : '';
                            const waShareToClient = waMessageText
                              ? buildGuestWhatsAppUrl(waMessageText)
                              : '';
                            return (
                              <tr key={inv.id} className="hover:bg-[#EEF3FB] transition-colors">
                                <td className="py-3.5 px-5">
                                  <p className="font-medium text-[#0F1B3D]">
                                    {inv.groom.nickname} &amp; {inv.bride.nickname}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                                    <p className="font-mono-data text-xs text-[#52607D]">/{inv.slug}</p>
                                    {inv.hasPendingApproval ? (
                                      <span
                                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-300"
                                        title={
                                          inv.pendingDraft?.savedAt
                                            ? `Draft tersimpan ${formatDraftTimestamp(inv.pendingDraft.savedAt)} — belum tayang ke publik`
                                            : 'Ada draft perubahan yang belum tayang ke publik'
                                        }
                                      >
                                        <Clock className="w-2.5 h-2.5" />
                                        Menunggu Persetujuan
                                      </span>
                                    ) : !inv.isPublished ? (
                                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[10px] font-semibold bg-slate-100 text-slate-600 border border-slate-300">
                                        Draft
                                      </span>
                                    ) : null}
                                  </div>
                                </td>
                                <td className="py-3.5 px-5 text-xs text-[#52607D]">
                                  {theme?.name ?? inv.themeId}
                                </td>
                                <td className="py-3.5 px-5 text-xs">
                                  <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#EEF3FB] text-[#2352C4] border border-[#DCE5F4]">
                                    {inv.packageTier}
                                  </span>
                                </td>
                                <td className="py-3.5 px-5 font-mono-data text-xs text-[#52607D] whitespace-nowrap">
                                  {formatShortDate(inv.akad.date)}
                                </td>
                                <td className="py-3.5 px-5">
                                  <div className="flex flex-wrap items-center justify-end gap-1.5">
                                    {inv.hasPendingApproval && (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            void (async () => {
                                              try {
                                                const approved = approveInvitationPendingDraft(inv);
                                                await onSaveInvitation(approved, inv.slug);
                                                showToast(
                                                  `Disetujui! Undangan /${inv.slug} sekarang tayang ke website publik.`
                                                );
                                              } catch (err) {
                                                showToast(
                                                  `Gagal menyetujui draft: ${err instanceof Error ? err.message : String(err)}`,
                                                  'error'
                                                );
                                              }
                                            })();
                                          }}
                                          className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                                          title="Setujui perubahan draft dan tayangkan ke website publik"
                                        >
                                          <ShieldCheck className="w-3.5 h-3.5" />
                                          Setujui
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            void (async () => {
                                              try {
                                                const reverted = discardInvitationPendingDraft(inv);
                                                await onSaveInvitation(reverted, inv.slug);
                                                showToast(
                                                  `Draft /${inv.slug} dibatalkan. Versi publik tetap aman.`
                                                );
                                              } catch (err) {
                                                showToast(
                                                  `Gagal membatalkan draft: ${err instanceof Error ? err.message : String(err)}`,
                                                  'error'
                                                );
                                              }
                                            })();
                                          }}
                                          className="h-8 inline-flex items-center gap-1 px-2 rounded-lg border border-red-200 bg-red-50 hover:bg-red-100 text-red-700 text-xs font-medium cursor-pointer whitespace-nowrap"
                                          title="Batalkan draft yang belum disetujui"
                                        >
                                          <RotateCcw className="w-3 h-3" />
                                          Tolak Draft
                                        </button>
                                      </>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => onNavigateInvitation(inv.slug)}
                                      className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#0F1B3D] hover:bg-[#EEF3FB] cursor-pointer whitespace-nowrap"
                                      title="Buka Link Undangan Klien"
                                    >
                                      <ExternalLink className="w-3.5 h-3.5 text-[#2352C4]" />
                                      Undangan
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        void handleCopy(
                                          `inv-${inv.id}`,
                                          fullLink,
                                          `Link undangan /${inv.slug} tersalin.`
                                        )
                                      }
                                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#DCE5F4] bg-white text-[#52607D] hover:bg-[#EEF3FB] cursor-pointer"
                                      title="Salin Link Undangan"
                                    >
                                      {copiedKey === `inv-${inv.id}` ? (
                                        <Check className="w-3.5 h-3.5 text-[#2352C4]" />
                                      ) : (
                                        <Copy className="w-3.5 h-3.5" />
                                      )}
                                    </button>

                                    {onNavigateClientManage && (
                                      <button
                                        type="button"
                                        onClick={() => onNavigateClientManage(inv.slug)}
                                        className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg yc-brand-btn text-white text-xs font-semibold hover:opacity-95 cursor-pointer whitespace-nowrap"
                                        title={`Buka Client Portal /manage/${inv.slug}`}
                                      >
                                        <KeyRound className="w-3.5 h-3.5" />
                                        Manage
                                      </button>
                                    )}

                                    {(() => {
                                      const localLinked = linkedAccountsBySlug[inv.slug];
                                      const existingEmail =
                                        localLinked?.email ||
                                        inv.clientAccount?.email ||
                                        inv.clientEmail ||
                                        '';
                                      const hasLinkedUser = Boolean(
                                        localLinked?.userId ||
                                          inv.ownerUserId ||
                                          inv.clientAccount?.userId ||
                                          existingEmail
                                      );
                                      const matchedOrder = orders.find((o) => {
                                        const ordSlug = extractSlugFromOrderCatatan(o.catatan);
                                        const ordCode = extractOrderDisplayCode(o);
                                        return (
                                          (ordSlug && ordSlug.toLowerCase() === inv.slug.toLowerCase()) ||
                                          (inv.orderCode && ordCode === inv.orderCode)
                                        );
                                      });
                                      return (
                                        <>
                                          <button
                                            type="button"
                                            onClick={() =>
                                              setClientAccountTarget({
                                                eventId: inv.id,
                                                slug: inv.slug,
                                                coupleName: `${inv.groom.nickname} & ${inv.bride.nickname}`,
                                                existingEmail: existingEmail || undefined,
                                                phone: matchedOrder?.no_wa || undefined,
                                                hasLinkedUser,
                                              })
                                            }
                                            className={`h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                                              hasLinkedUser
                                                ? 'border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                                                : 'border-[#2352C4]/35 bg-white text-[#192D73] hover:bg-[#EEF3FB]'
                                            }`}
                                            title={
                                              hasLinkedUser
                                                ? `Akun terhubung: ${existingEmail || 'Aktif'} (klik untuk ubah/reset password)`
                                                : 'Buat akun Email & Password Portal Klien (Paket Kintsugi)'
                                            }
                                          >
                                            <UserPlus
                                              className={`w-3.5 h-3.5 ${
                                                hasLinkedUser ? 'text-emerald-700' : 'text-[#2352C4]'
                                              }`}
                                            />
                                            {hasLinkedUser ? 'Kelola Akun' : 'Buat Akun'}
                                          </button>

                                          {accessKey && (
                                            <>
                                              <button
                                                type="button"
                                                onClick={() => onNavigateClientDashboard(inv.slug, accessKey)}
                                                className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#2352C4]/35 bg-[#EEF3FB] text-[#2352C4] text-xs font-medium hover:bg-[#DCE5F4]/70 cursor-pointer whitespace-nowrap"
                                                title="Buka Link Dashboard Klien"
                                              >
                                                <LayoutDashboard className="w-3.5 h-3.5" />
                                                Dashboard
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
                                                className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#2352C4]/35 text-[#2352C4] hover:bg-[#EEF3FB] cursor-pointer"
                                                title="Salin Link Dashboard Klien"
                                              >
                                                {copiedKey === `dash-${inv.id}` ? (
                                                  <Check className="w-3.5 h-3.5 text-[#2352C4]" />
                                                ) : (
                                                  <Link2 className="w-3.5 h-3.5" />
                                                )}
                                              </button>
                                              <button
                                                type="button"
                                                onClick={() =>
                                                  void handleCopy(
                                                    `bundle-${inv.id}`,
                                                    waMessageText,
                                                    `2 Link (Undangan & Dashboard) untuk /${inv.slug} tersalin.`
                                                  )
                                                }
                                                className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#0F1B3D] hover:bg-[#EEF3FB] cursor-pointer whitespace-nowrap"
                                                title="Salin teks 2 link (Link Undangan + Link Dashboard Klien)"
                                              >
                                                {copiedKey === `bundle-${inv.id}` ? (
                                                  <Check className="w-3.5 h-3.5 text-[#2352C4]" />
                                                ) : (
                                                  <Copy className="w-3.5 h-3.5 text-[#2352C4]" />
                                                )}
                                                2 Link
                                              </button>
                                              <a
                                                href={waShareToClient}
                                                target="_blank"
                                                rel="noopener noreferrer"
                                                className="h-8 inline-flex items-center gap-1 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-medium hover:bg-emerald-100 whitespace-nowrap"
                                                title="Kirim Link Undangan & Link Dashboard Klien ke WhatsApp"
                                              >
                                                <MessageCircle className="w-3.5 h-3.5" />
                                                Kirim WA
                                              </a>
                                            </>
                                          )}
                                        </>
                                      );
                                    })()}

                                    <button
                                      type="button"
                                      onClick={() => handleStartEdit(inv)}
                                      className="h-8 px-2.5 rounded-lg yc-brand-btn text-xs font-semibold hover:opacity-95 cursor-pointer"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        if (db.invitations.length <= 1) {
                                          showToast('Minimal harus ada 1 undangan aktif.');
                                          return;
                                        }
                                        try {
                                          await onDeleteInvitation(inv.slug);
                                          showToast(`Undangan "/${inv.slug}" dihapus dari database.`);
                                        } catch (err) {
                                          showToast(
                                            err instanceof Error ? err.message : 'Gagal menghapus undangan.',
                                            'error'
                                          );
                                        }
                                      }}
                                      className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#DCE5F4] bg-white text-rose-600 hover:bg-rose-50 hover:border-rose-200 cursor-pointer"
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
            className="bg-white text-[#0F1B3D] rounded-2xl border border-[#DCE5F4] p-6 sm:p-8 space-y-8 animate-fade-in shadow-xs"
          >
            <div className="flex items-start justify-between gap-4 pb-5 border-b border-[#DCE5F4]">
              <div>
                <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0F1B3D]">
                  {originalSlug ? `Edit Undangan /${originalSlug}` : 'Tambah Undangan Klien'}
                </h2>
                <p className="text-xs text-[#52607D]">
                  Semua perubahan langsung tersimpan permanen ke database Supabase.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-xs font-medium text-[#0F1B3D] hover:bg-[#EEF3FB] cursor-pointer"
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
                <label className="block text-xs font-medium text-[#52607D]">Slug URL</label>
                <input
                  type="text"
                  value={editing.slug}
                  onChange={(e) => updateEditing({ slug: slugify(e.target.value) })}
                  placeholder="cth: rian-sinta"
                  className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] text-sm font-mono-data"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#52607D]">Pilihan Tema</label>
                <select
                  value={editing.themeId}
                  onChange={(e) => updateEditing({ themeId: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#DCE5F4] text-sm bg-white"
                >
                  {db.themes.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name} ({t.category})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#52607D]">Paket</label>
                <select
                  value={editing.packageTier}
                  onChange={(e) => updateEditing({ packageTier: e.target.value as PackageTier })}
                  className="w-full px-3 py-2.5 rounded-lg border border-[#DCE5F4] text-sm bg-white"
                >
                  <option value="Sora">Sora</option>
                  <option value="Dalkom">Dalkom</option>
                  <option value="Kintsugi">Kintsugi</option>
                </select>
              </div>
            </div>

            {/* Mempelai */}
            <div className="grid md:grid-cols-2 gap-6 pt-5 border-t border-[#DCE5F4]">
              <div className="space-y-3">
                <h3 className="text-sm font-semibold">Mempelai Pria</h3>
                <input
                  type="text"
                  value={editing.groom.nickname}
                  onChange={(e) =>
                    updateEditing({ groom: { ...editing.groom, nickname: e.target.value } })
                  }
                  placeholder="Nama panggilan (cth: Dimas)"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
                <input
                  type="text"
                  value={editing.groom.fullName}
                  onChange={(e) =>
                    updateEditing({ groom: { ...editing.groom, fullName: e.target.value } })
                  }
                  placeholder="Nama lengkap & gelar"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
                <input
                  type="text"
                  value={editing.groom.parentsLabel}
                  onChange={(e) =>
                    updateEditing({ groom: { ...editing.groom, parentsLabel: e.target.value } })
                  }
                  placeholder="Putra dari Bapak ... & Ibu ..."
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
                <input
                  type="text"
                  value={editing.groom.instagram}
                  onChange={(e) =>
                    updateEditing({ groom: { ...editing.groom, instagram: e.target.value } })
                  }
                  placeholder="@instagram"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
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
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
                <input
                  type="text"
                  value={editing.bride.fullName}
                  onChange={(e) =>
                    updateEditing({ bride: { ...editing.bride, fullName: e.target.value } })
                  }
                  placeholder="Nama lengkap & gelar"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
                <input
                  type="text"
                  value={editing.bride.parentsLabel}
                  onChange={(e) =>
                    updateEditing({ bride: { ...editing.bride, parentsLabel: e.target.value } })
                  }
                  placeholder="Putri dari Bapak ... & Ibu ..."
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
                <input
                  type="text"
                  value={editing.bride.instagram}
                  onChange={(e) =>
                    updateEditing({ bride: { ...editing.bride, instagram: e.target.value } })
                  }
                  placeholder="@instagram"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
            </div>

            {/* Acara */}
            <div className="grid md:grid-cols-2 gap-6 pt-5 border-t border-[#DCE5F4]">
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
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                    />
                    <div className="grid grid-cols-3 gap-2">
                      <input
                        type="date"
                        value={ev.date}
                        onChange={(e) =>
                          updateEditing({ [key]: { ...ev, date: e.target.value } })
                        }
                        className="w-full px-2.5 py-2 rounded-lg border border-[#DCE5F4] text-xs font-mono-data"
                      />
                      <input
                        type="time"
                        value={ev.startTime}
                        onChange={(e) =>
                          updateEditing({ [key]: { ...ev, startTime: e.target.value } })
                        }
                        className="w-full px-2.5 py-2 rounded-lg border border-[#DCE5F4] text-xs font-mono-data"
                      />
                      <input
                        type="text"
                        value={ev.endTime}
                        onChange={(e) =>
                          updateEditing({ [key]: { ...ev, endTime: e.target.value } })
                        }
                        placeholder="Selesai"
                        className="w-full px-2.5 py-2 rounded-lg border border-[#DCE5F4] text-xs font-mono-data"
                      />
                    </div>
                    <input
                      type="text"
                      value={ev.venue}
                      onChange={(e) =>
                        updateEditing({ [key]: { ...ev, venue: e.target.value } })
                      }
                      placeholder="Nama gedung / venue"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                    />
                    <textarea
                      rows={2}
                      value={ev.address}
                      onChange={(e) =>
                        updateEditing({ [key]: { ...ev, address: e.target.value } })
                      }
                      placeholder="Alamat lengkap"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm resize-none"
                    />
                    <input
                      type="url"
                      value={ev.mapsUrl}
                      onChange={(e) =>
                        updateEditing({ [key]: { ...ev, mapsUrl: e.target.value } })
                      }
                      placeholder="Link Google Maps"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-xs font-mono-data"
                    />
                  </div>
                );
              })}
            </div>

            {/* Kutipan, Foto & Musik */}
            <div className="space-y-4 pt-5 border-t border-[#DCE5F4]">
              <h3 className="text-sm font-semibold">Kutipan, Media &amp; Musik Latar</h3>
              <div className="grid sm:grid-cols-3 gap-4">
                <textarea
                  rows={2}
                  value={editing.quote.text}
                  onChange={(e) =>
                    updateEditing({ quote: { ...editing.quote, text: e.target.value } })
                  }
                  placeholder="Kutipan atau ayat"
                  className="sm:col-span-2 w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm resize-none"
                />
                <input
                  type="text"
                  value={editing.quote.source}
                  onChange={(e) =>
                    updateEditing({ quote: { ...editing.quote, source: e.target.value } })
                  }
                  placeholder="Sumber (cth: QS. Ar-Rum: 21)"
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#52607D]">
                    Foto Sampul / Hero URL
                  </label>
                  <input
                    type="text"
                    value={editing.heroPhoto}
                    onChange={(e) => updateEditing({ heroPhoto: e.target.value })}
                    className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-xs font-mono-data"
                  />
                  <select
                    value=""
                    onChange={(e) => {
                      if (e.target.value) updateEditing({ heroPhoto: e.target.value });
                    }}
                    className="w-full px-3 py-1.5 rounded-lg border border-[#DCE5F4] text-xs text-[#52607D] bg-[#EEF3FB]"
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
                  <label className="block text-xs font-medium text-[#52607D]">
                    Link Live Streaming (Opsional)
                  </label>
                  <input
                    type="url"
                    value={editing.liveStreamUrl}
                    onChange={(e) => updateEditing({ liveStreamUrl: e.target.value })}
                    placeholder="https://youtube.com/..."
                    className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-xs font-mono-data"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#52607D]">
                  Link Foto Galeri (satu URL per baris)
                </label>
                <textarea
                  rows={3}
                  value={editing.galleryPhotos.join('\n')}
                  onChange={(e) =>
                    updateEditing({ galleryPhotos: e.target.value.split('\n') })
                  }
                  className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-xs font-mono-data"
                />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#52607D]">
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
                    className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-sm bg-white"
                  >
                    {MUSIC_PRESETS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.title} — {m.mood}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#52607D]">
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
                    className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-xs font-mono-data"
                  />
                </div>
              </div>
            </div>

            {/* Love Story */}
            <div className="space-y-3 pt-5 border-t border-[#DCE5F4]">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Love Story</h3>
                <button
                  type="button"
                  onClick={addLoveStory}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2352C4] hover:underline cursor-pointer"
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
                    className="px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs font-mono-data"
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
                      className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-sm"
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
                      className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] text-xs resize-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      updateEditing({
                        loveStory: editing.loveStory.filter((s) => s.id !== story.id),
                      })
                    }
                    className="p-2 rounded-lg border border-[#DCE5F4] text-rose-700 hover:bg-rose-50 cursor-pointer"
                    aria-label="Hapus cerita"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>

            {/* Rekening & Alamat Kado */}
            <div className="space-y-4 pt-5 border-t border-[#DCE5F4]">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Rekening Bank &amp; Kado Fisik</h3>
                <button
                  type="button"
                  onClick={addBankAccount}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2352C4] hover:underline cursor-pointer"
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
                      className="px-3 py-2 rounded-lg border border-[#DCE5F4] text-sm"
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
                      className="px-3 py-2 rounded-lg border border-[#DCE5F4] text-sm font-mono-data"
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
                      className="px-3 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        updateEditing({
                          bankAccounts: editing.bankAccounts.filter((b) => b.id !== bank.id),
                        })
                      }
                      className="p-2 rounded-lg border border-[#DCE5F4] text-rose-700 hover:bg-rose-50 cursor-pointer"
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
                  className="px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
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
                  className="px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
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
                  className="px-3.5 py-2 rounded-lg border border-[#DCE5F4] text-sm"
                />
              </div>
            </div>

            {/* 2-Link Serah Terima Klien (Link Undangan + Link Dashboard) */}
            {(() => {
              const resolvedSlug = slugify(
                editing.slug ||
                  `${editing.groom.nickname}-${editing.bride.nickname}` ||
                  'slug-undangan'
              );
              const invPublicUrl = buildInvitationUrl(resolvedSlug);
              const dashUrl = buildClientDashboardUrl(
                resolvedSlug,
                editing.clientAccessKey ?? ''
              );
              const bundleMessage = buildClientDeliveryMessage({
                studioName: siteContent.studioName || STUDIO_NAME,
                groomNickname: editing.groom.nickname,
                brideNickname: editing.bride.nickname,
                invitationUrl: invPublicUrl,
                dashboardUrl: dashUrl,
              });
              const waUrl = buildGuestWhatsAppUrl(bundleMessage);

              return (
                <div className="space-y-4 pt-5 border-t border-[#DCE5F4]">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-[#2352C4]" />
                      <h3 className="text-sm font-semibold">
                        Link Undangan &amp; Link Dashboard Klien (Siap Kirim)
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        updateEditing({ clientAccessKey: generateClientAccessKey() });
                        showToast('Kode akses baru dibuat. Simpan undangan agar berlaku.');
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5F4] text-xs font-medium text-[#52607D] hover:bg-[#EEF3FB] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      Reset Kode Akses
                    </button>
                  </div>
                  <p className="text-xs text-[#52607D]">
                    Setelah undangan selesai dibuat, kirimkan kedua link di bawah ke klien agar
                    mempelai bisa mengecek undangan sekaligus mengatur tamu &amp; RSVP secara mandiri.
                  </p>

                  <div className="space-y-2.5">
                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-[#52607D]">
                        1. Link Undangan Klien (Publik)
                      </label>
                      <div className="grid sm:grid-cols-[1fr_auto] gap-2.5 items-center">
                        <input
                          type="text"
                          readOnly
                          value={invPublicUrl}
                          className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB] text-xs font-mono-data text-[#52607D]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy('editor-inv-url', invPublicUrl, 'Link Undangan tersalin.')
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[#DCE5F4] bg-white text-[#52607D] text-xs font-medium hover:bg-[#EEF3FB] cursor-pointer whitespace-nowrap"
                        >
                          {copiedKey === 'editor-inv-url' ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          Salin Undangan
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-[11px] font-medium text-[#52607D]">
                        2. Link Dashboard Klien (Privat)
                      </label>
                      <div className="grid sm:grid-cols-[1fr_auto] gap-2.5 items-center">
                        <input
                          type="text"
                          readOnly
                          value={dashUrl}
                          className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB] text-xs font-mono-data text-[#52607D]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            void handleCopy('editor-dash-url', dashUrl, 'Link Dashboard Klien tersalin.')
                          }
                          className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-[#2352C4]/35 bg-[#EEF3FB] text-[#192D73] text-xs font-medium hover:bg-[#DCE5F4] cursor-pointer whitespace-nowrap"
                        >
                          {copiedKey === 'editor-dash-url' ? (
                            <Check className="w-3.5 h-3.5" />
                          ) : (
                            <Copy className="w-3.5 h-3.5" />
                          )}
                          Salin Dashboard
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        void handleCopy(
                          'editor-bundle-wa',
                          bundleMessage,
                          'Format pesan 2 link (Undangan + Dashboard) tersalin.'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-medium text-[#0F1B3D] hover:bg-[#EEF3FB] cursor-pointer"
                    >
                      {copiedKey === 'editor-bundle-wa' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <Copy className="w-3.5 h-3.5 text-[#2352C4]" />
                      )}
                      Salin Format 2 Link
                    </button>
                    <a
                      href={waUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-medium hover:bg-emerald-800 transition-colors"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Kirim 2 Link ke WhatsApp
                    </a>
                  </div>
                </div>
              );
            })()}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-5 border-t border-[#DCE5F4]">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-5 py-2.5 rounded-xl border border-[#DCE5F4] text-sm font-medium text-[#0F1B3D] hover:bg-[#EEF3FB] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl yc-brand-btn text-sm font-semibold cursor-pointer"
              >
                <Save className="w-4 h-4" />
                Simpan Undangan
              </button>
            </div>
          </form>
        )}



        {/* 9. BACKUP / IMPORT JSON (STAND-ALONE) */}
        {activeSection === 'backup' && (
          <section className="grid md:grid-cols-2 gap-6 items-start">
            <div className="bg-white rounded-2xl border border-[#DCE5F4] p-6 sm:p-7 space-y-5 text-[#0F1B3D]">
              <div className="space-y-1">
                <h2 className="font-display text-2xl font-medium">Export &amp; Import Backup</h2>
                <p className="text-xs text-[#52607D] leading-relaxed">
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
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl yc-brand-btn text-xs font-semibold hover:opacity-95 cursor-pointer shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  Export JSON Backup
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl border border-[#DCE5F4] bg-[#EEF3FB] text-[#0F1B3D] text-xs font-medium hover:bg-[#DCE5F4] transition-colors cursor-pointer"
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
                <p className="text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl p-3">
                  {importError}
                </p>
              )}

              <div className="pt-4 border-t border-[#DCE5F4] flex items-center justify-between gap-4">
                <p className="text-xs text-[#52607D]">
                  Ingin mengembalikan contoh data awal YouthCreative?
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onResetDatabase();
                    showToast('Data dikembalikan ke contoh awal.', 'info');
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#DCE5F4] text-xs font-medium text-[#52607D] hover:text-[#0F1B3D] hover:bg-[#EEF3FB] cursor-pointer whitespace-nowrap"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  Reset Demo
                </button>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-[#DCE5F4] p-6 sm:p-7 space-y-4 text-[#0F1B3D]">
              <div className="space-y-1">
                <h3 className="font-display text-2xl font-medium">Status Database &amp; Sinkronisasi</h3>
                <p className="text-xs text-[#52607D] leading-relaxed">
                  Ringkasan data pesanan Supabase dan katalog tema lokal YouthCreative:
                </p>
              </div>

              <div className="space-y-2 text-xs font-mono-data text-[#52607D] bg-white border border-[#DCE5F4] rounded-xl p-4">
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
          <div className="max-w-2xl bg-white rounded-2xl border border-[#DCE5F4] p-6 sm:p-8 space-y-6 text-[#0F1B3D]">
            <div className="space-y-1">
              <h3 className="font-display text-2xl font-medium text-[#0F1B3D]">
                Pengaturan Akun &amp; Keamanan Admin
              </h3>
              <p className="text-xs text-[#52607D]">
                Informasi otentikasi login studio YouthCreative dan hak akses panel admin.
              </p>
            </div>

            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-white border border-[#DCE5F4] space-y-1">
                <span className="text-[11px] text-[#52607D]">Email Login Aktif</span>
                <p className="text-sm font-medium text-[#0F1B3D]">{adminSession.email}</p>
              </div>

              <div className="p-4 rounded-xl bg-white border border-[#DCE5F4] space-y-2">
                <span className="text-[11px] text-[#52607D]">Metode Otentikasi</span>
                <div>
                  <span className="inline-block px-2.5 py-1 rounded-md text-xs font-semibold bg-[#EEF3FB] text-[#2352C4] border border-[#2352C4]/30">
                    {adminSession.configuredViaEnv
                      ? 'Supabase Auth (signInWithPassword)'
                      : 'Demo Preview Mode (AI Studio)'}
                  </span>
                </div>
              </div>

              <div className="pt-4 border-t border-[#DCE5F4] flex items-center justify-between">
                <p className="text-xs text-[#52607D]">Keluar dari sesi admin saat ini</p>
                <button
                  type="button"
                  onClick={onLogout}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-rose-200 bg-rose-50 text-rose-700 text-xs font-medium hover:bg-rose-100 cursor-pointer"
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
          className="md:hidden fixed bottom-0 left-0 right-0 z-30 bg-white/95 backdrop-blur-md border-t border-[#DCE5F4] grid grid-cols-5 h-16 px-1"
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
                  active ? 'text-[#2352C4]' : 'text-[#52607D] hover:text-[#0F1B3D]'
                }`}
              >
                <span className="relative inline-flex">
                  <Icon className="w-4 h-4" />
                  {'badge' in item && item.badge && item.badge > 0 ? (
                    <span className="absolute -top-1.5 -right-2.5 px-1 min-w-[15px] h-[15px] rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center leading-none">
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
            className="flex flex-col items-center justify-center gap-1 text-[10px] font-medium cursor-pointer text-[#52607D] hover:text-[#0F1B3D] transition-colors"
          >
            <Menu className="w-4 h-4" />
            <span>Semua</span>
          </button>
        </nav>
      </div>

      {/* Order Detail Modal */}
      {(() => {
        const findMatchedInvitationForOrder = (ord: OrderItem | null) => {
          if (!ord) return null;
          const ordSlug = extractSlugFromOrderCatatan(ord.catatan).toLowerCase();
          const ordCode = extractOrderDisplayCode(ord);
          return (
            db.invitations.find(
              (inv) =>
                (ordSlug && inv.slug.toLowerCase() === ordSlug) ||
                (ordCode && inv.orderCode === ordCode)
            ) || null
          );
        };
        const matchedDetailInv = findMatchedInvitationForOrder(selectedOrderDetail);
        return (
          <OrderDetailModal
            order={selectedOrderDetail}
            updating={Boolean(selectedOrderDetail && updatingOrderIds[selectedOrderDetail.id])}
            paymentMethods={siteContent.paymentMethods}
            onClose={() => setSelectedOrderDetail(null)}
            onUpdateStatus={handleUpdateOrderStatus}
            onUpdatePaymentStatus={handleUpdateOrderPaymentStatus}
            onUpdatePaymentMethod={handleUpdateOrderPaymentMethod}
            onUpdatePaymentAmounts={handleUpdateOrderPaymentAmounts}
            getWhatsAppUrl={getWhatsAppUrl}
            onDownloadReceipt={(ord) => void handleDownloadOrderReceipt(ord)}
            onCustomInvitation={handleCustomInvitationFromOrder}
            onOpenStudioWithOrder={handleOpenStudioWithOrder}
            onUseForNewInvitation={handleCreateInvitationFromOrder}
            hasMatchedInvitation={
              matchedDetailInv
                ? resolvePackageSlot(matchedDetailInv.packageTier, siteContent.pricing) === 'kintsugi'
                : false
            }
            onOpenClientAccount={(ord) => {
              const targetInv = findMatchedInvitationForOrder(ord);
              if (!targetInv) return;
              if (resolvePackageSlot(targetInv.packageTier, siteContent.pricing) !== 'kintsugi') {
                showToast('Akun Portal Klien hanya tersedia untuk pesanan Paket Kintsugi.');
                return;
              }
              const localLinked = linkedAccountsBySlug[targetInv.slug];
              const existingEmail =
                localLinked?.email ||
                targetInv.clientAccount?.email ||
                targetInv.clientEmail ||
                '';
              setSelectedOrderDetail(null);
              setClientAccountTarget({
                eventId: targetInv.id,
                slug: targetInv.slug,
                coupleName: ord.nama_klien || `${targetInv.groom.nickname} & ${targetInv.bride.nickname}`,
                existingEmail: existingEmail || undefined,
                phone: ord.no_wa || undefined,
                hasLinkedUser: Boolean(
                  localLinked?.userId ||
                    targetInv.ownerUserId ||
                    targetInv.clientAccount?.userId ||
                    existingEmail
                ),
              });
            }}
          />
        );
      })()}

      {/* Order Delete Confirmation Modal */}
      <OrderDeleteModal
        order={orderToDelete}
        onClose={() => setOrderToDelete(null)}
        onConfirm={() => void handleConfirmDeleteOrder()}
        deleting={deletingOrder}
      />

      {/* Client Portal Account Provisioning Modal */}
      <ClientAccountModal
        open={Boolean(clientAccountTarget)}
        target={clientAccountTarget}
        studioName={siteContent.studioName || STUDIO_NAME}
        getAuthHeaders={() => buildFreshAdminHeaders(true)}
        onClose={() => setClientAccountTarget(null)}
        onSuccess={({ userId, email, slug }) => {
          setLinkedAccountsBySlug((prev) => ({
            ...prev,
            [slug]: { email, userId },
          }));
          showToast(`Akun Portal Klien (${email}) berhasil dibuat & dihubungkan!`);
        }}
      />
    </div>
  );
};
