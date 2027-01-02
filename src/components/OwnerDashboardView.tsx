import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  EyeOff,
  FileDown,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  Unlock,
  UserPlus,
} from 'lucide-react';
import { ClientAccountModal, type ClientAccountModalTarget } from './admin/ClientAccountModal';
import {
  INITIAL_CATALOG_THEMES,
  INITIAL_PIPELINE_ORDERS,
  MOCK_OWNER_KPI,
  buildOwnerClientAccessWaText,
  type MockCatalogThemeItem,
  type MockOrderPipelineItem,
} from '../data/mockData';
import { DEFAULT_PAYMENT_METHODS, DEFAULT_SITE_CONTENT, STUDIO_NAME } from '../data/seed';
import {
  getPackageDisplayNameForSlot,
  isPackageSlotActive,
  resolvePackageSlot,
  updatePricingSlotPriceLabel,
  updatePricingSlotTitle,
  type PackageSlotKey,
} from '../lib/packages';
import { extractOrderDisplayCode, extractSlugFromOrderCatatan } from '../lib/orderCodes';
import { deriveOrderStatusFromPaymentStatus } from '../lib/orderMeta';
import { buildReceiptFromOrderItem, downloadPaymentReceiptPdf } from '../lib/receiptPdf';
import { formatRupiah } from '../lib/storage';
import {
  allowMockFallback,
  isProductionBuild,
  isSupabaseConfigured,
  supabase,
  type OrderItem,
  type OrderPaymentMethod,
  type OrderPaymentStatus,
} from '../lib/supabase';
import {
  fetchOwnerConsoleData,
  generateCryptoAccessToken,
  mapEventRowToPipelineOrder,
  ownerManageEventTokenViaApi,
  ownerUpdateEventRow,
  ownerUpdateOrderPaymentRow,
  ownerUpdateOrderStatusRow,
  verifyOwnerAuthProfile,
} from '../lib/supabaseEvents';
import type { SiteContent, SitePaymentMethodItem } from '../types';

interface OwnerDashboardViewProps {
  onNavigateHome: () => void;
  onNavigateClientAdmin: (slug: string) => void;
  onNavigateAdminPanel?: () => void;
  catalogThemes?: MockCatalogThemeItem[];
  onToggleCatalogTheme?: (themeId: string) => boolean | void | Promise<boolean | void>;
  siteContent?: SiteContent;
  onSaveSiteContent?: (content: SiteContent) => boolean | void | Promise<boolean | void>;
}

type PipelineOrderRow = MockOrderPipelineItem & { eventId?: string; ownerUserId?: string };

