import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { STUDIO_NAME } from '../data/seed';
import {
  allowMockFallback,
  ensureSupabaseClient,
  isSupabaseConfigured,
  supabase,
} from '../lib/supabase';

export interface AdminSession {
  token: string;
  email: string;
  expiresAt: number;
  configuredViaEnv: boolean;
}

interface AdminLoginGateProps {
  studioName?: string;
  studioLogoUrl?: string;
  onAuthenticated: (session: AdminSession) => void;
  onNavigateHome: () => void;
}

export const AdminLoginGate: React.FC<AdminLoginGateProps> = ({
  studioName = STUDIO_NAME,
  studioLogoUrl,
  onAuthenticated,
  onNavigateHome,
}) => {
  const [logoImgFailed, setLogoImgFailed] = useState(false);
  useEffect(() => {
    setLogoImgFailed(false);
  }, [studioLogoUrl]);
  const cleanLogoUrl = studioLogoUrl?.trim() || '';
  const showLogo = Boolean(cleanLogoUrl && !logoImgFailed);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const showDemoBypass = allowMockFallback;

  useEffect(() => {
    if (!isSupabaseConfigured) {
      void ensureSupabaseClient();
    }
  }, []);

  // Protect /admin login from search engine indexing
  useEffect(() => {
    let meta = document.querySelector('meta[name="robots"]');
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute('name', 'robots');
      document.head.appendChild(meta);
    }
    meta.setAttribute('content', 'noindex, nofollow');
    return () => {
      meta?.setAttribute('content', 'index, follow');
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setFormError('Format email admin tidak valid.');
      return;
    }
    if (!password) {
      setFormError('Silakan masukkan password admin Anda.');
      return;
    }

    setSubmitting(true);
    try {
      let activeSupabase = isSupabaseConfigured ? supabase : null;
      if (!activeSupabase) {
        activeSupabase = await ensureSupabaseClient();
      }

      if (!activeSupabase) {
        if (!allowMockFallback) {
          setFormError(
            'Koneksi Supabase belum terkonfigurasi. Pastikan variabel VITE_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY / NEXT_PUBLIC_SUPABASE_ANON_KEY sudah diatur di environment lalu redeploy.'
          );
          return;
        }
        onAuthenticated({
          token: `local-offline-${Date.now()}`,
          email: cleanEmail || 'admin@youthcreative.id',
          expiresAt: Date.now() + 24 * 3600 * 1000,
          configuredViaEnv: false,
        });
        return;
      }

      const { data, error } = await activeSupabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        setFormError(
          error.message === 'Invalid login credentials'
            ? 'Email atau password admin tidak sesuai di Supabase Auth.'
            : error.message
        );
        return;
      }

      if (!data.session) {
        setFormError('Sesi login Supabase tidak ditemukan. Pastikan akun email sudah dikonfirmasi.');
        return;
      }

      if (data.user?.id) {
        const { data: profile } = await activeSupabase
          .from('profiles')
          .select('role')
          .eq('id', data.user.id)
          .maybeSingle();
        if ((profile as { role?: string | null } | null)?.role === 'client') {
          await activeSupabase.auth.signOut().catch(() => {});
          setFormError('Akun klien tidak memiliki izin akses ke Panel Admin studio.');
          return;
        }
      }

      onAuthenticated({
        token: data.session.access_token,
        email: data.user?.email || cleanEmail,
        expiresAt: data.session.expires_at ? data.session.expires_at * 1000 : Date.now() + 24 * 3600 * 1000,
        configuredViaEnv: true,
      });
    } catch {
      setFormError('Gagal menghubungi server autentikasi Supabase. Periksa koneksi Anda.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[100dvh] yc-hero-ambient text-[#0F1B3D] flex flex-col font-sans antialiased">
      <header className="px-6 sm:px-10 h-16 bg-white/80 backdrop-blur-md border-b border-[#DCE5F4] flex items-center justify-between sticky top-0 z-30 shadow-[0_4px_20px_-6px_rgba(25,45,115,0.06)]">
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#52607D] hover:text-[#192D73] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Katalog
        </button>
        <div className="flex items-center gap-2.5 min-w-0">
          {showLogo && (
            <img
              src={cleanLogoUrl}
              alt={`Logo ${studioName}`}
              referrerPolicy="no-referrer"
              onError={() => setLogoImgFailed(true)}
              className="h-7 w-auto max-w-[36px] object-contain rounded-md shrink-0"
            />
          )}
          <span className="font-display text-lg font-medium tracking-[-0.02em] text-[#0F1B3D] truncate">
            {studioName}
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl yc-elevated-card bg-white p-7 sm:p-9 space-y-6 animate-fade-up">
          <div className="space-y-2 text-center">
            {showLogo ? (
              <div className="w-14 h-14 mx-auto rounded-xl bg-[#EEF3FB] border border-[#DCE5F4] flex items-center justify-center p-2">
                <img
                  src={cleanLogoUrl}
                  alt={`Logo ${studioName}`}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoImgFailed(true)}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            ) : (
              <div className="w-12 h-12 mx-auto rounded-xl bg-[#EEF3FB] border border-[#DCE5F4] flex items-center justify-center text-[#2352C4]">
                <ShieldCheck className="w-6 h-6" />
              </div>
            )}
            <h1 className="font-display text-3xl font-medium tracking-[-0.02em] text-[#0F1B3D]">
              Login Panel Admin
            </h1>
            <p className="text-xs text-[#52607D] leading-relaxed">
              Masuk menggunakan akun Supabase Auth pemilik studio untuk mengelola pesanan dan undangan.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-xs font-medium text-[#0F1B3D]">
                Email Admin
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#52607D]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@youthcreative.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] placeholder-[#52607D]/55 focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 transition-all"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#0F1B3D]">
                Password Admin
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#52607D]/70 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password Anda"
                  className="w-full pl-10 pr-11 py-2.5 rounded-lg border border-[#DCE5F4] bg-white text-sm text-[#0F1B3D] placeholder-[#52607D]/55 focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15 transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#52607D] hover:text-[#0F1B3D] p-1 cursor-pointer"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 leading-relaxed"
              >
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-lg yc-brand-btn text-xs sm:text-sm font-medium tracking-wide disabled:opacity-75 disabled:cursor-not-allowed transition-all inline-flex items-center justify-center gap-2 cursor-pointer shadow-sm"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              <span>Masuk ke Panel Admin</span>
            </button>

            {showDemoBypass && (
              <div className="pt-2 text-center border-t border-[#DCE5F4]">
                <button
                  type="button"
                  onClick={() => {
                    onAuthenticated({
                      token: `demo-preview-${Date.now()}`,
                      email: 'preview-admin@youthcreative.com',
                      expiresAt: Date.now() + 24 * 3600 * 1000,
                      configuredViaEnv: false,
                    });
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#2352C4] hover:text-[#192D73] hover:underline cursor-pointer transition-colors py-1.5 px-3 rounded-lg hover:bg-[#EEF3FB]"
                  title="Masuk mode preview untuk melihat tampilan dan fitur dashboard di AI Studio"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Lihat Preview Dashboard (Demo Mode)</span>
                </button>
              </div>
            )}
          </form>
        </div>
      </main>
    </div>
  );
};
