import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  Eye,
  Loader2,
  MessageCircle,
  RefreshCw,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { DEFAULT_PAYMENT_METHODS } from '../../data/seed';
import type { SitePaymentMethodItem } from '../../types';
import type { OrderItem, OrderPaymentMethod, OrderPaymentStatus } from '../../lib/supabase';
import { getOrderCatatanDisplayText } from '../../lib/orderPayload';

interface AdminOrdersTabProps {
  orders: OrderItem[];
  ordersLoading: boolean;
  ordersError: string;
  paymentMethods?: SitePaymentMethodItem[];
  onRefreshOrders: () => void;
  onUpdateStatus: (id: string, status: OrderItem['status']) => void;
  onUpdatePaymentStatus?: (id: string, paymentStatus: OrderPaymentStatus) => void;
  onUpdatePaymentMethod?: (id: string, paymentMethod: OrderPaymentMethod) => void;
  onSelectOrderDetail: (order: OrderItem) => void;
  onSelectOrderToDelete: (order: OrderItem) => void;
  getWhatsAppUrl: (order: OrderItem) => string;
}

function formatDateShortIndo(dateStr?: string | null): string {
  if (!dateStr) return '-';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

function getStatusSelectClass(status?: OrderItem['status'] | string | null): string {
  switch (status) {
    case 'Pesanan Baru':
      return 'bg-amber-50 text-amber-800 border-amber-300';
    case 'Menunggu DP':
      return 'bg-purple-50 text-purple-800 border-purple-300';
    case 'Diproses':
      return 'bg-sky-50 text-sky-800 border-sky-300';
    case 'Selesai':
    default:
      return 'bg-emerald-50 text-emerald-800 border-emerald-300';
  }
}

export const AdminOrdersTab: React.FC<AdminOrdersTabProps> = ({
  orders,
  ordersLoading,
  ordersError,
  paymentMethods,
  onRefreshOrders,
  onUpdateStatus,
  onUpdatePaymentStatus,
  onUpdatePaymentMethod,
  onSelectOrderDetail,
  onSelectOrderToDelete,
  getWhatsAppUrl,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const paymentMethodOptions = useMemo(() => {
    const source = paymentMethods?.length ? paymentMethods : DEFAULT_PAYMENT_METHODS;
    const names = Array.from(
      new Set(source.filter((m) => m.active !== false && m.name.trim()).map((m) => m.name.trim()))
    );
    if (!names.includes('Lainnya')) names.push('Lainnya');
    return names;
  }, [paymentMethods]);

  const filteredOrders = useMemo(() => {
    return orders
      .filter((o) => {
        if (statusFilter === 'all') return true;
        return (o.status || 'Pesanan Baru') === statusFilter;
      })
      .filter((o) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return (
          (o.nama_klien ?? '').toLowerCase().includes(q) ||
          (o.tema_pilihan ?? '').toLowerCase().includes(q) ||
          (o.no_wa ?? '').toLowerCase().includes(q) ||
          (o.catatan ?? '').toLowerCase().includes(q)
        );
      });
  }, [orders, statusFilter, search]);

  const counts = useMemo(() => {
    return {
      all: orders.length,
      baru: orders.filter((o) => (o.status || 'Pesanan Baru') === 'Pesanan Baru').length,
      menungguDp: orders.filter((o) => o.status === 'Menunggu DP').length,
      diproses: orders.filter((o) => o.status === 'Diproses').length,
      selesai: orders.filter((o) => o.status === 'Selesai').length,
    };
  }, [orders]);

  const filterTabs = [
    { id: 'all', label: 'Semua', count: counts.all },
    { id: 'Pesanan Baru', label: 'Pesanan Baru', count: counts.baru },
    { id: 'Menunggu DP', label: 'Menunggu DP', count: counts.menungguDp },
    { id: 'Diproses', label: 'Diproses', count: counts.diproses },
    { id: 'Selesai', label: 'Selesai', count: counts.selesai },
  ];

  return (
    <div className="space-y-5 animate-fade-in text-[#0F1B3D]">
      {/* Header & Controls Card */}
      <div className="p-5 rounded-2xl bg-white border border-[#DCE5F4] space-y-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2352C4]">
              Lembar Kerja Produksi
            </p>
            <h2 className="font-display text-2xl font-medium text-[#0F1B3D]">
              Daftar Pesanan Masuk
            </h2>
            <p className="text-xs text-[#52607D]">
              Menampilkan {filteredOrders.length} dari {orders.length} pesanan di database Supabase.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#52607D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari klien, WA, atau tema..."
                className="w-full h-9 pl-9 pr-8 rounded-xl bg-white border border-[#DCE5F4] text-xs text-[#0F1B3D] placeholder:text-[#52607D]/55 focus:outline-none focus:border-[#2352C4] transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#52607D] hover:text-[#0F1B3D] cursor-pointer"
                  aria-label="Hapus pencarian"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onRefreshOrders}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border border-[#DCE5F4] bg-white text-[#0F1B3D] text-xs font-medium hover:bg-[#EEF3FB] transition-colors cursor-pointer shrink-0"
              title="Muat ulang daftar pesanan"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ordersLoading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="pt-3.5 border-t border-[#DCE5F4] flex flex-wrap items-center gap-1.5">
          {filterTabs.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`h-8 inline-flex items-center gap-2 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                  active
                    ? 'yc-brand-btn text-white border-[#2352C4] font-semibold shadow-xs'
                    : 'bg-white text-[#52607D] border-[#DCE5F4] hover:text-[#0F1B3D] hover:bg-[#EEF3FB]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono-data leading-none ${
                    active ? 'bg-white/20 text-white' : 'bg-[#EEF3FB] text-[#52607D]'
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Error banner */}
      {ordersError && (
        <div className="p-4 rounded-xl border border-amber-300 bg-amber-50 text-xs text-amber-900 flex items-center justify-between gap-3">
          <span className="leading-relaxed">{ordersError}</span>
          <button
            type="button"
            onClick={onRefreshOrders}
            className="h-8 px-3 rounded-lg bg-amber-200 hover:bg-amber-300 text-amber-900 text-xs font-medium cursor-pointer shrink-0"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Orders Container */}
      <div className="rounded-2xl bg-white border border-[#DCE5F4] overflow-hidden shadow-xs">
        {ordersLoading ? (
          <div className="p-6 space-y-3">
            <div className="flex items-center justify-center gap-2 text-xs text-[#52607D] py-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#2352C4]" />
              <span>Memuat daftar pesanan...</span>
            </div>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-[#EEF3FB] animate-pulse" />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-14 text-center space-y-3">
            <ShoppingBag className="w-10 h-10 mx-auto text-[#52607D]" />
            <h4 className="font-display text-xl font-medium text-[#0F1B3D]">
              Belum Ada Pesanan yang Cocok
            </h4>
            <p className="text-xs text-[#52607D] max-w-sm mx-auto">
              {search || statusFilter !== 'all'
                ? 'Coba ubah kata kunci pencarian atau pilih tab status lain.'
                : 'Pesanan baru dari halaman publik akan langsung tampil di lembar kerja ini.'}
            </p>
            {(search || statusFilter !== 'all') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setStatusFilter('all');
                }}
                className="inline-flex items-center h-8 px-3.5 rounded-lg border border-[#DCE5F4] bg-[#EEF3FB] text-xs font-medium text-[#192D73] hover:bg-[#DCE5F4]/70 cursor-pointer"
              >
                Reset Filter
              </button>
            )}
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE5F4] text-[11px] font-semibold text-[#52607D] uppercase tracking-wider bg-[#EEF3FB]">
                    <th className="py-3.5 px-5">Klien &amp; Kontak</th>
                    <th className="py-3.5 px-5">Paket &amp; Tema</th>
                    <th className="py-3.5 px-5">Tgl Acara</th>
                    <th className="hidden xl:table-cell py-3.5 px-5">Catatan</th>
                    <th className="py-3.5 px-5">Pembayaran</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5F4] text-xs">
                  {filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#EEF3FB]/70 transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-[#0F1B3D] text-[13px]">
                          {ord.nama_klien || '-'}
                        </p>
                        <p className="font-mono-data text-[11px] text-[#52607D] mt-0.5">
                          {ord.no_wa || '-'}
                        </p>
                      </td>

                      <td className="py-3.5 px-5">
                        <span className="inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#EEF3FB] text-[#2352C4] border border-[#2352C4]/25 mb-1">
                          {ord.paket_pilihan || 'Sora'}
                        </span>
                        <p className="text-xs text-[#52607D] max-w-[180px] truncate">
                          {ord.tema_pilihan || '-'}
                        </p>
                      </td>

                      <td className="py-3.5 px-5 font-mono-data text-[#52607D] whitespace-nowrap">
                        {formatDateShortIndo(ord.tanggal_acara)}
                      </td>

                      <td className="hidden xl:table-cell py-3.5 px-5 text-[#52607D] max-w-[200px]">
                        {(() => {
                          const displayNote = getOrderCatatanDisplayText(ord.catatan);
                          return (
                            <p className="truncate" title={displayNote || 'Tidak ada catatan'}>
                              {displayNote || '-'}
                            </p>
                          );
                        })()}
                      </td>

                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="flex flex-col gap-1.5 min-w-[125px]">
                          <div className="relative">
                            <select
                              value={ord.payment_status || 'Belum Bayar'}
                              onChange={(e) =>
                                onUpdatePaymentStatus?.(
                                  ord.id,
                                  e.target.value as OrderPaymentStatus
                                )
                              }
                              aria-label={`Status pembayaran ${ord.nama_klien || 'Klien'}`}
                              className={`appearance-none w-full h-7 pl-2 pr-6 rounded-md text-[11px] font-semibold border focus:outline-none cursor-pointer transition-colors ${
                                ord.payment_status === 'Lunas'
                                  ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                                  : ord.payment_status === 'DP'
                                  ? 'bg-sky-50 text-sky-800 border-sky-300'
                                  : ord.payment_status === 'Menunggu Verifikasi'
                                  ? 'bg-purple-50 text-purple-800 border-purple-300'
                                  : 'bg-amber-50 text-amber-800 border-amber-300'
                              }`}
                            >
                              <option value="Belum Bayar">Belum Bayar</option>
                              <option value="DP">DP</option>
                              <option value="Lunas">Lunas</option>
                              <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                            </select>
                            <ChevronDown className="w-3 h-3 pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 opacity-75 text-[#0F1B3D]" />
                          </div>
                          <div className="relative">
                            <select
                              value={ord.payment_method || 'BCA'}
                              onChange={(e) =>
                                onUpdatePaymentMethod?.(
                                  ord.id,
                                  e.target.value as OrderPaymentMethod
                                )
                              }
                              aria-label={`Metode pembayaran ${ord.nama_klien || 'Klien'}`}
                              className="appearance-none w-full h-7 pl-2 pr-6 rounded-md text-[11px] font-mono-data border border-[#DCE5F4] bg-white text-[#0F1B3D] focus:outline-none cursor-pointer"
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
                            <ChevronDown className="w-3 h-3 pointer-events-none absolute right-1.5 top-1/2 -translate-y-1/2 opacity-75 text-[#52607D]" />
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <div className="relative inline-block">
                          <select
                            value={ord.status || 'Pesanan Baru'}
                            onChange={(e) =>
                              onUpdateStatus(ord.id, e.target.value as OrderItem['status'])
                            }
                            aria-label={`Status pesanan ${ord.nama_klien || 'Klien'}`}
                            className={`appearance-none h-8 pl-2.5 pr-7 rounded-lg text-xs font-medium border focus:outline-none cursor-pointer transition-colors ${getStatusSelectClass(
                              ord.status
                            )}`}
                          >
                            <option value="Pesanan Baru" className="bg-white text-[#0F1B3D]">
                              Pesanan Baru
                            </option>
                            <option value="Menunggu DP" className="bg-white text-[#0F1B3D]">
                              Menunggu DP
                            </option>
                            <option value="Diproses" className="bg-white text-[#0F1B3D]">
                              Diproses
                            </option>
                            <option value="Selesai" className="bg-white text-[#0F1B3D]">
                              Selesai
                            </option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-75 text-[#0F1B3D]" />
                        </div>
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectOrderDetail(ord)}
                            className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-[#DCE5F4] bg-white text-[#0F1B3D] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
                            title="Detail pesanan"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#2352C4]" />
                            <span>Detail</span>
                          </button>

                          <a
                            href={getWhatsAppUrl(ord)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 font-medium transition-colors"
                            title="Chat WhatsApp klien"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Chat WA</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => onSelectOrderToDelete(ord)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#DCE5F4] bg-white text-rose-600 hover:bg-rose-50 hover:border-rose-300 transition-colors cursor-pointer"
                            title="Hapus pesanan"
                            aria-label={`Hapus pesanan ${ord.nama_klien || 'Klien'}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-[#DCE5F4]">
              {filteredOrders.map((ord) => (
                <div key={ord.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F1B3D] truncate">
                        {ord.nama_klien || '-'}
                      </p>
                      <p className="font-mono-data text-[11px] text-[#52607D] mt-0.5">
                        {ord.no_wa || '-'}
                      </p>
                    </div>
                    <span className="font-mono-data text-[11px] text-[#52607D] shrink-0">
                      {formatDateShortIndo(ord.tanggal_acara)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#EEF3FB] text-[#2352C4] border border-[#2352C4]/25">
                      {ord.paket_pilihan || 'Sora'}
                    </span>
                    <span className="text-[#52607D]">{ord.tema_pilihan || '-'}</span>
                  </div>

                  {(() => {
                    const displayNote = getOrderCatatanDisplayText(ord.catatan);
                    if (!displayNote) return null;
                    return (
                      <p className="text-[11px] text-[#52607D] line-clamp-2 bg-[#EEF3FB] px-3 py-2 rounded-lg border border-[#DCE5F4]">
                        {displayNote}
                      </p>
                    );
                  })()}

                  <div className="grid grid-cols-2 gap-2">
                    <div className="relative">
                      <select
                        value={ord.payment_status || 'Belum Bayar'}
                        onChange={(e) =>
                          onUpdatePaymentStatus?.(ord.id, e.target.value as OrderPaymentStatus)
                        }
                        aria-label={`Status pembayaran ${ord.nama_klien || 'Klien'}`}
                        className={`appearance-none w-full h-8 pl-2.5 pr-7 rounded-lg text-xs font-medium border focus:outline-none cursor-pointer ${
                          ord.payment_status === 'Lunas'
                            ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                            : ord.payment_status === 'DP'
                            ? 'bg-sky-50 text-sky-800 border-sky-300'
                            : ord.payment_status === 'Menunggu Verifikasi'
                            ? 'bg-purple-50 text-purple-800 border-purple-300'
                            : 'bg-amber-50 text-amber-800 border-amber-300'
                        }`}
                      >
                        <option value="Belum Bayar">Belum Bayar</option>
                        <option value="DP">DP</option>
                        <option value="Lunas">Lunas</option>
                        <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-75 text-[#0F1B3D]" />
                    </div>
                    <div className="relative">
                      <select
                        value={ord.payment_method || 'BCA'}
                        onChange={(e) =>
                          onUpdatePaymentMethod?.(ord.id, e.target.value as OrderPaymentMethod)
                        }
                        aria-label={`Metode pembayaran ${ord.nama_klien || 'Klien'}`}
                        className="appearance-none w-full h-8 pl-2.5 pr-7 rounded-lg text-xs font-mono-data border border-[#DCE5F4] bg-white text-[#0F1B3D] focus:outline-none cursor-pointer"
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
                      <ChevronDown className="w-3.5 h-3.5 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-75 text-[#52607D]" />
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <div className="relative">
                      <select
                        value={ord.status || 'Pesanan Baru'}
                        onChange={(e) =>
                          onUpdateStatus(ord.id, e.target.value as OrderItem['status'])
                        }
                        aria-label={`Ubah status ${ord.nama_klien || 'Klien'}`}
                        className={`appearance-none h-8 pl-2.5 pr-7 rounded-lg text-xs font-medium border focus:outline-none cursor-pointer ${getStatusSelectClass(
                          ord.status
                        )}`}
                      >
                        <option value="Pesanan Baru" className="bg-white text-[#0F1B3D]">
                          Pesanan Baru
                        </option>
                        <option value="Menunggu DP" className="bg-white text-[#0F1B3D]">
                          Menunggu DP
                        </option>
                        <option value="Diproses" className="bg-white text-[#0F1B3D]">
                          Diproses
                        </option>
                        <option value="Selesai" className="bg-white text-[#0F1B3D]">
                          Selesai
                        </option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-75 text-[#0F1B3D]" />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectOrderDetail(ord)}
                        className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#0F1B3D] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#2352C4]" />
                        <span>Detail</span>
                      </button>
                      <a
                        href={getWhatsAppUrl(ord)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-50 text-xs font-medium text-emerald-700"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WA</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onSelectOrderToDelete(ord)}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#DCE5F4] bg-white text-rose-600 cursor-pointer"
                        aria-label="Hapus pesanan"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
