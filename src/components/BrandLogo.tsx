import { useEffect, useId, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { resolveAssetUrl } from '../utils/assets';

interface LogoMarkProps {
  className?: string;
  logoImageUrl?: string;
  brandName?: string;
}

export function DarkMartLogoMark({
  className = 'w-9 h-9',
  logoImageUrl,
  brandName = 'Dark Mart',
}: LogoMarkProps) {
  const uid = useId().replace(/:/g, '');
  const accentGrad = `dmAccent-${uid}`;
  const coreGrad = `dmCore-${uid}`;
  const resolvedLogo = resolveAssetUrl(logoImageUrl);
  const [imgErr, setImgErr] = useState(false);

  useEffect(() => {
    setImgErr(false);
  }, [resolvedLogo]);

  if (resolvedLogo && !imgErr) {
    return (
      <img
        src={resolvedLogo}
        alt={brandName}
        referrerPolicy="no-referrer"
        onError={() => setImgErr(true)}
        className={`${className} rounded-lg object-cover border border-white/15 bg-[#0B1017]`}
      />
    );
  }

  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={accentGrad} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="var(--accent-pale, #A7F3D0)" />
          <stop offset="50%" stopColor="var(--accent, #10B981)" />
          <stop offset="100%" stopColor="var(--accent-muted, #059669)" />
        </linearGradient>
        <linearGradient id={coreGrad} x1="12" y1="10" x2="52" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1B2533" />
          <stop offset="100%" stopColor="#06090D" />
        </linearGradient>
      </defs>
      {/* Outer beveled hexagonal shield */}
      <path
        d="M32 3.5L56 17.25V46.75L32 60.5L8 46.75V17.25L32 3.5Z"
        fill={`url(#${coreGrad})`}
        stroke={`url(#${accentGrad})`}
        strokeWidth="2.5"
      />
      {/* Inner architectural bevel */}
      <path
        d="M32 10L50 20.4V43.6L32 54L14 43.6V20.4L32 10Z"
        stroke="#E2E8F0"
        strokeOpacity="0.22"
        strokeWidth="1.15"
      />
      {/* Interlocking DM chamfered card monolith */}
      <path
        d="M21 21H31.5C37.85 21 43 25.92 43 32C43 38.08 37.85 43 31.5 43H21V21Z"
        stroke={`url(#${accentGrad})`}
        strokeWidth="3.2"
        strokeLinejoin="miter"
      />
      <path
        d="M27.5 27.5H31.2C34.1 27.5 36.4 29.5 36.4 32C36.4 34.5 34.1 36.5 31.2 36.5H27.5V27.5Z"
        fill={`url(#${accentGrad})`}
      />
      {/* Precision EMV notch */}
      <rect x="19.5" y="30.2" width="4.5" height="3.6" fill="#06090D" />
    </svg>
  );
}

interface OrbitalLoaderProps {
  visible: boolean;
  brandName?: string;
  logoImageUrl?: string;
  label?: string;
}

export function OrbitalLogoLoader({
  visible,
  brandName = 'Dark Mart',
  logoImageUrl,
  label = 'Loading',
}: OrbitalLoaderProps) {
  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="darkmart-orbital-loader"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#06090D]/96 backdrop-blur-lg"
          role="status"
          aria-live="polite"
        >
          {/* Ambient radial glow beneath 3D gyro */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute w-72 h-72 rounded-full blur-3xl opacity-35"
            style={{ background: 'radial-gradient(circle, var(--accent) 0%, transparent 70%)' }}
          />

          <div className="gyro-stage relative flex items-center justify-center w-44 h-44">
            {/* Outer segmented precision ring clockwise */}
            <svg
              viewBox="0 0 176 176"
              className="absolute inset-0 w-full h-full animate-orbit-cw"
              aria-hidden="true"
            >
              <circle
                cx="88"
                cy="88"
                r="80"
                fill="none"
                stroke="rgba(226, 232, 240, 0.1)"
                strokeWidth="1.4"
              />
              <circle
                cx="88"
                cy="88"
                r="80"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="2.8"
                strokeLinecap="round"
                strokeDasharray="130 375"
              />
              <circle cx="88" cy="8" r="3.5" fill="var(--accent-pale)" />
            </svg>

            {/* 3D Tilted X-Axis Gyro Ring */}
            <svg
              viewBox="0 0 176 176"
              className="absolute inset-2 w-[calc(100%-16px)] h-[calc(100%-16px)] animate-gyro-x"
              aria-hidden="true"
            >
              <circle
                cx="88"
                cy="88"
                r="74"
                fill="none"
                stroke="var(--accent-light)"
                strokeOpacity="0.55"
                strokeWidth="2.2"
                strokeDasharray="90 70 40 265"
              />
            </svg>

            {/* 3D Tilted Y-Axis Gyro Ring */}
            <svg
              viewBox="0 0 176 176"
              className="absolute inset-3 w-[calc(100%-24px)] h-[calc(100%-24px)] animate-gyro-y"
              aria-hidden="true"
            >
              <circle
                cx="88"
                cy="88"
                r="70"
                fill="none"
                stroke="#E2E8F0"
                strokeOpacity="0.4"
                strokeWidth="1.6"
                strokeDasharray="65 85 30 260"
              />
            </svg>

            {/* Inner counter-rotating reticle */}
            <svg
              viewBox="0 0 144 144"
              className="absolute inset-6 w-[calc(100%-48px)] h-[calc(100%-48px)] animate-orbit-ccw"
              aria-hidden="true"
            >
              <circle
                cx="72"
                cy="72"
                r="58"
                fill="none"
                stroke="var(--accent)"
                strokeOpacity="0.45"
                strokeWidth="1.6"
                strokeDasharray="32 32"
              />
            </svg>

            {/* Center 3D rotating emblem */}
            <div className="animate-emblem-3d relative z-10">
              <DarkMartLogoMark
                logoImageUrl={logoImageUrl}
                brandName={brandName}
                className="w-20 h-20 drop-shadow-[0_0_28px_var(--accent-glow)]"
              />
            </div>
          </div>

          <div className="relative z-10 mt-7 flex flex-col items-center gap-3">
            <span className="font-display text-xl font-semibold tracking-wide text-[#EEF2F6]">
              {brandName}
            </span>
            <div className="w-48 h-[2.5px] bg-white/10 rounded-full overflow-hidden">
              <div
                className="w-1/2 h-full animate-loader-bar"
                style={{
                  background:
                    'linear-gradient(90deg, transparent 0%, var(--accent-light) 50%, transparent 100%)',
                }}
              />
            </div>
            <span className="text-xs text-[#94A3B8] tracking-wider uppercase">{label}</span>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
