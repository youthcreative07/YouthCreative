import React from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Eye,
  Layers,
  MessageCircle,
  Plus,
  RefreshCw,
  ShoppingBag,
} from 'lucide-react';
import type { OrderItem } from '../../lib/supabase';
import type { AppDatabase } from '../../types';

interface AdminOverviewTabProps {
  orders: OrderItem[];
  ordersLoading: boolean;
  orderStats: {
    total: number;
    baru: number;
    diproses: number;
    selesai: number;
  };
  db: AppDatabase;
  onNavigateTab: (
    tab:
      | 'overview'
      | 'orders'
      | 'website'
      | 'themes'
      | 'invitations'
      | 'designer'
      | 'generator'
      | 'rsvps'
      | 'backup'
      | 'account'
  ) => void;
  onOpenWebsiteEditor?: () => void;
  onStartCreateInvitation: () => void;
  onSelectOrderDetail: (order: OrderItem) => void;
  getWhatsAppUrl: (order: OrderItem) => string;
  onRefreshOrders: () => void;
  onNavigateHome: () => void;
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

function getStatusBadgeClass(status?: OrderItem['status'] | string | null): string {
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

export const AdminOverviewTab: React.FC<AdminOverviewTabProps> = ({
  orders,
  ordersLoading,
  orderStats,
  db,
  onNavigateTab,
  onOpenWebsiteEditor,
  onStartCreateInvitation,
  onSelectOrderDetail,
  getWhatsAppUrl,
  onRefreshOrders,
}) => {
  const recentOrders = orders.slice(0, 5);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Clean Editorial Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-1">
        <div className="space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#D4B475]">
            Ringkasan Studio
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#F5F2EB] leading-tight">
            Performa &amp; Pesanan Terkini
          </h2>
          <p className="text-xs text-[#8C8375]">
            Pantau arus pesanan masuk dari katalog publik dan kelola antrean produksi undangan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onOpenWebsiteEditor && (
            <button
              type="button"
              onClick={onOpenWebsiteEditor}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#2C2822] bg-[#161411] text-[#F5F2EB] text-xs font-medium hover:bg-[#1E1B17] transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-[#D4B475]" />
              <span>Edit Website Publik</span>
            </button>
          )}
          <button
            type="button"
            onClick={onStartCreateInvitation}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#2C2822] bg-[#161411] text-[#F5F2EB] text-xs font-medium hover:bg-[#1E1B17] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#D4B475]" />
            <span>Undangan Baru</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#D4B475] text-[#0D0C0B] text-xs font-semibold hover:bg-[#E0C38A] transition-colors cursor-pointer shadow-sm"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Lembar Kerja Pesanan</span>
          </button>
        </div>
      </div>

      {/* 4 Symmetrical KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-[#141210] border border-[#24211D] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#9A9184]">Total Pesanan</span>
            <div className="w-8 h-8 rounded-lg bg-[#D4B475]/10 border border-[#D4B475]/25 text-[#D4B475] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="font-sans text-2xl sm:text-3xl font-semibold tabular-nums text-[#F5F2EB]">
              {orderStats.total}
            </p>
            <p className="text-[11px] text-[#736B5E] mt-1">Semua transaksi tercatat</p>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-[#141210] border border-[#24211D] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#9A9184]">Pesanan Baru</span>
            <div className="w-8 h-8 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-400 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="font-sans text-2xl sm:text-3xl font-semibold tabular-nums text-amber-300">
              {orderStats.baru}
            </p>
            <p className="text-[11px] text-[#736B5E] mt-1">Perlu segera dikonfirmasi</p>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-[#141210] border border-[#24211D] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#9A9184]">Sedang Dikerjakan</span>
            <div className="w-8 h-8 rounded-lg bg-sky-500/10 border border-sky-500/25 text-sky-400 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="font-sans text-2xl sm:text-3xl font-semibold tabular-nums text-sky-300">
              {orderStats.diproses}
            </p>
            <p className="text-[11px] text-[#736B5E] mt-1">Menunggu DP &amp; diproses</p>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-[#141210] border border-[#24211D] flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#9A9184]">Selesai</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-400 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="font-sans text-2xl sm:text-3xl font-semibold tabular-nums text-emerald-300">
              {orderStats.selesai}
            </p>
            <p className="text-[11px] text-[#736B5E] mt-1">Undangan aktif siap sebar</p>
          </div>
        </div>
      </div>

      {/* Compact Studio Resource Strip */}
      <div className="rounded-2xl bg-[#141210] border border-[#24211D] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#221F1B]">
        <div className="px-5 py-3.5 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] text-[#8C8375]">Undangan Klien</span>
            <p className="text-sm font-semibold tabular-nums text-[#F5F2EB]">
              {db.invitations.length} Aktif
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('invitations')}
            className="text-xs font-medium text-[#D4B475] hover:text-[#E6CA8E] inline-flex items-center gap-1 cursor-pointer"
          >
            Kelola <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="px-5 py-3.5 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] text-[#8C8375]">Katalog Tema</span>
            <p className="text-sm font-semibold tabular-nums text-[#F5F2EB]">
              {db.themes.length} Tema
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('themes')}
            className="text-xs font-medium text-[#D4B475] hover:text-[#E6CA8E] inline-flex items-center gap-1 cursor-pointer"
          >
            Kelola <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="px-5 py-3.5 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] text-[#8C8375]">Konfirmasi RSVP</span>
            <p className="text-sm font-semibold tabular-nums text-[#F5F2EB]">
              {db.rsvps.length} Ucapan
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('rsvps')}
            className="text-xs font-medium text-[#D4B475] hover:text-[#E6CA8E] inline-flex items-center gap-1 cursor-pointer"
          >
            Lihat <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Recent 5 Orders Section */}
      <section className="rounded-2xl bg-[#141210] border border-[#24211D] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#221F1B] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-medium text-[#F5F2EB]">
              5 Pesanan Terbaru Masuk
            </h3>
            <p className="text-xs text-[#8C8375]">
              Transaksi teranyar dari formulir pemesanan publik.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefreshOrders}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#2C2822] bg-[#181614] hover:bg-[#221F1B] text-[#A89F91] hover:text-[#F5F2EB] transition-colors cursor-pointer"
              title="Muat ulang data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ordersLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#2C2822] bg-[#181614] text-xs font-medium text-[#D4B475] hover:bg-[#221F1B] transition-colors cursor-pointer"
            >
              Lihat Semua ({orderStats.total})
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {ordersLoading ? (
          <div className="p-5 space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-[#1B1916] animate-pulse" />
            ))}
          </div>
        ) : recentOrders.length === 0 ? (
          <div className="p-12 text-center space-y-2.5">
            <ShoppingBag className="w-9 h-9 mx-auto text-[#5A544B]" />
            <p className="text-sm font-medium text-[#B8AFA0]">Belum ada pesanan masuk.</p>
            <p className="text-xs text-[#736B5E] max-w-sm mx-auto">
              Pesanan dari formulir katalog publik akan otomatis muncul di sini.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#221F1B] text-[11px] font-semibold uppercase tracking-wider text-[#7D7568] bg-[#110F0D]">
                    <th className="py-3 px-5">Klien</th>
                    <th className="py-3 px-5">Paket &amp; Tema</th>
                    <th className="py-3 px-5">Tanggal Acara</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#1E1C18] text-xs">
                  {recentOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#181614] transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-[#F5F2EB]">{ord.nama_klien || '-'}</p>
                        <p className="font-mono-data text-[11px] text-[#8C8375] mt-0.5">
                          {ord.no_wa || '-'}
                        </p>
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#D4B475]/12 text-[#D4B475] border border-[#D4B475]/25 shrink-0">
                            {ord.paket_pilihan || 'Sora'}
                          </span>
                          <span className="text-xs text-[#C4BCB0] truncate max-w-[180px]">
                            {ord.tema_pilihan || '-'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 font-mono-data text-[#A89F91] whitespace-nowrap">
                        {formatDateShortIndo(ord.tanggal_acara)}
                      </td>
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-md text-[11px] font-medium border ${getStatusBadgeClass(
                            ord.status
                          )}`}
                        >
                          {ord.status || 'Pesanan Baru'}
                        </span>
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => onSelectOrderDetail(ord)}
                            className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-[#2C2822] bg-[#181614] text-[#E5DEC9] text-xs hover:bg-[#221F1B] transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#D4B475]" />
                            <span>Detail</span>
                          </button>
                          <a
                            href={getWhatsAppUrl(ord)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-emerald-400 text-xs font-medium hover:bg-emerald-500/20 transition-colors"
                          >
                            <MessageCircle className="w-3.5 h-3.5" />
                            <span>Chat WA</span>
                          </a>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-[#221F1B]">
              {recentOrders.map((ord) => (
                <div key={ord.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#F5F2EB] truncate">
                        {ord.nama_klien || '-'}
                      </p>
                      <p className="font-mono-data text-[11px] text-[#8C8375]">{ord.no_wa || '-'}</p>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-medium border ${getStatusBadgeClass(
                        ord.status
                      )}`}
                    >
                      {ord.status || 'Pesanan Baru'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#A89F91]">
                    <span className="px-2 py-0.5 rounded bg-[#D4B475]/12 text-[#D4B475] font-semibold">
                      {ord.paket_pilihan || 'Sora'}
                    </span>
                    <span>·</span>
                    <span className="truncate">{ord.tema_pilihan || '-'}</span>
                    <span>·</span>
                    <span className="font-mono-data">{formatDateShortIndo(ord.tanggal_acara)}</span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onSelectOrderDetail(ord)}
                      className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#2C2822] bg-[#181614] text-xs text-[#E5DEC9] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#D4B475]" />
                      Detail
                    </button>
                    <a
                      href={getWhatsAppUrl(ord)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-500/30 bg-emerald-500/10 text-xs font-medium text-emerald-400"
                    >
                      <MessageCircle className="w-3.5 h-3.5" />
                      Chat WA
                    </a>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </section>
    </div>
  );
};
