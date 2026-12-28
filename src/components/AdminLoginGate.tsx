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
import { supabase } from '../lib/supabase';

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
  studioName,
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

  const isDevOrPreview =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname.endsWith('.run.app') ||
      !supabase);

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
      if (!supabase) {
        setFormError(
          'Koneksi Supabase belum terkonfigurasi. Pastikan variabel VITE_SUPABASE_URL (atau NEXT_PUBLIC_SUPABASE_URL) dan VITE_SUPABASE_ANON_KEY (atau NEXT_PUBLIC_SUPABASE_ANON_KEY) sudah diatur di environment.'
        );
        return;
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      });

      if (error) {
        setFormError(error.message || 'Login Supabase Auth gagal. Periksa email dan password Anda.');
        return;
      }

      if (data.session) {
        onAuthenticated({
          token: data.session.access_token,
          email: data.user?.email || cleanEmail,
          expiresAt: data.session.expires_at ? data.session.expires_at * 1000 : Date.now() + 24 * 3600 * 1000,
          configuredViaEnv: true,
        });
      } else {
        setFormError('Sesi login tidak ditemukan. Silakan coba lagi.');
      }
    } catch {
      setFormError('Terjadi gangguan koneksi Supabase. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0C0B] text-[#F5F2EB] flex flex-col">
      <header className="px-6 sm:px-10 h-16 flex items-center justify-between border-b border-[#24211D]">
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#B8AFA0] hover:text-[#F5F2EB] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Katalog
        </button>
        <div className="flex items-center gap-2.5 min-w-0">
          {showLogo && (
            <img
              src={cleanLogoUrl}
              alt={`Logo ${studioName || STUDIO_NAME}`}
              referrerPolicy="no-referrer"
              onError={() => setLogoImgFailed(true)}
              className="h-7 w-auto max-w-[36px] object-contain rounded-md shrink-0"
            />
          )}
          <span className="font-display text-lg tracking-wide text-[#D4B475] truncate">
            {studioName || STUDIO_NAME}
          </span>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl bg-[#151311] border border-[#2A2621] p-7 sm:p-9 shadow-2xl space-y-6 animate-fade-up">
          <div className="space-y-2 text-center">
            {showLogo ? (
              <div className="w-14 h-14 mx-auto rounded-xl bg-[#D4B475]/10 border border-[#D4B475]/30 flex items-center justify-center p-2">
                <img
                  src={cleanLogoUrl}
                  alt={`Logo ${studioName || STUDIO_NAME}`}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoImgFailed(true)}
                  className="max-h-full max-w-full object-contain"
                />
              </div>
            ) : (
              <div className="w-12 h-12 mx-auto rounded-xl bg-[#D4B475]/10 border border-[#D4B475]/30 flex items-center justify-center text-[#D4B475]">
                <ShieldCheck className="w-6 h-6" />
              </div>
            )}
            <h1 className="font-display text-3xl font-medium text-[#F5F2EB]">
              Login Panel Admin
            </h1>
            <p className="text-xs text-[#A89F91] leading-relaxed">
              Masuk menggunakan akun Supabase Auth pemilik studio untuk mengelola pesanan dan undangan.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4" noValidate>
            <div className="space-y-1.5">
              <label htmlFor="admin-email" className="block text-xs font-medium text-[#D6CFC3]">
                Email Admin
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#8C8375] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@youthcreative.com"
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D0C0B] border border-[#2F2B25] text-sm text-[#F5F2EB] placeholder:text-[#6B6459] focus:outline-none focus:border-[#D4B475] transition-colors"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="admin-password" className="block text-xs font-medium text-[#D6CFC3]">
                Password Admin
              </label>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#8C8375] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Masukkan password Anda"
                  className="w-full pl-10 pr-11 py-2.5 rounded-xl bg-[#0D0C0B] border border-[#2F2B25] text-sm text-[#F5F2EB] placeholder:text-[#6B6459] focus:outline-none focus:border-[#D4B475] transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8C8375] hover:text-[#F5F2EB] p-1 cursor-pointer"
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {formError && (
              <div
                role="alert"
                className="p-3 rounded-xl bg-rose-950/40 border border-rose-500/30 text-xs text-rose-200 leading-relaxed"
              >
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#D4B475] text-[#0D0C0B] text-sm font-semibold hover:bg-[#E0C38A] disabled:opacity-60 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 cursor-pointer shadow-md"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Masuk ke Panel Admin
            </button>

            {isDevOrPreview && (
              <div className="pt-2 text-center border-t border-[#24211D]">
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
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#D4B475] hover:text-[#E0C38A] hover:underline cursor-pointer transition-colors py-1.5 px-3 rounded-lg hover:bg-[#D4B475]/10"
                  title="Masuk mode preview untuk melihat tampilan dan fitur dashboard di AI Studio"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  Lihat Preview Dashboard (Demo Mode)
                </button>
              </div>
            )}
          </form>
        </div>
      </main>
    </div>
  );
};
