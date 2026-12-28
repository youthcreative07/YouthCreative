import React, { useEffect, useState } from 'react';
import { Check, Loader2, MessageCircle, X } from 'lucide-react';
import { supabase, type OrderItem } from '../lib/supabase';
import { buildWhatsAppOrderUrl } from '../lib/storage';
import {
  getDefaultPackageName,
  resolveActivePackagesFromSiteContent,
  resolvePackageSlot,
} from '../lib/packages';
import { DEFAULT_SITE_CONTENT, STUDIO_NAME } from '../data/seed';
import type { SiteContent, SiteOrderFormContent } from '../types';

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTheme?: string;
  defaultPackage?: string;
  whatsappNumber: string;
  studioName?: string;
  orderForm?: SiteOrderFormContent;
  pricing?: SiteContent['pricing'];
}

export const OrderModal: React.FC<OrderModalProps> = ({
  isOpen,
  onClose,
  defaultTheme = 'Modern Minimalis',
  defaultPackage = 'Dalkom',
  whatsappNumber,
  studioName = STUDIO_NAME,
  orderForm,
  pricing,
}) => {
  const effectivePricing = pricing ?? DEFAULT_SITE_CONTENT.pricing;
  const activePackages = resolveActivePackagesFromSiteContent(effectivePricing);
  const fallbackPkgName = getDefaultPackageName(effectivePricing);

  const resolveInitialPackage = (raw?: string): string => {
    if (activePackages.length === 0) return '';
    const slot = resolvePackageSlot(raw, effectivePricing);
    const matched = activePackages.find((p) => p.slot === slot);
    return matched?.name ?? activePackages[0]?.name ?? fallbackPkgName;
  };

  const [namaKlien, setNamaKlien] = useState('');
  const [noWa, setNoWa] = useState('');
  const [paketPilihan, setPaketPilihan] = useState<string>(() =>
    resolveInitialPackage(defaultPackage)
  );
  const [temaPilihan, setTemaPilihan] = useState(defaultTheme || 'Modern Minimalis');
  const [tanggalAcara, setTanggalAcara] = useState('');
  const [catatan, setCatatan] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successOrder, setSuccessOrder] = useState<OrderItem | null>(null);

  useEffect(() => {
    if (isOpen) {
      setPaketPilihan(resolveInitialPackage(defaultPackage));
      setTemaPilihan(defaultTheme || 'Modern Minimalis');
      setErrorMsg('');
      setSuccessOrder(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, defaultPackage, defaultTheme, pricing]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!namaKlien.trim()) {
      setErrorMsg('Mohon masukkan nama lengkap Anda.');
      return;
    }
    if (!noWa.trim()) {
      setErrorMsg('Mohon masukkan nomor WhatsApp yang aktif.');
      return;
    }
    if (!tanggalAcara) {
      setErrorMsg('Mohon pilih perkiraan tanggal acara.');
      return;
    }

    setSubmitting(true);
    try {
      if (!supabase) {
        setErrorMsg('Koneksi Supabase belum terkonfigurasi. Pastikan VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY sudah diatur.');
        setSubmitting(false);
        return;
      }

      const { error } = await supabase
        .from('orders')
        .insert([
          {
            nama_klien: namaKlien.trim(),
            no_wa: noWa.trim(),
            paket_pilihan: paketPilihan,
            tema_pilihan: temaPilihan,
            tanggal_acara: tanggalAcara,
            catatan: catatan.trim(),
            status: 'Pesanan Baru',
          },
        ]);

      if (error) {
        setErrorMsg(error.message || 'Gagal menyimpan pesanan ke tabel orders Supabase.');
        return;
      }

      setSuccessOrder({
        id: `ord-${Date.now()}`,
        nama_klien: namaKlien.trim(),
        no_wa: noWa.trim(),
        paket_pilihan: paketPilihan,
        tema_pilihan: temaPilihan,
        tanggal_acara: tanggalAcara,
        catatan: catatan.trim(),
        status: 'Pesanan Baru',
        created_at: new Date().toISOString(),
      });
    } catch {
      setErrorMsg('Terjadi kesalahan saat mengirim pesanan ke Supabase. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  const waConfirmUrl = successOrder
    ? buildWhatsAppOrderUrl(
        successOrder.tema_pilihan,
        successOrder.paket_pilihan,
        whatsappNumber,
        studioName
      )
    : '#';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-[#FAF9F6] border border-[#E5DFD5] p-6 sm:p-8 shadow-2xl relative overflow-hidden animate-scale-in"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 p-2 rounded-full bg-[#EFECE5] text-[#3E3A34] hover:bg-[#E5DFD5] cursor-pointer"
          aria-label="Tutup"
        >
          <X className="w-4 h-4" />
        </button>

        {successOrder ? (
          <div className="text-center space-y-6 py-6">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center border border-emerald-300">
              <Check className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h3 className="font-display text-2xl sm:text-3xl font-medium text-[#181715]">
                {orderForm?.successTitle || 'Pesanan Berhasil Dikirim!'}
              </h3>
              <p className="text-xs text-[#665F55] leading-relaxed max-w-sm mx-auto">
                Terima kasih, <span className="font-medium text-[#181715]">{successOrder.nama_klien}</span>. Pesanan tema <span className="font-medium text-[#181715]">{successOrder.tema_pilihan}</span> ({successOrder.paket_pilihan}) telah tercatat di sistem kami.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <a
                href={waConfirmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                {orderForm?.waConfirmButtonLabel || 'Lanjut Konfirmasi via WhatsApp'}
              </a>
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-6 py-3 rounded-xl border border-[#D8D1C6] bg-white text-xs font-semibold hover:bg-[#EFECE5] cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="space-y-1">
              <h3 className="font-display text-2xl font-medium text-[#181715]">
                {orderForm?.title || 'Formulir Pemesanan Undangan'}
              </h3>
              <p className="text-xs text-[#665F55]">
                {orderForm?.subtitle || `Isi data di bawah untuk memesan undangan digital impian Anda di ${studioName}.`}
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#4A463F]">
                  {orderForm?.nameLabel || 'Nama Lengkap'}
                </label>
                <input
                  type="text"
                  required
                  value={namaKlien}
                  onChange={(e) => setNamaKlien(e.target.value)}
                  placeholder="cth: Rian Santoso"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C6] bg-white text-sm text-[#181715] focus:outline-none focus:border-[#7D6540]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#4A463F]">
                  {orderForm?.waLabel || 'Nomor WhatsApp'}
                </label>
                <input
                  type="tel"
                  required
                  value={noWa}
                  onChange={(e) => setNoWa(e.target.value)}
                  placeholder="cth: 081234567890"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C6] bg-white text-sm text-[#181715] focus:outline-none focus:border-[#7D6540]"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#4A463F]">
                  {orderForm?.themeLabel || 'Tema Pilihan'}
                </label>
                <input
                  type="text"
                  required
                  value={temaPilihan}
                  onChange={(e) => setTemaPilihan(e.target.value)}
                  placeholder="cth: Modern Minimalis"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C6] bg-white text-sm text-[#181715] focus:outline-none focus:border-[#7D6540]"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-xs font-medium text-[#4A463F]">
                  {orderForm?.packageLabel || 'Pilihan Paket'}
                </label>
                {activePackages.length > 0 ? (
                  <select
                    value={paketPilihan}
                    onChange={(e) => setPaketPilihan(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C6] bg-white text-sm text-[#181715] focus:outline-none focus:border-[#7D6540]"
                  >
                    {activePackages.map((pkg) => (
                      <option key={pkg.slot} value={pkg.name}>
                        {pkg.name}
                        {pkg.priceLabel ? ` (${pkg.priceLabel})` : ''}
                        {pkg.badge ? ` — ${pkg.badge}` : ''}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={paketPilihan}
                    onChange={(e) => setPaketPilihan(e.target.value)}
                    placeholder="cth: Custom"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C6] bg-white text-sm text-[#181715] focus:outline-none focus:border-[#7D6540]"
                  />
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#4A463F]">
                {orderForm?.dateLabel || 'Perkiraan Tanggal Acara'}
              </label>
              <input
                type="date"
                required
                value={tanggalAcara}
                onChange={(e) => setTanggalAcara(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C6] bg-white text-sm text-[#181715] font-mono-data focus:outline-none focus:border-[#7D6540]"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-[#4A463F]">
                {orderForm?.notesLabel || 'Catatan / Permintaan Khusus (Opsional)'}
              </label>
              <textarea
                rows={2}
                value={catatan}
                onChange={(e) => setCatatan(e.target.value)}
                placeholder="cth: Warna tema ingin disesuaikan dengan nuansa gold..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D8D1C6] bg-white text-sm text-[#181715] focus:outline-none focus:border-[#7D6540] resize-none"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 p-2.5 rounded-lg">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#181715] text-[#FAF9F6] text-sm font-medium hover:bg-[#2F2D29] disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              {orderForm?.submitButtonLabel || 'Pesan / Kirim Pesanan'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
