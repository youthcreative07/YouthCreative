import React, { useEffect, useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  objectPosition?: string;
  fallbackLabel?: string;
  fallbackBg?: string;
  fallbackText?: string;
  loading?: 'lazy' | 'eager';
  onClick?: () => void;
}

export const ResilientImage: React.FC<ResilientImageProps> = ({
  src,
  alt,
  className = '',
  style,
  objectPosition,
  fallbackLabel,
  fallbackBg = '#ECE9E1',
  fallbackText = '#5E584E',
  loading = 'lazy',
  onClick,
}) => {
  const [failed, setFailed] = useState(false);

  const trimmedSrc = src?.trim() ?? '';

  useEffect(() => {
    setFailed(false);
  }, [trimmedSrc]);

  if (!trimmedSrc || failed) {
    return (
      <div
        onClick={onClick}
        className={`flex flex-col items-center justify-center gap-2 text-center px-4 select-none ${className}`}
        style={{ backgroundColor: fallbackBg, color: fallbackText, ...style }}
        role="img"
        aria-label={alt}
      >
        <ImageIcon className="w-6 h-6 opacity-50" strokeWidth={1.5} />
        {fallbackLabel && (
          <span className="font-display text-lg tracking-wide opacity-80">{fallbackLabel}</span>
        )}
      </div>
    );
  }

  return (
    <img
      src={trimmedSrc}
      alt={alt}
      loading={loading}
      decoding="async"
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      onClick={onClick}
      className={className}
      style={objectPosition ? { objectPosition, ...style } : style}
    />
  );
};
