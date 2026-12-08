import { useState } from 'react';
import { Minus, Plus, ShoppingBag } from 'lucide-react';
import type { CardProduct, SiteConfig } from '../types';
import { formatCurrency } from '../utils/image';
import { Tilt3DCard } from './Tilt3DCard';
import { VirtualCardVisual } from './VirtualCardVisual';

interface CardProductTileProps {
  product: CardProduct;
  config: SiteConfig;
  onBuy: (product: CardProduct, quantity: number) => void;
  buying?: boolean;
}

export function CardProductTile({
  product,
  config,
  onBuy,
  buying = false,
}: CardProductTileProps) {
  const maxQty = Math.min(10, Math.max(0, product.availablePieces));
  const [qty, setQty] = useState(1);
  const effectiveQty = maxQty === 0 ? 1 : Math.min(qty, maxQty);

  const unitPrice = product.price;
  const totalDue = Math.round(unitPrice * effectiveQty * 100) / 100;
  const outOfStock = product.availablePieces <= 0;

  return (
    <article className="surface-3d group flex flex-col rounded-2xl border border-white/[0.09] hover:border-white/[0.18] transition-colors p-5">
      {/* 3D Floating Virtual Card Preview */}
      <Tilt3DCard maxTilt={8} className="rounded-xl">
        <VirtualCardVisual
          network={product.network}
          category={product.category}
          balance={product.cardBalance}
          theme={product.styleTheme}
          imageUrl={product.imageUrl}
          brandName={config.brandName}
          logoImageUrl={config.logoImageUrl}
        />
      </Tilt3DCard>

      {/* Meta Header */}
      <div className="mt-5 flex items-center justify-between gap-2 text-xs">
        <span
          className="font-medium tracking-wide truncate"
          style={{ color: 'var(--accent-light)' }}
        >
          {product.category}
        </span>
        <span
          className={`font-mono tabular-nums shrink-0 ${
            outOfStock ? 'text-rose-400' : 'text-[#94A3B8]'
          }`}
        >
          {outOfStock
            ? config.outOfStockLabel || 'Out of Stock'
            : `${product.availablePieces} ${config.availableLabel || 'available'}`}
        </span>
      </div>

      {/* Title & Description */}
      <h3 className="mt-1.5 font-display text-lg font-semibold text-[#F1F5F9] leading-snug">
        {product.title}
      </h3>
      {product.description && (
        <p className="mt-1.5 text-sm text-[#94A3B8] leading-relaxed line-clamp-2 flex-1">
          {product.description}
        </p>
      )}

      {/* Clean 2-Column Ledger: Balance | Price (zero extra fee column) */}
      <div className="mt-5 grid grid-cols-2 divide-x divide-white/[0.08] border-y border-white/[0.08] py-3">
        <div className="pr-3">
          <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
            {config.balanceLabel || 'Balance'}
          </div>
          <div className="mt-0.5 font-mono text-base font-semibold tabular-nums text-[#F1F5F9]">
            {formatCurrency(product.cardBalance)}
          </div>
        </div>
        <div className="pl-3 text-right">
          <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
            {config.priceLabel || 'Price'}
          </div>
          <div
            className="mt-0.5 font-mono text-base font-semibold tabular-nums"
            style={{ color: 'var(--accent-light)' }}
          >
            {formatCurrency(unitPrice)}
          </div>
        </div>
      </div>

      {/* Quantity Selector & Buy Action */}
      <div className="mt-4 flex items-center justify-between gap-3">
        <div className="inline-flex items-center rounded-lg border border-white/12 bg-[#080C12]">
          <button
            type="button"
            disabled={outOfStock || effectiveQty <= 1 || buying}
            onClick={() => setQty((prev) => Math.max(1, prev - 1))}
            aria-label="Decrease quantity"
            className="w-9 h-10 flex items-center justify-center text-[#CBD5E1] hover:text-white disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
          >
            <Minus className="w-3.5 h-3.5" />
          </button>
          <span className="w-8 text-center font-mono text-sm font-semibold tabular-nums text-[#F1F5F9]">
            {outOfStock ? 0 : effectiveQty}
          </span>
          <button
            type="button"
            disabled={outOfStock || effectiveQty >= maxQty || buying}
            onClick={() => setQty((prev) => Math.min(maxQty, prev + 1))}
            aria-label="Increase quantity"
            className="w-9 h-10 flex items-center justify-center text-[#CBD5E1] hover:text-white disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        <button
          type="button"
          disabled={outOfStock || buying}
          onClick={() => onBuy(product, effectiveQty)}
          className={`flex-1 h-10 px-4 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
            outOfStock
              ? 'bg-white/[0.05] text-[#64748B] border border-white/[0.08] cursor-not-allowed'
              : 'btn-accent cursor-pointer'
          }`}
        >
          <ShoppingBag className="w-4 h-4 shrink-0" />
          <span>
            {outOfStock
              ? config.outOfStockLabel || 'Out of Stock'
              : buying
                ? 'Processing...'
                : `${config.buyNowLabel || 'Buy Now'} · ${formatCurrency(totalDue)}`}
          </span>
        </button>
      </div>
    </article>
  );
}
