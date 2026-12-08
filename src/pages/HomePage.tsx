import { ArrowRight, CheckCircle2, Star } from 'lucide-react';
import { motion } from 'motion/react';
import type { AppRoute, BlogPost, CardProduct, ClientReview, SiteConfig } from '../types';
import { resolveAssetUrl } from '../utils/assets';
import { DarkMartLogoMark } from '../components/BrandLogo';
import { CardProductTile } from '../components/CardProductTile';
import { ResilientImage } from '../components/ResilientImage';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { VirtualCardVisual } from '../components/VirtualCardVisual';

interface HomePageProps {
  config: SiteConfig;
  products: CardProduct[];
  blogs: BlogPost[];
  reviews: ClientReview[];
  onNavigate: (route: AppRoute) => void;
  onBuyCard: (product: CardProduct, quantity: number) => void;
  onOpenBlog: (blog: BlogPost) => void;
  buyingId: string | null;
}

function getInitials(name: string): string {
  const parts = (name || 'DM').trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'DM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function HomePage({
  config,
  products,
  blogs,
  reviews,
  onNavigate,
  onBuyCard,
  onOpenBlog,
  buyingId,
}: HomePageProps) {
  const featured = products.filter((p) => p.featured && p.isActive).slice(0, 6);
  const displayCards = featured.length > 0 ? featured : products.filter((p) => p.isActive).slice(0, 6);
  const displayBlogs = blogs.filter((b) => b.published).slice(0, 6);
  const activeReviews = reviews.filter((r) => r.isActive);
  const reviewTrack = activeReviews.length > 0 ? [...activeReviews, ...activeReviews] : [];

  const primaryHeroCard = displayCards[0] || {
    network: 'VISA',
    category: 'Visa Prepaid',
    cardBalance: 100,
    styleTheme: 'emerald' as const,
  };
  const secondaryHeroCard = displayCards[1] || {
    network: 'MASTERCARD',
    category: 'Mastercard',
    cardBalance: 250,
    styleTheme: 'obsidian' as const,
  };

  const heroImage = resolveAssetUrl(config.heroImageUrl);
  const aboutImage = resolveAssetUrl(config.aboutImageUrl);
  const founderImage = resolveAssetUrl(config.teamFounder.imageUrl);
  const directorImage = resolveAssetUrl(config.teamDirector.imageUrl);

  const visibleStats = config.showHeroStats
    ? config.heroStats.filter((s) => s.value.trim() || s.label.trim())
    : [];

  return (
    <div className="bg-architectural-grid">
      {/* ==================== 1. HERO SECTION ==================== */}
      <section className="relative overflow-hidden border-b border-white/[0.07]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-[-10%] w-[520px] h-[520px] rounded-full blur-[130px] opacity-20"
          style={{ background: 'radial-gradient(circle, var(--accent) 0%, transparent 70%)' }}
        />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 sm:py-22 lg:py-26">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
            {/* Left Copy */}
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6 space-y-6"
            >
              {config.heroEyebrow && (
                <p
                  className="text-xs font-semibold uppercase tracking-[0.22em]"
                  style={{ color: 'var(--accent-light)' }}
                >
                  {config.heroEyebrow}
                </p>
              )}

              <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.5rem] font-bold tracking-tight text-[#F8FAFC] leading-[1.06]">
                {config.heroHeadline}
              </h1>

              {config.heroSubtitle && (
                <p className="text-base sm:text-lg text-[#94A3B8] leading-relaxed max-w-xl">
                  {config.heroSubtitle}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-3.5 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('cards')}
                  className="btn-accent px-6 py-3.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
                >
                  {config.heroPrimaryCta || 'Browse Virtual Cards'}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('add-funds')}
                  className="px-6 py-3.5 rounded-lg border border-white/15 bg-white/[0.03] hover:bg-white/[0.07] hover:border-white/28 text-sm font-semibold text-[#F1F5F9] transition-colors cursor-pointer"
                >
                  {config.heroSecondaryCta || 'Fund Wallet via RedotPay'}
                </button>
              </div>

              {visibleStats.length > 0 && (
                <div className="pt-6 grid grid-cols-2 sm:grid-cols-4 gap-5 border-t border-white/[0.08]">
                  {visibleStats.map((stat, idx) => (
                    <div key={`${stat.label}-${idx}`}>
                      <div className="font-mono text-xl font-bold tabular-nums text-[#F8FAFC]">
                        {stat.value}
                      </div>
                      <div className="text-xs text-[#94A3B8] mt-0.5">{stat.label}</div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Right Visual: Custom Admin Image OR 3D Floating Virtual Card Monolith */}
            <motion.div
              initial={{ opacity: 0, y: 22 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.65, delay: 0.08, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <Tilt3DCard maxTilt={6} className="rounded-2xl">
                {heroImage ? (
                  <div className="relative rounded-2xl border border-white/12 overflow-hidden bg-[#0B1017] shadow-[0_32px_90px_rgba(0,0,0,0.75)]">
                    <ResilientImage
                      src={heroImage}
                      alt={config.heroCardLabel || config.brandName}
                      logoImageUrl={config.logoImageUrl}
                      className="w-full aspect-[4/3] object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#06090D] via-transparent to-transparent" />
                    {(config.heroCardLabel || config.heroCardSublabel) && (
                      <div className="absolute inset-x-0 bottom-0 p-6">
                        {config.heroCardLabel && (
                          <div className="font-display text-lg font-semibold text-white">
                            {config.heroCardLabel}
                          </div>
                        )}
                        {config.heroCardSublabel && (
                          <div className="text-xs text-[#CBD5E1] mt-0.5">
                            {config.heroCardSublabel}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="relative rounded-2xl border border-white/[0.11] bg-gradient-to-br from-[#121A26] via-[#0B1018] to-[#06090D] p-7 sm:p-10 shadow-[0_32px_90px_rgba(0,0,0,0.78)] overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -top-20 -right-16 w-64 h-64 rounded-full blur-3xl opacity-25"
                      style={{
                        background: 'radial-gradient(circle, var(--accent) 0%, transparent 70%)',
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute -bottom-24 -left-16 w-64 h-64 rounded-full blur-3xl opacity-15 bg-slate-300"
                    />

                    {/* Stacked Dual 3D Virtual Cards */}
                    <div className="relative py-4 sm:py-6">
                      <div className="w-[84%] ml-auto -mb-20 sm:-mb-24 opacity-80 rotate-[4deg] translate-x-2">
                        <VirtualCardVisual
                          network={secondaryHeroCard.network}
                          category={secondaryHeroCard.category}
                          balance={secondaryHeroCard.cardBalance}
                          theme={secondaryHeroCard.styleTheme}
                          imageUrl={'imageUrl' in secondaryHeroCard ? secondaryHeroCard.imageUrl : ''}
                          brandName={config.brandName}
                          logoImageUrl={config.logoImageUrl}
                          cardNumber="••••  ••••  ••••  9042"
                          expiry="08/30"
                        />
                      </div>
                      <div className="relative z-10 w-[88%] -rotate-[2deg]">
                        <VirtualCardVisual
                          network={primaryHeroCard.network}
                          category={primaryHeroCard.category}
                          balance={primaryHeroCard.cardBalance}
                          theme={primaryHeroCard.styleTheme}
                          imageUrl={'imageUrl' in primaryHeroCard ? primaryHeroCard.imageUrl : ''}
                          brandName={config.brandName}
                          logoImageUrl={config.logoImageUrl}
                          cardNumber="••••  ••••  ••••  4829"
                          expiry="12/29"
                        />
                      </div>
                    </div>

                    {(config.heroCardLabel || config.heroCardSublabel) && (
                      <div className="relative z-10 mt-6 pt-5 border-t border-white/[0.08] flex items-center justify-between gap-4">
                        <div>
                          {config.heroCardLabel && (
                            <div className="font-display text-base font-semibold text-[#F1F5F9]">
                              {config.heroCardLabel}
                            </div>
                          )}
                          {config.heroCardSublabel && (
                            <div className="text-xs text-[#94A3B8] mt-0.5">
                              {config.heroCardSublabel}
                            </div>
                          )}
                        </div>
                        <DarkMartLogoMark
                          logoImageUrl={config.logoImageUrl}
                          brandName={config.brandName}
                          className="w-9 h-9 shrink-0 opacity-90"
                        />
                      </div>
                    )}
                  </div>
                )}
              </Tilt3DCard>
            </motion.div>
          </div>
        </div>
      </section>

      {/* ==================== 2. FEATURED VIRTUAL CARDS ==================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            {config.featuredKicker && (
              <p
                className="text-xs font-semibold uppercase tracking-[0.2em]"
                style={{ color: 'var(--accent-light)' }}
              >
                {config.featuredKicker}
              </p>
            )}
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
              {config.featuredHeading}
            </h2>
            {config.featuredSubtitle && (
              <p className="text-sm sm:text-base text-[#94A3B8] max-w-2xl">
                {config.featuredSubtitle}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={() => onNavigate('cards')}
            className="inline-flex items-center gap-2 text-sm font-semibold transition-colors cursor-pointer shrink-0"
            style={{ color: 'var(--accent-light)' }}
          >
            {config.viewAllCardsLabel || 'View All Cards'}
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        {displayCards.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayCards.map((product) => (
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
          <div className="surface-3d rounded-2xl border border-white/[0.08] p-12 text-center text-sm text-[#94A3B8]">
            {config.emptyCardsText}
          </div>
        )}
      </section>

      {/* ==================== 3. SERVICES SECTION ==================== */}
      {config.services.length > 0 && (
        <section className="border-y border-white/[0.07] bg-[#080C12]/70">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
            <div className="max-w-2xl space-y-2 mb-12">
              {config.servicesKicker && (
                <p
                  className="text-xs font-semibold uppercase tracking-[0.2em]"
                  style={{ color: 'var(--accent-light)' }}
                >
                  {config.servicesKicker}
                </p>
              )}
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
                {config.servicesHeading}
              </h2>
              {config.servicesSubtitle && (
                <p className="text-sm sm:text-base text-[#94A3B8] leading-relaxed">
                  {config.servicesSubtitle}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10">
              {config.services.map((srv, idx) => (
                <div
                  key={`${srv.num}-${idx}`}
                  className="pt-6 border-t border-white/[0.1] space-y-2.5"
                >
                  <div
                    className="font-mono text-xs font-semibold tracking-widest"
                    style={{ color: 'var(--accent-light)' }}
                  >
                    {srv.num || String(idx + 1).padStart(2, '0')}
                  </div>
                  <h3 className="font-display text-lg font-semibold text-[#F1F5F9]">
                    {srv.title}
                  </h3>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">{srv.body}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==================== 4. ABOUT SECTION ==================== */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-5">
            {aboutImage ? (
              <div className="rounded-2xl border border-white/12 overflow-hidden bg-[#0B1017] shadow-[0_24px_70px_rgba(0,0,0,0.65)]">
                <ResilientImage
                  src={aboutImage}
                  alt={config.aboutTitle || config.brandName}
                  logoImageUrl={config.logoImageUrl}
                  className="w-full aspect-[4/3] object-cover"
                />
              </div>
            ) : (
              <Tilt3DCard maxTilt={5} className="rounded-2xl">
                <div className="relative rounded-2xl border border-white/[0.1] bg-gradient-to-br from-[#131C28] via-[#0B1018] to-[#06090D] p-10 flex flex-col justify-between min-h-[320px] shadow-[0_24px_70px_rgba(0,0,0,0.65)] overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -right-12 -top-12 w-48 h-48 rounded-full blur-3xl opacity-25"
                    style={{
                      background: 'radial-gradient(circle, var(--accent) 0%, transparent 70%)',
                    }}
                  />
                  <div className="relative z-10 flex items-center gap-3">
                    <DarkMartLogoMark
                      logoImageUrl={config.logoImageUrl}
                      brandName={config.brandName}
                      className="w-14 h-14"
                    />
                    <div>
                      <div className="font-display text-2xl font-bold text-[#F8FAFC]">
                        {config.brandName}
                      </div>
                      <div className="text-xs text-[#94A3B8]">{config.tagline}</div>
                    </div>
                  </div>
                  <div className="relative z-10 pt-8 border-t border-white/[0.08] space-y-2">
                    <div
                      className="text-xs font-semibold uppercase tracking-[0.2em]"
                      style={{ color: 'var(--accent-light)' }}
                    >
                      {config.aboutKicker || 'Who We Are'}
                    </div>
                    <p className="text-sm text-[#CBD5E1] leading-relaxed">
                      {config.footerDescription}
                    </p>
                  </div>
                </div>
              </Tilt3DCard>
            )}
          </div>

          <div className="lg:col-span-7 space-y-6">
            {config.aboutKicker && (
              <p
                className="text-xs font-semibold uppercase tracking-[0.2em]"
                style={{ color: 'var(--accent-light)' }}
              >
                {config.aboutKicker}
              </p>
            )}
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
              {config.aboutTitle}
            </h2>
            <p className="text-base text-[#94A3B8] leading-relaxed whitespace-pre-line">
              {config.aboutBody}
            </p>

            {config.aboutHighlights.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {config.aboutHighlights.map((item, idx) => (
                  <div
                    key={`${item.title}-${idx}`}
                    className="rounded-xl border border-white/[0.08] bg-white/[0.02] p-4 space-y-1.5"
                  >
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#F1F5F9]">
                      <CheckCircle2
                        className="w-4 h-4 shrink-0"
                        style={{ color: 'var(--accent-light)' }}
                      />
                      <span>{item.title}</span>
                    </div>
                    <p className="text-xs text-[#94A3B8] leading-relaxed">{item.body}</p>
                  </div>
                ))}
              </div>
            )}

            {config.aboutCtaLabel && (
              <div className="pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-white/15 bg-white/[0.03] hover:bg-white/[0.07] text-sm font-medium text-[#F1F5F9] transition-colors cursor-pointer"
                >
                  {config.aboutCtaLabel}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ==================== 5. EXECUTIVE LEADERSHIP (HOME ONLY) ==================== */}
      {config.showTeamSection && (
        <section className="border-t border-white/[0.07] max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="max-w-2xl space-y-2 mb-12">
            {config.teamKicker && (
              <p
                className="text-xs font-semibold uppercase tracking-[0.2em]"
                style={{ color: 'var(--accent-light)' }}
              >
                {config.teamKicker}
              </p>
            )}
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
              {config.teamHeading}
            </h2>
            {config.teamSubtitle && (
              <p className="text-sm sm:text-base text-[#94A3B8]">{config.teamSubtitle}</p>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {[
              { member: config.teamFounder, img: founderImage },
              { member: config.teamDirector, img: directorImage },
            ].map(({ member, img }, idx) => (
              <article
                key={`${member.name}-${idx}`}
                className="surface-3d rounded-2xl border border-white/[0.09] p-6 sm:p-7 flex flex-col sm:flex-row items-start sm:items-center gap-6"
              >
                {img ? (
                  <ResilientImage
                    src={img}
                    alt={member.name}
                    logoImageUrl={config.logoImageUrl}
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl object-cover border border-white/12 shrink-0"
                  />
                ) : (
                  <div
                    className="w-24 h-24 sm:w-28 sm:h-28 rounded-xl border border-white/14 bg-gradient-to-br from-[#1B2533] via-[#101722] to-[#080C12] flex items-center justify-center shrink-0 shadow-inner"
                    aria-hidden="true"
                  >
                    <span
                      className="font-display text-2xl sm:text-3xl font-bold tracking-tight"
                      style={{ color: 'var(--accent-light)' }}
                    >
                      {getInitials(member.name)}
                    </span>
                  </div>
                )}
                <div className="space-y-1.5 min-w-0">
                  <div
                    className="text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--accent-light)' }}
                  >
                    {member.role}
                  </div>
                  <h3 className="font-display text-xl font-bold text-[#F8FAFC]">{member.name}</h3>
                  <p className="text-sm text-[#94A3B8] leading-relaxed">{member.bio}</p>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* ==================== 6. VERIFIED BUYER REVIEWS MARQUEE ==================== */}
      {reviewTrack.length > 0 && (
        <section className="border-y border-white/[0.07] bg-[#080C12]/80 py-20 overflow-hidden">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-10 space-y-2">
            {config.reviewsKicker && (
              <p
                className="text-xs font-semibold uppercase tracking-[0.2em]"
                style={{ color: 'var(--accent-light)' }}
              >
                {config.reviewsKicker}
              </p>
            )}
            <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
              {config.reviewsHeading}
            </h2>
          </div>

          <div className="marquee-container relative w-full overflow-hidden">
            <div className="marquee-track-left-slow flex gap-5 px-4">
              {reviewTrack.map((rev, idx) => (
                <article
                  key={`${rev.id}-${idx}`}
                  className="surface-3d w-[340px] sm:w-[380px] shrink-0 rounded-2xl border border-white/[0.09] p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-0.5">
                        {Array.from({ length: Math.min(5, Math.max(1, rev.rating)) }).map(
                          (_, s) => (
                            <Star
                              key={s}
                              className="w-3.5 h-3.5 fill-current"
                              style={{ color: 'var(--accent-light)' }}
                            />
                          )
                        )}
                      </div>
                      {rev.cardUsed && (
                        <span className="text-[11px] font-mono text-[#94A3B8] truncate max-w-[180px]">
                          {rev.cardUsed}
                        </span>
                      )}
                    </div>
                    <p className="text-sm text-[#CBD5E1] leading-relaxed">“{rev.comment}”</p>
                  </div>
                  <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-[#F1F5F9]">{rev.clientName}</div>
                      <div className="text-xs text-[#64748B]">{rev.role}</div>
                    </div>
                    <span className="text-xs text-[#94A3B8]">{rev.country}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* ==================== 7. BUYER REACTION BLOGS (6 CARDS) ==================== */}
      {displayBlogs.length > 0 && (
        <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-20 pb-8">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
            <div className="space-y-2">
              {config.blogKicker && (
                <p
                  className="text-xs font-semibold uppercase tracking-[0.2em]"
                  style={{ color: 'var(--accent-light)' }}
                >
                  {config.blogKicker}
                </p>
              )}
              <h2 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
                {config.blogHeading}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('blog')}
              className="inline-flex items-center gap-2 text-sm font-semibold cursor-pointer shrink-0"
              style={{ color: 'var(--accent-light)' }}
            >
              {config.readAllStoriesLabel || 'Read All Stories'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayBlogs.map((post) => (
              <article
                key={post.id}
                onClick={() => onOpenBlog(post)}
                className="surface-3d group rounded-2xl border border-white/[0.09] hover:border-white/[0.18] overflow-hidden flex flex-col cursor-pointer transition-colors"
              >
                <div className="aspect-[16/10] w-full overflow-hidden bg-[#0B1017]">
                  <ResilientImage
                    src={post.coverImage}
                    alt={post.title}
                    logoImageUrl={config.logoImageUrl}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                </div>
                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                      <span
                        className="font-medium"
                        style={{ color: 'var(--accent-light)' }}
                      >
                        {post.category}
                      </span>
                      <span>{post.readTime}</span>
                    </div>
                    <h3 className="font-display text-lg font-semibold text-[#F1F5F9] leading-snug group-hover:text-white">
                      {post.title}
                    </h3>
                    <p className="text-sm text-[#94A3B8] leading-relaxed line-clamp-2">
                      {post.excerpt}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between text-xs text-[#64748B]">
                    <span className="text-[#CBD5E1] font-medium truncate">{post.author}</span>
                    <span className="shrink-0">{post.publishedDate}</span>
                  </div>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
