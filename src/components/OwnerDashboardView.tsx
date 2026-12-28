import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  KeyRound,
  Layers,
  Loader2,
  Lock,
  LogOut,
  Mail,
  MessageSquare,
  Package,
  RefreshCw,
  RotateCcw,
  Save,
  Search,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  Unlock,
} from 'lucide-react';
import {
  INITIAL_CATALOG_THEMES,
  INITIAL_PIPELINE_ORDERS,
  MOCK_OWNER_KPI,
  buildOwnerClientAccessWaText,
  type MockCatalogThemeItem,
  type MockOrderPipelineItem,
} from '../data/mockData';
import { DEFAULT_SITE_CONTENT } from '../data/seed';
import {
  getPackageDisplayNameForSlot,
  isPackageSlotActive,
  resolvePackageSlot,
  updatePricingSlotTitle,
  type PackageSlotKey,
} from '../lib/packages';
import { formatRupiah } from '../lib/storage';
import { allowMockFallback, isProductionBuild, isSupabaseConfigured, supabase, type OrderItem } from '../lib/supabase';
import {
  fetchOwnerConsoleData,
  generateCryptoAccessToken,
  mapEventRowToPipelineOrder,
  ownerManageEventTokenViaApi,
  ownerUpdateEventRow,
  ownerUpdateOrderStatusRow,
  verifyOwnerAuthProfile,
} from '../lib/supabaseEvents';
import type { SiteContent } from '../types';

interface OwnerDashboardViewProps {
  onNavigateHome: () => void;
  onNavigateClientAdmin: (slug: string) => void;
  catalogThemes?: MockCatalogThemeItem[];
  onToggleCatalogTheme?: (themeId: string) => void;
  siteContent?: SiteContent;
  onSaveSiteContent?: (content: SiteContent) => boolean | void;
}

type PipelineOrderRow = MockOrderPipelineItem & { eventId?: string; ownerUserId?: string };

