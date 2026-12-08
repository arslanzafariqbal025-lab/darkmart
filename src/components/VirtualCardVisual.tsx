import { useEffect, useId, useState } from 'react';
import type { CardStyleTheme } from '../types';
import { resolveAssetUrl } from '../utils/assets';
import { formatCurrency } from '../utils/image';
import { DarkMartLogoMark } from './BrandLogo';

const THEME_STYLES: Record<
  CardStyleTheme,
  { bg: string; accent: string; border: string; text: string; muted: string }
> = {
  obsidian: {
    bg: 'bg-gradient-to-br from-[#161F2C] via-[#0B1018] to-[#05080D]',
    accent: 'text-[#6EE7B7]',
    border: 'border-emerald-400/30',
    text: 'text-[#F1F5F9]',
    muted: 'text-[#94A3B8]',
  },
  emerald: {
    bg: 'bg-gradient-to-br from-[#0F3128] via-[#0A201A] to-[#05100D]',
    accent: 'text-[#6EE7B7]',
    border: 'border-emerald-400/40',
    text: 'text-[#ECFDF5]',
    muted: 'text-[#86B8A6]',
  },
  platinum: {
    bg: 'bg-gradient-to-br from-[#2B3442] via-[#19202B] to-[#0D1118]',
    accent: 'text-[#E2E8F0]',
    border: 'border-slate-300/30',
    text: 'text-[#F8FAFC]',
    muted: 'text-[#94A3B8]',
  },
  gold: {
    bg: 'bg-gradient-to-br from-[#3A2E19] via-[#211A0E] to-[#0C0A06]',
    accent: 'text-[#F3DDA9]',
    border: 'border-[#E8CA8C]/40',
    text: 'text-[#FAF6EC]',
    muted: 'text-[#CBB78E]',
  },
  crimson: {
    bg: 'bg-gradient-to-br from-[#38141F] via-[#200C13] to-[#0C0508]',
    accent: 'text-[#FDA4AF]',
    border: 'border-rose-400/35',
    text: 'text-[#FFF1F2]',
    muted: 'text-[#C4939D]',
  },
  slate: {
    bg: 'bg-gradient-to-br from-[#172844] via-[#0E1A2E] to-[#070C17]',
    accent: 'text-[#93C5FD]',
    border: 'border-blue-400/35',
    text: 'text-[#EFF6FF]',
    muted: 'text-[#8FA8CC]',
  },
  bronze: {
    bg: 'bg-gradient-to-br from-[#352318] via-[#1E140E] to-[#0D0907]',
    accent: 'text-[#ECC4A3]',
    border: 'border-[#BE8659]/40',
    text: 'text-[#FBF5F0]',
    muted: 'text-[#B89880]',
  },
};

interface VirtualCardVisualProps {
  network: string;
  category: string;
  balance: number;
  theme: CardStyleTheme;
  imageUrl?: string;
  brandName?: string;
  logoImageUrl?: string;
  cardNumber?: string;
  expiry?: string;
  cvv?: string;
  holderName?: string;
  compact?: boolean;
}

