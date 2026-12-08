import { useEffect, useState } from 'react';
import { resolveAssetUrl } from '../utils/assets';
import { DarkMartLogoMark } from './BrandLogo';

interface ResilientImageProps {
  src?: string;
  alt: string;
  className?: string;
  fallbackLabel?: string;
  logoImageUrl?: string;
}

export function ResilientImage({
  src,
  alt,
  className = '',
  fallbackLabel,
  logoImageUrl,
}: ResilientImageProps) {
  const resolved = resolveAssetUrl(src);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [resolved]);

  if (!resolved || failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-gradient-to-br from-[#131B26] via-[#0C1219] to-[#06090D] text-[#8FA0B5] p-6 ${className}`}
        role="img"
        aria-label={alt}
      >
        <DarkMartLogoMark logoImageUrl={logoImageUrl} className="w-10 h-10 opacity-80 mb-2" />
        {fallbackLabel && (
          <span className="text-xs text-center font-medium text-[#94A3B8]">
            {fallbackLabel}
          </span>
        )}
      </div>
    );
  }

  return (
    <img
      src={resolved}
      alt={alt}
      referrerPolicy="no-referrer"
      loading="lazy"
      onError={() => setFailed(true)}
      className={className}
    />
  );
}
