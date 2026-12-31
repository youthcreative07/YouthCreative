import React, { useEffect, useState } from 'react';
import { generateQrDataUrl } from '../lib/qrCheckin';

interface QrCodeImageProps {
  value: string;
  size?: number;
  darkColor?: string;
  lightColor?: string;
  alt?: string;
  className?: string;
}

export const QrCodeImage: React.FC<QrCodeImageProps> = ({
  value,
  size = 104,
  darkColor = '#0F1B3D',
  lightColor = '#FFFFFF',
  alt = 'Kode QR Check-in tamu',
  className = '',
}) => {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let cancelled = false;
    const clean = value.trim();
    if (!clean) {
      setDataUrl('');
      return;
    }

    const renderWidth = Math.max(180, Math.round(size * 2.5));
    void generateQrDataUrl(clean, {
      width: renderWidth,
      margin: 2,
      darkColor,
      lightColor,
    })
      .then((url) => {
        if (!cancelled) setDataUrl(url);
      })
      .catch(() => {
        if (!cancelled) setDataUrl('');
      });

    return () => {
      cancelled = true;
    };
  }, [value, size, darkColor, lightColor]);

  if (!dataUrl) {
    return (
      <div
        className={`rounded bg-[#F1F5FB] animate-pulse ${className}`}
        style={{ width: size, height: size }}
        aria-label={alt}
      />
    );
  }

  return (
    <img
      src={dataUrl}
      width={size}
      height={size}
      alt={alt}
      draggable={false}
      className={`block select-none ${className}`}
      style={{ width: size, height: size }}
    />
  );
};
