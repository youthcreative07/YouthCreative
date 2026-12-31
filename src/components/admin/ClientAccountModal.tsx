import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  MessageCircle,
  RefreshCw,
  UserPlus,
  X,
} from 'lucide-react';
import { STUDIO_NAME } from '../../data/seed';
import { copyTextToClipboard, normalizePhoneForWhatsApp } from '../../lib/storage';
import { fetchClientAccountViaApi, provisionClientAccountViaApi } from '../../lib/supabaseEvents';
import { useBodyScrollLock } from '../../lib/useBodyScrollLock';

export interface ClientAccountModalTarget {
  eventId?: string;
  slug: string;
  coupleName: string;
  existingEmail?: string;
  phone?: string;
  hasLinkedUser?: boolean;
}

interface ClientAccountModalProps {
  open: boolean;
  target: ClientAccountModalTarget | null;
  studioName?: string;
  getAuthHeaders?: () => Promise<Record<string, string>>;
  onClose: () => void;
  onSuccess?: (result: {
    userId: string;
    email: string;
    eventId: string;
    slug: string;
    createdNewUser: boolean;
  }) => void;
}

function generateReadableClientPassword(length = 10): string {
  const charset = 'abcdefghjkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(bytes, (b) => charset[b % charset.length]).join('');
}

