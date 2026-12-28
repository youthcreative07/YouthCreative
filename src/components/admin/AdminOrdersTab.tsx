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
import type { OrderItem } from '../../lib/supabase';
import { getOrderCatatanDisplayText } from '../../lib/orderPayload';

interface AdminOrdersTabProps {
  orders: OrderItem[];
  ordersLoading: boolean;
  ordersError: string;
  onRefreshOrders: () => void;
  onUpdateStatus: (id: string, status: OrderItem['status']) => void;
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
      return 'bg-amber-500/12 text-amber-300 border-amber-500/30';
    case 'Menunggu DP':
      return 'bg-purple-500/12 text-purple-300 border-purple-500/30';
    case 'Diproses':
      return 'bg-sky-500/12 text-sky-300 border-sky-500/30';
    case 'Selesai':
    default:
      return 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30';
  }
}

export const AdminOrdersTab: React.FC<AdminOrdersTabProps> = ({
  orders,
  ordersLoading,
  ordersError,
  onRefreshOrders,
  onUpdateStatus,
  onSelectOrderDetail,
  onSelectOrderToDelete,
  getWhatsAppUrl,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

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
    <div className="space-y-5 animate-fade-in">
      {/* Header & Controls Card */}
      <div className="p-5 rounded-2xl bg-[#141210] border border-[#24211D] space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-0.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4B475]">
              Lembar Kerja Produksi
            </p>
            <h2 className="font-display text-2xl font-medium text-[#F5F2EB]">
              Daftar Pesanan Masuk
            </h2>
            <p className="text-xs text-[#8C8375]">
              Menampilkan {filteredOrders.length} dari {orders.length} pesanan di tabel Supabase.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
            <div className="relative sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#736B5E] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari klien, WA, atau tema..."
                className="w-full h-9 pl-9 pr-8 rounded-xl bg-[#1A1815] border border-[#2B2721] text-xs text-[#F5F2EB] placeholder:text-[#635E54] focus:outline-none focus:border-[#D4B475] transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#736B5E] hover:text-[#F5F2EB] cursor-pointer"
                  aria-label="Hapus pencarian"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onRefreshOrders}
              className="h-9 inline-flex items-center justify-center gap-1.5 px-3.5 rounded-xl border border-[#2C2822] bg-[#181614] text-[#F5F2EB] text-xs font-medium hover:bg-[#221F1B] transition-colors cursor-pointer shrink-0"
              title="Muat ulang daftar pesanan"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ordersLoading ? 'animate-spin' : ''}`} />
              <span>Muat Ulang</span>
            </button>
          </div>
        </div>

        {/* Status Filter Tabs (wrapped cleanly without cutting off) */}
        <div className="pt-3.5 border-t border-[#201D19] flex flex-wrap items-center gap-1.5">
          {filterTabs.map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`h-8 inline-flex items-center gap-2 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer border ${
                  active
                    ? 'bg-[#D4B475] text-[#0D0C0B] border-[#D4B475] font-semibold'
                    : 'bg-[#181614] text-[#A89F91] border-[#26231E] hover:text-[#F5F2EB] hover:border-[#36312A]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[10px] font-mono-data leading-none ${
                    active ? 'bg-[#0D0C0B]/15 text-[#0D0C0B]' : 'bg-[#221F1B] text-[#8C8375]'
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
        <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/10 text-xs text-amber-200 flex items-center justify-between gap-3">
          <span className="leading-relaxed">{ordersError}</span>
          <button
            type="button"
            onClick={onRefreshOrders}
            className="h-8 px-3 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-100 text-xs font-medium cursor-pointer shrink-0"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {/* Orders Container */}
      <div className="rounded-2xl bg-[#141210] border border-[#24211D] overflow-hidden">
        {ordersLoading ? (
          <div className="p-6 space-y-3">
            <div className="flex items-center justify-center gap-2 text-xs text-[#A89F91] py-2">
              <Loader2 className="w-4 h-4 animate-spin text-[#D4B475]" />
              <span>Memuat daftar pesanan...</span>
            </div>
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-[#1B1916] animate-pulse" />
            ))}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="p-14 text-center space-y-3">
            <ShoppingBag className="w-10 h-10 mx-auto text-[#524E46]" />
            <h4 className="font-display text-xl font-medium text-[#F5F2EB]">
              Belum Ada Pesanan yang Cocok
            </h4>
            <p className="text-xs text-[#7A7367] max-w-sm mx-auto">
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
                className="inline-flex items-center h-8 px-3.5 rounded-lg bg-[#24211D] text-xs font-medium text-[#D4B475] hover:bg-[#2C2823] cursor-pointer"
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
                  <tr className="border-b border-[#221F1B] text-[11px] font-semibold text-[#7D7568] uppercase tracking-wider bg-[#110F0D]">
                    <th className="py-3.5 px-5">Klien &amp; Kontak</th>
                    <th className="py-3.5 px-5">Paket &amp; Tema</th>
                    <th className="py-3.5 px-5">Tgl Acara</th>
                    <th className="hidden xl:table-cell py-3.5 px-5">Catatan</th>
                    <th className="py-3.5 px-5">Status</th>
                    <th className="py-3.5 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E1C18] text-xs">
                  {filteredOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#181614] transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-[#F5F2EB] text-[13px]">
                          {ord.nama_klien || '-'}
                        </p>
                        <p className="font-mono-data text-[11px] text-[#8C8375] mt-0.5">
                          {ord.no_wa || '-'}
                        </p>
                      </td>

                      <td className="py-3.5 px-5">
                        <span className="inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#D4B475]/12 text-[#D4B475] border border-[#D4B475]/25 mb-1">
                          {ord.paket_pilihan || 'Sora'}
                        </span>
                        <p className="text-xs text-[#C4BCB0] max-w-[180px] truncate">
                          {ord.tema_pilihan || '-'}
                        </p>
                      </td>

                      <td className="py-3.5 px-5 font-mono-data text-[#A89F91] whitespace-nowrap">
                        {formatDateShortIndo(ord.tanggal_acara)}
                      </td>

                      <td className="hidden xl:table-cell py-3.5 px-5 text-[#8C8375] max-w-[200px]">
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
                            <option value="Pesanan Baru" className="bg-[#141210] text-[#F5F2EB]">
                              Pesanan Baru
                            </option>
                            <option value="Menunggu DP" className="bg-[#141210] text-[#F5F2EB]">
                              Menunggu DP
                            </option>
                            <option value="Diproses" className="bg-[#141210] text-[#F5F2EB]">
                              Diproses
                            </option>
                            <option value="Selesai" className="bg-[#141210] text-[#F5F2EB]">
                              Selesai
                            </option>
                          </select>
                          <ChevronDown className="w-3.5 h-3.5 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-75" />
                        </div>
                      </td>

                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectOrderDetail(ord)}
                            className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-[#2C2822] bg-[#181614] text-[#E5DEC9] hover:bg-[#221F1B] transition-colors cursor-pointer"
                            title="Detail pesanan"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#D4B475]" />
                            <span>Detail</span>
                          </button>

                          <a
                            href={getWhatsAppUrl(ord)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20 font-medium transition-colors"
                            title="Chat WhatsApp klien"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Chat WA</span>
                          </a>

                          <button
                            type="button"
                            onClick={() => onSelectOrderToDelete(ord)}
                            className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#2C2822] bg-[#181614] text-rose-400 hover:bg-rose-500/12 hover:border-rose-500/30 transition-colors cursor-pointer"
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
            <div className="md:hidden divide-y divide-[#221F1B]">
              {filteredOrders.map((ord) => (
                <div key={ord.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F5F2EB] truncate">
                        {ord.nama_klien || '-'}
                      </p>
                      <p className="font-mono-data text-[11px] text-[#8C8375] mt-0.5">
                        {ord.no_wa || '-'}
                      </p>
                    </div>
                    <span className="font-mono-data text-[11px] text-[#A89F91] shrink-0">
                      {formatDateShortIndo(ord.tanggal_acara)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#D4B475]/12 text-[#D4B475] border border-[#D4B475]/25">
                      {ord.paket_pilihan || 'Sora'}
                    </span>
                    <span className="text-[#C4BCB0]">{ord.tema_pilihan || '-'}</span>
                  </div>

                  {(() => {
                    const displayNote = getOrderCatatanDisplayText(ord.catatan);
                    if (!displayNote) return null;
                    return (
                      <p className="text-[11px] text-[#8C8375] line-clamp-2 bg-[#110F0D] px-3 py-2 rounded-lg border border-[#221F1B]">
                        {displayNote}
                      </p>
                    );
                  })()}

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
                        <option value="Pesanan Baru" className="bg-[#141210] text-[#F5F2EB]">
                          Pesanan Baru
                        </option>
                        <option value="Menunggu DP" className="bg-[#141210] text-[#F5F2EB]">
                          Menunggu DP
                        </option>
                        <option value="Diproses" className="bg-[#141210] text-[#F5F2EB]">
                          Diproses
                        </option>
                        <option value="Selesai" className="bg-[#141210] text-[#F5F2EB]">
                          Selesai
                        </option>
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-75" />
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onSelectOrderDetail(ord)}
                        className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-[#2C2822] bg-[#181614] text-xs text-[#E5DEC9] cursor-pointer"
                      >
                        <Eye className="w-3.5 h-3.5 text-[#D4B475]" />
                        <span>Detail</span>
                      </button>
                      <a
                        href={getWhatsAppUrl(ord)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="h-8 px-2.5 inline-flex items-center gap-1 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs font-medium text-emerald-400"
                      >
                        <MessageCircle className="w-3.5 h-3.5" />
                        <span>WA</span>
                      </a>
                      <button
                        type="button"
                        onClick={() => onSelectOrderToDelete(ord)}
                        className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#2C2822] bg-[#181614] text-rose-400 cursor-pointer"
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
