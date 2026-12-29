import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  HelpCircle,
  Loader2,
  MessageCircle,
  Plus,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';
import { DEFAULT_SITE_CONTENT, IMAGE_PRESET_OPTIONS, STUDIO_NAME } from '../data/seed';
import { MUSIC_PRESETS } from '../lib/audio';
import {
  buildDirectOrderConfirmWhatsAppUrl,
  buildInquiryWhatsAppUrl,
  createBlankOrderInvitationDraft,
  serializeOrderDraftToCatatan,
  type OrderInvitationDraftData,
} from '../lib/orderPayload';
import {
  getDefaultPackageName,
  resolveActivePackagesFromSiteContent,
  resolvePackageSlot,
} from '../lib/packages';
import { slugify } from '../lib/storage';
import { isProductionBuild, isSupabaseConfigured, supabase, type OrderItem } from '../lib/supabase';
import { runAdaptiveEventMutation } from '../lib/supabaseSchema';
import type {
  BankAccount,
  LoveStoryItem,
  MusicPresetId,
  PackageTier,
  SiteContent,
  SiteOrderFormContent,
  ThemeTemplate,
} from '../types';

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  defaultTheme?: string;
  defaultPackage?: string;
  whatsappNumber: string;
  studioName?: string;
  orderForm?: SiteOrderFormContent;
  pricing?: SiteContent['pricing'];
  themes?: ThemeTemplate[];
}

type OrderMode = 'direct' | 'inquiry';

const QUICK_INQUIRY_PROMPTS = [
  'Estimasi waktu pengerjaan undangan berapa lama?',
  'Apa perbedaan paket Sora, Dalkom, dan Kintsugi?',
  'Apakah bisa custom warna tema dan musik latar?',
  'Bagaimana cara kerja QR Check-in & manajemen tamu?',
];