export const ClientAccountModal: React.FC<ClientAccountModalProps> = ({
  open,
  target,
  studioName = STUDIO_NAME,
  getAuthHeaders,
  onClose,
  onSuccess,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [savedVaultPassword, setSavedVaultPassword] = useState('');
  const [isLinkedOnServer, setIsLinkedOnServer] = useState(false);
  const [loadingAccount, setLoadingAccount] = useState(false);
  const [loadAccountError, setLoadAccountError] = useState('');
  const [showPassword, setShowPassword] = useState(true);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [copiedSavedPassword, setCopiedSavedPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [copiedCreds, setCopiedCreds] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);
  const [createdInfo, setCreatedInfo] = useState<{
    email: string;
    password: string;
    passwordChanged: boolean;
    vaultPersisted: boolean;
    slug: string;
    createdNewUser: boolean;
  } | null>(null);

  useBodyScrollLock(open && Boolean(target));

  useEffect(() => {
    if (!open || !target) return;
    const initialEmail =
      target.existingEmail &&
      target.existingEmail !== '-' &&
      target.existingEmail.includes('@')
        ? target.existingEmail.trim()
        : '';
    setEmail(initialEmail);
    setPassword('');
    setSavedVaultPassword('');
    setIsLinkedOnServer(Boolean(target.hasLinkedUser));
    setShowPassword(true);
    setIsChangingPassword(false);
    setCopiedSavedPassword(false);
    setErrorMsg('');
    setLoadAccountError('');
    setCreatedInfo(null);
    setCopiedCreds(false);

    if (!target.eventId && !target.slug && !initialEmail) {
      setLoadingAccount(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;
    setLoadingAccount(true);

    void (async () => {
      try {
        const headers = getAuthHeaders ? await getAuthHeaders() : undefined;
        const res = await fetchClientAccountViaApi({
          eventId: target.eventId,
          slug: target.slug,
          email: initialEmail || undefined,
          headers,
          signal: controller.signal,
        });
        if (cancelled) return;
        if (res.ok) {
          if (res.linked) {
            setIsLinkedOnServer(true);
          }
          if (res.email) {
            setEmail((prev) => prev || res.email || '');
          }
          if (res.hasSavedPassword && res.savedPassword) {
            setSavedVaultPassword(res.savedPassword);
            setPassword(res.savedPassword);
          }
        } else if (res.error !== 'aborted') {
          setLoadAccountError(res.error || 'Gagal memuat password tersimpan dari server.');
        }
      } finally {
        if (!cancelled) {
          setLoadingAccount(false);
        }
      }
    })();

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [open, target?.eventId, target?.slug, target?.existingEmail, reloadNonce]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, submitting, onClose]);

  if (!open || !target) return null;

  const portalUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/client-admin`
      : 'https://youthcreative.my.id/client-admin';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setErrorMsg('Masukkan alamat email klien yang valid.');
      return;
    }
    const shouldUpdatePassword = !isLinkedOnServer || isChangingPassword;
    const passwordToSend = shouldUpdatePassword ? password : '';
    if (shouldUpdatePassword && !passwordToSend) {
      setErrorMsg('Buat password manual (minimal 6 karakter) atau klik Buat Password Acak.');
      return;
    }
    if (passwordToSend && passwordToSend.length < 6) {
      setErrorMsg('Password klien minimal 6 karakter.');
      return;
    }

    setSubmitting(true);
    try {
      const headers = getAuthHeaders ? await getAuthHeaders() : undefined;
      const res = await provisionClientAccountViaApi({
        eventId: target.eventId,
        slug: target.slug,
        email: cleanEmail,
        password: passwordToSend,
        fullName: target.coupleName,
        headers,
      });

      if (!res.ok) {
        setErrorMsg(res.error || 'Gagal membuat akun portal klien.');
        return;
      }

      const finalSlug = res.slug || target.slug;
      const finalEmail = res.email || cleanEmail;
      const passwordChanged = Boolean(res.createdNewUser || res.updatedPassword);
      const finalPassword = res.savedPassword || passwordToSend || savedVaultPassword;
      if (finalPassword) {
        setSavedVaultPassword(finalPassword);
        setPassword(finalPassword);
      }
      setIsLinkedOnServer(true);
      setIsChangingPassword(false);
      setCreatedInfo({
        email: finalEmail,
        password: finalPassword,
        passwordChanged,
        vaultPersisted: Boolean(res.vaultPersisted),
        slug: finalSlug,
        createdNewUser: Boolean(res.createdNewUser),
      });

      if (onSuccess && res.userId && res.eventId) {
        onSuccess({
          userId: res.userId,
          email: finalEmail,
          eventId: res.eventId,
          slug: finalSlug,
          createdNewUser: Boolean(res.createdNewUser),
        });
      }
    } finally {
      setSubmitting(false);
    }
  };

  const buildShareText = () => {
    if (!createdInfo) return '';
    return [
      `Halo Kak ${target.coupleName},`,
      '',
      `Berikut info akun Portal Klien ${studioName} untuk mengelola daftar tamu, ucapan, & detail undangan Anda:`,
      `• Link Login: ${portalUrl}`,
      `• Email: ${createdInfo.email}`,
      createdInfo.password
        ? `• Password: ${createdInfo.password}`
        : '• Password: Tetap menggunakan password sebelumnya',
      '',
      'Silakan login menggunakan email dan password di atas. Mohon simpan info login ini dengan aman ya!',
    ].join('\n');
  };

  const waUrl = (() => {
    const text = buildShareText();
    if (!text) return '#';
    const waDigits = normalizePhoneForWhatsApp(target.phone || '');
    return waDigits
      ? `https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
  })();

  const handleCopyCredentials = async () => {
    const text = buildShareText();
    if (!text) return;
    const ok = await copyTextToClipboard(text);
    if (ok) {
      setCopiedCreds(true);
      window.setTimeout(() => setCopiedCreds(false), 2200);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="client-account-modal-title"
      onClick={() => {
        if (!submitting) onClose();
      }}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white border border-[#DCE5F4] p-6 shadow-2xl space-y-5 text-[#0F1B3D] animate-scale-in max-h-[90dvh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[#DCE5F4]">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <UserPlus className="w-4 h-4 text-[#2352C4]" />
              <span className="text-[11px] font-mono-data uppercase tracking-wider text-[#2352C4] font-semibold">
                Akun Portal Klien
              </span>
            </div>
            <h3
              id="client-account-modal-title"
              className="font-display text-xl font-medium text-[#0F1B3D] truncate"
            >
              {target.coupleName || target.slug}
            </h3>
            <p className="text-xs font-mono-data text-[#52607D] truncate">/{target.slug}</p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="p-1.5 rounded-lg border border-transparent hover:border-[#DCE5F4] hover:bg-[#EEF3FB] text-[#52607D] hover:text-[#0F1B3D] transition-colors cursor-pointer disabled:opacity-50"
            aria-label="Tutup modal akun klien"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {createdInfo ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-2.5">
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
              <div className="text-xs text-emerald-900 space-y-1">
                <p className="font-semibold">
                  {createdInfo.createdNewUser
                    ? 'Akun klien baru berhasil dibuat & ditautkan!'
                    : createdInfo.passwordChanged
                    ? 'Password diperbarui & akun klien ditautkan!'
                    : 'Akun klien tersimpan (password tidak diubah)!'}
                </p>
                <p className="text-emerald-800">
                  Klien sudah bisa langsung login di Portal Klien menggunakan data di bawah ini.
                </p>
                {createdInfo.password && !createdInfo.vaultPersisted && (
                  <p className="text-amber-800 pt-1">
                    Catatan: password berhasil aktif di akun klien, namun salinan terenkripsinya belum tersimpan di server.
                  </p>
                )}
              </div>
            </div>

            <div className="p-4 rounded-xl bg-[#F8FAFC] border border-[#DCE5F4] space-y-2.5 text-xs">
              <div>
                <span className="text-[10px] uppercase tracking-wider text-[#52607D] block">
                  Link Login Portal Klien
                </span>
                <p className="font-mono-data text-[#192D73] break-all mt-0.5">{portalUrl}</p>
              </div>
              <div className="pt-2 border-t border-[#DCE5F4]">
                <span className="text-[10px] uppercase tracking-wider text-[#52607D] block">
                  Email
                </span>
                <p className="font-mono-data font-medium text-[#0F1B3D] mt-0.5">
                  {createdInfo.email}
                </p>
              </div>
              <div className="pt-2 border-t border-[#DCE5F4]">
                <span className="text-[10px] uppercase tracking-wider text-[#52607D] block">
                  Password
                </span>
                {createdInfo.password ? (
                  <p className="font-mono-data font-semibold text-[#0F1B3D] mt-0.5 select-all">
                    {createdInfo.password}
                  </p>
                ) : (
                  <p className="text-[#52607D] italic mt-0.5">
                    Tetap menggunakan password sebelumnya (tidak berubah)
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => void handleCopyCredentials()}
                className="h-10 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] text-xs font-medium text-[#0F1B3D] cursor-pointer"
              >
                {copiedCreds ? (
                  <Check className="w-3.5 h-3.5 text-emerald-700" />
                ) : (
                  <Copy className="w-3.5 h-3.5 text-[#2352C4]" />
                )}
                <span>{copiedCreds ? 'Tersalin!' : 'Salin Info Akun'}</span>
              </button>

              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="h-10 inline-flex items-center justify-center gap-1.5 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold"
              >
                <MessageCircle className="w-3.5 h-3.5" />
                <span>Kirim ke WA</span>
              </a>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="w-full h-10 rounded-xl yc-brand-btn text-white text-xs font-semibold cursor-pointer"
            >
              Selesai
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800">
                {errorMsg}
              </div>
            )}

            {loadAccountError && !errorMsg && (
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start justify-between gap-2">
                <span>{loadAccountError}</span>
                <button
                  type="button"
                  onClick={() => setReloadNonce((n) => n + 1)}
                  className="shrink-0 font-semibold text-[#192D73] hover:underline cursor-pointer"
                >
                  Muat Ulang
                </button>
              </div>
            )}

            <div className="p-3 rounded-xl bg-[#EEF3FB] border border-[#DCE5F4] text-[11px] text-[#192D73] leading-relaxed">
              {loadingAccount
                ? 'Memuat data akun dan password tersimpan...'
                : loadAccountError
                ? 'Gagal membaca password tersimpan dari server. Klik Muat Ulang di atas atau pastikan sesi login admin masih aktif.'
                : isLinkedOnServer
                ? isChangingPassword
                  ? 'Mode ganti password aktif. Password lama baru akan berubah setelah kamu menekan tombol Simpan Password Baru.'
                  : 'Akun klien sudah terhubung. Password dikunci agar tidak berubah tidak sengaja—klik Ganti Password hanya jika ingin menggantinya.'
                : 'Ketik password secara manual (min. 6 karakter) atau klik Buat Password Acak. Password akan tersimpan dan selalu tampil setiap kali jendela ini dibuka.'}
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="modal-client-email"
                  className="block text-xs font-medium text-[#0F1B3D]"
                >
                  Email Login Klien
                </label>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => {
                    const safeSlug = target.slug
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '.')
                      .replace(/^\.+|\.+$/g, '')
                      .slice(0, 36);
                    setEmail(`${safeSlug || 'klien'}@youthcreative.my.id`);
                  }}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2352C4] hover:text-[#192D73] cursor-pointer"
                >
                  <Mail className="w-3 h-3" />
                  <span>Pakai Email Otomatis</span>
                </button>
              </div>
              <div className="relative">
                <Mail className="w-3.5 h-3.5 text-[#52607D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="modal-client-email"
                  type="email"
                  autoComplete="off"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="mempelai@email.com"
                  disabled={submitting}
                  className="w-full h-10 pl-9 pr-3.5 rounded-xl border border-[#DCE5F4] bg-white text-xs text-[#0F1B3D] placeholder-[#52607D]/55 focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15"
                />
              </div>
            </div>

            {isLinkedOnServer && !isChangingPassword ? (
              <div className="space-y-2.5 p-3.5 rounded-xl bg-[#F8FAFC] border border-[#DCE5F4]">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F1B3D]">
                    <Lock className="w-3.5 h-3.5 text-emerald-700" />
                    <span>Password Saat Ini</span>
                  </span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-50 border border-emerald-200 text-[10px] font-semibold text-emerald-800">
                    Belum Diubah
                  </span>
                </div>

                {loadingAccount ? (
                  <div className="h-10 px-3 rounded-lg bg-white border border-[#DCE5F4] flex items-center gap-2 text-xs text-[#52607D]">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2352C4]" />
                    <span>Memuat password tersimpan...</span>
                  </div>
                ) : savedVaultPassword ? (
                  <div className="h-10 px-3 rounded-lg bg-white border border-[#DCE5F4] flex items-center justify-between gap-2">
                    <span className="font-mono-data text-xs font-semibold text-[#0F1B3D] truncate select-all">
                      {showPassword ? savedVaultPassword : '•'.repeat(Math.max(8, savedVaultPassword.length))}
                    </span>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => setShowPassword((p) => !p)}
                        className="p-1 rounded-md text-[#52607D] hover:text-[#0F1B3D] hover:bg-[#EEF3FB] cursor-pointer"
                        aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                      >
                        {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await copyTextToClipboard(savedVaultPassword);
                          if (ok) {
                            setCopiedSavedPassword(true);
                            window.setTimeout(() => setCopiedSavedPassword(false), 1800);
                          }
                        }}
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-md border border-[#DCE5F4] bg-[#F8FAFC] hover:bg-[#EEF3FB] text-[10px] font-semibold text-[#192D73] cursor-pointer"
                      >
                        {copiedSavedPassword ? (
                          <Check className="w-3 h-3 text-emerald-700" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                        <span>{copiedSavedPassword ? 'Disalin' : 'Salin'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-2.5 rounded-lg bg-white border border-dashed border-[#DCE5F4] text-[11px] text-[#52607D] leading-relaxed">
                    Password lama masih aktif dan belum diubah. Belum ada salinan pratinjau untuk akun lama ini—klik <strong>Ganti Password</strong> jika ingin mengatur ulang &amp; menyimpannya agar selalu tampil nanti.
                  </div>
                )}

                <button
                  type="button"
                  disabled={submitting || loadingAccount}
                  onClick={() => {
                    setErrorMsg('');
                    setPassword('');
                    setShowPassword(true);
                    setIsChangingPassword(true);
                  }}
                  className="w-full h-9 rounded-lg border border-[#2352C4]/30 bg-white hover:bg-[#EEF3FB] text-xs font-semibold text-[#192D73] inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>Ganti Password</span>
                </button>
              </div>
            ) : (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <label
                    htmlFor="modal-client-password"
                    className="block text-xs font-medium text-[#0F1B3D]"
                  >
                    {isLinkedOnServer ? 'Password Baru (min. 6 karakter)' : 'Password Manual (min. 6 karakter)'}
                  </label>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={submitting || loadingAccount}
                      onClick={() => setPassword(generateReadableClientPassword(10))}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#2352C4] hover:text-[#192D73] cursor-pointer disabled:opacity-50"
                    >
                      <RefreshCw className="w-3 h-3" />
                      <span>Buat Acak</span>
                    </button>
                    {isLinkedOnServer && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => {
                          setErrorMsg('');
                          setPassword(savedVaultPassword);
                          setIsChangingPassword(false);
                        }}
                        className="text-[11px] font-medium text-rose-700 hover:underline cursor-pointer"
                      >
                        Batal Ganti
                      </button>
                    )}
                  </div>
                </div>
                <div className="relative">
                  <KeyRound className="w-3.5 h-3.5 text-[#52607D] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="modal-client-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    required
                    minLength={6}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      isLinkedOnServer
                        ? 'Ketik password baru yang diinginkan'
                        : 'Ketik password sesuai keinginan (min. 6 karakter)'
                    }
                    disabled={submitting}
                    className="w-full h-10 pl-9 pr-10 rounded-xl border border-[#2352C4]/45 bg-white text-xs font-mono-data text-[#0F1B3D] placeholder-[#52607D]/55 focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#52607D] hover:text-[#0F1B3D] cursor-pointer"
                    aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  >
                    {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                </div>
                {isLinkedOnServer && (
                  <p className="text-[10px] text-amber-800 leading-snug">
                    Mode ganti password aktif. Klik <strong>Batal Ganti</strong> jika ingin tetap memakai password lama.
                  </p>
                )}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={onClose}
                className="h-10 px-4 rounded-xl border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] text-xs font-medium text-[#52607D] cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={submitting || loadingAccount}
                className="h-10 px-4 rounded-xl yc-brand-btn text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-70"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Menyimpan...</span>
                  </>
                ) : (
                  <>
                    <UserPlus className="w-3.5 h-3.5" />
                    <span>
                      {isLinkedOnServer
                        ? isChangingPassword
                          ? 'Simpan Password Baru'
                          : 'Simpan Perubahan Akun'
                        : 'Buat & Hubungkan Akun'}
                    </span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
