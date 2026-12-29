import React, { useEffect } from 'react';
import {
  Calendar,
  ChevronDown,
  Clock,
  CreditCard,
  FileText,
  MessageCircle,
  Package,
  PlusCircle,
  Sparkles,
  User,
  X,
} from 'lucide-react';
import {
  parseOrderDraftFromCatatan,
  type OrderInvitationDraftData,
} from '../../lib/orderPayload';
import { DEFAULT_PAYMENT_METHODS } from '../../data/seed';
import type { SitePaymentMethodItem } from '../../types';
import type { OrderItem, OrderPaymentMethod, OrderPaymentStatus } from '../../lib/supabase';

interface OrderDetailModalProps {
  order: OrderItem | null;
  paymentMethods?: SitePaymentMethodItem[];
  onClose: () => void;
  onUpdateStatus: (id: string, status: OrderItem['status']) => void;
  onUpdatePaymentStatus?: (id: string, paymentStatus: OrderPaymentStatus) => void;
  onUpdatePaymentMethod?: (id: string, paymentMethod: OrderPaymentMethod) => void;
  getWhatsAppUrl: (order: OrderItem) => string;
  onUseForNewInvitation?: (order: OrderItem, draft: OrderInvitationDraftData) => void;
}

function formatDateShortIndo(dateStr?: string | null): string {
  if (!dateStr) return 'Belum ditentukan';
  const parsed = new Date(dateStr);
  if (Number.isNaN(parsed.getTime())) return dateStr;
  return parsed.toLocaleDateString('id-ID', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });
}

