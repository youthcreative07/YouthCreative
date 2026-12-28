import React, { useEffect } from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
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

  if (!order) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={() => !deleting && onClose()}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md rounded-2xl bg-[#141210] border border-rose-900/40 p-6 sm:p-7 shadow-2xl relative space-y-5 text-[#F5F2EB] animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-4">
          <div className="w-11 h-11 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-1 min-w-0 flex-1">
            <h3 className="font-display text-xl font-medium text-[#F5F2EB]">
              Hapus Pesanan Klien?
            </h3>
            <p className="text-xs text-[#A89F91] leading-relaxed">
              Pesanan atas nama <strong className="text-[#F5F2EB]">{order.nama_klien || '-'}</strong> (Tema: {order.tema_pilihan || '-'}) akan dihapus permanen dari tabel database Supabase. Tindakan ini tidak dapat dibatalkan.
            </p>
          </div>
        </div>

        <div className="p-3 rounded-xl bg-[#1A1815] border border-[#2C2722] text-[11px] text-[#8C8375] font-mono-data space-y-1">
          <div>ID: {order.id}</div>
          <div>WA: {order.no_wa || '-'}</div>
          <div>Status: {order.status || 'Pesanan Baru'}</div>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-[#24211D]">
          <button
            type="button"
            onClick={onClose}
            disabled={deleting}
            className="px-4 py-2.5 rounded-xl border border-[#2F2B25] bg-[#1E1B17] text-xs font-medium text-[#C4BCB0] hover:text-[#F5F2EB] hover:bg-[#2A2621] transition-colors cursor-pointer"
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