export const OwnerDashboardView: React.FC<OwnerDashboardViewProps> = ({
  onNavigateHome,
  onNavigateClientAdmin,
  onNavigateAdminPanel,
  catalogThemes: externalCatalogThemes,
  onToggleCatalogTheme,
  siteContent,
  onSaveSiteContent,
}) => {
  const effectiveSiteContent = siteContent ?? DEFAULT_SITE_CONTENT;
  const pricingRef = React.useRef<SiteContent['pricing']>(effectiveSiteContent.pricing);
  pricingRef.current = effectiveSiteContent.pricing;
  const [pricingDraft, setPricingDraft] = useState<SiteContent['pricing']>(() =>
    structuredClone(effectiveSiteContent.pricing)
  );
  useEffect(() => {
    setPricingDraft(structuredClone(effectiveSiteContent.pricing));
  }, [effectiveSiteContent.pricing]);

  const resolvedPaymentMethods = useMemo(
    () =>
      effectiveSiteContent.paymentMethods?.length
        ? effectiveSiteContent.paymentMethods
        : DEFAULT_PAYMENT_METHODS,
    [effectiveSiteContent.paymentMethods]
  );
  const [paymentMethodsDraft, setPaymentMethodsDraft] = useState<SitePaymentMethodItem[]>(() =>
    structuredClone(resolvedPaymentMethods)
  );
  useEffect(() => {
    setPaymentMethodsDraft(structuredClone(resolvedPaymentMethods));
  }, [resolvedPaymentMethods]);
  const hasUnsavedPaymentChanges = useMemo(
    () => JSON.stringify(paymentMethodsDraft) !== JSON.stringify(resolvedPaymentMethods),
    [paymentMethodsDraft, resolvedPaymentMethods]
  );
  const paymentMethodOptions = useMemo(() => {
    const names = Array.from(
      new Set(
        paymentMethodsDraft
          .filter((m) => m.active !== false && m.name.trim())
          .map((m) => m.name.trim())
      )
    );
    if (!names.includes('Lainnya')) names.push('Lainnya');
    return names;
  }, [paymentMethodsDraft]);

  const requireOwnerAuth = isSupabaseConfigured || isProductionBuild;

  // Supabase Owner Auth state (always enforced in production or when Supabase is configured)
  const [authChecking, setAuthChecking] = useState<boolean>(isSupabaseConfigured);
  const [ownerAuth, setOwnerAuth] = useState<{
    authenticated: boolean;
    isOwner: boolean;
    email?: string;
    fullName?: string;
  }>({ authenticated: false, isOwner: false });
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginShowPass, setLoginShowPass] = useState(false);
  const [loginSubmitting, setLoginSubmitting] = useState(false);
  const [loginError, setLoginError] = useState('');

  const [orders, setOrders] = useState<PipelineOrderRow[]>(
    allowMockFallback ? INITIAL_PIPELINE_ORDERS : []
  );
  const [rawSupabaseOrders, setRawSupabaseOrders] = useState<OrderItem[]>([]);
  const [dataLoading, setDataLoading] = useState<boolean>(false);
  const [dataError, setDataError] = useState<string>('');

  const [internalCatalogThemes, setInternalCatalogThemes] = useState<MockCatalogThemeItem[]>(
    INITIAL_CATALOG_THEMES
  );

  const catalogThemes = externalCatalogThemes ?? internalCatalogThemes;

  const loadOwnerWorkspace = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setDataLoading(true);
    setDataError('');
    try {
      const { events, orders: dbOrders, error } = await fetchOwnerConsoleData();
      if (error) {
        setDataError(error);
      }
      setRawSupabaseOrders(dbOrders);
      const mappedEvents: PipelineOrderRow[] = events.map((ev) => {
        const eventCouple = (ev.couple_title || ev.couple_names || '').toLowerCase();
        const linked = dbOrders.find((ord) => {
          const ordCode = extractOrderDisplayCode(ord);
          const ordSlug = extractSlugFromOrderCatatan(ord.catatan);
          const evCode = ev.order_code || (typeof ev.invitation_data?.orderCode === 'string' ? ev.invitation_data.orderCode : '');
          return (
            (evCode && (ord.id === evCode || ordCode === evCode)) ||
            (ev.slug && ordSlug && ordSlug === ev.slug.toLowerCase()) ||
            (eventCouple && ord.nama_klien?.toLowerCase() === eventCouple)
          );
        });
        return mapEventRowToPipelineOrder(ev, linked, pricingRef.current) as PipelineOrderRow;
      });
      setOrders(mappedEvents);
      if (mappedEvents.length > 0) {
        setExpandedOrderId((prev) => prev || mappedEvents[0].id);
      }
    } finally {
      setDataLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return;
    let cancelled = false;

    const checkAndLoad = async () => {
      setAuthChecking(true);
      try {
        const status = await verifyOwnerAuthProfile();
        if (cancelled) return;
        if (status.authenticated && status.isClient) {
          await supabase?.auth.signOut().catch(() => {});
          if (cancelled) return;
          setOwnerAuth({ authenticated: false, isOwner: false });
          setLoginError(
            'Sesi sebelumnya menggunakan akun Portal Klien. Sekarang sesi Klien & Owner sudah dipisah—silakan login dengan akun Owner.'
          );
          return;
        }
        setOwnerAuth(status);
        if (status.authenticated && status.isOwner) {
          await loadOwnerWorkspace();
        }
      } finally {
        if (!cancelled) setAuthChecking(false);
      }
    };

    void checkAndLoad();

    const { data: listener } = supabase.auth.onAuthStateChange((_evt, session) => {
      if (!session) {
        setOwnerAuth({ authenticated: false, isOwner: false });
        setOrders([]);
        setRawSupabaseOrders([]);
        return;
      }
      void checkAndLoad();
    });

    return () => {
      cancelled = true;
      listener?.subscription.unsubscribe();
    };
  }, [loadOwnerWorkspace]);

  const handleOwnerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');
    if (!supabase) return;
    const cleanEmail = loginEmail.trim();
    if (!cleanEmail || !loginPassword) {
      setLoginError('Masukkan email dan kata sandi akun Owner.');
      return;
    }

    setLoginSubmitting(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: loginPassword,
      });
      if (error) {
        setLoginError(
          error.message === 'Invalid login credentials'
            ? 'Email atau password tidak sesuai.'
            : error.message
        );
        return;
      }
      if (data.user?.id) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .maybeSingle();
        if ((profile as { role?: string | null } | null)?.role === 'client') {
          await supabase.auth.signOut().catch(() => {});
          setOwnerAuth({ authenticated: false, isOwner: false });
          setLoginError(
            'Email ini terdaftar sebagai akun Portal Klien, bukan akun Admin/Owner. Gunakan akun Owner untuk masuk ke /dashboard.'
          );
          return;
        }
      }
    } catch {
      setLoginError('Gagal menghubungi server autentikasi Supabase.');
    } finally {
      setLoginSubmitting(false);
    }
  };

  const handleOwnerLogout = async () => {
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setOwnerAuth({ authenticated: false, isOwner: false });
  };

  const kpi = useMemo(() => {
    if (allowMockFallback) return MOCK_OWNER_KPI;
    const activeList = orders.filter((o) => o.status !== 'Selesai');
    const pendingList = orders.filter(
      (o) =>
        o.paymentStatus === 'Pending Payment' ||
        o.paymentStatus === 'Belum Bayar' ||
        o.paymentStatus === 'DP'
    );
    const paidTotal = orders
      .filter((o) => o.paymentStatus === 'Lunas')
      .reduce((sum, o) => sum + o.amount, 0);
    const pendingAmount = pendingList.reduce((sum, o) => sum + o.amount, 0);
    const avg = orders.length > 0 ? Math.round(orders.reduce((s, o) => s + o.amount, 0) / orders.length) : 0;

    const packageCounts = new Map<string, number>();
    for (const o of orders) {
      const slot = resolvePackageSlot(o.packageName, effectiveSiteContent.pricing);
      const pkgLabel = getPackageDisplayNameForSlot(slot, effectiveSiteContent.pricing).name || o.packageName;
      packageCounts.set(pkgLabel, (packageCounts.get(pkgLabel) || 0) + 1);
    }
    let resolvedTopPackage = 'Belum ada pesanan';
    if (packageCounts.size > 0 && orders.length > 0) {
      const [topName, topCount] = Array.from(packageCounts.entries()).sort((a, b) => b[1] - a[1])[0];
      const pct = Math.round((topCount / orders.length) * 100);
      resolvedTopPackage = `${topName} (Terpopuler - ${pct}%)`;
    }

    return {
      monthlyRevenue: paidTotal,
      monthlyRevenueFormatted: formatRupiah(paidTotal),
      revenueGrowth: `${orders.length} total event tersimpan`,
      activeOrders: activeList.length,
      activeOrdersTrend: `${orders.filter((o) => o.status === 'Proses' || o.status === 'Baru').length} dalam antrean pengerjaan`,
      pendingPayment: pendingList.length + rawSupabaseOrders.filter((r) => r.status === 'Menunggu DP').length,
      pendingPaymentAmountFormatted: formatRupiah(pendingAmount),
      averageOrderValue: avg,
      averageOrderValueFormatted: formatRupiah(avg),
      topPackage: resolvedTopPackage,
    };
  }, [orders, rawSupabaseOrders, effectiveSiteContent.pricing]);

  const midPkgInfo = useMemo(
    () => getPackageDisplayNameForSlot('dalkom', effectiveSiteContent.pricing),
    [effectiveSiteContent.pricing]
  );
  const topPkgName =
    allowMockFallback
      ? midPkgInfo.active
        ? `${midPkgInfo.name} (Best Seller - 62%)`
        : 'Paket Terpopuler (62%)'
      : kpi.topPackage;
  const hasUnsavedPricingChanges = useMemo(
    () => JSON.stringify(pricingDraft) !== JSON.stringify(effectiveSiteContent.pricing),
    [pricingDraft, effectiveSiteContent.pricing]
  );

  // Filter & expand states
  const [statusFilter, setStatusFilter] = useState<'all' | 'Baru' | 'Proses' | 'Live' | 'Selesai'>(
    'all'
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedOrderId, setExpandedOrderId] = useState<string>(
    allowMockFallback ? INITIAL_PIPELINE_ORDERS[0].id : ''
  );
  const [clientAccountTarget, setClientAccountTarget] = useState<ClientAccountModalTarget | null>(
    null
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => setToastMessage((prev) => (prev === msg ? null : prev)), 2600);
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showToast(label);
    } catch {
      showToast('Teks berhasil disalin');
    }
  };

  // Filtered orders
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((o) => {
      const slot = resolvePackageSlot(o.packageName, effectiveSiteContent.pricing);
      const livePkg = getPackageDisplayNameForSlot(slot, effectiveSiteContent.pricing);
      const matchStatus = statusFilter === 'all' || o.status === statusFilter;
      const matchSearch =
        !q ||
        o.clientName.toLowerCase().includes(q) ||
        o.id.toLowerCase().includes(q) ||
        o.slug.toLowerCase().includes(q) ||
        o.themeName.toLowerCase().includes(q) ||
        o.packageName.toLowerCase().includes(q) ||
        livePkg.name.toLowerCase().includes(q);
      return matchStatus && matchSearch;
    });
  }, [orders, statusFilter, searchQuery, effectiveSiteContent.pricing]);

  // Handle status pipeline update
  const handleUpdateOrderStatus = async (
    orderId: string,
    newStatus: 'Baru' | 'Proses' | 'Live' | 'Selesai'
  ) => {
    const prevOrders = orders;
    const target = orders.find((o) => o.id === orderId);
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o)));

    if (isSupabaseConfigured && target?.eventId) {
      const res = await ownerUpdateEventRow(target.eventId, { status: newStatus });
      if (!res.ok) {
        setOrders(prevOrders);
        showToast(res.error || 'Gagal memperbarui status event.');
        return;
      }
    }

    showToast(`Status pesanan ${orderId} diubah menjadi "${newStatus}".`);
  };

  // Handle orders table status update
  const handleUpdateRawOrderStatus = async (orderId: string, newStatus: OrderItem['status']) => {
    const prev = rawSupabaseOrders;
    setRawSupabaseOrders((curr) =>
      curr.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
    );
    const res = await ownerUpdateOrderStatusRow(orderId, newStatus);
    if (!res.ok) {
      setRawSupabaseOrders(prev);
      showToast(res.error || 'Gagal mengubah status tabel orders.');
      return;
    }
    if (res.order) {
      setRawSupabaseOrders((curr) =>
        curr.map((o) => (o.id === orderId ? { ...o, ...res.order } : o))
      );
    }
    showToast(`Status order diperbarui menjadi "${newStatus}".`);
  };

  // Handle pipeline payment status & method updates
  const handleUpdatePipelinePaymentStatus = async (
    orderId: string,
    newPaymentStatus: 'Belum Bayar' | 'DP' | 'Lunas'
  ) => {
    const prevOrders = orders;
    const target = orders.find((o) => o.id === orderId);
    const derivedPipelineStatus: 'Baru' | 'Proses' | 'Live' | 'Selesai' =
      newPaymentStatus === 'Belum Bayar'
        ? 'Baru'
        : newPaymentStatus === 'DP'
          ? 'Proses'
          : target?.status === 'Live'
            ? 'Live'
            : 'Selesai';
    const shouldSyncStatus = Boolean(target && derivedPipelineStatus !== target.status);

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              paymentStatus: newPaymentStatus,
              ...(shouldSyncStatus ? { status: derivedPipelineStatus } : {}),
            }
          : o
      )
    );

    if (isSupabaseConfigured && target?.eventId) {
      const res = await ownerUpdateEventRow(target.eventId, {
        payment_status: newPaymentStatus,
        ...(shouldSyncStatus ? { status: derivedPipelineStatus } : {}),
      });
      if (!res.ok) {
        setOrders(prevOrders);
        showToast(res.error || 'Gagal memperbarui status pembayaran.');
        return;
      }
    }
    showToast(
      shouldSyncStatus
        ? `Status pembayaran ${orderId} diubah menjadi "${newPaymentStatus}" & status otomatis menjadi "${derivedPipelineStatus}".`
        : `Status pembayaran ${orderId} diubah menjadi "${newPaymentStatus}".`
    );
  };

  const handleUpdatePipelinePaymentMethod = async (
    orderId: string,
    newPaymentMethod: OrderPaymentMethod
  ) => {
    const prevOrders = orders;
    const target = orders.find((o) => o.id === orderId);
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, paymentMethod: newPaymentMethod } : o))
    );

    if (isSupabaseConfigured && target?.eventId) {
      const res = await ownerUpdateEventRow(target.eventId, {
        payment_method: newPaymentMethod,
      });
      if (!res.ok) {
        setOrders(prevOrders);
        showToast(res.error || 'Gagal memperbarui metode pembayaran.');
        return;
      }
    }
    showToast(`Metode pembayaran ${orderId} diubah menjadi "${newPaymentMethod}".`);
  };

  // Handle raw orders table payment updates
  const handleUpdateRawOrderPaymentStatus = async (
    orderId: string,
    newPaymentStatus: OrderPaymentStatus
  ) => {
    const prev = rawSupabaseOrders;
    const target = rawSupabaseOrders.find((o) => o.id === orderId);
    const derivedStatus = deriveOrderStatusFromPaymentStatus(newPaymentStatus);
    const syncedStatus = derivedStatus && derivedStatus !== target?.status ? derivedStatus : null;
    const patch: { payment_status: OrderPaymentStatus; status?: OrderItem['status'] } = syncedStatus
      ? { payment_status: newPaymentStatus, status: syncedStatus }
      : { payment_status: newPaymentStatus };

    setRawSupabaseOrders((curr) =>
      curr.map((o) =>
        o.id === orderId
          ? {
              ...o,
              payment_status: newPaymentStatus,
              ...(syncedStatus ? { status: syncedStatus } : {}),
            }
          : o
      )
    );
    const res = await ownerUpdateOrderPaymentRow(orderId, patch);
    if (!res.ok) {
      setRawSupabaseOrders(prev);
      showToast(res.error || 'Gagal mengubah status pembayaran order.');
      return;
    }
    if (res.order) {
      const serverOrder = res.order;
      setRawSupabaseOrders((curr) =>
        curr.map((o) =>
          o.id === orderId
            ? {
                ...o,
                ...serverOrder,
                payment_status: newPaymentStatus,
                ...(syncedStatus ? { status: syncedStatus } : {}),
              }
            : o
        )
      );
    }
    showToast(
      syncedStatus
        ? `Status pembayaran diperbarui menjadi "${newPaymentStatus}" & status order otomatis menjadi "${syncedStatus}".`
        : `Status pembayaran order diperbarui menjadi "${newPaymentStatus}".`
    );
  };

  const handleUpdateRawOrderPaymentMethod = async (
    orderId: string,
    newPaymentMethod: OrderPaymentMethod
  ) => {
    const prev = rawSupabaseOrders;
    setRawSupabaseOrders((curr) =>
      curr.map((o) => (o.id === orderId ? { ...o, payment_method: newPaymentMethod } : o))
    );
    const res = await ownerUpdateOrderPaymentRow(orderId, { payment_method: newPaymentMethod });
    if (!res.ok) {
      setRawSupabaseOrders(prev);
      showToast(res.error || 'Gagal mengubah metode pembayaran order.');
      return;
    }
    if (res.order) {
      setRawSupabaseOrders((curr) =>
        curr.map((o) => (o.id === orderId ? { ...o, ...res.order } : o))
      );
    }
    showToast(`Metode pembayaran order diperbarui menjadi "${newPaymentMethod}".`);
  };

  const handleDownloadPipelineReceipt = async (order: MockOrderPipelineItem) => {
    try {
      const filename = await downloadPaymentReceiptPdf({
        orderCode: order.id,
        clientName: order.clientName,
        clientPhone: order.phone !== '-' ? order.phone : undefined,
        slug: order.slug,
        packageName: order.packageName,
        themeName: order.themeName,
        eventDate: order.eventDate,
        orderDate: order.createdAt,
        paidDate: new Date().toISOString(),
        paymentMethod: order.paymentMethod || 'Transfer / Digital Payment',
        paymentStatus: order.paymentStatus,
        orderStatus: order.status,
        totalAmount: order.amount || 0,
        paidAmount: order.paymentStatus === 'Lunas' ? order.amount || 0 : 0,
        studioName: siteContent?.studioName || STUDIO_NAME,
        studioWhatsapp: siteContent?.whatsappNumber,
        studioWebsite: typeof window !== 'undefined' ? window.location.origin : undefined,
      });
      showToast(`Kwitansi PDF berhasil diunduh (${filename}).`);
    } catch (err) {
      console.error('Failed to generate pipeline receipt PDF:', err);
      showToast('Gagal membuat file PDF kwitansi. Silakan coba lagi.');
    }
  };

  const handleDownloadRawOrderReceipt = async (ord: OrderItem) => {
    try {
      const payload = buildReceiptFromOrderItem(ord, {
        studioName: siteContent?.studioName || STUDIO_NAME,
        studioWhatsapp: siteContent?.whatsappNumber,
        studioWebsite: typeof window !== 'undefined' ? window.location.origin : undefined,
      });
      const filename = await downloadPaymentReceiptPdf(payload);
      showToast(`Kwitansi PDF berhasil diunduh (${filename}).`);
    } catch (err) {
      console.error('Failed to generate order receipt PDF:', err);
      showToast('Gagal membuat file PDF kwitansi. Silakan coba lagi.');
    }
  };

  // Toggle theme visibility in catalog (persists to Supabase via onToggleCatalogTheme)
  const handleToggleThemeCatalog = async (theme: MockCatalogThemeItem) => {
    const next = !theme.activeInCatalog;
    if (onToggleCatalogTheme) {
      try {
        const res = await onToggleCatalogTheme(theme.id);
        if (res === false) {
          showToast(`Gagal menyimpan status tema "${theme.name}" ke Supabase.`);
          return;
        }
      } catch (err) {
        showToast(err instanceof Error ? err.message : `Gagal memperbarui status tema "${theme.name}".`);
        return;
      }
    } else {
      setInternalCatalogThemes((prev) =>
        prev.map((t) => (t.id === theme.id ? { ...t, activeInCatalog: next } : t))
      );
    }
    showToast(`Tema "${theme.name}" sekarang ${next ? 'Aktif' : 'Nonaktif'} di katalog (tersimpan).`);
  };

  // Toggle magic token active state (prefers server-side owner endpoint so revocation is immediate)
  const handleToggleTokenActive = async (orderId: string) => {
    const prevOrders = orders;
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;
    const next = !target.tokenActive;

    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, tokenActive: next } : o)));

    if (isSupabaseConfigured && target.eventId) {
      const action = next ? 'enable' : 'revoke';
      const sessionRes = supabase ? await supabase.auth.getSession() : { data: { session: null } };
      const jwt = sessionRes.data.session?.access_token;

      if (jwt) {
        const apiRes = await ownerManageEventTokenViaApi(target.eventId, action, jwt);
        if (apiRes.ok) {
          if (typeof apiRes.tokenEnabled === 'boolean') {
            setOrders((prev) =>
              prev.map((o) => (o.id === orderId ? { ...o, tokenActive: apiRes.tokenEnabled! } : o))
            );
          }
          showToast(
            `Magic Token ${target.clientName} sekarang ${next ? 'Diaktifkan' : 'Dinonaktifkan'}.`
          );
          return;
        }
        if (!apiRes.unconfigured) {
          setOrders(prevOrders);
          showToast(apiRes.error || 'Gagal memperbarui status token.');
          return;
        }
      }

      const res = await ownerUpdateEventRow(target.eventId, { token_enabled: next });
      if (!res.ok) {
        setOrders(prevOrders);
        showToast(res.error || 'Gagal memperbarui status token.');
        return;
      }
    }

    showToast(
      `Magic Token ${target.clientName} sekarang ${next ? 'Diaktifkan' : 'Dinonaktifkan'}.`
    );
  };

  // Reset/Regenerate Token (server-side CSPRNG rotation invalidates old token & sessions immediately)
  const handleResetToken = async (orderId: string) => {
    const prevOrders = orders;
    const target = orders.find((o) => o.id === orderId);
    if (!target) return;

    if (isSupabaseConfigured && target.eventId) {
      const sessionRes = supabase ? await supabase.auth.getSession() : { data: { session: null } };
      const jwt = sessionRes.data.session?.access_token;

      if (jwt) {
        const apiRes = await ownerManageEventTokenViaApi(target.eventId, 'reset', jwt);
        if (apiRes.ok && apiRes.accessToken) {
          setOrders((prev) =>
            prev.map((o) =>
              o.id === orderId
                ? { ...o, magicToken: apiRes.accessToken!, tokenActive: true }
                : o
            )
          );
          showToast('Token akses darurat baru berhasil di-reset!');
          return;
        }
        if (!apiRes.unconfigured) {
          setOrders(prevOrders);
          showToast(apiRes.error || 'Gagal mereset token di server.');
          return;
        }
      }
    }

    let newToken: string;
    try {
      newToken = generateCryptoAccessToken();
    } catch {
      showToast('Browser tidak mendukung pembuatan token aman.');
      return;
    }

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, magicToken: newToken, tokenActive: true } : o))
    );

    if (isSupabaseConfigured && target.eventId) {
      const res = await ownerUpdateEventRow(target.eventId, {
        access_token: newToken,
        token_enabled: true,
      });
      if (!res.ok) {
        setOrders(prevOrders);
        showToast(res.error || 'Gagal mereset token di Supabase.');
        return;
      }
    }

    showToast('Token akses darurat baru berhasil di-reset!');
  };

  if (requireOwnerAuth && authChecking) {
    return (
      <div className="min-h-[100dvh] yc-hero-ambient text-[#0F1B3D] flex flex-col items-center justify-center p-6">
        <div className="flex items-center gap-2.5 text-xs text-[#52607D]">
          <Loader2 className="w-4 h-4 animate-spin text-[#2352C4]" />
          <span>Memverifikasi akses Owner Console...</span>
        </div>
      </div>
    );
  }

  if (requireOwnerAuth && !ownerAuth.authenticated) {
    return (
      <div className="min-h-[100dvh] yc-hero-ambient text-[#0F1B3D] flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm yc-elevated-card bg-white border border-[#DCE5F4] rounded-2xl p-7 space-y-6 animate-fade-up">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600" />
              <span className="text-[11px] font-mono-data uppercase tracking-wider text-[#52607D]">
                Owner Console Auth
              </span>
            </div>
            <h1 className="font-display text-2xl font-medium tracking-[-0.02em] text-[#0F1B3D]">
              Command Center
            </h1>
            <p className="text-xs text-[#52607D] leading-relaxed">
              Masuk menggunakan akun Supabase dengan peran owner untuk mengelola pesanan &amp; akses klien.
            </p>
          </div>

          <form onSubmit={handleOwnerLogin} className="space-y-4" noValidate>
            {loginError && (
              <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {loginError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#0F1B3D]">Email Owner</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="owner@youthcreative.id"
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#0F1B3D] placeholder-[#52607D]/55 focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-medium text-[#0F1B3D]">Password</label>
              <div className="relative">
                <input
                  type={loginShowPass ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-9 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#0F1B3D] placeholder-[#52607D]/55 focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15"
                />
                <button
                  type="button"
                  onClick={() => setLoginShowPass((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#52607D] hover:text-[#0F1B3D] cursor-pointer"
                >
                  {loginShowPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginSubmitting}
              className="w-full py-3 rounded-lg yc-brand-btn text-xs font-semibold transition-all cursor-pointer disabled:opacity-75 flex items-center justify-center gap-2"
            >
              {loginSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Masuk ke Command Center</span>
            </button>
          </form>

          <button
            type="button"
            onClick={onNavigateHome}
            className="w-full py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
          >
            ← Kembali ke Katalog Publik
          </button>
        </div>
      </div>
    );
  }

  if (requireOwnerAuth && ownerAuth.authenticated && !ownerAuth.isOwner) {
    const sqlHint = `UPDATE public.profiles SET role = 'owner' WHERE email = '${(ownerAuth.email || 'admin@studio.com').replace(/'/g, "''")}';`;
    return (
      <div className="min-h-[100dvh] yc-hero-ambient text-[#0F1B3D] flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-md yc-elevated-card bg-white border border-[#DCE5F4] rounded-2xl p-7 text-center space-y-4">
          <div className="w-11 h-11 mx-auto rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-rose-600" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-[#0F1B3D]">Akses Terbatas</h1>
            <p className="text-xs text-[#52607D] leading-relaxed">
              Akun <span className="text-[#0F1B3D] font-mono">{ownerAuth.email}</span> belum memiliki peran{' '}
              <code className="text-[#192D73]">owner</code> pada tabel <code>profiles</code> di Supabase.
            </p>
            <div className="mt-2 p-2.5 rounded-lg bg-[#F8FAFC] border border-[#DCE5F4] text-left">
              <p className="text-[10px] font-medium text-[#52607D] mb-1">
                Jalankan SQL ini di Supabase SQL Editor untuk mengaktifkan Owner:
              </p>
              <code className="block text-[10px] font-mono-data text-[#192D73] break-all select-all">
                {sqlHint}
              </code>
            </div>
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={handleOwnerLogout}
              className="w-full py-2.5 rounded-lg yc-brand-btn text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Ganti &amp; Login dengan Akun Owner
            </button>
            <button
              type="button"
              onClick={() => void copyToClipboard(sqlHint, 'Query SQL owner disalin!')}
              className="w-full py-2 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB] hover:bg-[#DCE5F4]/60 text-xs font-semibold text-[#192D73] cursor-pointer transition-colors"
            >
              Salin Query SQL Owner
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="w-full py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#52607D] hover:text-[#192D73] cursor-pointer"
            >
              Kembali ke Katalog Publik
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#F8FAFC] text-[#0F1B3D] font-sans antialiased selection:bg-[#2352C4]/20 pb-24">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-[#0F1B3D] text-white px-4 py-2.5 rounded-xl text-xs font-medium shadow-[0_12px_28px_-6px_rgba(15,27,61,0.38)] border border-white/15 flex items-center gap-2 animate-fade-in pointer-events-none">
          <CheckCircle2 className="w-4 h-4 text-[#89B0FF]" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Bar - YouthCreative Light SaaS Header */}
      <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-[#DCE5F4] px-4 sm:px-8 py-3.5 shadow-[0_4px_20px_-6px_rgba(25,45,115,0.08)]">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onNavigateHome}
              className="p-1.5 -ml-1.5 rounded-lg text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
              title="Ke Halaman Utama"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse" />
              <span className="font-bold text-sm tracking-[-0.01em] text-[#0F1B3D]">
                YouthCreative Command Center
              </span>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-mono-data font-medium bg-[#EEF3FB] text-[#192D73] border border-[#DCE5F4]">
                SaaS Owner Console
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {isSupabaseConfigured && (
              <button
                type="button"
                onClick={() => void loadOwnerWorkspace()}
                disabled={dataLoading}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] text-xs font-medium text-[#0F1B3D] transition-colors cursor-pointer disabled:opacity-60 shadow-[0_2px_8px_-2px_rgba(25,45,115,0.05)]"
                title="Muat ulang data Supabase"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Sync</span>
              </button>
            )}
            {onNavigateAdminPanel && (
              <button
                type="button"
                onClick={onNavigateAdminPanel}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#2352C4]/30 bg-[#EEF3FB] hover:bg-[#DCE5F4]/70 text-xs font-semibold text-[#192D73] transition-colors cursor-pointer"
              >
                <span>Admin Panel</span>
              </button>
            )}
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] text-xs font-medium text-[#0F1B3D] transition-colors cursor-pointer shadow-[0_2px_8px_-2px_rgba(25,45,115,0.05)]"
            >
              <span>Katalog Publik</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#2352C4]" />
            </button>
            {isSupabaseConfigured && ownerAuth.authenticated && (
              <button
                type="button"
                onClick={handleOwnerLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
                title="Keluar dari Owner Console"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="max-w-7xl mx-auto px-4 sm:px-8 py-8 space-y-8">
        {dataError && (
          <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-800">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <div>
                <p className="font-semibold">Sinkronisasi database Supabase mengalami kendala</p>
                <p className="text-rose-700 mt-0.5">{dataError}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void loadOwnerWorkspace()}
              className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-800 font-semibold hover:bg-rose-100 cursor-pointer shrink-0"
            >
              Coba Muat Ulang
            </button>
          </div>
        )}

        {/* Section 1: 4 Top KPI Cards */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono-data uppercase tracking-wider text-[#52607D]">
              Ikhtisar Performa Bisnis
            </h2>
            <span className="text-xs text-[#52607D] tabular-nums">Bulan Berjalan</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1: Omzet Bulan Ini */}
            <div className="yc-elevated-card rounded-2xl bg-white border border-[#DCE5F4] p-5 space-y-2 shadow-[0_4px_20px_-4px_rgba(25,45,115,0.06)] hover:border-[#2352C4]/40 transition-all">
              <div className="flex items-center justify-between text-[#52607D]">
                <span className="text-xs font-medium">Omzet Bulan Ini</span>
                <span className="p-1.5 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold tracking-tight text-[#0F1B3D] tabular-nums">
                {kpi.monthlyRevenueFormatted}
              </p>
              <p className="text-[11px] text-emerald-700 font-medium">{kpi.revenueGrowth}</p>
            </div>

            {/* KPI 2: Order Aktif */}
            <div className="yc-elevated-card rounded-2xl bg-white border border-[#DCE5F4] p-5 space-y-2 shadow-[0_4px_20px_-4px_rgba(25,45,115,0.06)] hover:border-[#2352C4]/40 transition-all">
              <div className="flex items-center justify-between text-[#52607D]">
                <span className="text-xs font-medium">Order Aktif</span>
                <span className="p-1.5 rounded-lg bg-[#EEF3FB] text-[#2352C4] border border-[#2352C4]/20">
                  <Package className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold tracking-tight text-[#0F1B3D] tabular-nums">
                {kpi.activeOrders} <span className="text-sm font-normal text-[#52607D]">Pesanan</span>
              </p>
              <p className="text-[11px] text-[#52607D] font-medium truncate">
                {kpi.activeOrdersTrend}
              </p>
            </div>

            {/* KPI 3: Pending Payment */}
            <div className="yc-elevated-card rounded-2xl bg-white border border-[#DCE5F4] p-5 space-y-2 shadow-[0_4px_20px_-4px_rgba(25,45,115,0.06)] hover:border-[#2352C4]/40 transition-all">
              <div className="flex items-center justify-between text-[#52607D]">
                <span className="text-xs font-medium">Pending Payment</span>
                <span className="p-1.5 rounded-lg bg-amber-50 text-amber-800 border border-amber-200">
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold tracking-tight text-amber-800 tabular-nums">
                {kpi.pendingPayment} <span className="text-sm font-normal text-[#52607D]">Order</span>
              </p>
              <p className="text-[11px] text-[#52607D] font-medium truncate">
                Total tertahan: {kpi.pendingPaymentAmountFormatted}
              </p>
            </div>

            {/* KPI 4: Rata-rata Paket */}
            <div className="yc-elevated-card rounded-2xl bg-white border border-[#DCE5F4] p-5 space-y-2 shadow-[0_4px_20px_-4px_rgba(25,45,115,0.06)] hover:border-[#2352C4]/40 transition-all">
              <div className="flex items-center justify-between text-[#52607D]">
                <span className="text-xs font-medium">Rata-rata Paket</span>
                <span className="p-1.5 rounded-lg bg-purple-50 text-purple-700 border border-purple-200">
                  <Sparkles className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold tracking-tight text-[#0F1B3D] tabular-nums">
                {kpi.averageOrderValueFormatted}
              </p>
              <p className="text-[11px] text-purple-700 font-medium truncate">{topPkgName}</p>
            </div>
          </div>
        </section>

        {/* Section 2: Pipeline Order & Inline Hybrid Client Access Cards */}
        <section className="yc-elevated-card rounded-2xl bg-white border border-[#DCE5F4] overflow-hidden space-y-4 p-5 sm:p-6 shadow-[0_6px_24px_-6px_rgba(25,45,115,0.08)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="font-display text-lg font-medium tracking-[-0.01em] text-[#0F1B3D] flex items-center gap-2">
                <span>Pipeline Order &amp; Kontrol Akses Klien (Hybrid)</span>
                <span className="px-2 py-0.5 rounded text-[11px] bg-[#EEF3FB] text-[#192D73] font-mono-data border border-[#DCE5F4]">
                  {filteredOrders.length} Order
                </span>
              </h3>
              <p className="text-xs text-[#52607D]">
                Ubah status pengerjaan (Baru → Proses → Live → Selesai) dan kelola Mode 1 Email Login &amp; Mode 2 Magic Link per event.
              </p>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              {(['all', 'Baru', 'Proses', 'Live', 'Selesai'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer whitespace-nowrap ${
                    statusFilter === st
                      ? 'yc-brand-btn'
                      : 'text-[#52607D] hover:text-[#0F1B3D] hover:bg-[#EEF3FB]'
                  }`}
                >
                  {st === 'all' ? 'Semua' : st}
                </button>
              ))}
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#52607D]/70" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama klien, nomor order (YC-), tema..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-white border border-[#DCE5F4] text-xs text-[#0F1B3D] placeholder-[#52607D]/55 focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 shadow-[0_2px_8px_-2px_rgba(25,45,115,0.05)]"
            />
          </div>

          {/* Pipeline Table + Expandable Hybrid Client Access Card per Order */}
          <div className="overflow-x-auto border border-[#DCE5F4] rounded-xl">
            <table className="w-full text-left text-xs text-[#52607D]">
              <thead className="bg-[#EEF3FB] text-[11px] uppercase tracking-wider text-[#192D73] font-semibold border-b border-[#DCE5F4]">
                <tr>
                  <th className="py-3 px-4">ID / Klien</th>
                  <th className="py-3 px-4">Paket &amp; Tema</th>
                  <th className="py-3 px-4">Nominal</th>
                  <th className="py-3 px-4">Pembayaran</th>
                  <th className="py-3 px-4">Status Pipeline</th>
                  <th className="py-3 px-4 text-right">Akses &amp; Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE5F4]">
                {filteredOrders.map((order) => {
                  const isExpanded = expandedOrderId === order.id;
                  const magicUrl = `${window.location.origin}/manage/${order.slug}?token=${order.magicToken}`;
                  const orderSlot = resolvePackageSlot(order.packageName, effectiveSiteContent.pricing);
                  const livePkg = getPackageDisplayNameForSlot(
                    orderSlot,
                    effectiveSiteContent.pricing
                  );

                  return (
                    <React.Fragment key={order.id}>
                      <tr className="hover:bg-[#EEF3FB]/40 transition-colors">
                        <td className="py-3.5 px-4 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono-data text-[11px] font-semibold text-[#192D73]">
                              {order.id}
                            </span>
                            <span className="text-[10px] text-[#52607D]/70">· {order.createdAt}</span>
                          </div>
                          <p className="font-semibold text-[#0F1B3D] text-sm">{order.clientName}</p>
                          <p className="text-[11px] text-[#52607D]">{order.phone}</p>
                          {order.slug && (
                            <p className="text-[10px] font-mono-data text-[#2352C4] truncate max-w-[200px]">
                              /{order.slug}
                            </p>
                          )}
                        </td>

                        <td className="py-3.5 px-4 space-y-1">
                          {livePkg.active ? (
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                                orderSlot === 'kintsugi'
                                  ? 'bg-[#192D73] text-white shadow-xs'
                                  : orderSlot === 'dalkom'
                                  ? 'bg-[#EEF3FB] text-[#192D73] border border-[#2352C4]/30'
                                  : 'bg-[#EEF3FB] text-[#52607D] border border-[#DCE5F4]'
                              }`}
                            >
                              Paket {livePkg.name}
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-[#EEF3FB] text-[#52607D] border border-[#DCE5F4]">
                              Paket Dihapus
                            </span>
                          )}
                          <p className="text-xs text-[#0F1B3D] font-medium">{order.themeName}</p>
                          <p className="text-[11px] text-[#52607D]">Acara: {order.eventDate}</p>
                        </td>

                        <td className="py-3.5 px-4 space-y-1">
                          <p className="font-bold text-[#0F1B3D] tabular-nums">{order.amountFormatted}</p>
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-medium ${
                              order.paymentStatus === 'Lunas'
                                ? 'text-emerald-800 bg-emerald-50 border border-emerald-200'
                                : order.paymentStatus === 'DP'
                                ? 'text-sky-800 bg-sky-50 border border-sky-200'
                                : 'text-amber-800 bg-amber-50 border border-amber-200'
                            }`}
                          >
                            {order.paymentStatus === 'Pending Payment' ? 'Belum Bayar' : order.paymentStatus}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 space-y-1.5">
                          <select
                            value={
                              order.paymentStatus === 'Pending Payment'
                                ? 'Belum Bayar'
                                : order.paymentStatus
                            }
                            onChange={(e) =>
                              void handleUpdatePipelinePaymentStatus(
                                order.id,
                                e.target.value as 'Belum Bayar' | 'DP' | 'Lunas'
                              )
                            }
                            aria-label={`Status pembayaran ${order.clientName}`}
                            className={`block w-full text-[11px] px-2 py-1 rounded-lg border font-semibold cursor-pointer transition-colors ${
                              order.paymentStatus === 'Lunas'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : order.paymentStatus === 'DP'
                                ? 'bg-sky-50 text-sky-800 border-sky-200'
                                : 'bg-amber-50 text-amber-800 border-amber-200'
                            }`}
                          >
                            <option value="Belum Bayar">Belum Bayar</option>
                            <option value="DP">DP</option>
                            <option value="Lunas">Lunas</option>
                          </select>

                          <select
                            value={order.paymentMethod || 'BCA'}
                            onChange={(e) =>
                              void handleUpdatePipelinePaymentMethod(
                                order.id,
                                e.target.value as OrderPaymentMethod
                              )
                            }
                            aria-label={`Metode pembayaran ${order.clientName}`}
                            className="block w-full text-[11px] px-2 py-1 rounded-lg border border-[#DCE5F4] bg-white text-[#0F1B3D] font-mono-data cursor-pointer"
                          >
                            {paymentMethodOptions.map((name) => (
                              <option key={name} value={name}>
                                {name}
                              </option>
                            ))}
                            {order.paymentMethod &&
                              !paymentMethodOptions.includes(order.paymentMethod) && (
                                <option value={order.paymentMethod}>{order.paymentMethod}</option>
                              )}
                          </select>

                          {order.paymentStatus === 'Lunas' && (
                            <button
                              type="button"
                              onClick={() => void handleDownloadPipelineReceipt(order)}
                              className="w-full inline-flex items-center justify-center gap-1 text-[11px] px-2 py-1 rounded-lg border border-[#2352C4]/35 bg-[#EEF3FB] hover:bg-[#DCE5F4] text-[#192D73] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                              title="Unduh kwitansi PDF transaksi lunas"
                            >
                              <FileDown className="w-3 h-3 text-[#2352C4]" />
                              <span>Kwitansi PDF</span>
                            </button>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <select
                            value={order.status}
                            onChange={(e) =>
                              handleUpdateOrderStatus(
                                order.id,
                                e.target.value as 'Baru' | 'Proses' | 'Live' | 'Selesai'
                              )
                            }
                            className={`text-xs px-2.5 py-1 rounded-lg border font-semibold cursor-pointer transition-colors ${
                              order.status === 'Baru'
                                ? 'bg-blue-50 text-blue-800 border-blue-200'
                                : order.status === 'Proses'
                                ? 'bg-amber-50 text-amber-800 border-amber-200'
                                : order.status === 'Live'
                                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                : 'bg-[#EEF3FB] text-[#52607D] border-[#DCE5F4]'
                            }`}
                          >
                            <option value="Baru">● Baru</option>
                            <option value="Proses">● Proses</option>
                            <option value="Live">● Live</option>
                            <option value="Selesai">● Selesai</option>
                          </select>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="flex flex-col items-end gap-1.5">
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedOrderId(isExpanded ? '' : order.id)
                                }
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                                  isExpanded
                                    ? 'bg-[#EEF3FB] border-[#2352C4]/40 text-[#192D73]'
                                    : 'bg-white hover:bg-[#EEF3FB] text-[#0F1B3D] border-[#DCE5F4]'
                                }`}
                              >
                                <KeyRound className="w-3 h-3 text-[#2352C4]" />
                                <span>Kartu Akses</span>
                                {isExpanded ? (
                                  <ChevronUp className="w-3 h-3" />
                                ) : (
                                  <ChevronDown className="w-3 h-3" />
                                )}
                              </button>

                              <button
                                type="button"
                                onClick={() => onNavigateClientAdmin(order.slug)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg yc-brand-btn text-white text-xs font-semibold hover:opacity-95 transition-opacity cursor-pointer whitespace-nowrap shadow-xs"
                                title="Buka tampilan Client Admin untuk pesanan ini"
                              >
                                <span>Manage</span>
                                <ArrowUpRight className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="text-[10px] text-[#52607D]">
                              {order.tokenActive ? (
                                <span className="text-emerald-700 font-medium">Magic Token Aktif</span>
                              ) : (
                                <span className="text-rose-700">Token Nonaktif</span>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>

                      {/* Inline Kartu Kontrol Akses Klien (Hybrid) */}
                      {isExpanded && (
                        <tr className="bg-[#EEF3FB]/60">
                          <td colSpan={6} className="p-4 sm:p-5 border-t border-[#DCE5F4]">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                              {/* Mode 1: Info Email Login Akun Klien */}
                              <div className="p-4 rounded-xl bg-white border border-[#DCE5F4] space-y-2.5 shadow-xs">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span className="text-xs font-semibold text-[#0F1B3D] flex items-center gap-1.5">
                                    <Mail className="w-3.5 h-3.5 text-[#2352C4]" />
                                    Mode 1: Email Login Akun Klien
                                  </span>
                                  <span
                                    className={`px-2 py-0.5 rounded border text-[10px] font-medium ${
                                      order.ownerUserId || (order.email && order.email !== '-')
                                        ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                        : 'bg-amber-50 text-amber-800 border-amber-200'
                                    }`}
                                  >
                                    {order.ownerUserId || (order.email && order.email !== '-')
                                      ? 'Akun Terhubung'
                                      : 'Belum Ada Akun'}
                                  </span>
                                </div>
                                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#DCE5F4] flex items-center justify-between gap-2">
                                  <span className="font-mono-data text-xs text-[#0F1B3D] truncate">
                                    {order.email && order.email !== '-'
                                      ? order.email
                                      : 'Belum ada email akun klien'}
                                  </span>
                                  {order.email && order.email !== '-' && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        copyToClipboard(order.email, 'Email login klien disalin!')
                                      }
                                      className="text-[11px] text-[#52607D] hover:text-[#192D73] inline-flex items-center gap-1 cursor-pointer shrink-0 font-medium"
                                    >
                                      <Copy className="w-3 h-3" /> Salin
                                    </button>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                                  <p className="text-[11px] text-[#52607D] leading-relaxed">
                                    Portal: <code className="text-[#192D73]">/client-admin</code>
                                  </p>
                                  <div className="flex items-center gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setClientAccountTarget({
                                          eventId: order.eventId,
                                          slug: order.slug,
                                          coupleName: order.clientName,
                                          existingEmail: order.email,
                                          phone: order.phone,
                                          hasLinkedUser: Boolean(
                                            order.ownerUserId || (order.email && order.email !== '-')
                                          ),
                                        })
                                      }
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg yc-brand-btn text-white text-[11px] font-semibold cursor-pointer shadow-xs"
                                    >
                                      <UserPlus className="w-3 h-3" />
                                      <span>
                                        {order.ownerUserId || (order.email && order.email !== '-')
                                          ? 'Ubah / Reset Akun'
                                          : 'Buat Akun Klien'}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onNavigateClientAdmin(order.slug)}
                                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#2352C4]/30 bg-[#EEF3FB] hover:bg-[#DCE5F4] text-[#192D73] text-[11px] font-semibold cursor-pointer"
                                    >
                                      <span>Buka Portal</span>
                                      <ArrowUpRight className="w-3 h-3" />
                                    </button>
                                  </div>
                                </div>
                              </div>

                              {/* Mode 2: Magic Link / Token Rahasia Darurat */}
                              <div className="p-4 rounded-xl bg-white border border-[#DCE5F4] space-y-3 shadow-xs">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span className="text-xs font-semibold text-[#0F1B3D] flex items-center gap-1.5">
                                    <KeyRound className="w-3.5 h-3.5 text-[#2352C4]" />
                                    Mode 2: Magic Link / Token Darurat
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() => handleToggleTokenActive(order.id)}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                                      order.tokenActive
                                        ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                                        : 'bg-rose-50 text-rose-800 border border-rose-200'
                                    }`}
                                  >
                                    {order.tokenActive ? (
                                      <>
                                        <Unlock className="w-3 h-3" /> Aktif
                                      </>
                                    ) : (
                                      <>
                                        <Lock className="w-3 h-3" /> Nonaktif
                                      </>
                                    )}
                                  </button>
                                </div>

                                <div className="p-2.5 rounded-lg bg-[#F8FAFC] border border-[#DCE5F4] flex items-center justify-between gap-2">
                                  <span
                                    className={`font-mono-data text-xs truncate select-all ${
                                      order.tokenActive ? 'text-[#192D73]' : 'text-[#52607D]/50 line-through'
                                    }`}
                                  >
                                    {magicUrl}
                                  </span>
                                </div>

                                <div className="grid grid-cols-3 gap-2">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      copyToClipboard(magicUrl, 'Magic Link berhasil disalin!')
                                    }
                                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] text-[11px] font-medium text-[#0F1B3D] transition-colors cursor-pointer"
                                  >
                                    <Copy className="w-3 h-3 text-[#2352C4]" />
                                    <span>Copy Link</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() =>
                                      copyToClipboard(
                                        buildOwnerClientAccessWaText(
                                          order,
                                          livePkg.active ? livePkg.name : undefined
                                        ),
                                        'Format WhatsApp akses klien disalin!'
                                      )
                                    }
                                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-[11px] font-medium transition-colors cursor-pointer"
                                  >
                                    <MessageSquare className="w-3 h-3" />
                                    <span>Format WA</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleResetToken(order.id)}
                                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 text-[11px] font-medium transition-colors cursor-pointer"
                                  >
                                    <RefreshCw className="w-3 h-3" />
                                    <span>Reset Token</span>
                                  </button>
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        {/* Incoming Orders from Public Form (`orders` table) */}
        {isSupabaseConfigured && rawSupabaseOrders.length > 0 && (
          <section className="yc-elevated-card rounded-2xl bg-white border border-[#DCE5F4] p-5 sm:p-6 space-y-4 shadow-[0_6px_24px_-6px_rgba(25,45,115,0.08)]">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-base font-medium text-[#0F1B3D]">
                  Pesanan Website Masuk (Tabel orders)
                </h3>
                <p className="text-xs text-[#52607D]">
                  Sinkron langsung dengan formulir pemesanan publik YouthCreative.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#EEF3FB] border border-[#DCE5F4] text-xs font-mono-data text-[#192D73]">
                {rawSupabaseOrders.length} Order
              </span>
            </div>

            <div className="overflow-x-auto border border-[#DCE5F4] rounded-xl">
              <table className="w-full text-left text-xs text-[#52607D]">
                <thead className="bg-[#EEF3FB] text-[11px] uppercase tracking-wider text-[#192D73] font-semibold border-b border-[#DCE5F4]">
                  <tr>
                    <th className="py-2.5 px-4">Kode Order &amp; Klien</th>
                    <th className="py-2.5 px-4">WhatsApp</th>
                    <th className="py-2.5 px-4">Paket &amp; Tema</th>
                    <th className="py-2.5 px-4">Tgl Acara</th>
                    <th className="py-2.5 px-4">Metode Bayar</th>
                    <th className="py-2.5 px-4">Status Bayar</th>
                    <th className="py-2.5 px-4">Status Order</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5F4]">
                  {rawSupabaseOrders.map((ord) => {
                    const displayCode = extractOrderDisplayCode(ord);
                    const orderSlug = extractSlugFromOrderCatatan(ord.catatan);
                    return (
                    <tr key={ord.id} className="hover:bg-[#EEF3FB]/40 transition-colors">
                      <td className="py-3 px-4 space-y-0.5">
                        {displayCode && (
                          <span className="inline-block px-1.5 py-0.5 rounded bg-[#EEF3FB] border border-[#DCE5F4] font-mono-data text-[10px] font-semibold text-[#192D73]">
                            {displayCode}
                          </span>
                        )}
                        <p className="font-medium text-[#0F1B3D]">{ord.nama_klien}</p>
                        {orderSlug && (
                          <p className="text-[10px] font-mono-data text-[#52607D] truncate max-w-[200px]">
                            /{orderSlug}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 font-mono-data">{ord.no_wa}</td>
                      <td className="py-3 px-4">
                        <span className="text-[#0F1B3D] font-medium">{ord.paket_pilihan}</span> ·{' '}
                        <span>{ord.tema_pilihan}</span>
                      </td>
                      <td className="py-3 px-4 font-mono-data">{ord.tanggal_acara}</td>
                      <td className="py-3 px-4">
                        <select
                          value={ord.payment_method || 'BCA'}
                          onChange={(e) =>
                            void handleUpdateRawOrderPaymentMethod(
                              ord.id,
                              e.target.value as OrderPaymentMethod
                            )
                          }
                          aria-label={`Metode pembayaran ${ord.nama_klien}`}
                          className="text-xs px-2.5 py-1 rounded-lg border border-[#DCE5F4] bg-white text-[#0F1B3D] font-mono-data cursor-pointer"
                        >
                          {paymentMethodOptions.map((name) => (
                            <option key={name} value={name}>
                              {name}
                            </option>
                          ))}
                          {ord.payment_method &&
                            !paymentMethodOptions.includes(ord.payment_method) && (
                              <option value={ord.payment_method}>{ord.payment_method}</option>
                            )}
                        </select>
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={ord.payment_status || 'Belum Bayar'}
                          onChange={(e) =>
                            void handleUpdateRawOrderPaymentStatus(
                              ord.id,
                              e.target.value as OrderPaymentStatus
                            )
                          }
                          aria-label={`Status pembayaran ${ord.nama_klien}`}
                          className={`text-xs px-2.5 py-1 rounded-lg border font-semibold cursor-pointer ${
                            ord.payment_status === 'Lunas'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : ord.payment_status === 'DP'
                              ? 'bg-sky-50 text-sky-800 border-sky-200'
                              : ord.payment_status === 'Menunggu Verifikasi'
                              ? 'bg-purple-50 text-purple-800 border-purple-200'
                              : 'bg-amber-50 text-amber-800 border-amber-200'
                          }`}
                        >
                          <option value="Belum Bayar">Belum Bayar</option>
                          <option value="DP">DP</option>
                          <option value="Lunas">Lunas</option>
                          <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                          {ord.payment_status &&
                            !(
                              ['Belum Bayar', 'DP', 'Lunas', 'Menunggu Verifikasi'] as string[]
                            ).includes(ord.payment_status) && (
                              <option value={ord.payment_status}>{ord.payment_status}</option>
                            )}
                        </select>
                        {(ord.payment_status || '').toLowerCase() === 'lunas' && (
                          <button
                            type="button"
                            onClick={() => void handleDownloadRawOrderReceipt(ord)}
                            className="mt-1.5 w-full inline-flex items-center justify-center gap-1 text-[11px] px-2 py-1 rounded-lg border border-[#2352C4]/35 bg-[#EEF3FB] hover:bg-[#DCE5F4] text-[#192D73] font-semibold transition-colors cursor-pointer whitespace-nowrap"
                            title="Unduh kwitansi PDF transaksi lunas"
                          >
                            <FileDown className="w-3 h-3 text-[#2352C4]" />
                            <span>Kwitansi PDF</span>
                          </button>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          value={ord.status || 'Pesanan Baru'}
                          onChange={(e) =>
                            void handleUpdateRawOrderStatus(
                              ord.id,
                              e.target.value as OrderItem['status']
                            )
                          }
                          className="text-xs px-2.5 py-1 rounded-lg border border-[#DCE5F4] bg-white text-[#0F1B3D] cursor-pointer"
                        >
                          <option value="Pesanan Baru">Pesanan Baru</option>
                          <option value="Menunggu DP">Menunggu DP</option>
                          <option value="Diproses">Diproses</option>
                          <option value="Selesai">Selesai</option>
                          {ord.status &&
                            !(
                              ['Pesanan Baru', 'Menunggu DP', 'Diproses', 'Selesai'] as string[]
                            ).includes(ord.status) && (
                              <option value={ord.status}>{ord.status}</option>
                            )}
                        </select>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Section 3: Saklar On/Off Tema Katalog */}
        <section className="yc-elevated-card rounded-2xl bg-white border border-[#DCE5F4] p-5 sm:p-6 space-y-4 shadow-[0_6px_24px_-6px_rgba(25,45,115,0.08)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h3 className="font-display text-base font-medium text-[#0F1B3D] flex items-center gap-2">
                <Layers className="w-4 h-4 text-[#2352C4]" />
                <span>Saklar On/Off Tema Katalog</span>
              </h3>
              <p className="text-xs text-[#52607D]">
                Kontrol langsung tema yang tampil atau disembunyikan di halaman Katalog Publik.
              </p>
            </div>
            <div className="text-xs font-mono-data text-[#192D73] bg-[#EEF3FB] px-3 py-1.5 rounded-lg border border-[#DCE5F4]">
              {catalogThemes.filter((t) => t.activeInCatalog).length} dari {catalogThemes.length}{' '}
              Tema Aktif
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5 pt-2">
            {catalogThemes.map((theme) => (
              <div
                key={theme.id}
                className={`p-3.5 rounded-xl border transition-all flex items-center justify-between gap-3 ${
                  theme.activeInCatalog
                    ? 'bg-[#EEF3FB]/50 border-[#DCE5F4]'
                    : 'bg-[#F8FAFC] border-[#DCE5F4] opacity-60'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#EEF3FB] shrink-0 border border-[#DCE5F4]">
                    {theme.thumbnail?.trim() && (
                      <img
                        src={theme.thumbnail.trim()}
                        alt={theme.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold text-[#0F1B3D] truncate">{theme.name}</p>
                    <p className="text-[10px] text-[#52607D]">
                      {theme.category} · {theme.priceFormatted}
                    </p>
                    <span className="text-[9.5px] font-mono-data text-[#2352C4]">{theme.tag}</span>
                  </div>
                </div>

                {/* Saklar Toggle */}
                <button
                  type="button"
                  onClick={() => handleToggleThemeCatalog(theme)}
                  aria-label={`Toggle tema ${theme.name}`}
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                    theme.activeInCatalog ? 'bg-emerald-600' : 'bg-[#DCE5F4]'
                  }`}
                  title={
                    theme.activeInCatalog
                      ? 'Klik untuk sembunyikan dari katalog'
                      : 'Klik untuk tampilkan di katalog'
                  }
                >
                  <div
                    className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform ${
                      theme.activeInCatalog ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            ))}
          </div>
        </section>

        {/* Section 4: Pengaturan Nama & Status Paket (Sync ke 3 Tampilan) */}
        <section className="yc-elevated-card rounded-2xl bg-white border border-[#DCE5F4] p-5 sm:p-6 space-y-4 shadow-[0_6px_24px_-6px_rgba(25,45,115,0.08)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h3 className="font-display text-base font-medium text-[#0F1B3D] flex items-center gap-2">
                <Package className="w-4 h-4 text-[#2352C4]" />
                <span>Pengaturan Nama Paket (Sync ke Publik, Klien &amp; Owner)</span>
              </h3>
              <p className="text-xs text-[#52607D]">
                Ubah atau hapus paket di bawah, lalu klik Simpan untuk menyinkronkan otomatis ke seluruh 3 tampilan website.
              </p>
            </div>
            {onSaveSiteContent && (
              <button
                type="button"
                disabled={!hasUnsavedPricingChanges}
                onClick={async () => {
                  try {
                    const ok = await onSaveSiteContent({
                      ...effectiveSiteContent,
                      pricing: pricingDraft,
                    });
                    if (ok !== false) {
                      showToast('Nama & pengaturan paket disimpan ke database Supabase!');
                    } else {
                      showToast('Gagal menyimpan perubahan paket ke Supabase.');
                    }
                  } catch (err) {
                    showToast(err instanceof Error ? err.message : 'Gagal menyimpan paket ke Supabase.');
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                  hasUnsavedPricingChanges
                    ? 'yc-brand-btn'
                    : 'bg-[#EEF3FB] text-[#52607D] cursor-not-allowed border border-[#DCE5F4]'
                }`}
              >
                <Save className="w-3.5 h-3.5" />
                <span>{hasUnsavedPricingChanges ? 'Simpan Perubahan Paket' : 'Tersinkron'}</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
            {(['sora', 'dalkom', 'kintsugi'] as PackageSlotKey[]).map((slot, idx) => {
              const pkg = pricingDraft[slot];
              const isEnabled = pkg.enabled !== false;
              const isActive = isPackageSlotActive(pkg);
              return (
                <div
                  key={slot}
                  className={`p-4 rounded-xl border space-y-3 transition-all ${
                    isEnabled
                      ? 'bg-white border-[#DCE5F4] shadow-xs'
                      : 'bg-[#F8FAFC] border-[#DCE5F4] opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono-data uppercase tracking-wider text-[#52607D]">
                      Tier 0{idx + 1} · {isActive ? 'Aktif' : 'Nonaktif'}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setPricingDraft((prev) => ({
                          ...prev,
                          [slot]: {
                            ...prev[slot],
                            enabled: !isEnabled,
                          },
                        }));
                      }}
                      className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-medium transition-colors cursor-pointer ${
                        isEnabled
                          ? 'bg-rose-50 text-rose-800 hover:bg-rose-100 border border-rose-200'
                          : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100 border border-emerald-200'
                      }`}
                    >
                      {isEnabled ? (
                        <>
                          <Trash2 className="w-3 h-3" />
                          <span>Hapus</span>
                        </>
                      ) : (
                        <>
                          <RotateCcw className="w-3 h-3" />
                          <span>Pulihkan</span>
                        </>
                      )}
                    </button>
                  </div>

                  {isEnabled ? (
                    <div className="space-y-2.5">
                      <div className="space-y-1">
                        <label className="block text-[10px] text-[#52607D]">Nama Paket</label>
                        <input
                          type="text"
                          value={pkg.title}
                          onChange={(e) =>
                            setPricingDraft((prev) =>
                              updatePricingSlotTitle(prev, slot, e.target.value)
                            )
                          }
                          placeholder="Kosong = sembunyikan paket"
                          className="w-full px-3 py-2 rounded-lg bg-white border border-[#DCE5F4] text-xs font-semibold text-[#0F1B3D] placeholder-[#52607D]/55 focus:outline-none focus:border-[#2352C4]"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="block text-[10px] text-[#52607D]">Harga Promo</label>
                          <input
                            type="text"
                            value={pkg.priceLabel}
                            onChange={(e) =>
                              setPricingDraft((prev) => ({
                                ...prev,
                                [slot]: updatePricingSlotPriceLabel(prev[slot], e.target.value),
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE5F4] text-xs font-mono-data text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] text-[#52607D]">Badge</label>
                          <input
                            type="text"
                            value={pkg.badge ?? ''}
                            onChange={(e) =>
                              setPricingDraft((prev) => ({
                                ...prev,
                                [slot]: { ...prev[slot], badge: e.target.value },
                              }))
                            }
                            placeholder="Opsional"
                            className="w-full px-2.5 py-1.5 rounded-lg bg-white border border-[#DCE5F4] text-xs text-[#0F1B3D] placeholder-[#52607D]/55 focus:outline-none focus:border-[#2352C4]"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#52607D] py-3">
                      Paket ini dihapus dari daftar publik &amp; formulir order. Klik{' '}
                      <strong className="text-[#0F1B3D]">Pulihkan</strong> untuk mengaktifkan kembali.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Section 5: Pengaturan Metode Pembayaran & Nomor Rekening */}
        <section className="yc-elevated-card rounded-2xl bg-white border border-[#DCE5F4] p-5 sm:p-6 space-y-4 shadow-[0_6px_24px_-6px_rgba(25,45,115,0.08)]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h3 className="font-display text-base font-medium text-[#0F1B3D] flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#2352C4]" />
                <span>Pengaturan Metode Pembayaran &amp; Rekening</span>
              </h3>
              <p className="text-xs text-[#52607D]">
                Tambah atau edit metode pembayaran (QRIS, BCA, Mandiri, E-Wallet, atau bank lain). Nama tampil di Halaman Publik; nomor rekening hanya muncul di Client Admin.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  setPaymentMethodsDraft((prev) => [
                    ...prev,
                    {
                      id: `pm-${Date.now()}`,
                      name: 'BRI',
                      category: 'Transfer Bank',
                      accountNumber: '',
                      accountHolder: effectiveSiteContent.studioName || 'YouthCreative Studio',
                      active: true,
                    },
                  ])
                }
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[#2352C4]/30 bg-[#EEF3FB] hover:bg-[#DCE5F4]/60 text-xs font-semibold text-[#192D73] transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Metode</span>
              </button>
              {onSaveSiteContent && (
                <button
                  type="button"
                  disabled={!hasUnsavedPaymentChanges}
                  onClick={async () => {
                    try {
                      const ok = await onSaveSiteContent({
                        ...effectiveSiteContent,
                        paymentMethods: paymentMethodsDraft,
                      });
                      if (ok !== false) {
                        showToast('Metode pembayaran & rekening berhasil disimpan ke database!');
                      } else {
                        showToast('Gagal menyimpan metode pembayaran ke Supabase.');
                      }
                    } catch (err) {
                      showToast(err instanceof Error ? err.message : 'Gagal menyimpan metode pembayaran.');
                    }
                  }}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                    hasUnsavedPaymentChanges
                      ? 'yc-brand-btn'
                      : 'bg-[#EEF3FB] text-[#52607D] cursor-not-allowed border border-[#DCE5F4]'
                  }`}
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{hasUnsavedPaymentChanges ? 'Simpan Metode Bayar' : 'Tersinkron'}</span>
                </button>
              )}
            </div>
          </div>

          <div className="space-y-2.5">
            {paymentMethodsDraft.map((pm, idx) => {
              const updatePm = (patch: Partial<SitePaymentMethodItem>) => {
                setPaymentMethodsDraft((prev) =>
                  prev.map((item, i) => (i === idx ? { ...item, ...patch } : item))
                );
              };
              return (
                <div
                  key={pm.id || idx}
                  className={`p-3.5 rounded-xl border grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center ${
                    pm.active !== false
                      ? 'bg-[#EEF3FB]/50 border-[#DCE5F4]'
                      : 'bg-[#F8FAFC] border-[#DCE5F4] opacity-65'
                  }`}
                >
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] text-[#52607D] mb-0.5">Nama Metode</label>
                    <input
                      type="text"
                      value={pm.name}
                      onChange={(e) => updatePm({ name: e.target.value })}
                      placeholder="BCA / QRIS / BRI"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs font-semibold text-[#0F1B3D]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] text-[#52607D] mb-0.5">Kategori</label>
                    <select
                      value={pm.category}
                      onChange={(e) =>
                        updatePm({
                          category: e.target.value as SitePaymentMethodItem['category'],
                        })
                      }
                      className="w-full px-2 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#0F1B3D]"
                    >
                      <option value="QRIS">QRIS</option>
                      <option value="Transfer Bank">Transfer Bank</option>
                      <option value="E-Wallet">E-Wallet</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[10px] text-[#52607D] mb-0.5">
                      No. Rekening / HP / Kode
                    </label>
                    <input
                      type="text"
                      value={pm.accountNumber}
                      onChange={(e) => updatePm({ accountNumber: e.target.value })}
                      placeholder="5420 1889 9000"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data text-[#0F1B3D]"
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[10px] text-[#52607D] mb-0.5">Atas Nama</label>
                    <input
                      type="text"
                      value={pm.accountHolder}
                      onChange={(e) => updatePm({ accountHolder: e.target.value })}
                      placeholder="YouthCreative Studio"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#0F1B3D]"
                    />
                  </div>
                  <div className="sm:col-span-2 flex items-end justify-end gap-1.5 pt-3 sm:pt-0">
                    <button
                      type="button"
                      onClick={() => updatePm({ active: pm.active === false })}
                      className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border cursor-pointer transition-colors ${
                        pm.active !== false
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : 'bg-white text-[#52607D] border-[#DCE5F4]'
                      }`}
                    >
                      {pm.active !== false ? 'Aktif' : 'Nonaktif'}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPaymentMethodsDraft((prev) => prev.filter((_, i) => i !== idx))
                      }
                      className="p-1.5 rounded-lg border border-[#DCE5F4] bg-white hover:bg-rose-50 text-rose-600 cursor-pointer"
                      title="Hapus metode"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>

      <ClientAccountModal
        open={Boolean(clientAccountTarget)}
        target={clientAccountTarget}
        studioName={effectiveSiteContent.studioName || STUDIO_NAME}
        onClose={() => setClientAccountTarget(null)}
        onSuccess={({ userId, email, eventId, slug }) => {
          setOrders((prev) =>
            prev.map((o) =>
              o.eventId === eventId || o.slug === slug
                ? {
                    ...o,
                    email,
                    ownerUserId: userId,
                    clientAccountMode: 'email',
                  }
                : o
            )
          );
          showToast(`Akun Portal Klien (${email}) berhasil dihubungkan!`);
        }}
      />
    </div>
  );
};