export function VirtualCardVisual({
  network,
  category,
  balance,
  theme,
  imageUrl,
  brandName = 'Dark Mart',
  logoImageUrl,
  cardNumber = '••••  ••••  ••••  4829',
  expiry = '12/29',
  cvv,
  holderName = 'PREPAID VIRTUAL',
  compact = false,
}: VirtualCardVisualProps) {
  const uid = useId().replace(/:/g, '');
  const resolvedImg = resolveAssetUrl(imageUrl);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [resolvedImg]);

  const s = THEME_STYLES[theme] || THEME_STYLES.obsidian;
  const hasCustomImage = Boolean(resolvedImg && !imgFailed);

  if (hasCustomImage) {
    return (
      <div
        className={`card-sheen relative w-full aspect-[1.586/1] rounded-xl border ${s.border} bg-[#0B1017] overflow-hidden select-none shadow-[0_18px_40px_rgba(0,0,0,0.55)]`}
      >
        <img
          src={resolvedImg}
          alt={`${category} ${formatCurrency(balance)} card`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#06090D]/88 via-[#06090D]/20 to-[#06090D]/55" />
        <div
          className={`relative z-10 h-full flex flex-col justify-between ${
            compact ? 'p-3.5' : 'p-4 sm:p-5'
          }`}
        >
          <div className="flex items-start justify-between gap-2">
            <span className="text-[11px] font-medium tracking-wide text-white/90 drop-shadow truncate">
              {category}
            </span>
            <span
              className="font-mono font-semibold tabular-nums text-sm sm:text-base drop-shadow"
              style={{ color: 'var(--accent-pale)' }}
            >
              {formatCurrency(balance)}
            </span>
          </div>
          <div className="flex items-end justify-between gap-2">
            <span className="font-mono tabular-nums text-[11px] sm:text-xs text-white/85 tracking-[0.12em] truncate drop-shadow">
              {cardNumber}
            </span>
            <span className="font-display font-bold tracking-wider text-[10px] sm:text-xs text-white/95 shrink-0 drop-shadow">
              {network}
            </span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`card-sheen relative w-full aspect-[1.586/1] rounded-xl border ${s.border} ${s.bg} ${
        compact ? 'p-4' : 'p-5'
      } flex flex-col justify-between select-none shadow-[0_18px_40px_rgba(0,0,0,0.55)]`}
    >
      <div
        className="absolute inset-0 opacity-[0.06] pointer-events-none rounded-xl"
        style={{
          backgroundImage:
            'repeating-linear-gradient(125deg, #ffffff 0px, #ffffff 1px, transparent 1px, transparent 4px)',
        }}
      />
      <div
        aria-hidden="true"
        className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-white/30 to-transparent pointer-events-none"
      />

      <div className="relative z-10 flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <DarkMartLogoMark
            logoImageUrl={logoImageUrl}
            brandName={brandName}
            className={compact ? 'w-5 h-5 shrink-0' : 'w-6 h-6 shrink-0'}
          />
          <span
            className={`font-display font-semibold tracking-tight truncate ${
              compact ? 'text-xs' : 'text-sm'
            } ${s.text}`}
          >
            {brandName}
          </span>
        </div>
        <div className="text-right shrink-0">
          <div
            className={`font-mono font-semibold tabular-nums ${
              compact ? 'text-sm' : 'text-base'
            } ${s.accent}`}
          >
            {formatCurrency(balance)}
          </div>
          {!compact && (
            <div className={`text-[10px] ${s.muted} leading-none mt-0.5 max-w-[120px] truncate`}>
              {category}
            </div>
          )}
        </div>
      </div>

      <div className="relative z-10 flex items-center gap-2.5 my-1">
        <svg
          viewBox="0 0 42 32"
          className={compact ? 'w-7 h-5' : 'w-9 h-7'}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={`chip-${uid}`} x1="0" y1="0" x2="42" y2="32">
              <stop offset="0%" stopColor="#F1F5F9" />
              <stop offset="50%" stopColor="#94A3B8" />
              <stop offset="100%" stopColor="#475569" />
            </linearGradient>
          </defs>
          <rect
            x="1"
            y="1"
            width="40"
            height="30"
            rx="5"
            fill={`url(#chip-${uid})`}
            stroke="rgba(0,0,0,0.4)"
            strokeWidth="1"
          />
          <path
            d="M1 11H14M28 11H41M1 21H14M28 21H41M14 1V31M28 1V31"
            stroke="rgba(0,0,0,0.34)"
            strokeWidth="1.1"
          />
        </svg>
        <svg
          viewBox="0 0 20 20"
          className={`w-4 h-4 ${s.muted} opacity-75`}
          fill="none"
          aria-hidden="true"
        >
          <path d="M6 13.5C7.6 11.9 7.6 8.1 6 6.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M9.5 15.5C12.2 12.8 12.2 7.2 9.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          <path d="M13 17.5C16.8 13.7 16.8 6.3 13 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
        </svg>
      </div>

      <div className="relative z-10 space-y-2">
        <div
          className={`font-mono tabular-nums tracking-[0.14em] truncate ${
            compact ? 'text-[11px]' : 'text-xs sm:text-sm'
          } ${s.text}`}
        >
          {cardNumber}
        </div>
        <div className="flex items-end justify-between gap-2">
          <div className="flex items-center gap-4 min-w-0">
            <div className="min-w-0">
              <div className={`text-[9px] ${s.muted} leading-none`}>Holder</div>
              <div className={`text-[10px] font-medium truncate max-w-[115px] mt-0.5 ${s.text}`}>
                {holderName}
              </div>
            </div>
            <div>
              <div className={`text-[9px] ${s.muted} leading-none`}>Valid Thru</div>
              <div className={`font-mono tabular-nums text-[10px] mt-0.5 ${s.text}`}>{expiry}</div>
            </div>
            {cvv && (
              <div>
                <div className={`text-[9px] ${s.muted} leading-none`}>CVV</div>
                <div className={`font-mono tabular-nums text-[10px] mt-0.5 ${s.accent}`}>{cvv}</div>
              </div>
            )}
          </div>
          <span
            className={`font-display font-bold tracking-wider shrink-0 ${
              compact ? 'text-[10px]' : 'text-xs'
            } ${s.accent}`}
          >
            {network}
          </span>
        </div>
      </div>
    </div>
  );
}
