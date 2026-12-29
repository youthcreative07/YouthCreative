import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, HelpCircle, KeyRound, Loader2, Link2, X } from 'lucide-react';
import { ASSET_IMAGES, BUSINESS_WHATSAPP, STUDIO_NAME } from '../data/seed';
import {
  INITIAL_CLIENT_EVENT,
  INITIAL_PIPELINE_ORDERS,
  type MockClientEvent,
  type MockClientGuest,
} from '../data/mockData';
import { normalizePhoneForWhatsApp } from '../lib/storage';
import { useBodyScrollLock } from '../lib/useBodyScrollLock';
import {
  allowMockFallback,
  ensureSupabaseClient,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';
import {
  fetchClientEventForAuthUser,
  verifyMagicTokenViaApi,
} from '../lib/supabaseEvents';

export interface ClientPortalSession {
  slug: string;
  email?: string;
  viaToken?: string;
  clientToken?: string;
  authUserId?: string;
  initialEvent?: MockClientEvent;
  initialGuests?: MockClientGuest[];
}

interface ClientPortalLoginProps {
  studioName?: string;
  studioLogoUrl?: string;
  whatsappNumber?: string;
  magicToken?: string;
  targetSlug?: string;
  onSuccess: (session: ClientPortalSession) => void;
  onNavigateHome: () => void;
}

function resolveEventSlugFromMock(email?: string, token?: string, targetSlug?: string): string {
  if (token) {
    const matchedByToken = INITIAL_PIPELINE_ORDERS.find(
      (order) => order.magicToken === token
    );
    if (matchedByToken) return matchedByToken.slug;
  }
  if (targetSlug) {
    const matchedBySlug = INITIAL_PIPELINE_ORDERS.find(
      (order) => order.slug === targetSlug
    );
    if (matchedBySlug) return matchedBySlug.slug;
  }
  if (email) {
    const cleanEmail = email.trim().toLowerCase();
    const matchedByEmail = INITIAL_PIPELINE_ORDERS.find(
      (order) => order.email.toLowerCase() === cleanEmail
    );
    if (matchedByEmail) return matchedByEmail.slug;
  }
  return targetSlug || INITIAL_CLIENT_EVENT.slug;
}

export const ClientPortalLogin: React.FC<ClientPortalLoginProps> = ({
  studioName = STUDIO_NAME,
  studioLogoUrl,
  whatsappNumber = BUSINESS_WHATSAPP,
  magicToken,
  targetSlug,
  onSuccess,
  onNavigateHome,
}) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [magicError, setMagicError] = useState('');
  const [helpGuideOpen, setHelpGuideOpen] = useState(false);
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  useBodyScrollLock(helpGuideOpen);

  useEffect(() => {
    setLogoImgFailed(false);
  }, [studioLogoUrl]);

  const cleanLogoUrl = studioLogoUrl?.trim() || '';
  const showLogo = Boolean(cleanLogoUrl && !logoImgFailed);

  useEffect(() => {
    if (!helpGuideOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setHelpGuideOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [helpGuideOpen]);

  // Auto-verify magic link token when ?token=... is present in URL
  useEffect(() => {
    const cleanToken = magicToken?.trim();
    if (!cleanToken) return;

    let cancelled = false;
    setMagicError('');

    if (allowMockFallback) {
      const timer = window.setTimeout(() => {
        if (cancelled) return;
        const resolvedSlug = resolveEventSlugFromMock(undefined, cleanToken, targetSlug);
        onSuccess({
          slug: resolvedSlug,
          viaToken: cleanToken,
        });
      }, 900);
      return () => {
        cancelled = true;
        window.clearTimeout(timer);
      };
    }

    if (!isSupabaseConfigured) {
      setMagicError(
        'Layanan verifikasi tautan belum dikonfigurasi pada server production.'
      );
      return;
    }

    void (async () => {
      const result = await verifyMagicTokenViaApi(cleanToken, targetSlug);
      if (cancelled) return;
      if (result.ok && result.event && result.clientToken) {
        onSuccess({
          slug: result.event.slug,
          viaToken: cleanToken,
          clientToken: result.clientToken,
          initialEvent: result.event,
          initialGuests: result.guests,
        });
        return;
      }
      if (result.unconfigured && allowMockFallback) {
        const resolvedSlug = resolveEventSlugFromMock(undefined, cleanToken, targetSlug);
        onSuccess({
          slug: resolvedSlug,
          viaToken: cleanToken,
        });
        return;
      }
      setMagicError(
        result.error || 'Tautan akses pribadi tidak valid atau telah dinonaktifkan oleh admin.'
      );
    })();

    return () => {
      cancelled = true;
    };
  }, [magicToken, targetSlug, onSuccess]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanEmail = email.trim();
    if (!cleanEmail) {
      setErrorMsg('Mohon masukkan alamat email akun Anda.');
      return;
    }
    if (!password.trim()) {
      setErrorMsg('Mohon masukkan kata sandi Anda.');
      return;
    }

    if (allowMockFallback) {
      setIsSubmitting(true);
      window.setTimeout(() => {
        setIsSubmitting(false);
        const resolvedSlug = resolveEventSlugFromMock(cleanEmail, undefined, targetSlug);
        onSuccess({
          slug: resolvedSlug,
          email: cleanEmail,
        });
      }, 800);
      return;
    }

    setIsSubmitting(true);
    try {
      let activeSupabase = isSupabaseConfigured ? supabase : null;
      if (!activeSupabase) {
        activeSupabase = await ensureSupabaseClient();
      }

      if (!activeSupabase) {
        setErrorMsg(
          'Koneksi Supabase belum aktif. Pastikan VITE_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY / NEXT_PUBLIC_SUPABASE_ANON_KEY sudah diisi dengan nilai asli proyek Anda.'
        );
        return;
      }

      const { data, error } = await activeSupabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error || !data.user) {
        setErrorMsg(
          error?.message === 'Invalid login credentials'
            ? 'Email atau password tidak sesuai.'
            : error?.message || 'Gagal masuk ke Client Portal.'
        );
        return;
      }

      const workspace = await fetchClientEventForAuthUser(
        data.user.id,
        targetSlug,
        data.user.email || cleanEmail
      );
      if (!workspace) {
        await activeSupabase.auth.signOut().catch(() => {});
        setErrorMsg(
          'Akun ini belum terhubung ke acara undangan. Hubungi Admin atau masuk lewat Magic Link WhatsApp.'
        );
        return;
      }

      onSuccess({
        slug: workspace.event.slug,
        email: data.user.email || cleanEmail,
        authUserId: data.user.id,
        initialEvent: workspace.event,
        initialGuests: workspace.guests,
      });
    } catch {
      setErrorMsg('Terjadi kendala koneksi saat memverifikasi akun Anda.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const normalizedWa = normalizePhoneForWhatsApp(whatsappNumber) || BUSINESS_WHATSAPP;
  const waHelpUrl = `https://wa.me/${normalizedWa}?text=${encodeURIComponent(
    `Halo Admin ${studioName}, saya membutuhkan bantuan akses untuk masuk ke Client Portal.`
  )}`;

  // Mode Magic Link Darurat (?token=...)
  if (magicToken?.trim()) {
    return (
      <div className="min-h-[100dvh] overflow-x-clip yc-hero-ambient text-[#0F1B3D] flex flex-col items-center justify-center p-6 animate-fade-in">
        <div className="w-full max-w-sm rounded-2xl yc-elevated-card px-7 py-10 text-center space-y-5">
          <div className="flex items-center justify-center gap-2.5">
            {showLogo && (
              <img
                src={cleanLogoUrl}
                alt={`Logo ${studioName}`}
                referrerPolicy="no-referrer"
                onError={() => setLogoImgFailed(true)}
                className="h-9 w-auto max-w-[44px] object-contain rounded-md"
              />
            )}
            <p className="font-display text-2xl font-medium tracking-[-0.02em] text-[#0F1B3D]">
              {studioName}
            </p>
          </div>
          {magicError ? (
            <>
              <div className="space-y-2">
                <p className="font-display text-2xl font-normal text-[#0F1B3D]">
                  Tautan Tidak Berlaku
                </p>
                <p className="text-xs text-rose-700 leading-relaxed">{magicError}</p>
              </div>
              <div className="pt-2 flex flex-col gap-2">
                <a
                  href={waHelpUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full py-2.5 px-4 rounded-lg yc-brand-btn text-xs font-medium"
                >
                  Hubungi Admin via WhatsApp
                </a>
                <button
                  type="button"
                  onClick={onNavigateHome}
                  className="w-full py-2 px-4 rounded-lg border border-[#DCE5F4] bg-white text-xs text-[#52607D] hover:text-[#192D73] hover:bg-[#EEF3FB] transition-colors cursor-pointer"
                >
                  Kembali ke Katalog
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="w-10 h-10 mx-auto rounded-full border border-[#DCE5F4] bg-[#EEF3FB] flex items-center justify-center">
                <Loader2 className="w-4 h-4 text-[#2352C4] animate-spin" />
              </div>
              <div className="space-y-1.5">
                <p className="font-display text-2xl font-normal text-[#0F1B3D]">
                  Memverifikasi tautan akses pribadi...
                </p>
                <p className="text-xs text-[#52607D] leading-relaxed">
                  Mohon tunggu sejenak, kami sedang menyiapkan ruang kelola daftar tamu Anda.
                </p>
              </div>
            </>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] overflow-x-clip bg-[#F8FAFC] text-[#0F1B3D] grid grid-cols-1 lg:grid-cols-2 selection:bg-[#2352C4]/20">
      {/* Left Side — Visual / Editorial (Desktop Only) */}
      <aside className="hidden lg:flex flex-col justify-between bg-[#EEF3FB] border-r border-[#DCE5F4] p-8 xl:p-12 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'radial-gradient(60% 50% at 15% 12%, rgba(35,82,196,0.08) 0%, transparent 70%), radial-gradient(50% 45% at 90% 88%, rgba(25,45,115,0.07) 0%, transparent 72%)',
          }}
        />
        <div className="relative flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            {showLogo && (
              <img
                src={cleanLogoUrl}
                alt={`Logo ${studioName}`}
                referrerPolicy="no-referrer"
                onError={() => setLogoImgFailed(true)}
                className="h-9 w-auto max-w-[44px] object-contain rounded-md shrink-0"
              />
            )}
            <span className="font-display text-2xl font-medium tracking-[-0.02em] text-[#0F1B3D] truncate">
              {studioName}
            </span>
          </div>
          <span className="text-[11px] font-mono-data uppercase tracking-[0.2em] text-[#2352C4]">
            Guest &amp; RSVP Workspace
          </span>
        </div>

        <div className="relative max-w-md space-y-5 my-auto py-4">
          <div className="aspect-[4/5] max-h-[340px] w-full rounded-xl overflow-hidden border border-[#DCE5F4] bg-white shadow-[0_14px_34px_-10px_rgba(25,45,115,0.16)]">
            <img
              src={ASSET_IMAGES.heroLandscape}
              alt="Editorial pre-wedding"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover opacity-95"
            />
          </div>

          <blockquote className="space-y-3">
            <p className="font-display italic text-[28px] leading-[1.3] text-[#0F1B3D]">
              &ldquo;Ruang khusus untuk merangkai daftar tamu dan memantau setiap doa restu.&rdquo;
            </p>
            <footer className="text-xs text-[#52607D] tracking-wide">
              Editorial Digital Invitation Suite
            </footer>
          </blockquote>
        </div>

        <div className="relative">
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#52607D] hover:text-[#192D73] transition-colors cursor-pointer group"
          >
            <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
            <span className="border-b border-transparent group-hover:border-[#2352C4]/50 pb-0.5">
              Kembali ke Katalog
            </span>
          </button>
        </div>
      </aside>

      {/* Right Side — Clean Form Login */}
      <main className="min-h-[100dvh] yc-hero-ambient flex flex-col justify-between px-5 py-5 sm:px-10 lg:px-12 xl:px-16">
        {/* Mobile Minimal Header */}
        <div className="flex lg:hidden items-center justify-between pb-4 border-b border-[#DCE5F4]">
          <div className="flex items-center gap-2 min-w-0">
            {showLogo && (
              <img
                src={cleanLogoUrl}
                alt={`Logo ${studioName}`}
                referrerPolicy="no-referrer"
                onError={() => setLogoImgFailed(true)}
                className="h-7 w-auto max-w-[36px] object-contain rounded-md shrink-0"
              />
            )}
            <span className="font-display text-xl font-medium tracking-[-0.02em] text-[#0F1B3D] truncate">
              {studioName}
            </span>
          </div>
          <button
            type="button"
            onClick={onNavigateHome}
            className="inline-flex items-center gap-1.5 text-xs text-[#52607D] hover:text-[#192D73] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Kembali ke Katalog</span>
          </button>
        </div>

        {/* Focused Login Form */}
        <div className="w-full max-w-[400px] mx-auto my-auto py-6 lg:py-0">
          <div className="space-y-2">
            <p className="text-[11px] font-mono-data uppercase tracking-[0.22em] text-[#2352C4]">
              Portal Mempelai
            </p>
            <h1 className="font-display text-4xl sm:text-[40px] font-normal tracking-[-0.02em] text-[#0F1B3D] leading-[1.08]">
              Client Portal
            </h1>
            <p className="text-sm text-[#52607D] leading-relaxed">
              Masuk untuk mengatur daftar tamu, tautan personal, serta ucapan doa restu acara Anda.
            </p>
            <button
              type="button"
              onClick={() => setHelpGuideOpen(true)}
              className="inline-flex items-center gap-1.5 text-xs text-[#2352C4] hover:text-[#192D73] underline underline-offset-4 decoration-[#DCE5F4] hover:decoration-[#2352C4] transition-colors cursor-pointer pt-0.5"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span>Bingung cara masuk?</span>
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
            {errorMsg && (
              <div
                role="alert"
                className="px-3.5 py-2.5 rounded-lg border border-rose-200 bg-rose-50/80 text-xs text-rose-800"
              >
                {errorMsg}
              </div>
            )}

            <div className="space-y-1.5">
              <label
                htmlFor="client-portal-email"
                className="block text-xs font-medium text-[#0F1B3D]"
              >
                Email
              </label>
              <input
                id="client-portal-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nama@email.com"
                disabled={isSubmitting}
                className="w-full px-3.5 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] placeholder-[#52607D]/55 transition-all focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 disabled:opacity-60 shadow-[0_2px_8px_-2px_rgba(25,45,115,0.04)]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="client-portal-password"
                className="block text-xs font-medium text-[#0F1B3D]"
              >
                Password
              </label>
              <div className="relative">
                <input
                  id="client-portal-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  disabled={isSubmitting}
                  className="w-full pl-3.5 pr-10 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] placeholder-[#52607D]/55 transition-all focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 disabled:opacity-60 shadow-[0_2px_8px_-2px_rgba(25,45,115,0.04)]"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded text-[#52607D] hover:text-[#192D73] transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#2352C4]/25"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
                  tabIndex={0}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-3 px-4 rounded-lg yc-brand-btn text-xs sm:text-sm font-medium tracking-wide cursor-pointer disabled:opacity-75 disabled:cursor-wait flex items-center justify-center gap-2 focus:outline-none focus:ring-2 focus:ring-[#2352C4] focus:ring-offset-2 focus:ring-offset-[#F8FAFC]"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Memverifikasi...</span>
                </>
              ) : (
                <span>Masuk ke Panel Tamu</span>
              )}
            </button>
          </form>

          {/* Thin Divider & Magic Link Note */}
          <div className="mt-5 pt-4 border-t border-[#DCE5F4]">
            <p className="text-xs text-[#52607D] leading-relaxed">
              Tidak ingat akun atau menggunakan tautan akses khusus? Gunakan{' '}
              <span className="font-semibold text-[#192D73]">Magic Link</span> yang dikirimkan admin{' '}
              {studioName} melalui WhatsApp.
            </p>
          </div>
        </div>

        {/* Small Help Link at Bottom */}
        <div className="w-full max-w-[400px] mx-auto pt-4 text-center lg:text-left">
          <p className="text-xs text-[#52607D]">
            Butuh bantuan akses?{' '}
            <a
              href={waHelpUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#192D73] font-medium underline underline-offset-4 decoration-[#DCE5F4] hover:decoration-[#2352C4] transition-colors"
            >
              Hubungi Admin via WhatsApp
            </a>
          </p>
        </div>
      </main>

      {/* Panduan Singkat 2 Jalur Masuk Modal */}
      {helpGuideOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#0F1B3D]/40 backdrop-blur-sm flex items-center justify-center p-4 animate-fade-in"
          role="dialog"
          aria-modal="true"
          aria-labelledby="client-portal-help-title"
          onClick={() => setHelpGuideOpen(false)}
        >
          <div
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto modal-scroll rounded-2xl border border-[#DCE5F4] bg-white/95 backdrop-blur-md text-[#0F1B3D] p-6 sm:p-7 space-y-5 shadow-[0_20px_50px_-12px_rgba(15,27,61,0.22)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#DCE5F4] pb-4">
              <div className="space-y-1">
                <p className="text-[11px] font-mono-data uppercase tracking-[0.2em] text-[#2352C4]">
                  Panduan Akses Klien
                </p>
                <h2
                  id="client-portal-help-title"
                  className="font-display text-2xl font-normal tracking-[-0.01em] text-[#0F1B3D]"
                >
                  2 Cara Masuk ke Panel Tamu
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setHelpGuideOpen(false)}
                className="p-1.5 rounded-lg border border-transparent hover:border-[#DCE5F4] hover:bg-[#EEF3FB] text-[#52607D] hover:text-[#192D73] transition-colors cursor-pointer"
                aria-label="Tutup panduan"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3.5">
              <div className="p-4 rounded-xl border border-[#DCE5F4] bg-[#F8FAFC] space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-[#0F1B3D]">
                  <KeyRound className="w-3.5 h-3.5 text-[#2352C4] shrink-0" />
                  <span>1. Via Akun (Email &amp; Password)</span>
                </div>
                <p className="text-xs text-[#52607D] leading-relaxed">
                  Masukkan email dan kata sandi yang telah diberikan admin {studioName}, lalu klik{' '}
                  <span className="font-medium text-[#0F1B3D]">Masuk ke Panel Tamu</span>.
                </p>
              </div>

              <div className="p-4 rounded-xl border border-[#DCE5F4] bg-[#EEF3FB] space-y-1.5">
                <div className="flex items-center gap-2 text-xs font-medium text-[#0F1B3D]">
                  <Link2 className="w-3.5 h-3.5 text-[#2352C4] shrink-0" />
                  <span>2. Via Magic Link WhatsApp (Tanpa Login)</span>
                </div>
                <p className="text-xs text-[#52607D] leading-relaxed">
                  Cukup buka tautan akses pribadi yang dikirimkan admin {studioName} lewat
                  WhatsApp. Panel tamu Anda akan terbuka otomatis tanpa perlu mengisi email atau
                  password.
                </p>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <a
                href={waHelpUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs text-[#52607D] hover:text-[#192D73] underline underline-offset-4 decoration-[#DCE5F4] hover:decoration-[#2352C4] transition-colors text-center sm:text-left"
              >
                Minta kirim ulang akses ke Admin
              </a>
              <button
                type="button"
                onClick={() => setHelpGuideOpen(false)}
                className="px-5 py-2.5 rounded-lg yc-brand-btn text-xs font-medium cursor-pointer"
              >
                Saya Mengerti
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
