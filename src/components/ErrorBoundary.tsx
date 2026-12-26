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
        <div className="min-h-screen bg-[#FAF9F6] text-[#181715] flex flex-col items-center justify-center p-6 text-center space-y-5">
          <div className="space-y-2 max-w-md">
            <p className="text-[11px] uppercase tracking-[0.2em] text-[#7D6540] font-medium">
              Terjadi Gangguan Tampilan
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-medium">
              Halaman Tidak Dapat Dimuat
            </h1>
            <p className="text-sm text-[#57524A] leading-relaxed">
              Ada kendala teknis sementara saat menampilkan halaman ini. Silakan muat ulang atau
              kembali ke beranda.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={this.handleReload}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#181715] text-[#FAF9F6] text-sm font-medium hover:bg-[#2F2D29] cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              Muat Ulang Halaman
            </button>
            <button
              type="button"
              onClick={this.handleGoHome}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#D8D1C6] bg-white text-sm font-medium hover:bg-[#EFECE5] cursor-pointer"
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