export const OrderModal: React.FC<OrderModalProps> = ({
  isOpen,
  onClose,
  defaultTheme = 'Sora Minimal',
  defaultPackage = 'Dalkom',
  whatsappNumber,
  studioName = STUDIO_NAME,
  orderForm,
  pricing,
  themes = [],
}) => {
  const effectivePricing = pricing ?? DEFAULT_SITE_CONTENT.pricing;
  const activePackages = resolveActivePackagesFromSiteContent(effectivePricing);
  const fallbackPkgName = getDefaultPackageName(effectivePricing);

  const resolveInitialPackage = (raw?: string): { name: string; tier: PackageTier } => {
    if (activePackages.length === 0) {
      return { name: fallbackPkgName, tier: 'Dalkom' };
    }
    const slot = resolvePackageSlot(raw, effectivePricing);
    const matched = activePackages.find((p) => p.slot === slot) ?? activePackages[0];
    const tier: PackageTier =
      matched.slot === 'sora' ? 'Sora' : matched.slot === 'kintsugi' ? 'Kintsugi' : 'Dalkom';
    return { name: matched.name, tier };
  };

  const resolveThemeId = (themeName?: string): string => {
    if (!themes.length) return 'sora-minimal';
    const found = themes.find(
      (t) => t.name.toLowerCase() === String(themeName ?? '').trim().toLowerCase()
    );
    return found?.id ?? themes[0].id;
  };

  const [mode, setMode] = useState<OrderMode | null>(null);
  useBodyScrollLock(isOpen);

  // Opsi 1: Pesan Langsung (Full Admin "Tambah Undangan Klien" Data)
  const [namaKlien, setNamaKlien] = useState('');
  const [noWa, setNoWa] = useState('');
  const [draft, setDraft] = useState<OrderInvitationDraftData>(() => {
    const initialPkg = resolveInitialPackage(defaultPackage);
    return createBlankOrderInvitationDraft({
      themeId: resolveThemeId(defaultTheme),
      temaPilihan: defaultTheme || 'Sora Minimal',
      packageTier: initialPkg.tier,
      paketPilihan: initialPkg.name,
    });
  });

  // Opsi 2: Tanya Perihal Undangan
  const [inquiryName, setInquiryName] = useState('');
  const [inquiryWa, setInquiryWa] = useState('');
  const [inquiryTheme, setInquiryTheme] = useState(defaultTheme || 'Sora Minimal');
  const [inquiryPackage, setInquiryPackage] = useState(() => resolveInitialPackage(defaultPackage).name);
  const [inquiryQuestion, setInquiryQuestion] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [successData, setSuccessData] = useState<{
    order: OrderItem;
    waConfirmUrl: string;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const initialPkg = resolveInitialPackage(defaultPackage);
    const matchedThemeId = resolveThemeId(defaultTheme);
    setMode(null);
    setErrorMsg('');
    setSuccessData(null);
    setDraft((prev) => ({
      ...prev,
      themeId: matchedThemeId,
      temaPilihan: defaultTheme || themes[0]?.name || 'Sora Minimal',
      packageTier: initialPkg.tier,
      paketPilihan: initialPkg.name,
    }));
    setInquiryTheme(defaultTheme || themes[0]?.name || 'Sora Minimal');
    setInquiryPackage(initialPkg.name);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, defaultPackage, defaultTheme, pricing]);

  const updateDraft = (patch: Partial<OrderInvitationDraftData>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const addLoveStory = () => {
    const next: LoveStoryItem = {
      id: `ls-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      year: String(new Date().getFullYear()),
      title: '',
      story: '',
    };
    updateDraft({ loveStory: [...draft.loveStory, next] });
  };

  const addBankAccount = () => {
    const next: BankAccount = {
      id: `bank-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      bankName: 'BCA',
      accountNumber: '',
      accountHolder: '',
    };
    updateDraft({ bankAccounts: [...draft.bankAccounts, next] });
  };

  const handleCopyAkadToResepsi = () => {
    updateDraft({
      resepsi: {
        ...draft.resepsi,
        date: draft.akad.date,
        venue: draft.akad.venue,
        address: draft.akad.address,
        mapsUrl: draft.akad.mapsUrl,
      },
    });
  };

  const inquiryWaUrl = useMemo(
    () =>
      buildInquiryWhatsAppUrl({
        whatsappNumber,
        studioName,
        nama: inquiryName,
        noWa: inquiryWa,
        temaPilihan: inquiryTheme,
        paketPilihan: inquiryPackage,
        pertanyaan: inquiryQuestion,
      }),
    [whatsappNumber, studioName, inquiryName, inquiryWa, inquiryTheme, inquiryPackage, inquiryQuestion]
  );

  if (!isOpen) return null;

  const handleSubmitDirectOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!namaKlien.trim()) {
      setErrorMsg('Mohon masukkan nama pemesan.');
      return;
    }
    if (!noWa.trim()) {
      setErrorMsg('Mohon masukkan nomor WhatsApp aktif Anda.');
      return;
    }
    if (!draft.groom.nickname.trim() || !draft.bride.nickname.trim()) {
      setErrorMsg('Mohon isi nama panggilan Mempelai Pria dan Mempelai Wanita.');
      return;
    }
    if (!draft.akad.date) {
      setErrorMsg('Mohon pilih tanggal acara Akad / Pemberkatan.');
      return;
    }

    const serializedCatatan = serializeOrderDraftToCatatan(
      namaKlien.trim(),
      noWa.trim(),
      draft
    );

    const orderPayload: OrderItem = {
      id: `ord-${Date.now()}`,
      nama_klien: namaKlien.trim(),
      no_wa: noWa.trim(),
      paket_pilihan: draft.paketPilihan,
      tema_pilihan: draft.temaPilihan,
      tanggal_acara: draft.akad.date,
      catatan: serializedCatatan,
      status: 'Pesanan Baru',
      created_at: new Date().toISOString(),
    };

    setSubmitting(true);
    try {
      let savedViaApi = false;
      let apiErrorMsg = '';
      try {
        const apiRes = await fetch('/api/orders', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(orderPayload),
        });
        const apiData = await apiRes.json().catch(() => null);
        if (apiRes.ok && apiData?.ok) {
          savedViaApi = true;
        } else if (apiData?.error) {
          apiErrorMsg = String(apiData.error);
        }
      } catch {
        // Fallback to client SDK
      }

      if (!savedViaApi && supabase) {
        const sb = supabase;
        const { error } = await runAdaptiveEventMutation<unknown>({
          initialPayload: {
            nama_klien: orderPayload.nama_klien,
            no_wa: orderPayload.no_wa,
            paket_pilihan: orderPayload.paket_pilihan,
            tema_pilihan: orderPayload.tema_pilihan,
            tanggal_acara: orderPayload.tanggal_acara,
            catatan: orderPayload.catatan,
            status: 'Pesanan Baru',
          },
          notNullDefaults: {
            nama_klien: orderPayload.nama_klien,
            no_wa: orderPayload.no_wa,
            paket_pilihan: orderPayload.paket_pilihan,
            status: 'Pesanan Baru',
          },
          requiredColumns: new Set(['nama_klien', 'no_wa']),
          executor: (payload) => sb.from('orders').insert([payload]),
        });

        if (error) {
          setErrorMsg(apiErrorMsg || error.message || 'Gagal menyimpan pesanan ke database Supabase.');
          return;
        }
        savedViaApi = true;
      }

      if (!savedViaApi && (isSupabaseConfigured || isProductionBuild || apiErrorMsg)) {
        setErrorMsg(
          apiErrorMsg ||
            'Koneksi Supabase belum aktif atau pesanan gagal disimpan ke database. Silakan coba lagi.'
        );
        return;
      }

      if (savedViaApi) {
        const matchedSlot = resolvePackageSlot(draft.paketPilihan, effectivePricing);
        const matchedPkg = activePackages.find((p) => p.slot === matchedSlot);
        const coupleNamesLabel =
          draft.groom.nickname.trim() && draft.bride.nickname.trim()
            ? `${draft.groom.nickname.trim()} & ${draft.bride.nickname.trim()} (${namaKlien.trim()})`
            : namaKlien.trim();
        const notifyPayload = {
          couple_names: coupleNamesLabel,
          package_name: draft.paketPilihan,
          theme_name: draft.temaPilihan,
          whatsapp: noWa.trim(),
          amount:
            matchedPkg?.finalPrice && matchedPkg.finalPrice > 0
              ? matchedPkg.finalPrice
              : matchedPkg?.priceLabel || '',
          slug: orderPayload.id,
        };
        void (async () => {
          try {
            await fetch('/api/notify-order', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(notifyPayload),
            });
          } catch {
            // Non-blocking: notification failure must never cancel checkout
          }
        })();
      }

      const waConfirmUrl = buildDirectOrderConfirmWhatsAppUrl({
        whatsappNumber,
        studioName,
        namaPemesan: namaKlien.trim(),
        noWa: noWa.trim(),
        draft,
      });

      setSuccessData({
        order: orderPayload,
        waConfirmUrl,
      });
    } catch {
      setErrorMsg('Terjadi kesalahan saat mengirim pesanan. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#0F1B3D]/45 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 animate-fade-in"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`w-full ${
          mode === 'direct' && !successData
            ? 'max-w-3xl'
            : mode === null && !successData
              ? 'max-w-sm'
              : 'max-w-lg'
        } max-h-[92dvh] rounded-2xl bg-white/95 backdrop-blur-md border border-[#DCE5F4] shadow-[0_24px_64px_-12px_rgba(15,27,61,0.28)] relative flex flex-col overflow-hidden animate-scale-in transition-all`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-[#EEF3FB] text-[#52607D] hover:bg-[#DCE5F4] hover:text-[#0F1B3D] transition-colors duration-200 cursor-pointer"
          aria-label="Tutup"
        >
          <X className="w-4 h-4" />
        </button>

        {successData ? (
          <div className="p-6 sm:p-10 text-center space-y-6 overflow-y-auto modal-scroll">
            <div className="w-14 h-14 mx-auto rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center border border-emerald-300">
              <Check className="w-7 h-7" />
            </div>
            <div className="space-y-2">
              <h3 className="font-display text-2xl sm:text-3xl font-medium tracking-tight text-[#0F1B3D]">
                {orderForm?.successTitle || 'Pesanan & Data Undangan Terkirim!'}
              </h3>
              <p className="text-xs text-[#52607D] leading-relaxed max-w-md mx-auto">
                Terima kasih, <span className="font-medium text-[#0F1B3D]">{successData.order.nama_klien}</span>. Data undangan untuk{' '}
                <span className="font-medium text-[#0F1B3D]">
                  {draft.groom.nickname} &amp; {draft.bride.nickname}
                </span>{' '}
                (tema <span className="font-medium text-[#0F1B3D]">{successData.order.tema_pilihan}</span> ·{' '}
                {successData.order.paket_pilihan}) sudah tercatat lengkap untuk tim admin.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
              <a
                href={successData.waConfirmUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 transition-colors shadow-sm"
              >
                <MessageCircle className="w-4 h-4" />
                {orderForm?.waConfirmButtonLabel || 'Kirim Data & Konfirmasi via WhatsApp'}
              </a>
              <button
                type="button"
                onClick={onClose}
                className="w-full sm:w-auto px-6 py-3 rounded-xl border border-[#DCE5F4] bg-white text-xs font-semibold text-[#0F1B3D] hover:bg-[#EEF3FB] hover:border-[#2352C4]/40 transition-colors duration-200 cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        ) : mode === null ? (
          <div className="p-6 sm:p-8 flex flex-col gap-3 pt-12 sm:pt-12">
            <button
              type="button"
              onClick={() => {
                setMode('direct');
                setErrorMsg('');
              }}
              className="yc-brand-btn w-full py-4 px-5 rounded-xl cursor-pointer flex items-center justify-center gap-2.5 text-sm font-semibold"
            >
              <ShoppingBag className="w-4 h-4 text-white/90 shrink-0" />
              <span>{orderForm?.directOptionLabel || 'Pesan Langsung'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMode('inquiry');
                setErrorMsg('');
              }}
              className="w-full py-4 px-5 rounded-xl bg-white text-[#0F1B3D] border border-[#DCE5F4] hover:bg-[#EEF3FB] hover:border-[#2352C4]/40 hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex items-center justify-center gap-2.5 text-sm font-semibold shadow-[0_4px_20px_-2px_rgba(25,45,115,0.06)]"
            >
              <HelpCircle className="w-4 h-4 text-[#2352C4] shrink-0" />
              <span>{orderForm?.inquiryOptionLabel || 'Tanya Undangan'}</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col min-h-0 flex-1">
            {/* Header with Back button */}
            <div className="px-6 sm:px-8 pt-5 pb-4 border-b border-[#DCE5F4] bg-white/85 backdrop-blur-md space-y-2 shrink-0">
              <button
                type="button"
                onClick={() => {
                  setMode(null);
                  setErrorMsg('');
                }}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#52607D] hover:text-[#192D73] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                {orderForm?.backLabel || 'Kembali'}
              </button>
              <h3 className="font-display text-2xl font-medium tracking-tight text-[#0F1B3D] pr-10">
                {mode === 'direct'
                  ? orderForm?.directOptionLabel || 'Pesan Langsung'
                  : orderForm?.inquiryTitle || orderForm?.inquiryOptionLabel || 'Tanya Undangan'}
              </h3>
            </div>

            {/* Option 1: Direct Order with Full Admin "Tambah Undangan Klien" Fields */}
            {mode === 'direct' ? (
              <form
                onSubmit={handleSubmitDirectOrder}
                className="flex-1 overflow-y-auto modal-scroll px-5 sm:px-8 py-5 space-y-6"
              >
                {/* Kontak Pemesan */}
                <div className="space-y-3">
                  <h4 className="text-xs font-semibold uppercase tracking-[0.12em] text-[#2352C4]">
                    Kontak Pemesan &amp; Pilihan Paket
                  </h4>
                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-[#52607D]">
                        {orderForm?.nameLabel || 'Nama Lengkap Pemesan'} *
                      </label>
                      <input
                        type="text"
                        required
                        value={namaKlien}
                        onChange={(e) => setNamaKlien(e.target.value)}
                        placeholder="cth: Dimas Pratama"
                        className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-[#52607D]">
                        {orderForm?.waLabel || 'Nomor WhatsApp Aktif'} *
                      </label>
                      <input
                        type="tel"
                        required
                        value={noWa}
                        onChange={(e) => setNoWa(e.target.value)}
                        placeholder="cth: 081234567890"
                        className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                      />
                    </div>
                  </div>

                  {/* Slug URL, Tema, Paket */}
                  <div className="grid sm:grid-cols-3 gap-3.5">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-[#52607D]">
                        Slug URL Undangan
                      </label>
                      <input
                        type="text"
                        value={draft.slug}
                        onChange={(e) => updateDraft({ slug: slugify(e.target.value) })}
                        placeholder="cth: rian-sinta"
                        className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm font-mono-data text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-[#52607D]">
                        {orderForm?.themeLabel || 'Pilihan Tema'}
                      </label>
                      {themes.length > 0 ? (
                        <select
                          value={draft.temaPilihan}
                          onChange={(e) => {
                            const selected = themes.find((t) => t.name === e.target.value);
                            updateDraft({
                              temaPilihan: e.target.value,
                              themeId: selected?.id ?? draft.themeId,
                            });
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                        >
                          {themes.map((t) => (
                            <option key={t.id} value={t.name}>
                              {t.name} ({t.category})
                            </option>
                          ))}
                          {!themes.some((t) => t.name === draft.temaPilihan) && (
                            <option value={draft.temaPilihan}>{draft.temaPilihan}</option>
                          )}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={draft.temaPilihan}
                          onChange={(e) => updateDraft({ temaPilihan: e.target.value })}
                          placeholder="cth: Sora Minimal"
                          className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                        />
                      )}
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-[#52607D]">
                        {orderForm?.packageLabel || 'Paket'}
                      </label>
                      {activePackages.length > 0 ? (
                        <select
                          value={draft.paketPilihan}
                          onChange={(e) => {
                            const nextName = e.target.value;
                            const slot = resolvePackageSlot(nextName, effectivePricing);
                            const tier: PackageTier =
                              slot === 'sora'
                                ? 'Sora'
                                : slot === 'kintsugi'
                                  ? 'Kintsugi'
                                  : 'Dalkom';
                            updateDraft({ paketPilihan: nextName, packageTier: tier });
                          }}
                          className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                        >
                          {activePackages.map((pkg) => (
                            <option key={pkg.slot} value={pkg.name}>
                              {pkg.name}
                              {pkg.priceLabel ? ` (${pkg.priceLabel}${pkg.hasPromo ? ` · -${pkg.discountPercent}%` : ''})` : ''}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type="text"
                          value={draft.paketPilihan}
                          onChange={(e) => updateDraft({ paketPilihan: e.target.value })}
                          className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D]"
                        />
                      )}
                    </div>
                  </div>
                </div>

                {/* Mempelai Pria & Wanita */}
                <div className="grid md:grid-cols-2 gap-5 pt-5 border-t border-[#DCE5F4]">
                  <div className="space-y-2.5">
                    <h4 className="text-sm font-semibold text-[#0F1B3D]">Mempelai Pria</h4>
                    <input
                      type="text"
                      required
                      value={draft.groom.nickname}
                      onChange={(e) =>
                        updateDraft({ groom: { ...draft.groom, nickname: e.target.value } })
                      }
                      placeholder="Nama panggilan (cth: Dimas) *"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                    />
                    <input
                      type="text"
                      value={draft.groom.fullName}
                      onChange={(e) =>
                        updateDraft({ groom: { ...draft.groom, fullName: e.target.value } })
                      }
                      placeholder="Nama lengkap & gelar"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                    />
                    <input
                      type="text"
                      value={draft.groom.parentsLabel}
                      onChange={(e) =>
                        updateDraft({ groom: { ...draft.groom, parentsLabel: e.target.value } })
                      }
                      placeholder="Putra dari Bapak ... & Ibu ..."
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                    />
                    <input
                      type="text"
                      value={draft.groom.instagram}
                      onChange={(e) =>
                        updateDraft({ groom: { ...draft.groom, instagram: e.target.value } })
                      }
                      placeholder="@instagram"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                    />
                  </div>

                  <div className="space-y-2.5">
                    <h4 className="text-sm font-semibold text-[#0F1B3D]">Mempelai Wanita</h4>
                    <input
                      type="text"
                      required
                      value={draft.bride.nickname}
                      onChange={(e) =>
                        updateDraft({ bride: { ...draft.bride, nickname: e.target.value } })
                      }
                      placeholder="Nama panggilan (cth: Nadia) *"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                    />
                    <input
                      type="text"
                      value={draft.bride.fullName}
                      onChange={(e) =>
                        updateDraft({ bride: { ...draft.bride, fullName: e.target.value } })
                      }
                      placeholder="Nama lengkap & gelar"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                    />
                    <input
                      type="text"
                      value={draft.bride.parentsLabel}
                      onChange={(e) =>
                        updateDraft({ bride: { ...draft.bride, parentsLabel: e.target.value } })
                      }
                      placeholder="Putri dari Bapak ... & Ibu ..."
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                    />
                    <input
                      type="text"
                      value={draft.bride.instagram}
                      onChange={(e) =>
                        updateDraft({ bride: { ...draft.bride, instagram: e.target.value } })
                      }
                      placeholder="@instagram"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                    />
                  </div>
                </div>

                {/* Detail Akad & Resepsi */}
                <div className="grid md:grid-cols-2 gap-5 pt-5 border-t border-[#DCE5F4]">
                  {(['akad', 'resepsi'] as const).map((key) => {
                    const ev = draft[key];
                    return (
                      <div key={key} className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <h4 className="text-sm font-semibold text-[#0F1B3D]">
                            {key === 'akad' ? 'Detail Akad / Pemberkatan' : 'Detail Resepsi'}
                          </h4>
                          {key === 'resepsi' && (
                            <button
                              type="button"
                              onClick={handleCopyAkadToResepsi}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2352C4] hover:underline cursor-pointer"
                            >
                              <Copy className="w-3 h-3" />
                              Samakan Lokasi Akad
                            </button>
                          )}
                        </div>
                        <input
                          type="text"
                          value={ev.label}
                          onChange={(e) =>
                            updateDraft({ [key]: { ...ev, label: e.target.value } })
                          }
                          placeholder="Judul sesi acara"
                          className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                        />
                        <div className="grid grid-cols-3 gap-2">
                          <input
                            type="date"
                            required={key === 'akad'}
                            value={ev.date}
                            onChange={(e) =>
                              updateDraft({ [key]: { ...ev, date: e.target.value } })
                            }
                            className="w-full px-2.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data"
                          />
                          <input
                            type="time"
                            value={ev.startTime}
                            onChange={(e) =>
                              updateDraft({ [key]: { ...ev, startTime: e.target.value } })
                            }
                            className="w-full px-2.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data"
                          />
                          <input
                            type="text"
                            value={ev.endTime}
                            onChange={(e) =>
                              updateDraft({ [key]: { ...ev, endTime: e.target.value } })
                            }
                            placeholder="Selesai"
                            className="w-full px-2.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data"
                          />
                        </div>
                        <input
                          type="text"
                          value={ev.venue}
                          onChange={(e) =>
                            updateDraft({ [key]: { ...ev, venue: e.target.value } })
                          }
                          placeholder="Nama gedung / venue"
                          className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                        />
                        <textarea
                          rows={2}
                          value={ev.address}
                          onChange={(e) =>
                            updateDraft({ [key]: { ...ev, address: e.target.value } })
                          }
                          placeholder="Alamat lengkap"
                          className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm resize-none"
                        />
                        <input
                          type="url"
                          value={ev.mapsUrl}
                          onChange={(e) =>
                            updateDraft({ [key]: { ...ev, mapsUrl: e.target.value } })
                          }
                          placeholder="Link Google Maps (https://maps.google.com/...)"
                          className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data"
                        />
                      </div>
                    );
                  })}
                </div>

                {/* Kutipan, Foto & Musik */}
                <div className="space-y-3.5 pt-5 border-t border-[#DCE5F4]">
                  <h4 className="text-sm font-semibold text-[#0F1B3D]">
                    Kutipan, Media &amp; Musik Latar
                  </h4>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <textarea
                      rows={2}
                      value={draft.quote.text}
                      onChange={(e) =>
                        updateDraft({ quote: { ...draft.quote, text: e.target.value } })
                      }
                      placeholder="Kutipan atau ayat"
                      className="sm:col-span-2 w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm resize-none"
                    />
                    <input
                      type="text"
                      value={draft.quote.source}
                      onChange={(e) =>
                        updateDraft({ quote: { ...draft.quote, source: e.target.value } })
                      }
                      placeholder="Sumber (cth: QS. Ar-Rum: 21)"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#52607D]">
                        Foto Sampul / Hero URL (Opsional)
                      </label>
                      <input
                        type="text"
                        value={draft.heroPhoto}
                        onChange={(e) => updateDraft({ heroPhoto: e.target.value })}
                        placeholder="Link foto sampul atau pilih preset di bawah"
                        className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data"
                      />
                      <select
                        value=""
                        onChange={(e) => {
                          if (e.target.value) updateDraft({ heroPhoto: e.target.value });
                        }}
                        className="w-full px-3 py-1.5 rounded-lg border border-[#DCE5F4] text-xs text-[#52607D] bg-white"
                      >
                        <option value="">Atau pilih preset foto studio...</option>
                        {IMAGE_PRESET_OPTIONS.map((opt) => (
                          <option key={opt.url} value={opt.url}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="block text-xs font-medium text-[#52607D]">
                        Link Live Streaming (Opsional)
                      </label>
                      <input
                        type="url"
                        value={draft.liveStreamUrl}
                        onChange={(e) => updateDraft({ liveStreamUrl: e.target.value })}
                        placeholder="https://youtube.com/..."
                        className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#52607D]">
                      Link Foto Galeri (satu URL per baris, Opsional)
                    </label>
                    <textarea
                      rows={2}
                      value={draft.galleryPhotos.join('\n')}
                      onChange={(e) =>
                        updateDraft({ galleryPhotos: e.target.value.split('\n') })
                      }
                      placeholder="Kosongkan jika foto akan dikirim via WhatsApp / diunggah nanti di Dashboard Klien"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data"
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-[#52607D]">
                        Preset Musik Latar
                      </label>
                      <select
                        value={draft.music.preset}
                        onChange={(e) => {
                          const preset = e.target.value as MusicPresetId;
                          const meta = MUSIC_PRESETS.find((m) => m.id === preset);
                          updateDraft({
                            music: {
                              ...draft.music,
                              preset,
                              title: meta?.title ?? draft.music.title,
                            },
                          });
                        }}
                        className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                      >
                        {MUSIC_PRESETS.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.title} — {m.mood}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block text-xs font-medium text-[#52607D]">
                        URL Audio MP3 Kustom (Opsional)
                      </label>
                      <input
                        type="url"
                        value={draft.music.customUrl}
                        onChange={(e) =>
                          updateDraft({
                            music: { ...draft.music, customUrl: e.target.value },
                          })
                        }
                        placeholder="Kosongkan untuk memakai musik bawaan"
                        className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data"
                      />
                    </div>
                  </div>
                </div>

                {/* Love Story */}
                <div className="space-y-3 pt-5 border-t border-[#DCE5F4]">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-[#0F1B3D]">Love Story (Opsional)</h4>
                    <button
                      type="button"
                      onClick={addLoveStory}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#2352C4] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Cerita
                    </button>
                  </div>
                  {draft.loveStory.length === 0 ? (
                    <p className="text-xs text-[#52607D]">
                      Klik &ldquo;Tambah Cerita&rdquo; jika ingin menampilkan linimasa kisah cinta di undangan.
                    </p>
                  ) : (
                    draft.loveStory.map((story, idx) => (
                      <div
                        key={story.id}
                        className="grid sm:grid-cols-[90px_1fr_auto] gap-2.5 items-start"
                      >
                        <input
                          type="text"
                          value={story.year}
                          onChange={(e) => {
                            const next = [...draft.loveStory];
                            next[idx] = { ...story, year: e.target.value };
                            updateDraft({ loveStory: next });
                          }}
                          placeholder="Tahun"
                          className="px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs font-mono-data"
                        />
                        <div className="space-y-2">
                          <input
                            type="text"
                            value={story.title}
                            onChange={(e) => {
                              const next = [...draft.loveStory];
                              next[idx] = { ...story, title: e.target.value };
                              updateDraft({ loveStory: next });
                            }}
                            placeholder="Judul momen"
                            className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                          />
                          <textarea
                            rows={2}
                            value={story.story}
                            onChange={(e) => {
                              const next = [...draft.loveStory];
                              next[idx] = { ...story, story: e.target.value };
                              updateDraft({ loveStory: next });
                            }}
                            placeholder="Kisah singkat"
                            className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-xs resize-none"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft({
                              loveStory: draft.loveStory.filter((s) => s.id !== story.id),
                            })
                          }
                          className="p-2 rounded-lg border border-[#DCE5F4] bg-white text-rose-700 hover:bg-rose-50 cursor-pointer"
                          aria-label="Hapus cerita"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))
                  )}
                </div>

                {/* Rekening Bank & Kado Fisik */}
                <div className="space-y-3.5 pt-5 border-t border-[#DCE5F4]">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-[#0F1B3D]">
                      Rekening Bank &amp; Kado Fisik (Opsional)
                    </h4>
                    <button
                      type="button"
                      onClick={addBankAccount}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[#2352C4] hover:underline cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Tambah Rekening
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {draft.bankAccounts.map((bank, idx) => (
                      <div
                        key={bank.id}
                        className="grid sm:grid-cols-[120px_1fr_1fr_auto] gap-2.5 items-center"
                      >
                        <input
                          type="text"
                          value={bank.bankName}
                          onChange={(e) => {
                            const next = [...draft.bankAccounts];
                            next[idx] = { ...bank, bankName: e.target.value };
                            updateDraft({ bankAccounts: next });
                          }}
                          placeholder="Bank"
                          className="px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                        />
                        <input
                          type="text"
                          value={bank.accountNumber}
                          onChange={(e) => {
                            const next = [...draft.bankAccounts];
                            next[idx] = { ...bank, accountNumber: e.target.value };
                            updateDraft({ bankAccounts: next });
                          }}
                          placeholder="Nomor Rekening"
                          className="px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm font-mono-data"
                        />
                        <input
                          type="text"
                          value={bank.accountHolder}
                          onChange={(e) => {
                            const next = [...draft.bankAccounts];
                            next[idx] = { ...bank, accountHolder: e.target.value };
                            updateDraft({ bankAccounts: next });
                          }}
                          placeholder="Atas Nama"
                          className="px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateDraft({
                              bankAccounts: draft.bankAccounts.filter((b) => b.id !== bank.id),
                            })
                          }
                          className="p-2 rounded-lg border border-[#DCE5F4] bg-white text-rose-700 hover:bg-rose-50 cursor-pointer"
                          aria-label="Hapus rekening"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>

                  <div className="grid sm:grid-cols-3 gap-3 pt-1">
                    <input
                      type="text"
                      value={draft.giftAddress.recipient}
                      onChange={(e) =>
                        updateDraft({
                          giftAddress: { ...draft.giftAddress, recipient: e.target.value },
                        })
                      }
                      placeholder="Nama penerima kado"
                      className="px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                    />
                    <input
                      type="text"
                      value={draft.giftAddress.phone}
                      onChange={(e) =>
                        updateDraft({
                          giftAddress: { ...draft.giftAddress, phone: e.target.value },
                        })
                      }
                      placeholder="No. telepon penerima"
                      className="px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                    />
                    <input
                      type="text"
                      value={draft.giftAddress.address}
                      onChange={(e) =>
                        updateDraft({
                          giftAddress: { ...draft.giftAddress, address: e.target.value },
                        })
                      }
                      placeholder="Alamat kirim kado fisik"
                      className="px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm"
                    />
                  </div>
                </div>

                {/* Catatan Tambahan */}
                <div className="space-y-1.5 pt-5 border-t border-[#DCE5F4]">
                  <label className="block text-xs font-medium text-[#52607D]">
                    {orderForm?.notesLabel || 'Catatan / Permintaan Khusus (Opsional)'}
                  </label>
                  <textarea
                    rows={2}
                    value={draft.notes}
                    onChange={(e) => updateDraft({ notes: e.target.value })}
                    placeholder="cth: Warna tema ingin disesuaikan dengan nuansa gold atau ada request font khusus..."
                    className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] focus:outline-none focus:border-[#2352C4] resize-none"
                  />
                </div>

                {errorMsg && (
                  <p className="text-xs text-rose-600 bg-rose-50 border border-rose-200 p-2.5 rounded-lg">
                    {errorMsg}
                  </p>
                )}

                <div className="pt-2 pb-1">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="yc-brand-btn w-full py-3 rounded-xl text-sm font-medium disabled:opacity-60 inline-flex items-center justify-center gap-2 cursor-pointer"
                  >
                    {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                    {orderForm?.submitButtonLabel || 'Kirim Pesanan & Data Undangan'}
                  </button>
                </div>
              </form>
            ) : (
              /* Option 2: Tanya Perihal Undangan */
              <div className="flex-1 overflow-y-auto modal-scroll px-5 sm:px-8 py-5 space-y-4">
                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#52607D]">
                      {orderForm?.inquiryNameLabel || 'Nama Anda'}
                    </label>
                    <input
                      type="text"
                      value={inquiryName}
                      onChange={(e) => setInquiryName(e.target.value)}
                      placeholder="cth: Nadia Putri"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#52607D]">
                      {orderForm?.inquiryWaLabel || 'No. WhatsApp (Opsional)'}
                    </label>
                    <input
                      type="tel"
                      value={inquiryWa}
                      onChange={(e) => setInquiryWa(e.target.value)}
                      placeholder="cth: 081234567890"
                      className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#52607D]">
                      {orderForm?.inquiryThemeLabel || 'Tema yang Diminati'}
                    </label>
                    {themes.length > 0 ? (
                      <select
                        value={inquiryTheme}
                        onChange={(e) => setInquiryTheme(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                      >
                        {themes.map((t) => (
                          <option key={t.id} value={t.name}>
                            {t.name}
                          </option>
                        ))}
                        {!themes.some((t) => t.name === inquiryTheme) && (
                          <option value={inquiryTheme}>{inquiryTheme}</option>
                        )}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={inquiryTheme}
                        onChange={(e) => setInquiryTheme(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D]"
                      />
                    )}
                  </div>

                  <div className="space-y-1">
                    <label className="block text-xs font-medium text-[#52607D]">
                      {orderForm?.inquiryPackageLabel || 'Paket yang Ditanyakan'}
                    </label>
                    {activePackages.length > 0 ? (
                      <select
                        value={inquiryPackage}
                        onChange={(e) => setInquiryPackage(e.target.value)}
                        className="w-full px-3 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] focus:outline-none focus:border-[#2352C4]"
                      >
                        {activePackages.map((pkg) => (
                          <option key={pkg.slot} value={pkg.name}>
                            {pkg.name}
                            {pkg.priceLabel ? ` (${pkg.priceLabel}${pkg.hasPromo ? ` · -${pkg.discountPercent}%` : ''})` : ''}
                          </option>
                        ))}
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={inquiryPackage}
                        onChange={(e) => setInquiryPackage(e.target.value)}
                        className="w-full px-3.5 py-2 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D]"
                      />
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="block text-xs font-medium text-[#52607D]">
                    {orderForm?.inquiryQuestionLabel || 'Pertanyaan Anda Perihal Undangan Ini'}
                  </label>
                  <textarea
                    rows={4}
                    value={inquiryQuestion}
                    onChange={(e) => setInquiryQuestion(e.target.value)}
                    placeholder={
                      orderForm?.inquiryPlaceholder ||
                      'Tulis pertanyaan Anda di sini (misal: estimasi pengerjaan, request lagu, sistem revisi, atau fitur paket)...'
                    }
                    className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] focus:outline-none focus:border-[#2352C4] resize-none"
                  />

                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {(orderForm?.inquiryQuickPrompts && orderForm.inquiryQuickPrompts.length > 0
                      ? orderForm.inquiryQuickPrompts
                      : QUICK_INQUIRY_PROMPTS
                    ).map((promptText) => (
                      <button
                        key={promptText}
                        type="button"
                        onClick={() =>
                          setInquiryQuestion((prev) =>
                            prev.trim() ? `${prev.trim()}\n• ${promptText}` : promptText
                          )
                        }
                        className="text-[11px] px-2.5 py-1 rounded-md border border-[#DCE5F4] bg-white text-[#52607D] hover:border-[#2352C4]/40 hover:text-[#0F1B3D] transition-colors cursor-pointer text-left"
                      >
                        + {promptText}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <a
                    href={inquiryWaUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full py-3 rounded-xl bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors inline-flex items-center justify-center gap-2 shadow-sm"
                  >
                    <MessageCircle className="w-4 h-4" />
                    {orderForm?.inquirySubmitLabel || 'Tanya Admin via WhatsApp'}
                  </a>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
