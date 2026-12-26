import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { STUDIO_NAME } from '../data/seed';

export interface AdminSession {
  token: string;
  email: string;
  expiresAt: number;
  configuredViaEnv: boolean;
}

interface AdminStatusResponse {
  needsSetup: boolean;
  configuredViaEnv: boolean;
  requiresEmail: boolean;
  authenticated: boolean;
  email: string;
  onVercel?: boolean;
}

interface AdminLoginGateProps {
  studioName?: string;
  onAuthenticated: (session: AdminSession) => void;
  onNavigateHome: () => void;
}

export const AdminLoginGate: React.FC<AdminLoginGateProps> = ({
  studioName,
  onAuthenticated,
  onNavigateHome,
}) => {
  const [loadingStatus, setLoadingStatus] = useState(true);
  const [statusError, setStatusError] = useState('');
  const [needsSetup, setNeedsSetup] = useState(false);
  const [requiresEmail, setRequiresEmail] = useState(true);
  const [onVercel, setOnVercel] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  const fetchStatus = async () => {
    setLoadingStatus(true);
    setStatusError('');
    try {
      const res = await fetch('/api/admin/status', {
        method: 'GET',
        headers: { Accept: 'application/json' },
      });
      if (!res.ok) {
        throw new Error('Server autentikasi belum merespons.');
      }
      const data = (await res.json()) as AdminStatusResponse;
      setNeedsSetup(Boolean(data.needsSetup));
      setRequiresEmail(data.needsSetup ? true : Boolean(data.requiresEmail));
      setOnVercel(Boolean(data.onVercel));
    } catch {
      setStatusError('Tidak dapat terhubung ke server keamanan. Pastikan server aktif lalu coba lagi.');
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    void fetchStatus();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const cleanEmail = email.trim().toLowerCase();
    if (needsSetup) {
      if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        setFormError('Format email admin tidak valid.');
        return;
      }
      if (password.length < 8) {
        setFormError('Password admin minimal 8 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        setFormError('Konfirmasi password tidak cocok.');
        return;
      }
    } else {
      if (requiresEmail && !cleanEmail) {
        setFormError('Silakan masukkan email admin Anda.');
        return;
      }
      if (!password) {
        setFormError('Silakan masukkan password admin Anda.');
        return;
      }
    }

    setSubmitting(true);
    try {
      const endpoint = needsSetup ? '/api/admin/setup' : '/api/admin/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: cleanEmail,
          password,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        token?: string;
        email?: string;
        expiresAt?: number;
        configuredViaEnv?: boolean;
        error?: string;
        needsSetup?: boolean;
      };

      if (!res.ok) {
        if (data.needsSetup) {
          setNeedsSetup(true);
          setRequiresEmail(true);
        }
        setFormError(data.error || 'Autentikasi gagal. Periksa kembali kredensial Anda.');
        return;
      }

      if (!data.token) {
        setFormError('Respons server tidak valid. Silakan coba lagi.');
        return;
      }

      setPassword('');
      setConfirmPassword('');
      onAuthenticated({
        token: data.token,
        email: data.email || cleanEmail || 'admin',
        expiresAt: typeof data.expiresAt === 'number' ? data.expiresAt : Date.now() + 12 * 60 * 60 * 1000,
        configuredViaEnv: Boolean(data.configuredViaEnv),
      });
    } catch {
      setFormError('Terjadi gangguan koneksi ke server. Silakan coba lagi.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D0C0B] text-[#F5F2EB] flex flex-col">
      {/* Top Bar */}
      <header className="px-6 sm:px-10 h-16 flex items-center justify-between border-b border-[#24211D]">
        <button
          type="button"
          onClick={onNavigateHome}
          className="inline-flex items-center gap-2 text-xs font-medium text-[#B8AFA0] hover:text-[#F5F2EB] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Kembali ke Katalog
        </button>
        <span className="font-display text-lg tracking-wide text-[#D4B475]">
          {studioName || STUDIO_NAME}
        </span>
      </header>

      {/* Main Centered Auth Card */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md rounded-2xl bg-[#151311] border border-[#2A2621] p-7 sm:p-9 shadow-2xl space-y-6 animate-fade-up">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 mx-auto rounded-xl bg-[#D4B475]/10 border border-[#D4B475]/30 flex items-center justify-center text-[#D4B475]">
              {needsSetup ? <ShieldCheck className="w-6 h-6" /> : <Lock className="w-5 h-5" />}
            </div>
            <h1 className="font-display text-3xl font-medium text-[#F5F2EB]">
              {needsSetup ? 'Aktifkan Akses Admin' : 'Login Panel Admin'}
            </h1>
            <p className="text-xs text-[#A89F91] leading-relaxed">
              {needsSetup
                ? 'Atur email dan password pemilik pertama kali untuk mengunci panel admin agar hanya Anda yang bisa masuk.'
                : 'Area khusus pemilik. Masukkan kredensial Anda untuk mengelola undangan dan studio desain.'}
            </p>
          </div>

          {loadingStatus ? (
            <div className="py-10 flex flex-col items-center justify-center gap-3 text-xs text-[#A89F91]">
              <Loader2 className="w-5 h-5 animate-spin text-[#D4B475]" />
              <span>Memeriksa status keamanan server...</span>
            </div>
          ) : statusError ? (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-rose-950/40 border border-rose-500/30 text-xs text-rose-200 leading-relaxed">
                {statusError}
              </div>
              <button
                type="button"
                onClick={() => void fetchStatus()}
                className="w-full py-2.5 rounded-xl bg-[#D4B475] text-[#0D0C0B] text-xs font-semibold hover:bg-[#E0C38A] transition-colors cursor-pointer"
              >
                Coba Hubungkan Ulang
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              {(needsSetup || requiresEmail) && (
                <div className="space-y-1.5">
                  <label htmlFor="admin-email" className="block text-xs font-medium text-[#D6CFC3]">
                    Email Admin {needsSetup ? '(Opsional tapi disarankan)' : ''}
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-[#8C8375] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-email"
                      type="email"
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@email.com"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D0C0B] border border-[#2F2B25] text-sm text-[#F5F2EB] placeholder:text-[#6B6459] focus:outline-none focus:border-[#D4B475] transition-colors"
                    />
                  </div>
                </div>
              )}

              <div className="space-y-1.5">
                <label htmlFor="admin-password" className="block text-xs font-medium text-[#D6CFC3]">
                  {needsSetup ? 'Buat Password Admin (min. 8 karakter)' : 'Password Admin'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-[#8C8375] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={needsSetup ? 'new-password' : 'current-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={needsSetup ? 'Minimal 8 karakter' : 'Masukkan password Anda'}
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

              {needsSetup && (
                <div className="space-y-1.5">
                  <label htmlFor="admin-password-confirm" className="block text-xs font-medium text-[#D6CFC3]">
                    Konfirmasi Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#8C8375] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="admin-password-confirm"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Ulangi password admin"
                      className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#0D0C0B] border border-[#2F2B25] text-sm text-[#F5F2EB] placeholder:text-[#6B6459] focus:outline-none focus:border-[#D4B475] transition-colors"
                    />
                  </div>
                </div>
              )}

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
                className="w-full py-3 rounded-xl bg-[#D4B475] text-[#0D0C0B] text-sm font-semibold hover:bg-[#E0C38A] disabled:opacity-60 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                {needsSetup ? 'Kunci & Masuk Panel Admin' : 'Masuk ke Panel Admin'}
              </button>

              {needsSetup && (
                <p className="text-[11px] text-[#8C8375] text-center leading-relaxed pt-1">
                  {onVercel
                    ? 'Agar akun admin permanen di Vercel, tambahkan ADMIN_PASSWORD (dan opsional ADMIN_EMAIL) di Vercel → Project Settings → Environment Variables.'
                    : 'Password akan di-hash di server dan formulir setup ini otomatis terkunci setelah Anda mendaftarkannya.'}
                </p>
              )}
            </form>
          )}
        </div>
      </main>
    </div>
  );
};
