import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  Camera,
  CameraOff,
  CheckCircle2,
  ImageUp,
  Loader2,
  QrCode,
  Search,
  UserPlus,
  X,
} from 'lucide-react';
import type { MockClientGuest } from '../../data/mockData';
import {
  decodeQrFromImageFile,
  decodeQrFromVideoFrame,
  findMatchingGuestForQr,
  parseGuestQrPayload,
} from '../../lib/qrCheckin';

type ScanResultState =
  | { kind: 'success'; guestName: string; group?: string; time: string }
  | { kind: 'duplicate'; guestName: string; time?: string }
  | { kind: 'unlisted'; guestName: string; slug: string }
  | { kind: 'error'; message: string };

interface QrCheckinScannerPanelProps {
  eventSlug: string;
  guests: MockClientGuest[];
  onCheckinGuest: (guest: MockClientGuest) => Promise<boolean>;
  onCreateAndCheckinWalkin: (guestName: string) => Promise<boolean>;
}

function playCheckinChime(): void {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(660, ctx.currentTime);
    osc.frequency.setValueAtTime(880, ctx.currentTime + 0.08);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
    osc.onended = () => {
      void ctx.close().catch(() => {});
    };
  } catch {
    // Ignore audio errors on restricted devices
  }
}

export const QrCheckinScannerPanel: React.FC<QrCheckinScannerPanelProps> = ({
  eventSlug,
  guests,
  onCheckinGuest,
  onCreateAndCheckinWalkin,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const rafRef = useRef<number | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const lastDecodedRef = useRef<{ value: string; at: number }>({ value: '', at: 0 });
  const processingRef = useRef(false);

  const [cameraActive, setCameraActive] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const [decodingFile, setDecodingFile] = useState(false);
  const [processingScan, setProcessingScan] = useState(false);
  const [addingWalkin, setAddingWalkin] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [result, setResult] = useState<ScanResultState | null>(null);

  const stopCamera = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
    setCameraStarting(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const handleDecodedPayload = useCallback(
    async (rawText: string) => {
      const cleaned = rawText.trim();
      if (!cleaned || processingRef.current) return;

      processingRef.current = true;
      setProcessingScan(true);
      try {
        const parsed = parseGuestQrPayload(cleaned);
        if (!parsed.valid || !parsed.guestName) {
          setResult({
            kind: 'error',
            message: 'Format kode QR tidak dikenali. Pastikan memindai QR dari undangan ini.',
          });
          return;
        }

        if (
          parsed.slug &&
          eventSlug &&
          parsed.slug.toLowerCase() !== eventSlug.trim().toLowerCase()
        ) {
          setResult({
            kind: 'error',
            message: `QR ini milik undangan lain (/${parsed.slug}), bukan acara ini (/${eventSlug}).`,
          });
          return;
        }

        const matched = findMatchingGuestForQr(guests, parsed);
        if (!matched) {
          if (parsed.source === 'yc-v1' || parsed.source === 'url' || parsed.source === 'legacy') {
            setResult({
              kind: 'unlisted',
              guestName: parsed.guestName,
              slug: parsed.slug || eventSlug,
            });
          } else {
            setResult({
              kind: 'error',
              message: `Tamu "${parsed.guestName}" tidak ditemukan di daftar tamu acara ini.`,
            });
          }
          return;
        }

        if (matched.checkedIn) {
          setResult({
            kind: 'duplicate',
            guestName: matched.name,
            time: matched.checkedInAt,
          });
          return;
        }

        const ok = await onCheckinGuest(matched);
        if (ok) {
          const timeNow =
            new Date().toLocaleTimeString('id-ID', {
              hour: '2-digit',
              minute: '2-digit',
            }) + ' WIB';
          playCheckinChime();
          setResult({
            kind: 'success',
            guestName: matched.name,
            group: matched.group,
            time: timeNow,
          });
        } else {
          setResult({
            kind: 'error',
            message: `Gagal menyimpan status check-in untuk ${matched.name}. Coba lagi.`,
          });
        }
      } finally {
        processingRef.current = false;
        setProcessingScan(false);
      }
    },
    [eventSlug, guests, onCheckinGuest]
  );

  const handleDecodedRef = useRef(handleDecodedPayload);
  handleDecodedRef.current = handleDecodedPayload;

  const startCamera = async () => {
    setCameraError('');
    setResult(null);

    if (typeof navigator === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setCameraError(
        'Browser ini tidak mendukung akses kamera langsung. Gunakan tombol Scan dari Foto atau input manual.'
      );
      return;
    }

    setCameraStarting(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      const video = videoRef.current;
      if (!video) {
        stopCamera();
        return;
      }
      video.srcObject = stream;
      await video.play();

      setCameraActive(true);
      setCameraStarting(false);

      let lastTick = 0;
      const scanLoop = (now: number) => {
        if (!streamRef.current) return;
        if (now - lastTick >= 140 && videoRef.current && canvasRef.current && !processingRef.current) {
          lastTick = now;
          const decoded = decodeQrFromVideoFrame(videoRef.current, canvasRef.current);
          if (decoded) {
            const prev = lastDecodedRef.current;
            const cooldownElapsed = now - prev.at > 2200 || decoded !== prev.value;
            if (cooldownElapsed) {
              lastDecodedRef.current = { value: decoded, at: now };
              void handleDecodedRef.current(decoded);
            }
          }
        }
        rafRef.current = requestAnimationFrame(scanLoop);
      };
      rafRef.current = requestAnimationFrame(scanLoop);
    } catch (err) {
      stopCamera();
      const name = err instanceof DOMException ? err.name : '';
      if (name === 'NotAllowedError' || name === 'PermissionDeniedError') {
        setCameraError(
          'Izin kamera ditolak. Izinkan akses kamera di browser atau gunakan tombol Scan dari Foto.'
        );
      } else if (name === 'NotFoundError' || name === 'DevicesNotFoundError') {
        setCameraError(
          'Kamera tidak ditemukan pada perangkat ini. Gunakan tombol Scan dari Foto.'
        );
      } else {
        setCameraError(
          'Kamera tidak bisa dibuka (pastikan halaman dibuka lewat HTTPS). Gunakan Scan dari Foto sebagai alternatif.'
        );
      }
    }
  };

  const handleUploadQrImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setDecodingFile(true);
    setCameraError('');
    setResult(null);
    try {
      const decoded = await decodeQrFromImageFile(file);
      if (!decoded) {
        setResult({
          kind: 'error',
          message:
            'Tidak ditemukan kode QR yang terbaca pada gambar tersebut. Coba foto ulang lebih dekat & terang.',
        });
        return;
      }
      await handleDecodedPayload(decoded);
    } catch {
      setResult({
        kind: 'error',
        message: 'Gagal membaca file gambar QR. Pastikan format JPG, PNG, atau WebP.',
      });
    } finally {
      setDecodingFile(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = manualCode.trim();
    if (!text) return;
    await handleDecodedPayload(text);
    setManualCode('');
  };

  return (
    <div className="space-y-4">
      {/* Scanner Viewport */}
      <div className="relative aspect-video max-h-72 w-full rounded-2xl overflow-hidden bg-gradient-to-b from-[#0F1B3D] to-[#192D73] border border-[#2352C4]/35 flex flex-col items-center justify-center text-white text-center shadow-[0_12px_30px_-8px_rgba(15,27,61,0.3)]">
        <video
          ref={videoRef}
          muted
          playsInline
          className={`absolute inset-0 w-full h-full object-cover ${cameraActive ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
        />
        <canvas ref={canvasRef} className="hidden" />

        {cameraActive ? (
          <>
            <div className="relative z-10 pointer-events-none flex flex-col items-center gap-3">
              <div className="w-40 h-40 sm:w-44 sm:h-44 rounded-2xl border-2 border-[#89B0FF] shadow-[0_0_0_9999px_rgba(15,27,61,0.45)] relative">
                <div className="w-full h-0.5 bg-[#89B0FF] absolute top-1/2 -translate-y-1/2 animate-pulse" />
              </div>
              <span className="px-3 py-1 rounded-full bg-[#0F1B3D]/80 text-[11px] font-medium text-[#DCE8FF] backdrop-blur-sm">
                {processingScan ? 'Memverifikasi tamu...' : 'Arahkan kamera ke kode QR tamu'}
              </span>
            </div>
            <button
              type="button"
              onClick={stopCamera}
              className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-[11px] font-semibold cursor-pointer shadow-md"
            >
              <CameraOff className="w-3.5 h-3.5" />
              <span>Tutup Kamera</span>
            </button>
          </>
        ) : (
          <div className="relative z-10 p-6 flex flex-col items-center justify-center space-y-3">
            <div className="w-24 h-24 rounded-2xl border-2 border-dashed border-[#89B0FF] relative flex items-center justify-center">
              <div className="w-full h-0.5 bg-[#89B0FF] absolute top-1/2 -translate-y-1/2 animate-pulse" />
              <QrCode className="w-10 h-10 text-[#DCE8FF] opacity-85" />
            </div>

            <div className="space-y-1 max-w-sm">
              <p className="text-xs font-semibold text-[#DCE8FF]">
                Kamera Scanner QR Meja Penerima Tamu
              </p>
              <p className="text-[11px] text-[#B7C8EA]">
                Scan QR E-Ticket tamu langsung lewat kamera HP atau unggah screenshot QR.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              <button
                type="button"
                disabled={cameraStarting || decodingFile}
                onClick={() => void startCamera()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white hover:bg-[#EEF3FB] text-[#0F1B3D] text-xs font-bold transition-all cursor-pointer shadow-[0_6px_16px_-4px_rgba(0,0,0,0.25)] disabled:opacity-60"
              >
                {cameraStarting ? (
                  <Loader2 className="w-3.5 h-3.5 text-[#2352C4] animate-spin" />
                ) : (
                  <Camera className="w-3.5 h-3.5 text-[#2352C4]" />
                )}
                <span>{cameraStarting ? 'Membuka Kamera...' : 'Buka Kamera Scanner'}</span>
              </button>

              <button
                type="button"
                disabled={cameraStarting || decodingFile}
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-white text-xs font-semibold transition-all cursor-pointer disabled:opacity-60"
              >
                {decodingFile ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <ImageUp className="w-3.5 h-3.5" />
                )}
                <span>{decodingFile ? 'Membaca Foto...' : 'Scan dari Foto'}</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => void handleUploadQrImage(e)}
                className="hidden"
              />
            </div>
          </div>
        )}
      </div>

      {/* Quick switch to upload while camera active */}
      {cameraActive && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={decodingFile}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#DCE5F4] bg-white hover:bg-[#EEF3FB] text-[11px] font-semibold text-[#192D73] cursor-pointer"
          >
            <ImageUp className="w-3.5 h-3.5" />
            <span>{decodingFile ? 'Membaca Foto...' : 'Atau Scan dari Foto QR'}</span>
          </button>
        </div>
      )}

      {cameraError && (
        <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-start gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>{cameraError}</span>
        </div>
      )}

      {/* Live Scan Result Card */}
      {result && (
        <div
          className={`p-3.5 rounded-xl border text-xs flex items-start justify-between gap-3 ${
            result.kind === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
              : result.kind === 'duplicate'
              ? 'bg-amber-50 border-amber-200 text-amber-900'
              : result.kind === 'unlisted'
              ? 'bg-[#EEF3FB] border-[#2352C4]/30 text-[#0F1B3D]'
              : 'bg-rose-50 border-rose-200 text-rose-900'
          }`}
        >
          <div className="flex items-start gap-2.5 min-w-0">
            {result.kind === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
            ) : result.kind === 'unlisted' ? (
              <UserPlus className="w-4 h-4 text-[#2352C4] shrink-0 mt-0.5" />
            ) : (
              <AlertTriangle
                className={`w-4 h-4 shrink-0 mt-0.5 ${
                  result.kind === 'duplicate' ? 'text-amber-700' : 'text-rose-600'
                }`}
              />
            )}
            <div className="space-y-1 min-w-0">
              {result.kind === 'success' && (
                <>
                  <p className="font-bold">Check-in Berhasil: {result.guestName}</p>
                  <p className="text-[11px] opacity-85">
                    {result.group ? `${result.group} • ` : ''}Masuk pukul {result.time}
                  </p>
                </>
              )}
              {result.kind === 'duplicate' && (
                <>
                  <p className="font-bold">Sudah Pernah Check-in: {result.guestName}</p>
                  <p className="text-[11px] opacity-85">
                    Tamu ini tercatat sudah masuk{result.time ? ` pukul ${result.time}` : ''}.
                  </p>
                </>
              )}
              {result.kind === 'unlisted' && (
                <>
                  <p className="font-bold">QR Valid, Belum Ada di Daftar: {result.guestName}</p>
                  <p className="text-[11px] text-[#52607D]">
                    QR berasal dari undangan acara ini, tetapi nama tamu belum ditambahkan ke buku tamu.
                  </p>
                  <button
                    type="button"
                    disabled={addingWalkin}
                    onClick={async () => {
                      setAddingWalkin(true);
                      try {
                        const ok = await onCreateAndCheckinWalkin(result.guestName);
                        if (ok) {
                          const timeNow =
                            new Date().toLocaleTimeString('id-ID', {
                              hour: '2-digit',
                              minute: '2-digit',
                            }) + ' WIB';
                          playCheckinChime();
                          setResult({
                            kind: 'success',
                            guestName: result.guestName,
                            group: 'Walk-in / QR Undangan',
                            time: timeNow,
                          });
                        } else {
                          setResult({
                            kind: 'error',
                            message: `Gagal mencatat tamu "${result.guestName}". Coba lagi.`,
                          });
                        }
                      } finally {
                        setAddingWalkin(false);
                      }
                    }}
                    className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg yc-brand-btn text-white text-[11px] font-semibold cursor-pointer disabled:opacity-60"
                  >
                    {addingWalkin ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <UserPlus className="w-3 h-3" />
                    )}
                    <span>Catat &amp; Check-in Tamu Ini</span>
                  </button>
                </>
              )}
              {result.kind === 'error' && <p className="font-medium">{result.message}</p>}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setResult(null)}
            className="p-1 rounded-md hover:bg-black/5 cursor-pointer shrink-0"
            aria-label="Tutup hasil scan"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Manual QR / Code Paste Input */}
      <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-[#52607D]/70" />
          <input
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            placeholder="Tempel kode QR / tautan undangan / ketik nama tamu lalu Enter..."
            className="w-full h-9 pl-9 pr-3 text-xs rounded-lg border border-[#DCE5F4] bg-[#F8FAFC] text-[#0F1B3D] placeholder-[#52607D]/60 focus:bg-white focus:outline-none focus:border-[#2352C4] focus:ring-2 focus:ring-[#2352C4]/15"
          />
        </div>
        <button
          type="submit"
          disabled={!manualCode.trim() || processingScan}
          className="h-9 px-3.5 rounded-lg yc-brand-btn text-white text-xs font-semibold shrink-0 cursor-pointer disabled:opacity-50"
        >
          Proses
        </button>
      </form>
    </div>
  );
};
