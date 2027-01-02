import React, { useEffect, useState } from 'react';
import {
  Calendar,
  Check,
  Clock,
  CreditCard,
  FileDown,
  FileText,
  Loader2,
  MessageCircle,
  Package,
  Palette,
  PlusCircle,
  Sparkles,
  User,
  UserPlus,
  X,
} from 'lucide-react';
import {
  parseOrderDraftFromCatatan,
  type OrderInvitationDraftData,
} from '../../lib/orderPayload';
import { extractOrderDisplayCode, extractSlugFromOrderCatatan } from '../../lib/orderCodes';
import { DEFAULT_PAYMENT_METHODS } from '../../data/seed';
import type { SitePaymentMethodItem } from '../../types';
import type { OrderItem, OrderPaymentMethod, OrderPaymentStatus } from '../../lib/supabase';
import { EditableOrderFieldSelect } from './EditableOrderFieldSelect';
import { useBodyScrollLock } from '../../lib/useBodyScrollLock';

interface OrderDetailModalProps {
  order: OrderItem | null;
  updating?: boolean;
  paymentMethods?: SitePaymentMethodItem[];
  onClose: () => void;
  onUpdateStatus: (id: string, status: OrderItem['status']) => void;
  onUpdatePaymentStatus?: (id: string, paymentStatus: OrderPaymentStatus) => void;
  onUpdatePaymentMethod?: (id: string, paymentMethod: OrderPaymentMethod) => void;
  onUpdatePaymentAmounts?: (id: string, amounts: { total_amount?: number; paid_amount?: number }) => void;
  getWhatsAppUrl: (order: OrderItem) => string;
  onDownloadReceipt?: (order: OrderItem) => void;
  onCustomInvitation?: (order: OrderItem) => void;
  onOpenStudioWithOrder?: (order: OrderItem) => void;
  onUseForNewInvitation?: (order: OrderItem, draft: OrderInvitationDraftData) => void;
  onOpenClientAccount?: (order: OrderItem, slug?: string) => void;
  hasMatchedInvitation?: boolean;
}

