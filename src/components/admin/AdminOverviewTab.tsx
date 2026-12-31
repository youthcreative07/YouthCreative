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
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#2352C4]">
            Ringkasan Studio
          </p>
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-[#0F1B3D] leading-tight">
            Performa &amp; Pesanan Terkini
          </h2>
          <p className="text-xs text-[#52607D]">
            Pantau arus pesanan masuk dari katalog publik dan kelola antrean produksi undangan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {onOpenWebsiteEditor && (
            <button
              type="button"
              onClick={onOpenWebsiteEditor}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#DCE5F4] bg-white text-[#0F1B3D] text-xs font-medium hover:bg-[#EEF3FB] transition-colors cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5 text-[#2352C4]" />
              <span>Edit Website Publik</span>
            </button>
          )}
          <button
            type="button"
            onClick={onStartCreateInvitation}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-[#DCE5F4] bg-white text-[#0F1B3D] text-xs font-medium hover:bg-[#EEF3FB] transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#2352C4]" />
            <span>Undangan Baru</span>
          </button>
          <button
            type="button"
            onClick={() => onNavigateTab('orders')}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl yc-brand-btn text-xs font-semibold hover:opacity-95 transition-colors cursor-pointer shadow-sm"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            <span>Lembar Kerja Pesanan</span>
          </button>
        </div>
      </div>

      {/* 4 Symmetrical KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#DCE5F4] flex flex-col justify-between gap-3 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#52607D]">Total Pesanan</span>
            <div className="w-8 h-8 rounded-lg bg-[#EEF3FB] border border-[#2352C4]/20 text-[#2352C4] flex items-center justify-center shrink-0">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="font-sans text-2xl sm:text-3xl font-semibold tabular-nums text-[#0F1B3D]">
              {orderStats.total}
            </p>
            <p className="text-[11px] text-[#52607D] mt-1">Semua transaksi tercatat</p>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#DCE5F4] flex flex-col justify-between gap-3 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#52607D]">Pesanan Baru</span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="font-sans text-2xl sm:text-3xl font-semibold tabular-nums text-amber-700">
              {orderStats.baru}
            </p>
            <p className="text-[11px] text-[#52607D] mt-1">Perlu segera dikonfirmasi</p>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#DCE5F4] flex flex-col justify-between gap-3 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#52607D]">Sedang Dikerjakan</span>
            <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="font-sans text-2xl sm:text-3xl font-semibold tabular-nums text-sky-700">
              {orderStats.diproses}
            </p>
            <p className="text-[11px] text-[#52607D] mt-1">Menunggu DP &amp; diproses</p>
          </div>
        </div>

        <div className="p-4 sm:p-5 rounded-2xl bg-white border border-[#DCE5F4] flex flex-col justify-between gap-3 shadow-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#52607D]">Selesai</span>
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <div>
            <p className="font-sans text-2xl sm:text-3xl font-semibold tabular-nums text-emerald-700">
              {orderStats.selesai}
            </p>
            <p className="text-[11px] text-[#52607D] mt-1">Undangan aktif siap sebar</p>
          </div>
        </div>
      </div>

      {/* Compact Studio Resource Strip */}
      <div className="rounded-2xl bg-white border border-[#DCE5F4] grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#DCE5F4]">
        <div className="px-5 py-3.5 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] text-[#52607D]">Undangan Klien</span>
            <p className="text-sm font-semibold tabular-nums text-[#0F1B3D]">
              {db.invitations.length} Aktif
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('invitations')}
            className="text-xs font-medium text-[#2352C4] hover:text-[#192D73] inline-flex items-center gap-1 cursor-pointer"
          >
            Kelola <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="px-5 py-3.5 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] text-[#52607D]">Katalog Tema</span>
            <p className="text-sm font-semibold tabular-nums text-[#0F1B3D]">
              {db.themes.length} Tema
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('themes')}
            className="text-xs font-medium text-[#2352C4] hover:text-[#192D73] inline-flex items-center gap-1 cursor-pointer"
          >
            Kelola <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="px-5 py-3.5 flex items-center justify-between gap-3">
          <div>
            <span className="text-[11px] text-[#52607D]">Website Publik</span>
            <p className="text-sm font-semibold text-[#0F1B3D]">
              Konten &amp; Paket
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateTab('website')}
            className="text-xs font-medium text-[#2352C4] hover:text-[#192D73] inline-flex items-center gap-1 cursor-pointer"
          >
            Edit <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Recent 5 Orders Section */}
      <section className="rounded-2xl bg-white border border-[#DCE5F4] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#DCE5F4] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="font-display text-xl font-medium text-[#0F1B3D]">
              5 Pesanan Terbaru Masuk
            </h3>
            <p className="text-xs text-[#52607D]">
              Transaksi teranyar dari formulir pemesanan publik.
            </p>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefreshOrders}
              className="h-8 w-8 inline-flex items-center justify-center rounded-lg border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] text-[#52607D] hover:text-[#0F1B3D] transition-colors cursor-pointer"
              title="Muat ulang data"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${ordersLoading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={() => onNavigateTab('orders')}
              className="h-8 inline-flex items-center gap-1.5 px-3 rounded-lg border border-[#DCE5F4] bg-white text-xs font-medium text-[#2352C4] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
            >
              Lihat Semua ({orderStats.total})
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {ordersLoading ? (
          <div className="p-5 space-y-2.5">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 rounded-xl bg-[#EEF3FB] animate-pulse" />
            ))}
          </div>
        ) : recentOrders.length === 0 ? (
          <div className="p-12 text-center space-y-2.5">
            <ShoppingBag className="w-9 h-9 mx-auto text-[#52607D]/60" />
            <p className="text-sm font-medium text-[#0F1B3D]">Belum ada pesanan masuk.</p>
            <p className="text-xs text-[#52607D] max-w-sm mx-auto">
              Pesanan dari formulir katalog publik akan otomatis muncul di sini.
            </p>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#DCE5F4] text-[11px] font-semibold uppercase tracking-wider text-[#52607D] bg-[#EEF3FB]">
                    <th className="py-3 px-5">Klien</th>
                    <th className="py-3 px-5">Paket &amp; Tema</th>
                    <th className="py-3 px-5">Tanggal Acara</th>
                    <th className="py-3 px-5">Status</th>
                    <th className="py-3 px-5 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE5F4] text-xs">
                  {recentOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#EEF3FB] transition-colors">
                      <td className="py-3.5 px-5">
                        <p className="font-medium text-[#0F1B3D]">{ord.nama_klien || '-'}</p>
                        <p className="font-mono-data text-[11px] text-[#52607D] mt-0.5">
                          {ord.no_wa || '-'}
                        </p>
                      </td>
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex px-2 py-0.5 rounded-md text-[10px] font-semibold bg-[#EEF3FB] text-[#2352C4] border border-[#2352C4]/25 shrink-0">
                            {ord.paket_pilihan || 'Sora'}
                          </span>
                          <span className="text-xs text-[#52607D] truncate max-w-[180px]">
                            {ord.tema_pilihan || '-'}
                          </span>
                        </div>
                      </td>
                      <td className="py-3.5 px-5 font-mono-data text-[#52607D] whitespace-nowrap">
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
                            className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-[#DCE5F4] bg-white text-[#0F1B3D] text-xs hover:bg-[#EEF3FB] transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5 text-[#2352C4]" />
                            <span>Detail</span>
                          </button>
                          <a
                            href={getWhatsAppUrl(ord)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-8 inline-flex items-center gap-1.5 px-2.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-medium hover:bg-emerald-100 transition-colors"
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
            <div className="md:hidden divide-y divide-[#DCE5F4]">
              {recentOrders.map((ord) => (
                <div key={ord.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#0F1B3D] truncate">
                        {ord.nama_klien || '-'}
                      </p>
                      <p className="font-mono-data text-[11px] text-[#52607D]">{ord.no_wa || '-'}</p>
                    </div>
                    <span
                      className={`shrink-0 px-2 py-0.5 rounded-md text-[10px] font-medium border ${getStatusBadgeClass(
                        ord.status
                      )}`}
                    >
                      {ord.status || 'Pesanan Baru'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#52607D]">
                    <span className="px-2 py-0.5 rounded bg-[#EEF3FB] text-[#2352C4] font-semibold">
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
                      className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#0F1B3D] cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5 text-[#2352C4]" />
                      Detail
                    </button>
                    <a
                      href={getWhatsAppUrl(ord)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-8 inline-flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-xs font-medium text-emerald-700 hover:bg-emerald-100"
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
