import React from 'react';
import { AlertTriangle, Home, RotateCcw, X } from 'lucide-react';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  contextLabel?: string;
  onReset?: () => void;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string;
  errorName: string;
  isChunkLoadError: boolean;
}

function isModuleLoadError(error: Error | null): boolean {
  if (!error) return false;
  const text = `${error.name || ''} ${error.message || ''}`;
  return /Failed to fetch dynamically imported module|Loading chunk|ChunkLoadError|Importing a module script failed|error loading dynamically imported module/i.test(
    text
  );
}

export class ErrorBoundary extends React.Component<
  ErrorBoundaryProps,
  ErrorBoundaryState
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = {
      hasError: false,
      errorMessage: '',
      errorName: '',
      isChunkLoadError: false,
    };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorName: error?.name || 'Error',
      errorMessage: error?.message || 'Komponen gagal dirender atau dimuat.',
      isChunkLoadError: isModuleLoadError(error),
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error(
      `[ErrorBoundary${this.props.contextLabel ? ` · ${this.props.contextLabel}` : ''}]`,
      error,
      info?.componentStack
    );
    if (isModuleLoadError(error)) {
      const storageKey = 'yc_chunk_autoreload_ts';
      try {
        const lastAttempt = Number(window.sessionStorage.getItem(storageKey) || '0');
        if (!lastAttempt || Date.now() - lastAttempt > 15000) {
          window.sessionStorage.setItem(storageKey, String(Date.now()));
          const url = new URL(window.location.href);
          url.searchParams.set('_r', String(Date.now()));
          window.location.replace(url.toString());
        }
      } catch {
        // Fallback: keep manual reload button visible
      }
    }
  }

  private handleReload = () => {
    if (this.state.isChunkLoadError) {
      try {
        const url = new URL(window.location.href);
        url.searchParams.set('_r', String(Date.now()));
        window.location.replace(url.toString());
        return;
      } catch {
        // Fallback to standard reload
      }
    }
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.assign('/');
  };

  private handleReset = () => {
    this.setState({
      hasError: false,
      errorMessage: '',
      errorName: '',
      isChunkLoadError: false,
    });
    this.props.onReset?.();
  };

  render() {
    if (this.state.hasError) {
      const { contextLabel, onReset } = this.props;
      const { errorName, errorMessage, isChunkLoadError } = this.state;

      return (
        <div
          role="alert"
          className={`${
            onReset ? 'fixed inset-0 z-[80] bg-[#0F1B3D]/55 backdrop-blur-sm' : 'min-h-screen yc-hero-ambient'
          } text-[#0F1B3D] flex flex-col items-center justify-center p-6 text-center`}
        >
          <div className="w-full max-w-lg rounded-2xl bg-white border border-[#DCE5F4] shadow-xl p-6 sm:p-8 space-y-5">
            <div className="w-12 h-12 mx-auto rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center">
              <AlertTriangle className="w-6 h-6 text-amber-600" />
            </div>

            <div className="space-y-2">
              <p className="text-[11px] font-mono-data uppercase tracking-[0.2em] text-[#2352C4] font-semibold">
                {isChunkLoadError ? 'Modul Halaman Gagal Dimuat' : 'Terjadi Gangguan Tampilan'}
                {contextLabel ? ` · ${contextLabel}` : ''}
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#0F1B3D]">
                {isChunkLoadError ? 'Versi Halaman Perlu Dimuat Ulang' : 'Komponen Tidak Dapat Ditampilkan'}
              </h1>
              <p className="text-sm text-[#52607D] leading-relaxed">
                {isChunkLoadError
                  ? 'Browser gagal mengambil file modul terbaru setelah pembaruan tema. Silakan muat ulang paksa agar halaman kembali sinkron.'
                  : 'Ada kendala teknis saat memuat komponen ini. Detail di bawah membantu mengidentifikasi sumber masalah.'}
              </p>
            </div>

            {(errorName || errorMessage) && (
              <div className="rounded-xl bg-[#F8FAFC] border border-[#DCE5F4] px-4 py-3 text-left">
                <p className="text-[10px] font-mono-data uppercase tracking-[0.14em] text-[#52607D] mb-1">
                  Detail Error
                </p>
                <p className="text-xs font-mono-data text-[#0F1B3D] break-words leading-relaxed">
                  {errorName}: {errorMessage.slice(0, 280)}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {onReset && (
                <button
                  type="button"
                  onClick={this.handleReset}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#DCE5F4] bg-white text-[#0F1B3D] text-sm font-medium hover:bg-[#EEF3FB] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                  Tutup
                </button>
              )}
              <button
                type="button"
                onClick={this.handleReload}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl yc-brand-btn text-sm font-medium cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                {isChunkLoadError ? 'Muat Ulang Paksa' : 'Muat Ulang Halaman'}
              </button>
              <button
                type="button"
                onClick={this.handleGoHome}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#DCE5F4] bg-white text-[#0F1B3D] text-sm font-medium hover:bg-[#EEF3FB] cursor-pointer"
              >
                <Home className="w-4 h-4" />
                Kembali ke Beranda
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
