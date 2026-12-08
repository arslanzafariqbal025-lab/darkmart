import type { CardProduct, SiteConfig } from '../types';
import { CardProductTile } from '../components/CardProductTile';

interface CardsPageProps {
  config: SiteConfig;
  products: CardProduct[];
  onBuyCard: (product: CardProduct, quantity: number) => void;
  buyingId: string | null;
}

export function CardsPage({ config, products, onBuyCard, buyingId }: CardsPageProps) {
  const activeProducts = products.filter((p) => p.isActive);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
      <div className="max-w-2xl space-y-2.5 mb-12">
        {config.cardsPageKicker && (
          <p
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: 'var(--accent-light)' }}
          >
            {config.cardsPageKicker}
          </p>
        )}
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F8FAFC]">
          {config.cardsPageHeading || config.featuredHeading}
        </h1>
        {config.cardsPageSubtitle && (
          <p className="text-base text-[#94A3B8] leading-relaxed">{config.cardsPageSubtitle}</p>
        )}
      </div>

      {activeProducts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {activeProducts.map((product) => (
            <CardProductTile
              key={product.id}
              product={product}
              config={config}
              onBuy={onBuyCard}
              buying={buyingId === product.id}
            />
          ))}
        </div>
      ) : (
        <div className="surface-3d rounded-2xl border border-white/[0.08] p-16 text-center text-sm text-[#94A3B8]">
          {config.emptyCardsText}
        </div>
      )}
    </div>
  );
}
