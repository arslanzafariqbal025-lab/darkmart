import { useEffect, useRef, useState } from 'react';
import {
  CreditCard,
  LayoutDashboard,
  LogOut,
  Menu,
  MoreVertical,
  PlusCircle,
  Shield,
  UserPlus,
  X,
} from 'lucide-react';
import type { AppRoute, SiteConfig, UserProfile } from '../types';
import { formatCurrency } from '../utils/image';
import { DarkMartLogoMark } from './BrandLogo';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  user: UserProfile | null;
  isAdmin: boolean;
  onSignOut: () => void;
  config: SiteConfig;
}

export function Navbar({
  currentRoute,
  onNavigate,
  user,
  isAdmin,
  onSignOut,
  config,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const navItems: Array<{ route: AppRoute; label: string }> = [
    { route: 'home', label: config.navHome || 'Home' },
    { route: 'cards', label: config.navCards || 'Cards' },
    { route: 'blog', label: config.navBlog || 'Blog' },
    { route: 'contact', label: config.navContact || 'Contact Us' },
  ];

  const go = (route: AppRoute) => {
    setMenuOpen(false);
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-50 h-16 border-b border-white/[0.08] bg-[#06090D]/90 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        {/* Zone 1: Brand Identity */}
        <button
          type="button"
          onClick={() => go('home')}
          className="flex items-center gap-2.5 text-left group shrink-0 cursor-pointer"
        >
          <DarkMartLogoMark
            logoImageUrl={config.logoImageUrl}
            brandName={config.brandName}
            className="w-9 h-9 transition-transform duration-300 group-hover:scale-105"
          />
          <span className="font-display font-bold text-lg tracking-tight text-[#EEF2F6]">
            {config.brandName}
          </span>
        </button>

        {/* Zone 2: Primary Horizontal Navigation */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Main navigation">
          {navItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => go(item.route)}
                className={`relative py-2 text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active ? 'text-[#EEF2F6]' : 'text-[#94A3B8] hover:text-[#EEF2F6]'
                }`}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-0 -bottom-[17px] h-[2px]"
                    style={{ backgroundColor: 'var(--accent)' }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Auth / Wallet Actions + Three-Dot Utility Menu */}
        <div className="flex items-center gap-2.5 shrink-0">
          {!user ? (
            <div className="hidden sm:flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => go('signin')}
                className="px-3.5 py-2 text-sm font-medium text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
              >
                {config.navSignIn || 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => go('signup')}
                className="btn-accent px-4 py-2 text-sm font-semibold rounded-md cursor-pointer whitespace-nowrap"
              >
                {config.navSignUp || 'Sign Up'}
              </button>
            </div>
          ) : (
            <div className="hidden sm:flex items-center gap-2">
              <button
                type="button"
                onClick={() => go('dashboard')}
                className="px-3 py-1.5 rounded-md border border-white/12 bg-white/[0.03] hover:bg-white/[0.07] text-xs font-medium text-[#E2E8F0] transition-colors flex items-center gap-2 cursor-pointer"
                title="Open Wallet Dashboard"
              >
                <span className="text-[#94A3B8]">{config.balanceLabel || 'Balance'}:</span>
                <span
                  className="font-mono font-semibold tabular-nums"
                  style={{ color: 'var(--accent-light)' }}
                >
                  {formatCurrency(user.balance ?? 0)}
                </span>
              </button>
              <button
                type="button"
                onClick={() => go('add-funds')}
                className="btn-accent px-3.5 py-1.5 text-xs font-semibold rounded-md cursor-pointer flex items-center gap-1.5 whitespace-nowrap"
              >
                <PlusCircle className="w-3.5 h-3.5" />
                {config.navAddFunds || 'Add Funds'}
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => go('admin')}
                  className="px-3 py-1.5 rounded-md text-xs font-semibold border transition-colors cursor-pointer flex items-center gap-1.5"
                  style={{
                    borderColor: 'var(--accent-border)',
                    backgroundColor: 'var(--accent-soft)',
                    color: 'var(--accent-pale)',
                  }}
                >
                  <Shield className="w-3.5 h-3.5" />
                  Admin
                </button>
              )}
            </div>
          )}

          {/* Three-Dot Overflow Menu (Dashboard & Add Funds hub — no team members) */}
          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Account and quick menu"
              aria-expanded={menuOpen}
              className="w-9 h-9 rounded-md border border-white/12 bg-white/[0.03] hover:bg-white/[0.08] flex items-center justify-center text-[#CBD5E1] hover:text-white transition-colors cursor-pointer"
            >
              <MoreVertical className="w-4 h-4" />
            </button>

            {menuOpen && (
              <div className="absolute right-0 mt-2 w-64 rounded-xl border border-white/12 bg-[#0D131C] shadow-[0_24px_60px_rgba(0,0,0,0.75)] py-2 z-50">
                {user ? (
                  <>
                    <div className="px-4 py-2.5 border-b border-white/[0.08]">
                      <div className="text-sm font-semibold text-[#F1F5F9] truncate">
                        {user.fullName}
                      </div>
                      <div className="text-xs text-[#94A3B8] truncate mt-0.5">{user.email}</div>
                      <div className="mt-2 flex items-center justify-between text-xs">
                        <span className="text-[#94A3B8]">Wallet</span>
                        <span
                          className="font-mono font-semibold tabular-nums"
                          style={{ color: 'var(--accent-light)' }}
                        >
                          {formatCurrency(user.balance ?? 0)}
                        </span>
                      </div>
                    </div>
                    <div className="py-1">
                      <button
                        type="button"
                        onClick={() => go('dashboard')}
                        className="w-full px-4 py-2.5 text-left text-sm text-[#E2E8F0] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                      >
                        <LayoutDashboard className="w-4 h-4 text-[#94A3B8]" />
                        {config.navDashboard || 'Dashboard'}
                      </button>
                      <button
                        type="button"
                        onClick={() => go('add-funds')}
                        className="w-full px-4 py-2.5 text-left text-sm text-[#E2E8F0] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                      >
                        <PlusCircle className="w-4 h-4" style={{ color: 'var(--accent-light)' }} />
                        {config.navAddFunds || 'Add Funds'}
                      </button>
                      <button
                        type="button"
                        onClick={() => go('cards')}
                        className="w-full px-4 py-2.5 text-left text-sm text-[#E2E8F0] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                      >
                        <CreditCard className="w-4 h-4 text-[#94A3B8]" />
                        {config.navCards || 'Cards'}
                      </button>
                      {isAdmin && (
                        <button
                          type="button"
                          onClick={() => go('admin')}
                          className="w-full px-4 py-2.5 text-left text-sm hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                          style={{ color: 'var(--accent-pale)' }}
                        >
                          <Shield className="w-4 h-4" />
                          Admin Control Panel
                        </button>
                      )}
                    </div>
                    <div className="border-t border-white/[0.08] pt-1">
                      <button
                        type="button"
                        onClick={() => {
                          setMenuOpen(false);
                          onSignOut();
                        }}
                        className="w-full px-4 py-2.5 text-left text-sm text-rose-300 hover:bg-rose-500/10 flex items-center gap-2.5 cursor-pointer"
                      >
                        <LogOut className="w-4 h-4" />
                        Sign Out
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => go('signin')}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#E2E8F0] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                    >
                      <LayoutDashboard className="w-4 h-4 text-[#94A3B8]" />
                      {config.navSignIn || 'Sign In'} / {config.navDashboard || 'Dashboard'}
                    </button>
                    <button
                      type="button"
                      onClick={() => go('signup')}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#E2E8F0] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                    >
                      <UserPlus className="w-4 h-4" style={{ color: 'var(--accent-light)' }} />
                      {config.navSignUp || 'Sign Up'}
                    </button>
                    <button
                      type="button"
                      onClick={() => go('cards')}
                      className="w-full px-4 py-2.5 text-left text-sm text-[#E2E8F0] hover:bg-white/[0.06] flex items-center gap-2.5 cursor-pointer"
                    >
                      <CreditCard className="w-4 h-4 text-[#94A3B8]" />
                      {config.navCards || 'Cards'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle navigation menu"
            className="md:hidden w-9 h-9 rounded-md border border-white/12 bg-white/[0.03] flex items-center justify-center text-[#CBD5E1] cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-b border-white/[0.08] bg-[#0A0F16] px-4 py-4 space-y-2 shadow-2xl">
          {navItems.map((item) => {
            const active = currentRoute === item.route;
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => go(item.route)}
                className={`block w-full text-left px-3 py-2.5 rounded-md text-sm font-medium cursor-pointer ${
                  active
                    ? 'bg-white/[0.08] text-white'
                    : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <div className="pt-2 border-t border-white/[0.08] flex flex-col gap-2">
            {!user ? (
              <>
                <button
                  type="button"
                  onClick={() => go('signin')}
                  className="w-full px-3 py-2.5 rounded-md border border-white/15 text-sm font-medium text-[#E2E8F0] cursor-pointer"
                >
                  {config.navSignIn || 'Sign In'}
                </button>
                <button
                  type="button"
                  onClick={() => go('signup')}
                  className="btn-accent w-full px-3 py-2.5 rounded-md text-sm font-semibold cursor-pointer"
                >
                  {config.navSignUp || 'Sign Up'}
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => go('dashboard')}
                  className="w-full px-3 py-2.5 rounded-md border border-white/12 text-sm font-medium text-[#E2E8F0] flex items-center justify-between cursor-pointer"
                >
                  <span>{config.navDashboard || 'Dashboard'}</span>
                  <span
                    className="font-mono tabular-nums"
                    style={{ color: 'var(--accent-light)' }}
                  >
                    {formatCurrency(user.balance ?? 0)}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => go('add-funds')}
                  className="btn-accent w-full px-3 py-2.5 rounded-md text-sm font-semibold cursor-pointer"
                >
                  {config.navAddFunds || 'Add Funds'}
                </button>
                {isAdmin && (
                  <button
                    type="button"
                    onClick={() => go('admin')}
                    className="w-full px-3 py-2.5 rounded-md border text-sm font-semibold cursor-pointer"
                    style={{
                      borderColor: 'var(--accent-border)',
                      backgroundColor: 'var(--accent-soft)',
                      color: 'var(--accent-pale)',
                    }}
                  >
                    Admin Panel
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