export const OwnerDashboardView: React.FC<OwnerDashboardViewProps> = ({
  onNavigateHome,
  onNavigateClientAdmin,
  catalogThemes: externalCatalogThemes,
  onToggleCatalogTheme,
  siteContent,
  onSaveSiteContent,
}) => {
  const effectiveSiteContent = siteContent ?? DEFAULT_SITE_CONTENT;
  const [pricingDraft, setPricingDraft] = useState<SiteContent['pricing']>(() =>
    structuredClone(effectiveSiteContent.pricing)
  );
  useEffect(() => {
    setPricingDraft(structuredClone(effectiveSiteContent.pricing));
  }, [effectiveSiteContent.pricing]);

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

  const [internalCatalogThemes, setInternalCatalogThemes] = useState<MockCatalogThemeItem[]>(
    INITIAL_CATALOG_THEMES
  );

  const catalogThemes = externalCatalogThemes ?? internalCatalogThemes;

  const loadOwnerWorkspace = useCallback(async () => {
    if (!isSupabaseConfigured) return;
    setDataLoading(true);
    try {
      const { events, orders: dbOrders } = await fetchOwnerConsoleData();
      setRawSupabaseOrders(dbOrders);
      const mappedEvents: PipelineOrderRow[] = events.map((ev) => {
        const linked = dbOrders.find(
          (ord) =>
            (ev.order_code && ord.id === ev.order_code) ||
            (ev.couple_title &&
              ord.nama_klien?.toLowerCase() === ev.couple_title.toLowerCase())
        );
        return mapEventRowToPipelineOrder(ev, linked) as PipelineOrderRow;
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
      const { error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password: loginPassword,
      });
      if (error) {
        setLoginError(
          error.message === 'Invalid login credentials'
            ? 'Email atau password tidak sesuai.'
            : error.message
        );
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
    const pendingList = orders.filter((o) => o.paymentStatus === 'Pending Payment');
    const paidTotal = orders
      .filter((o) => o.paymentStatus === 'Lunas')
      .reduce((sum, o) => sum + o.amount, 0);
    const pendingAmount = pendingList.reduce((sum, o) => sum + o.amount, 0);
    const avg = orders.length > 0 ? Math.round(orders.reduce((s, o) => s + o.amount, 0) / orders.length) : 0;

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
      topPackage: MOCK_OWNER_KPI.topPackage,
    };
  }, [orders, rawSupabaseOrders]);

  const midPkgInfo = useMemo(
    () => getPackageDisplayNameForSlot('dalkom', effectiveSiteContent.pricing),
    [effectiveSiteContent.pricing]
  );
  const topPkgName = midPkgInfo.active
    ? `${midPkgInfo.name} (Best Seller - 62%)`
    : 'Paket Terpopuler (62%)';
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
    showToast(`Status order diperbarui menjadi "${newStatus}".`);
  };

  // Toggle theme visibility in catalog
  const handleToggleThemeCatalog = (theme: MockCatalogThemeItem) => {
    const next = !theme.activeInCatalog;
    if (onToggleCatalogTheme) {
      onToggleCatalogTheme(theme.id);
    } else {
      setInternalCatalogThemes((prev) =>
        prev.map((t) => (t.id === theme.id ? { ...t, activeInCatalog: next } : t))
      );
    }
    showToast(`Tema "${theme.name}" sekarang ${next ? 'Aktif' : 'Nonaktif'} di katalog.`);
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
      <div className="min-h-screen bg-[#0B0B0D] text-[#EDEDED] flex flex-col items-center justify-center p-6">
        <div className="flex items-center gap-2.5 text-xs text-[#A1A1AA]">
          <Loader2 className="w-4 h-4 animate-spin text-blue-400" />
          <span>Memverifikasi akses Owner Console...</span>
        </div>
      </div>
    );
  }

  if (requireOwnerAuth && !ownerAuth.authenticated) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] text-[#EDEDED] flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm bg-[#121216] border border-[#1F1F26] rounded-2xl p-7 space-y-6">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500" />
              <span className="text-[11px] font-mono uppercase tracking-wider text-[#8F8F9D]">
                Owner Console Auth
              </span>
            </div>
            <h1 className="text-xl font-bold text-white tracking-tight">
              YouthCreative Command Center
            </h1>
            <p className="text-xs text-[#8F8F9D]">
              Masuk menggunakan akun Supabase dengan peran owner untuk mengelola pesanan &amp; akses klien.
            </p>
          </div>

          <form onSubmit={handleOwnerLogin} className="space-y-4">
            {loginError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-xs text-rose-300">
                {loginError}
              </div>
            )}

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-[#A1A1AA]">Email Owner</label>
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="owner@youthcreative.id"
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#24242D] text-xs text-white placeholder-[#52525B] focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-medium text-[#A1A1AA]">Password</label>
              <div className="relative">
                <input
                  type={loginShowPass ? 'text' : 'password'}
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full pl-3.5 pr-9 py-2.5 rounded-xl bg-[#0B0B0D] border border-[#24242D] text-xs text-white placeholder-[#52525B] focus:outline-none focus:border-blue-500"
                />
                <button
                  type="button"
                  onClick={() => setLoginShowPass((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#71717A] hover:text-white cursor-pointer"
                >
                  {loginShowPass ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loginSubmitting}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60 flex items-center justify-center gap-2"
            >
              {loginSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Masuk ke Command Center</span>
            </button>
          </form>

          <button
            type="button"
            onClick={onNavigateHome}
            className="w-full py-2 rounded-xl border border-[#24242D] text-xs text-[#A1A1AA] hover:text-white hover:bg-[#18181F] transition-colors cursor-pointer"
          >
            ← Kembali ke Katalog Publik
          </button>
        </div>
      </div>
    );
  }

  if (requireOwnerAuth && ownerAuth.authenticated && !ownerAuth.isOwner) {
    return (
      <div className="min-h-screen bg-[#0B0B0D] text-[#EDEDED] flex flex-col items-center justify-center p-6">
        <div className="w-full max-w-sm bg-[#121216] border border-[#1F1F26] rounded-2xl p-7 text-center space-y-4">
          <div className="w-11 h-11 mx-auto rounded-full bg-rose-500/10 border border-rose-500/30 flex items-center justify-center">
            <ShieldAlert className="w-5 h-5 text-rose-400" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-white">Akses Terbatas</h1>
            <p className="text-xs text-[#8F8F9D] leading-relaxed">
              Akun <span className="text-white font-mono">{ownerAuth.email}</span> tidak memiliki peran{' '}
              <code className="text-amber-300">owner</code> pada tabel profiles.
            </p>
          </div>
          <div className="flex flex-col gap-2 pt-2">
            <button
              type="button"
              onClick={handleOwnerLogout}
              className="w-full py-2.5 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-xs font-semibold text-rose-300 cursor-pointer"
            >
              Keluar dari Akun
            </button>
            <button
              type="button"
              onClick={onNavigateHome}
              className="w-full py-2 rounded-xl border border-[#24242D] text-xs text-[#A1A1AA] hover:text-white cursor-pointer"
            >
              Kembali ke Katalog Publik
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#EDEDED] font-sans antialiased selection:bg-blue-600 selection:text-white pb-24">
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-[#1A1A22] text-white border border-[#2B2B36] px-4 py-2.5 rounded-xl text-xs font-medium shadow-2xl flex items-center gap-2 animate-fade-in pointer-events-none">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Top Bar - Sleek Dark SaaS Header */}
      <header className="sticky top-0 z-40 bg-[#0B0B0D]/90 backdrop-blur-md border-b border-[#1E1E24] px-4 sm:px-8 py-3.5">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onNavigateHome}
              className="p-1.5 -ml-1.5 rounded-lg text-[#8F8F9D] hover:text-white hover:bg-[#1C1C22] transition-colors cursor-pointer"
              title="Ke Halaman Utama"
            >
              <ArrowLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="font-bold text-sm tracking-tight text-white">
                YouthCreative Command Center
              </span>
              <span className="hidden sm:inline-block px-2 py-0.5 rounded text-[10px] font-mono font-medium bg-[#1C1C24] text-[#A0A0AB] border border-[#282832]">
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#272730] bg-[#141418] hover:bg-[#1B1B22] text-xs font-medium text-[#D4D4D8] transition-colors cursor-pointer disabled:opacity-60"
                title="Muat ulang data Supabase"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${dataLoading ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Sync</span>
              </button>
            )}
            <button
              type="button"
              onClick={onNavigateHome}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#272730] bg-[#141418] hover:bg-[#1B1B22] text-xs font-medium text-[#D4D4D8] transition-colors cursor-pointer"
            >
              <span>Katalog Publik</span>
              <ExternalLink className="w-3.5 h-3.5 text-[#8F8F9D]" />
            </button>
            {isSupabaseConfigured && ownerAuth.authenticated && (
              <button
                type="button"
                onClick={handleOwnerLogout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#272730] bg-[#141418] hover:bg-[#1B1B22] text-xs font-medium text-[#A1A1AA] hover:text-white transition-colors cursor-pointer"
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
        {/* Section 1: 4 Top KPI Cards */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-xs font-mono font-semibold uppercase tracking-wider text-[#71717A]">
              Ikhtisar Performa Bisnis
            </h2>
            <span className="text-xs text-[#71717A] tabular-nums">Bulan Berjalan</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* KPI 1: Omzet Bulan Ini */}
            <div className="bg-[#121216] rounded-2xl border border-[#1F1F26] p-5 space-y-2 hover:border-[#2C2C38] transition-all">
              <div className="flex items-center justify-between text-[#8F8F9D]">
                <span className="text-xs font-medium">Omzet Bulan Ini</span>
                <span className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-400">
                  <TrendingUp className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold tracking-tight text-white tabular-nums">
                {kpi.monthlyRevenueFormatted}
              </p>
              <p className="text-[11px] text-emerald-400 font-medium">{kpi.revenueGrowth}</p>
            </div>

            {/* KPI 2: Order Aktif */}
            <div className="bg-[#121216] rounded-2xl border border-[#1F1F26] p-5 space-y-2 hover:border-[#2C2C38] transition-all">
              <div className="flex items-center justify-between text-[#8F8F9D]">
                <span className="text-xs font-medium">Order Aktif</span>
                <span className="p-1.5 rounded-lg bg-blue-500/10 text-blue-400">
                  <Package className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold tracking-tight text-white tabular-nums">
                {kpi.activeOrders} <span className="text-sm font-normal text-[#71717A]">Pesanan</span>
              </p>
              <p className="text-[11px] text-[#A1A1AA] font-medium truncate">
                {kpi.activeOrdersTrend}
              </p>
            </div>

            {/* KPI 3: Pending Payment */}
            <div className="bg-[#121216] rounded-2xl border border-[#1F1F26] p-5 space-y-2 hover:border-[#2C2C38] transition-all">
              <div className="flex items-center justify-between text-[#8F8F9D]">
                <span className="text-xs font-medium">Pending Payment</span>
                <span className="p-1.5 rounded-lg bg-amber-500/10 text-amber-400">
                  <Clock className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold tracking-tight text-amber-300 tabular-nums">
                {kpi.pendingPayment} <span className="text-sm font-normal text-[#71717A]">Order</span>
              </p>
              <p className="text-[11px] text-[#A1A1AA] font-medium truncate">
                Total tertahan: {kpi.pendingPaymentAmountFormatted}
              </p>
            </div>

            {/* KPI 4: Rata-rata Paket */}
            <div className="bg-[#121216] rounded-2xl border border-[#1F1F26] p-5 space-y-2 hover:border-[#2C2C38] transition-all">
              <div className="flex items-center justify-between text-[#8F8F9D]">
                <span className="text-xs font-medium">Rata-rata Paket</span>
                <span className="p-1.5 rounded-lg bg-purple-500/10 text-purple-400">
                  <Sparkles className="w-4 h-4" />
                </span>
              </div>
              <p className="text-2xl font-bold tracking-tight text-white tabular-nums">
                {kpi.averageOrderValueFormatted}
              </p>
              <p className="text-[11px] text-purple-300 font-medium truncate">{topPkgName}</p>
            </div>
          </div>
        </section>

        {/* Section 2: Pipeline Order & Inline Hybrid Client Access Cards */}
        <section className="bg-[#121216] rounded-2xl border border-[#1F1F26] overflow-hidden space-y-4 p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <span>Pipeline Order & Kontrol Akses Klien (Hybrid)</span>
                <span className="px-2 py-0.5 rounded text-[11px] bg-[#1E1E26] text-[#A1A1AA] font-mono">
                  {filteredOrders.length} Order
                </span>
              </h3>
              <p className="text-xs text-[#8F8F9D]">
                Ubah status pengerjaan (Baru → Proses → Live → Selesai) dan kelola Mode 1 Email Login & Mode 2 Magic Link per event.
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
                      ? 'bg-blue-600 text-white font-semibold'
                      : 'text-[#8F8F9D] hover:text-white hover:bg-[#1A1A22]'
                  }`}
                >
                  {st === 'all' ? 'Semua' : st}
                </button>
              ))}
            </div>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#71717A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama klien, nomor order (YC-), tema..."
              className="w-full pl-9 pr-4 py-2 rounded-xl bg-[#0B0B0D] border border-[#24242D] text-xs text-white placeholder-[#71717A] focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Pipeline Table + Expandable Hybrid Client Access Card per Order */}
          <div className="overflow-x-auto border border-[#1E1E26] rounded-xl">
            <table className="w-full text-left text-xs text-[#A1A1AA]">
              <thead className="bg-[#0E0E12] text-[11px] uppercase tracking-wider text-[#71717A] border-b border-[#1E1E26]">
                <tr>
                  <th className="py-3 px-4 font-semibold">ID / Klien</th>
                  <th className="py-3 px-4 font-semibold">Paket & Tema</th>
                  <th className="py-3 px-4 font-semibold">Nominal</th>
                  <th className="py-3 px-4 font-semibold">Status Pipeline</th>
                  <th className="py-3 px-4 font-semibold">Akses Klien (Hybrid)</th>
                  <th className="py-3 px-4 font-semibold text-right">Workspace</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1B1B22]">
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
                      <tr className="hover:bg-[#16161C] transition-colors">
                        <td className="py-3.5 px-4 space-y-0.5">
                          <div className="flex items-center gap-1.5">
                            <span className="font-mono text-[11px] text-[#71717A]">{order.id}</span>
                            <span className="text-[10px] text-[#71717A]">· {order.createdAt}</span>
                          </div>
                          <p className="font-semibold text-white text-sm">{order.clientName}</p>
                          <p className="text-[11px] text-[#8F8F9D]">{order.phone}</p>
                        </td>

                        <td className="py-3.5 px-4 space-y-1">
                          {livePkg.active ? (
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                                orderSlot === 'kintsugi'
                                  ? 'bg-amber-500/15 text-amber-300 border border-amber-500/30'
                                  : orderSlot === 'dalkom'
                                  ? 'bg-purple-500/15 text-purple-300 border border-purple-500/30'
                                  : 'bg-blue-500/15 text-blue-300 border border-blue-500/30'
                              }`}
                            >
                              Paket {livePkg.name}
                            </span>
                          ) : (
                            <span className="inline-block px-2 py-0.5 rounded text-[10px] font-medium bg-zinc-800 text-zinc-400 border border-zinc-700">
                              Paket Dihapus
                            </span>
                          )}
                          <p className="text-xs text-[#EDEDED] font-medium">{order.themeName}</p>
                          <p className="text-[11px] text-[#71717A]">Acara: {order.eventDate}</p>
                        </td>

                        <td className="py-3.5 px-4 space-y-0.5">
                          <p className="font-bold text-white tabular-nums">{order.amountFormatted}</p>
                          <span
                            className={`inline-block px-1.5 py-0.5 rounded text-[10px] font-medium ${
                              order.paymentStatus === 'Lunas'
                                ? 'text-emerald-400 bg-emerald-500/10'
                                : 'text-amber-400 bg-amber-500/10'
                            }`}
                          >
                            {order.paymentStatus}
                          </span>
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
                                ? 'bg-blue-500/15 text-blue-300 border-blue-500/40'
                                : order.status === 'Proses'
                                ? 'bg-amber-500/15 text-amber-300 border-amber-500/40'
                                : order.status === 'Live'
                                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                                : 'bg-zinc-800 text-zinc-300 border-zinc-700'
                            }`}
                          >
                            <option value="Baru" className="bg-[#121216] text-blue-400">
                              ● Baru
                            </option>
                            <option value="Proses" className="bg-[#121216] text-amber-400">
                              ● Proses
                            </option>
                            <option value="Live" className="bg-[#121216] text-emerald-400">
                              ● Live
                            </option>
                            <option value="Selesai" className="bg-[#121216] text-zinc-400">
                              ● Selesai
                            </option>
                          </select>
                        </td>

                        <td className="py-3.5 px-4">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedOrderId(isExpanded ? '' : order.id)
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                              isExpanded
                                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300'
                                : 'bg-[#1B1B24] hover:bg-[#252532] text-white border-[#2D2D3B]'
                            }`}
                          >
                            <KeyRound className="w-3 h-3 text-amber-400" />
                            <span>Kartu Akses</span>
                            {isExpanded ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                          <div className="text-[10px] text-[#71717A] mt-1">
                            {order.tokenActive ? (
                              <span className="text-emerald-400">Magic Token Aktif</span>
                            ) : (
                              <span className="text-zinc-500">Token Nonaktif</span>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <button
                            type="button"
                            onClick={() => onNavigateClientAdmin(order.slug)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 text-xs font-medium transition-colors cursor-pointer"
                            title="Buka tampilan Admin Klien untuk pesanan ini"
                          >
                            <span>Manage</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>

                      {/* Inline Kartu Kontrol Akses Klien (Hybrid) */}
                      {isExpanded && (
                        <tr className="bg-[#0E0E13]">
                          <td colSpan={6} className="p-4 sm:p-5 border-t border-[#1E1E28]">
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                              {/* Mode 1: Info Email Login Akun Klien */}
                              <div className="p-4 rounded-xl bg-[#15151C] border border-[#242430] space-y-2.5">
                                <div className="flex items-center justify-between gap-2">
                                  <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                                    <Mail className="w-3.5 h-3.5 text-blue-400" />
                                    Mode 1: Email Login Akun Klien
                                  </span>
                                  <span className="px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30 text-[10px] font-medium">
                                    {orderSlot === 'kintsugi' && livePkg.active
                                      ? `Default ${livePkg.name}`
                                      : 'Standar Akun'}
                                  </span>
                                </div>
                                <div className="p-2.5 rounded-lg bg-[#0B0B0D] border border-[#20202A] flex items-center justify-between gap-2">
                                  <span className="font-mono text-xs text-white truncate">
                                    {order.email}
                                  </span>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      copyToClipboard(order.email, 'Email login klien disalin!')
                                    }
                                    className="text-[11px] text-[#A1A1AA] hover:text-white inline-flex items-center gap-1 cursor-pointer shrink-0"
                                  >
                                    <Copy className="w-3 h-3" /> Salin
                                  </button>
                                </div>
                                <p className="text-[11px] text-[#71717A] leading-relaxed">
                                  Klien login mandiri ke <code className="text-[#A1A1AA]">/manage/{order.slug}</code> dengan akun email di atas.
                                </p>
                              </div>

                              {/* Mode 2: Magic Link / Token Rahasia Darurat */}
                              <div className="p-4 rounded-xl bg-[#15151C] border border-[#242430] space-y-3">
                                <div className="flex items-center justify-between gap-2 flex-wrap">
                                  <span className="text-xs font-semibold text-white flex items-center gap-1.5">
                                    <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                                    Mode 2: Magic Link / Token Darurat
                                  </span>

                                  <button
                                    type="button"
                                    onClick={() => handleToggleTokenActive(order.id)}
                                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-semibold cursor-pointer transition-colors ${
                                      order.tokenActive
                                        ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                                        : 'bg-zinc-800 text-zinc-400 border border-zinc-700'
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

                                <div className="p-2.5 rounded-lg bg-[#0B0B0D] border border-[#20202A] flex items-center justify-between gap-2">
                                  <span
                                    className={`font-mono text-xs truncate select-all ${
                                      order.tokenActive ? 'text-amber-300' : 'text-zinc-500 line-through'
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
                                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-[#22222C] hover:bg-[#2B2B38] text-[11px] font-medium text-white transition-colors cursor-pointer"
                                  >
                                    <Copy className="w-3 h-3" />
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
                                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/30 text-emerald-400 border border-emerald-500/30 text-[11px] font-medium transition-colors cursor-pointer"
                                  >
                                    <MessageSquare className="w-3 h-3" />
                                    <span>Copy Format WA</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => handleResetToken(order.id)}
                                    className="inline-flex items-center justify-center gap-1 px-2.5 py-2 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 text-rose-300 border border-rose-500/30 text-[11px] font-medium transition-colors cursor-pointer"
                                  >
                                    <RefreshCw className="w-3 h-3" />
                                    <span>Reset Token Baru</span>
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
          <section className="bg-[#121216] rounded-2xl border border-[#1F1F26] p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  Pesanan Website Masuk (Tabel orders)
                </h3>
                <p className="text-xs text-[#8F8F9D]">
                  Sinkron langsung dengan formulir pemesanan publik YouthCreative.
                </p>
              </div>
              <span className="px-2.5 py-1 rounded-lg bg-[#1A1A22] border border-[#282834] text-xs font-mono text-[#A1A1AA]">
                {rawSupabaseOrders.length} Order
              </span>
            </div>

            <div className="overflow-x-auto border border-[#1E1E26] rounded-xl">
              <table className="w-full text-left text-xs text-[#A1A1AA]">
                <thead className="bg-[#0E0E12] text-[11px] uppercase tracking-wider text-[#71717A] border-b border-[#1E1E26]">
                  <tr>
                    <th className="py-2.5 px-4 font-semibold">Klien</th>
                    <th className="py-2.5 px-4 font-semibold">WhatsApp</th>
                    <th className="py-2.5 px-4 font-semibold">Paket &amp; Tema</th>
                    <th className="py-2.5 px-4 font-semibold">Tgl Acara</th>
                    <th className="py-2.5 px-4 font-semibold">Status Order</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1B1B22]">
                  {rawSupabaseOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#16161C]">
                      <td className="py-3 px-4 font-medium text-white">{ord.nama_klien}</td>
                      <td className="py-3 px-4 font-mono">{ord.no_wa}</td>
                      <td className="py-3 px-4">
                        <span className="text-white font-medium">{ord.paket_pilihan}</span> ·{' '}
                        <span>{ord.tema_pilihan}</span>
                      </td>
                      <td className="py-3 px-4 font-mono">{ord.tanggal_acara}</td>
                      <td className="py-3 px-4">
                        <select
                          value={ord.status}
                          onChange={(e) =>
                            void handleUpdateRawOrderStatus(
                              ord.id,
                              e.target.value as OrderItem['status']
                            )
                          }
                          className="text-xs px-2.5 py-1 rounded-lg border border-[#2D2D3B] bg-[#0B0B0D] text-white cursor-pointer"
                        >
                          <option value="Pesanan Baru">Pesanan Baru</option>
                          <option value="Menunggu DP">Menunggu DP</option>
                          <option value="Diproses">Diproses</option>
                          <option value="Selesai">Selesai</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Section 3: Saklar On/Off Tema Katalog */}
        <section className="bg-[#121216] rounded-2xl border border-[#1F1F26] p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Layers className="w-4 h-4 text-purple-400" />
                <span>Saklar On/Off Tema Katalog</span>
              </h3>
              <p className="text-xs text-[#8F8F9D]">
                Kontrol langsung tema yang tampil atau disembunyikan di halaman Katalog Publik.
              </p>
            </div>
            <div className="text-xs font-mono text-[#A1A1AA] bg-[#1A1A22] px-3 py-1.5 rounded-lg border border-[#282834]">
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
                    ? 'bg-[#16161D] border-[#2A2A38]'
                    : 'bg-[#101014] border-[#1D1D24] opacity-60'
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-[#24242E] shrink-0 border border-[#2A2A38]">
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
                    <p className="text-xs font-semibold text-white truncate">{theme.name}</p>
                    <p className="text-[10px] text-[#8F8F9D]">
                      {theme.category} · {theme.priceFormatted}
                    </p>
                    <span className="text-[9.5px] font-mono text-purple-300">{theme.tag}</span>
                  </div>
                </div>

                {/* Saklar Toggle */}
                <button
                  type="button"
                  onClick={() => handleToggleThemeCatalog(theme)}
                  aria-label={`Toggle tema ${theme.name}`}
                  className={`w-11 h-6 flex items-center rounded-full p-1 transition-colors cursor-pointer shrink-0 ${
                    theme.activeInCatalog ? 'bg-emerald-500' : 'bg-[#2B2B38]'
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
        <section className="bg-[#121216] rounded-2xl border border-[#1F1F26] p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Package className="w-4 h-4 text-blue-400" />
                <span>Pengaturan Nama Paket (Sync ke Publik, Klien &amp; Owner)</span>
              </h3>
              <p className="text-xs text-[#8F8F9D]">
                Ubah atau hapus paket di bawah, lalu klik Simpan untuk menyinkronkan otomatis ke seluruh 3 tampilan website.
              </p>
            </div>
            {onSaveSiteContent && (
              <button
                type="button"
                disabled={!hasUnsavedPricingChanges}
                onClick={() => {
                  const ok = onSaveSiteContent({
                    ...effectiveSiteContent,
                    pricing: pricingDraft,
                  });
                  if (ok !== false) {
                    showToast('Nama & pengaturan paket disimpan ke seluruh 3 tampilan!');
                  }
                }}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold transition-colors cursor-pointer shrink-0 ${
                  hasUnsavedPricingChanges
                    ? 'bg-blue-600 hover:bg-blue-500 text-white'
                    : 'bg-[#1D1D25] text-[#71717A] cursor-not-allowed'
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
                      ? 'bg-[#16161D] border-[#262632]'
                      : 'bg-[#0F0F13] border-[#1D1D24] opacity-75'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-mono uppercase tracking-wider text-[#8F8F9D]">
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
                          ? 'bg-rose-500/15 text-rose-300 hover:bg-rose-500/25 border border-rose-500/30'
                          : 'bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25 border border-emerald-500/30'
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
                        <label className="block text-[10px] text-[#8F8F9D]">Nama Paket</label>
                        <input
                          type="text"
                          value={pkg.title}
                          onChange={(e) =>
                            setPricingDraft((prev) =>
                              updatePricingSlotTitle(prev, slot, e.target.value)
                            )
                          }
                          placeholder="Kosong = sembunyikan paket"
                          className="w-full px-3 py-2 rounded-lg bg-[#0B0B0D] border border-[#282834] text-xs font-semibold text-white placeholder-[#52525B] focus:outline-none focus:border-blue-500"
                        />
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <label className="block text-[10px] text-[#8F8F9D]">Harga Promo</label>
                          <input
                            type="text"
                            value={pkg.priceLabel}
                            onChange={(e) =>
                              setPricingDraft((prev) => ({
                                ...prev,
                                [slot]: { ...prev[slot], priceLabel: e.target.value },
                              }))
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B0B0D] border border-[#282834] text-xs font-mono text-white focus:outline-none focus:border-blue-500"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-[10px] text-[#8F8F9D]">Badge</label>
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
                            className="w-full px-2.5 py-1.5 rounded-lg bg-[#0B0B0D] border border-[#282834] text-xs text-white placeholder-[#52525B] focus:outline-none focus:border-blue-500"
                          />
                        </div>
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-[#71717A] py-3">
                      Paket ini dihapus dari daftar publik &amp; formulir order. Klik{' '}
                      <strong className="text-zinc-300">Pulihkan</strong> untuk mengaktifkan kembali.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
};
