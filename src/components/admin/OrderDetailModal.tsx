import React, { useEffect } from 'react';
import {
  Calendar,
  ChevronDown,
  Clock,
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
import type { OrderItem } from '../../lib/supabase';

interface OrderDetailModalProps {
  order: OrderItem | null;
  onClose: () => void;
  onUpdateStatus: (id: string, status: OrderItem['status']) => void;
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
  onClose,
  onUpdateStatus,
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
        className="w-full max-w-lg rounded-2xl bg-[#141210] border border-[#2A2621] p-6 sm:p-7 shadow-2xl relative space-y-5 text-[#F5F2EB] animate-scale-in max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-[#24211D]">
          <div className="space-y-1 min-w-0">
            <span className="text-[10px] font-mono-data tracking-wider uppercase text-[#D4B475] font-semibold">
              Detail Pesanan Klien
            </span>
            <h3 className="font-display text-2xl font-medium text-[#F5F2EB] truncate">
              {order.nama_klien || '-'}
            </h3>
            <p className="text-[11px] text-[#787165] font-mono-data truncate">ID: {order.id}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-[#1E1B17] text-[#A89F91] hover:text-[#F5F2EB] hover:bg-[#2A2621] transition-colors cursor-pointer shrink-0"
            aria-label="Tutup Detail"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content */}
        <div className="space-y-3.5 text-xs">
          {/* Status Bar */}
          <div className="p-3.5 rounded-xl bg-[#181614] border border-[#26231E] flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[#C4BCB0]">
              <Clock className="w-4 h-4 text-[#D4B475]" />
              <span className="font-medium">Status Produksi</span>
            </div>
            <div className="relative">
              <select
                value={order.status || 'Pesanan Baru'}
                onChange={(e) => onUpdateStatus(order.id, e.target.value as OrderItem['status'])}
                className={`appearance-none h-8 pl-3 pr-8 rounded-lg text-xs font-medium border focus:outline-none cursor-pointer transition-colors ${
                  order.status === 'Pesanan Baru'
                    ? 'bg-amber-500/12 text-amber-300 border-amber-500/30'
                    : order.status === 'Menunggu DP'
                      ? 'bg-purple-500/12 text-purple-300 border-purple-500/30'
                      : order.status === 'Diproses'
                        ? 'bg-sky-500/12 text-sky-300 border-sky-500/30'
                        : 'bg-emerald-500/12 text-emerald-300 border-emerald-500/30'
                }`}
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
              <ChevronDown className="w-3.5 h-3.5 pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 opacity-75" />
            </div>
          </div>

          {/* Info Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3.5 rounded-xl bg-[#181614] border border-[#26231E] space-y-1">
              <span className="text-[11px] text-[#8C8375] flex items-center gap-1.5">
                <User className="w-3.5 h-3.5 text-[#D4B475]" /> Nomor WhatsApp
              </span>
              <p className="font-mono-data text-sm font-medium text-[#F5F2EB]">{order.no_wa || '-'}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#181614] border border-[#26231E] space-y-1">
              <span className="text-[11px] text-[#8C8375] flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#D4B475]" /> Tanggal Acara
              </span>
              <p className="text-sm font-medium text-[#F5F2EB]">
                {formatDateShortIndo(order.tanggal_acara)}
              </p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#181614] border border-[#26231E] space-y-1">
              <span className="text-[11px] text-[#8C8375] flex items-center gap-1.5">
                <Package className="w-3.5 h-3.5 text-[#D4B475]" /> Paket Pilihan
              </span>
              <p className="text-sm font-semibold text-[#D4B475]">{order.paket_pilihan || 'Sora'}</p>
            </div>

            <div className="p-3.5 rounded-xl bg-[#181614] border border-[#26231E] space-y-1">
              <span className="text-[11px] text-[#8C8375] flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#D4B475]" /> Tema Undangan
              </span>
              <p className="text-sm font-medium text-[#F5F2EB]">{order.tema_pilihan || '-'}</p>
            </div>
          </div>

          {/* Notes */}
          <div className="p-3.5 rounded-xl bg-[#181614] border border-[#26231E] space-y-1.5">
            <span className="text-[11px] text-[#8C8375] flex items-center gap-1.5">
              <FileText className="w-3.5 h-3.5 text-[#D4B475]" />
              {draft ? 'Data Undangan & Catatan Klien' : 'Catatan Klien'}
            </span>
            <p className="text-xs text-[#D6CFC3] leading-relaxed whitespace-pre-line bg-[#110F0D] p-3 rounded-lg border border-[#221F1B]">
              {summaryText || 'Tidak ada catatan khusus dari klien.'}
            </p>
          </div>

          <p className="text-[11px] text-[#787165] px-0.5">Diterima pada: {formattedDate}</p>
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse sm:flex-row sm:flex-wrap items-center justify-end gap-2 pt-4 border-t border-[#24211D]">
          <button
            type="button"
            onClick={onClose}
            className="w-full sm:w-auto h-9 px-4 rounded-xl border border-[#2F2B25] bg-[#1E1B17] text-xs font-medium text-[#C4BCB0] hover:text-[#F5F2EB] hover:bg-[#2A2621] transition-colors cursor-pointer"
          >
            Tutup
          </button>
          {draft && onUseForNewInvitation && (
            <button
              type="button"
              onClick={() => onUseForNewInvitation(order, draft)}
              className="w-full sm:w-auto h-9 inline-flex items-center justify-center gap-2 px-4 rounded-xl bg-[#D4B475] hover:bg-[#E0C38A] text-[#0D0C0B] text-xs font-semibold transition-colors cursor-pointer shadow-sm"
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
