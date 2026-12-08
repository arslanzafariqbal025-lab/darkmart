import type { AppRoute, SiteConfig } from '../types';
import { isSafeHttpUrl } from '../utils/assets';
import { DarkMartLogoMark } from './BrandLogo';

interface FooterProps {
  onNavigate: (route: AppRoute) => void;
  config: SiteConfig;
}

export function Footer({ onNavigate, config }: FooterProps) {
  const socials: Array<{
    key: keyof SiteConfig['socialLinks'];
    label: string;
    href: string;
    icon: React.ReactNode;
  }> = [
    {
      key: 'facebook',
      label: 'Facebook',
      href: config.socialLinks.facebook,
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M13.5 22v-8.2h2.8l.4-3.2h-3.2V8.6c0-.9.3-1.6 1.6-1.6h1.7V4.1c-.3 0-1.3-.1-2.5-.1-2.5 0-4.1 1.5-4.1 4.2v2.4H7.5v3.2h2.7V22h3.3z" />
        </svg>
      ),
    },
    {
      key: 'instagram',
      label: 'Instagram',
      href: config.socialLinks.instagram,
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-none stroke-current" strokeWidth="1.9" aria-hidden="true">
          <rect x="3" y="3" width="18" height="18" rx="5" />
          <circle cx="12" cy="12" r="4" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      ),
    },
    {
      key: 'youtube',
      label: 'YouTube',
      href: config.socialLinks.youtube,
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M23 12c0 3-.3 5.1-.7 6-.4.8-1.1 1.4-2 1.6-1.8.4-8.3.4-8.3.4s-6.5 0-8.3-.4c-.9-.2-1.6-.8-2-1.6-.4-.9-.7-3-.7-6s.3-5.1.7-6c.4-.8 1.1-1.4 2-1.6C5.5 4 12 4 12 4s6.5 0 8.3.4c.9.2 1.6.8 2 1.6.4.9.7 3 .7 6zm-13.2 3.4 5.9-3.4-5.9-3.4v6.8z" />
        </svg>
      ),
    },
    {
      key: 'google',
      label: 'Google',
      href: config.socialLinks.google,
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M21.8 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.5c-.2 1.2-.9 2.3-2 3v2.5h3.2c1.9-1.7 3.1-4.3 3.1-7.3zM12 22c2.7 0 5-.9 6.7-2.5l-3.2-2.5c-.9.6-2.1 1-3.5 1-2.7 0-4.9-1.8-5.7-4.2H3v2.6C4.7 19.8 8.1 22 12 22zM6.3 13.8c-.2-.6-.3-1.2-.3-1.8s.1-1.2.3-1.8V7.6H3C2.4 8.9 2 10.4 2 12s.4 3.1 1 4.4l3.3-2.6zM12 5.9c1.5 0 2.8.5 3.9 1.5l2.9-2.9C17 2.9 14.7 2 12 2 8.1 2 4.7 4.2 3 7.6l3.3 2.6C7.1 7.7 9.3 5.9 12 5.9z" />
        </svg>
      ),
    },
    {
      key: 'github',
      label: 'GitHub',
      href: config.socialLinks.github,
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M12 2C6.5 2 2 6.6 2 12.2c0 4.5 2.9 8.3 6.8 9.6.5.1.7-.2.7-.5v-1.9c-2.8.6-3.4-1.2-3.4-1.2-.4-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1.1 1.5 1.1.9 1.6 2.4 1.1 3 .8.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5.1 0-1.1.4-2 1-2.8-.1-.3-.4-1.3.1-2.7 0 0 .8-.3 2.8 1 .8-.2 1.7-.3 2.5-.3.9 0 1.7.1 2.5.3 1.9-1.3 2.8-1 2.8-1 .5 1.4.2 2.4.1 2.7.6.7 1 1.7 1 2.8 0 4-2.4 4.8-4.6 5.1.4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5 4-1.3 6.8-5.1 6.8-9.6C22 6.6 17.5 2 12 2z" />
        </svg>
      ),
    },
    {
      key: 'linkedin',
      label: 'LinkedIn',
      href: config.socialLinks.linkedin,
      icon: (
        <svg viewBox="0 0 24 24" className="w-4 h-4 fill-current" aria-hidden="true">
          <path d="M6.9 8.5v11.6H3.1V8.5h3.8zM5 3.9c1.2 0 2.2 1 2.2 2.2S6.2 8.3 5 8.3 2.8 7.3 2.8 6.1 3.8 3.9 5 3.9zm15.2 9.5v6.7h-3.8v-6.2c0-1.6-.6-2.6-2-2.6-1.1 0-1.7.7-2 1.4-.1.2-.1.6-.1.9v6.5H8.5s.1-10.6 0-11.6h3.8v1.6c.5-.8 1.4-1.9 3.4-1.9 2.5 0 4.5 1.6 4.5 5.2z" />
        </svg>
      ),
    },
  ];

  const hasPhone = Boolean(config.contactPhone?.trim());
  const hasEmail = Boolean(config.contactEmail?.trim());

  return (
    <footer className="border-t border-white/[0.08] bg-[#05080C] mt-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-white/[0.07]">
          {/* Brand Column */}
          <div className="md:col-span-5 space-y-4">
            <button
              type="button"
              onClick={() => onNavigate('home')}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <DarkMartLogoMark
                logoImageUrl={config.logoImageUrl}
                brandName={config.brandName}
                className="w-9 h-9"
              />
              <span className="font-display font-bold text-lg text-[#EEF2F6]">
                {config.brandName}
              </span>
            </button>
            <p className="text-sm text-[#94A3B8] max-w-sm leading-relaxed">
              {config.footerDescription}
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              {socials.map((s) => {
                const safeHref = isSafeHttpUrl(s.href) ? s.href : '#';
                return (
                  <a
                    key={s.key}
                    href={safeHref}
                    target={safeHref === '#' ? undefined : '_blank'}
                    rel={safeHref === '#' ? undefined : 'noopener noreferrer'}
                    aria-label={s.label}
                    onClick={safeHref === '#' ? (e) => e.preventDefault() : undefined}
                    className="w-9 h-9 rounded-md border border-white/10 bg-white/[0.025] text-[#94A3B8] hover:text-white hover:border-white/25 hover:bg-white/[0.06] flex items-center justify-center transition-colors"
                  >
                    {s.icon}
                  </a>
                );
              })}
            </div>
          </div>

          {/* Explore */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E2E8F0]">
              {config.footerExploreHeading || 'Explore'}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#94A3B8]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('home')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {config.navHome || 'Home'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('cards')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {config.navCards || 'Cards'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('blog')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {config.navBlog || 'Blog'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('contact')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {config.navContact || 'Contact Us'}
                </button>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div className="md:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E2E8F0]">
              {config.footerAccountHeading || 'Account'}
            </h3>
            <ul className="space-y-2.5 text-sm text-[#94A3B8]">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('signin')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {config.navSignIn || 'Sign In'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('signup')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {config.navSignUp || 'Sign Up'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('dashboard')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {config.navDashboard || 'Dashboard'}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('add-funds')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {config.navAddFunds || 'Add Funds'}
                </button>
              </li>
            </ul>
          </div>

          {/* Direct Contact */}
          <div className="md:col-span-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-[#E2E8F0]">
              {config.footerContactHeading || 'Direct Desk'}
            </h3>
            <div className="space-y-2 text-sm text-[#94A3B8]">
              {hasPhone && (
                <div>
                  <span className="text-[#64748B] block text-xs">
                    {config.contactPhoneLabel || 'Phone (Germany)'}
                  </span>
                  <span className="font-mono tabular-nums text-[#E2E8F0]">
                    {config.contactPhone}
                  </span>
                </div>
              )}
              {hasEmail && (
                <div>
                  <span className="text-[#64748B] block text-xs">
                    {config.contactEmailLabel || 'Email'}
                  </span>
                  <span className="text-[#E2E8F0] break-all">{config.contactEmail}</span>
                </div>
              )}
              {(config.footerPaymentLabel || config.footerPaymentValue) && (
                <div className="pt-1 text-xs text-[#64748B]">
                  {config.footerPaymentLabel}{' '}
                  <span className="text-[#E2E8F0] font-medium">
                    {config.footerPaymentValue || 'RedotPay'}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="pt-7 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#64748B]">
          <p>{config.copyrightText}</p>
          <p className="max-w-lg sm:text-right leading-relaxed">{config.footerLegalNote}</p>
        </div>
      </div>
    </footer>
  );
}