export const OrderDetailModal: React.FC<OrderDetailModalProps> = ({
  order,
  paymentMethods,
  onClose,
  onUpdateStatus,
  onUpdatePaymentStatus,
  onUpdatePaymentMethod,
  getWhatsAppUrl,
  onUseForNewInvitation,
}) => {
  useEffect(() => {
    if (!order) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [order, onClose]);

  if (!order) return null;

  const { summaryText, draft } = parseOrderDraftFromCatatan(order.catatan);

  const formattedDate = order.created_at
    ? new Date(order.created_at).toLocaleString('id-ID', {
        dateStyle: 'medium',
        timeStyle: 'short',
      })
    : '-';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white border border-[#DCE5F4] p-6 sm:p-7 shadow-2xl relative space-y-5 text-[#0F1B3D] animate-scale-in max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#DCE5F4]">
          <div className="space-y-1 min-w-0">
            <span className="text-[10px] font-mono-data tracking-wider uppercase text-[#2352C4] font-semibold">
              Detail Pesanan Klien
            </span>
            <h3 className="font-display text-2xl font-medium text-[#0F1B3D] truncate">
              {order.nama_klien || '-'}
            </h3>
            <p className="text-[11px] text-[#52607D] font-mono-data truncate">ID: {order.id}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white text-[#52607D] hover:text-[#0F1B3D] hover:bg-[#EEF3FB] transition-colors cursor-pointer shrink-0"
            aria-label="Tutup Detail"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-3.5 text-xs">
          {/* Status Bar */}
          <div className="p-3.5 rounded-xl bg-white border border-[#DCE5F4] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[#52607D]">
              <Clock className="w-4 h-4 text-[#2352C4]" />
              <span className="font-medium">Status Produksi</span>
            </div>
            <div className="relative">
              <select
                value={order.status || 'Pesanan Baru'}
                onChange={(e) => onUpdateStatus(order.id, e.target.value as OrderItem['status'])}
                className={`appearance-none h-8 pl-3 pr-8 rounded-lg text-xs font-medium border focus:outline-none cursor-pointer transition-colors ${
                  order.status === 'Pesanan Baru'
                    ? 'bg-amber-50 text-amber-800 border-amber-300'
                    : order.status === 'Menunggu DP'
                      ? 'bg-purple-50 text-purple-800 border-purple-300'
                      : order.status === 'Diproses'
                        ? 'bg-sky-50 text-sky-800 border-sky-300'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-300'
                }`}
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
              <ChevronDown className="w-3.5 h-3.5 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 opacity-75" />
            </div>
          </div>

          {/* Payment Status & Method Bar */}
          <div className="p-3.5 rounded-xl bg-white border border-[#DCE5F4] grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
            <div className="flex items-center gap-2 text-[#52607D]">
              <CreditCard className="w-4 h-4 text-[#2352C4]" />
              <span className="font-medium text-xs">Pembayaran</span>
            </div>
            <div className="flex items-center gap-2 justify-end">
              <div className="relative">
                <select
                  value={order.payment_status || 'Belum Bayar'}
                  onChange={(e) =>
                    onUpdatePaymentStatus?.(order.id, e.target.value as OrderPaymentStatus)
                  }
                  className="appearance-none h-8 pl-2.5 pr-7 rounded-lg text-xs font-semibold border border-[#DCE5F4] bg-[#EEF3FB] text-[#0F1B3D] cursor-pointer"
                >
                  <option value="Belum Bayar">Belum Bayar</option>
                  <option value="DP">DP</option>
                  <option value="Lunas">Lunas</option>
                  <option value="Menunggu Verifikasi">Menunggu Verifikasi</option>
                </select>
                <ChevronDown className="w-3 h-3 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-75" />
              </div>

              <div className="relative">
                <select
                  value={order.payment_method || 'BCA'}
                  onChange={(e) =>
                    onUpdatePaymentMethod?.(order.id, e.target.value as OrderPaymentMethod)
                  }
                  className="appearance-none h-8 pl-2.5 pr-7 rounded-lg text-xs font-mono-data border border-[#DCE5F4] bg-white text-[#0F1B3D] cursor-pointer"
                >
                  {Array.from(
                    new Set([
                      ...(paymentMethods?.length ? paymentMethods : DEFAULT_PAYMENT_METHODS)
                        .filter((m) => m.active !== false && m.name.trim())
                        .map((m) => m.name.trim()),
                      'Lainnya',
                      ...(order.payment_method ? [order.payment_method] : []),
                    ])
                  ).map((name) => (
                    <option key={name} value={name}>
                      {name}
                    </option>
                  ))}
                </select>
                <ChevronDown className="w-3 h-3 pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 opacity-75" />
              </div>
            </div>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-white border border-[#DCE5F4] space-y-1">
              <span className="text-[11px] text-[#52607D] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#2352C4]" /> Nomor WhatsApp
              </span>
              <p className="font-mono-data text-sm font-medium text-[#0F1B3D]">{order.no_wa || '-'}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#DCE5F4] space-y-1">
              <span className="text-[11px] text-[#52607D] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#2352C4]" /> Tanggal Acara
              </span>
              <p className="text-sm font-medium text-[#0F1B3D]">
                {formatDateShortIndo(order.tanggal_acara)}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#DCE5F4] space-y-1">
              <span className="text-[11px] text-[#52607D] flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#2352C4]" /> Paket Pilihan
              </span>
              <p className="text-sm font-semibold text-[#2352C4]">{order.paket_pilihan || 'Sora'}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-white border border-[#DCE5F4] space-y-1">
              <span className="text-[11px] text-[#52607D] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#2352C4]" /> Tema Undangan
              </span>
              <p className="text-sm font-medium text-[#0F1B3D]">{order.tema_pilihan || '-'}</p>
            </div>
          </div>

          {/* Notes */}
          <div className="p-3.5 rounded-xl bg-white border border-[#DCE5F4] space-y-1.5">
            <span className="text-[11px] text-[#52607D] flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#2352C4]" />
              {draft ? 'Data Undangan & Catatan Klien' : 'Catatan Klien'}
            </span>
            <p className="text-xs text-[#0F1B3D] leading-relaxed whitespace-pre-line bg-[#EEF3FB] p-3 rounded-lg border border-[#DCE5F4]">
              {summaryText || 'Tidak ada catatan khusus dari klien.'}
            </p>
          </div>

          <p className="text-[11px] text-[#52607D] px-0.5">Diterima pada: {formattedDate}</p>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-center justify-end gap-2 pt-4 border-t border-[#DCE5F4]">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto h-9 px-4 rounded-xl border border-[#DCE5F4] bg-white text-xs font-medium text-[#52607D] hover:text-[#0F1B3D] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
          >
            Tutup
          </button>
          {draft && onUseForNewInvitation && (
            <button
              type="button"
              onClick={() => onUseForNewInvitation(order, draft)}
              className="w-full sm:w-auto h-9 inline-flex items-center justify-center gap-2 px-4 rounded-xl yc-brand-btn hover:opacity-95 text-white text-xs font-semibold transition-colors cursor-pointer shadow-sm"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              Isi Form Tambah Undangan
            </button>
          )}
          <a
            href={getWhatsAppUrl(order)}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto h-9 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition-colors shadow-sm"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            Chat WhatsApp Klien
          </a>
        </div>
      </div>
    </div>
  );
};
