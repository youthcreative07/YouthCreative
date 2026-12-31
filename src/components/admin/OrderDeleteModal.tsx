import React, { useEffect } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import { useBodyScrollLock } from '../../lib/useBodyScrollLock';
import type { OrderItem } from '../../lib/supabase';

interface OrderDeleteModalProps {
  order: OrderItem | null;
  onClose: () => void;
  onConfirm: () => void;
  deleting?: boolean;
}

export const OrderDeleteModal: React.FC<OrderDeleteModalProps> = ({
  order,
  onClose,
  onConfirm,
  deleting = false,
}) => {
  useEffect(() => {
    if (!order) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deleting) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [order, deleting, onClose]);

  useBodyScrollLock(Boolean(order));

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={() => !deleting && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white border border-rose-200 p-6 sm:p-7 shadow-2xl relative space-y-5 text-[#0F1B3D] animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1 min-w-0 flex-1">
            <h3 className="font-display text-xl font-medium text-[#0F1B3D]">
              Hapus Pesanan Klien?
            </h3>
            <p className="text-xs text-[#52607D] leading-relaxed">
              Pesanan atas nama <strong className="text-[#0F1B3D]">{order.nama_klien || '-'}</strong> (Tema: {order.tema_pilihan || '-'}) akan dihapus permanen dari tabel database Supabase. Tindakan ini tidak dapat dibatalkan.
            </p>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#EEF3FB] border border-[#DCE5F4] text-[11px] text-[#52607D] font-mono-data space-y-1">
          <div>ID: {order.id}</div>
          <div>WA: {order.no_wa || '-'}</div>
          <div>Status: {order.status || 'Pesanan Baru'}</div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#DCE5F4]">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="px-4 py-2.5 rounded-xl border border-[#DCE5F4] bg-white text-xs font-medium text-[#52607D] hover:text-[#0F1B3D] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={deleting}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold disabled:opacity-60 transition-colors cursor-pointer shadow-sm"
          >
            <Trash2 className="w-4 h-4" />
            {deleting ? 'Menghapus...' : 'Ya, Hapus Permanen'}
          </button>
        </div>
      </div>
    </div>
  );
};
