import React from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Error captured cleanly by fallback UI
  }

  private handleReload = () => {
    window.location.reload();
  };

  private handleGoHome = () => {
    window.location.assign('/');
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen yc-hero-ambient text-[#0F1B3D] flex flex-col items-center justify-center p-6 text-center space-y-5">
          <div className="space-y-2 max-w-md">
            <p className="text-[11px] font-mono-data uppercase tracking-[0.2em] text-[#2352C4] font-semibold">
              Terjadi Gangguan Tampilan
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium text-[#0F1B3D]">
              Halaman Tidak Dapat Dimuat
            </h1>
            <p className="text-sm text-[#52607D] leading-relaxed">
              Ada kendala teknis sementara saat menampilkan halaman ini. Silakan muat ulang atau
              kembali ke beranda.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl yc-brand-btn text-sm font-medium cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Muat Ulang Halaman
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#DCE5F4] bg-white text-[#0F1B3D] text-sm font-medium hover:bg-[#EEF3FB] cursor-pointer"
            >
              Kembali ke Beranda
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