const DETAIL_ORDER_STATUS_OPTIONS = ['Pesanan Baru', 'Menunggu DP', 'Diproses', 'Selesai'];
const DETAIL_PAYMENT_STATUS_OPTIONS = ['Belum Bayar', 'DP', 'Lunas', 'Menunggu Verifikasi'];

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
  updating = false,
  paymentMethods,
  onClose,
  onUpdateStatus,
  onUpdatePaymentStatus,
  onUpdatePaymentMethod,
  onUpdatePaymentAmounts,
  getWhatsAppUrl,
  onDownloadReceipt,
  onCustomInvitation,
  onOpenStudioWithOrder,
  onUseForNewInvitation,
  onOpenClientAccount,
  hasMatchedInvitation = false,
}) => {
  const [totalAmountInput, setTotalAmountInput] = useState('');
  const [paidAmountInput, setPaidAmountInput] = useState('');

  useEffect(() => {
    if (!order) return;
    setTotalAmountInput(
      typeof order.total_amount === 'number' && order.total_amount > 0
        ? String(Math.round(order.total_amount))
        : ''
    );
    setPaidAmountInput(
      typeof order.paid_amount === 'number' && order.paid_amount > 0
        ? String(Math.round(order.paid_amount))
        : ''
    );
  }, [order?.id, order?.total_amount, order?.paid_amount]);

  useEffect(() => {
    if (!order) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [order, onClose]);

  useBodyScrollLock(Boolean(order));

  if (!order) return null;

  const { summaryText, draft } = parseOrderDraftFromCatatan(order.catatan);
  const displayOrderCode = extractOrderDisplayCode(order);
  const displaySlug = draft?.slug || extractSlugFromOrderCatatan(order.catatan);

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
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[10px] font-mono-data tracking-wider uppercase text-[#2352C4] font-semibold">
                Detail Pesanan Klien
              </span>
              {displayOrderCode && (
                <span className="px-2 py-0.5 rounded bg-[#EEF3FB] border border-[#DCE5F4] font-mono-data text-[11px] font-bold text-[#192D73]">
                  {displayOrderCode}
                </span>
              )}
            </div>
            <h3 className="font-display text-2xl font-medium text-[#0F1B3D] truncate">
              {order.nama_klien || '-'}
            </h3>
            <p className="text-[11px] text-[#52607D] font-mono-data truncate">
              {displaySlug ? `Slug: /${displaySlug} · ` : ''}ID: {order.id}
            </p>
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
              {updating && <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2352C4]" />}
            </div>
            <EditableOrderFieldSelect
              value={order.status || 'Pesanan Baru'}
              options={DETAIL_ORDER_STATUS_OPTIONS}
              onChange={(val) => onUpdateStatus(order.id, val as OrderItem['status'])}
              ariaLabel="Status Produksi"
              customPlaceholder="Misal: Revisi Klien"
              customOptionLabel="✎ Status Kustom..."
              selectClassName={`appearance-none h-8 pl-3 pr-8 rounded-lg text-xs font-medium border focus:outline-none cursor-pointer transition-colors ${
                order.status === 'Pesanan Baru'
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : order.status === 'Menunggu DP'
                    ? 'bg-purple-50 text-purple-800 border-purple-300'
                    : order.status === 'Diproses'
                      ? 'bg-sky-50 text-sky-800 border-sky-300'
                      : order.status === 'Selesai'
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                        : 'bg-[#EEF3FB] text-[#192D73] border-[#2352C4]/35'
              }`}
            />
          </div>

          {/* Payment Status, Method & Nominal Bar */}
          <div className="p-3.5 rounded-xl bg-white border border-[#DCE5F4] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div className="flex items-center gap-2 text-[#52607D]">
                <CreditCard className="w-4 h-4 text-[#2352C4]" />
                <span className="font-medium text-xs">Pembayaran</span>
              </div>
              <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                <EditableOrderFieldSelect
                  value={order.payment_status || 'Belum Bayar'}
                  options={DETAIL_PAYMENT_STATUS_OPTIONS}
                  onChange={(val) =>
                    onUpdatePaymentStatus?.(order.id, val as OrderPaymentStatus)
                  }
                  ariaLabel="Status Pembayaran"
                  customPlaceholder="Misal: DP 50%"
                  customOptionLabel="✎ Status Bayar Kustom..."
                  selectClassName="appearance-none h-8 pl-2.5 pr-7 rounded-lg text-xs font-semibold border border-[#DCE5F4] bg-[#EEF3FB] text-[#0F1B3D] cursor-pointer"
                />

                <EditableOrderFieldSelect
                  value={order.payment_method || 'BCA'}
                  options={[
                    ...(paymentMethods?.length ? paymentMethods : DEFAULT_PAYMENT_METHODS)
                      .filter((m) => m.active !== false && m.name.trim())
                      .map((m) => m.name.trim()),
                    'Lainnya',
                  ]}
                  onChange={(val) =>
                    onUpdatePaymentMethod?.(order.id, val as OrderPaymentMethod)
                  }
                  ariaLabel="Metode Pembayaran"
                  customPlaceholder="Misal: BRI / Cash"
                  customOptionLabel="✎ Metode Kustom..."
                  selectClassName="appearance-none h-8 pl-2.5 pr-7 rounded-lg text-xs font-mono-data border border-[#DCE5F4] bg-white text-[#0F1B3D] cursor-pointer"
                />
              </div>
            </div>

            {onUpdatePaymentAmounts && (
              <div className="pt-2.5 border-t border-[#DCE5F4] flex flex-wrap items-end gap-2">
                <label className="flex-1 min-w-[120px] space-y-1">
                  <span className="text-[10px] text-[#52607D] block">Tagihan Total (Rp)</span>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={totalAmountInput}
                    onChange={(e) => setTotalAmountInput(e.target.value)}
                    placeholder="0"
                    className="w-full h-8 px-2.5 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                  />
                </label>
                <label className="flex-1 min-w-[120px] space-y-1">
                  <span className="text-[10px] text-[#52607D] block">Sudah Dibayar (Rp)</span>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={paidAmountInput}
                    onChange={(e) => setPaidAmountInput(e.target.value)}
                    placeholder="0"
                    className="w-full h-8 px-2.5 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    const parsedTotal = Math.max(0, Math.round(Number(totalAmountInput || 0) || 0));
                    const parsedPaid = Math.max(0, Math.round(Number(paidAmountInput || 0) || 0));
                    onUpdatePaymentAmounts(order.id, {
                      total_amount: parsedTotal,
                      paid_amount: parsedPaid,
                    });
                  }}
                  disabled={updating}
                  className="h-8 px-3 rounded-lg bg-[#EEF3FB] hover:bg-[#DCE5F4] border border-[#2352C4]/30 text-[#192D73] text-xs font-semibold inline-flex items-center gap-1 cursor-pointer disabled:opacity-60"
                >
                  <Check className="w-3.5 h-3.5" />
                  <span>Simpan Nominal</span>
                </button>
              </div>
            )}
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
          {onCustomInvitation && (
            <button
              type="button"
              onClick={() => onCustomInvitation(order)}
              className="w-full sm:w-auto h-9 inline-flex items-center justify-center gap-2 px-4 rounded-xl yc-brand-btn hover:opacity-95 text-white text-xs font-semibold transition-colors cursor-pointer shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Custom / Buat Undangan Sesuai Tema
            </button>
          )}
          {onOpenStudioWithOrder && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenStudioWithOrder(order);
              }}
              className="w-full sm:w-auto h-9 inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-[#00c4cc]/50 bg-[#00c4cc]/15 hover:bg-[#00c4cc]/25 text-[#006e74] text-xs font-semibold transition-colors cursor-pointer shadow-xs"
            >
              <Palette className="w-3.5 h-3.5 text-[#008f97]" />
              Desain di Studio Desain
            </button>
          )}
          {hasMatchedInvitation && onOpenClientAccount && (
            <button
              type="button"
              onClick={() => onOpenClientAccount(order, displaySlug || undefined)}
              className="w-full sm:w-auto h-9 inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-[#2352C4]/35 bg-[#EEF3FB] hover:bg-[#DCE5F4] text-[#192D73] text-xs font-semibold transition-colors cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5 text-[#2352C4]" />
              Buat / Kelola Akun Klien
            </button>
          )}
          {(order.payment_status || '').toLowerCase() === 'lunas' && onDownloadReceipt && (
            <button
              type="button"
              onClick={() => onDownloadReceipt(order)}
              className="w-full sm:w-auto h-9 inline-flex items-center justify-center gap-2 px-4 rounded-xl border border-[#2352C4]/35 bg-[#EEF3FB] hover:bg-[#DCE5F4] text-[#192D73] text-xs font-semibold transition-colors cursor-pointer"
            >
              <FileDown className="w-3.5 h-3.5 text-[#2352C4]" />
              Unduh Kwitansi PDF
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
