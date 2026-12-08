import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2, Info, PlusCircle, ShieldAlert, X } from 'lucide-react';
import type {
  AppRoute,
  BlogPost,
  CardProduct,
  ClientReview,
  DepositRequest,
  OrderRecord,
  SiteConfig,
  ToastMessage,
  UserProfile,
} from './types';
import { DEFAULT_SITE_CONFIG, mergeSiteConfig } from './data/defaults';
import {
  ApiError,
  clearAuthToken,
  fetchCurrentUser,
  fetchPublicStore,
  fetchUserDeposits,
  fetchUserOrders,
  getAuthToken,
  logoutAccount,
  purchaseCardOrder,
} from './services/apiService';
import { formatCurrency } from './utils/image';
import { OrbitalLogoLoader } from './components/BrandLogo';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AddFundsPage } from './pages/AddFundsPage';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';
import { BlogPage } from './pages/BlogPage';
import { CardsPage } from './pages/CardsPage';
import { ContactPage } from './pages/ContactPage';
import { DashboardPage } from './pages/DashboardPage';
import { HomePage } from './pages/HomePage';

function AppShell() {
  const [route, setRoute] = useState<AppRoute>('home');
  const [booting, setBooting] = useState(true);
  const [transitioning, setTransitioning] = useState(false);

  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [products, setProducts] = useState<CardProduct[]>([]);
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [reviews, setReviews] = useState<ClientReview[]>([]);
  const [selectedBlog, setSelectedBlog] = useState<BlogPost | null>(null);

  const [user, setUser] = useState<UserProfile | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [deposits, setDeposits] = useState<DepositRequest[]>([]);

  const [buyingId, setBuyingId] = useState<string | null>(null);
  const [insufficientModal, setInsufficientModal] = useState<{
    productTitle: string;
    quantity: number;
    totalDue: number;
    balance: number;
    shortfall: number;
  } | null>(null);
  const [suggestedDeposit, setSuggestedDeposit] = useState<number | null>(null);

  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const transitionTimer = useRef<number | null>(null);

  const addToast = useCallback(
    (type: ToastMessage['type'], title: string, detail?: string) => {
      const id = `${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, type, title, detail }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4600);
    },
    []
  );

  // Sync admin accent theme onto <html>
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', config.accentTheme || 'emerald');
  }, [config.accentTheme]);

  // Load public catalog, blogs, reviews & full SiteConfig
  const refreshPublicStore = useCallback(async () => {
    try {
      const data = await fetchPublicStore();
      setConfig(mergeSiteConfig(data.siteConfig));
      setProducts(Array.isArray(data.products) ? data.products : []);
      setBlogs(Array.isArray(data.blogs) ? data.blogs : []);
      setReviews(Array.isArray(data.reviews) ? data.reviews : []);
    } catch {
      // Keep current/default state cleanly without noisy logs
    }
  }, []);

  // Load authenticated user's live profile, orders & deposits
  const refreshUserSession = useCallback(async () => {
    if (!getAuthToken()) return;
    try {
      const [me, userOrders, userDeposits] = await Promise.all([
        fetchCurrentUser(),
        fetchUserOrders(),
        fetchUserDeposits(),
      ]);
      setUser(me.user);
      setIsAdmin(Boolean(me.isAdmin));
      setOrders(userOrders);
      setDeposits(userDeposits);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearAuthToken();
        setUser(null);
        setIsAdmin(false);
        setOrders([]);
        setDeposits([]);
      }
    }
  }, []);

  // Initial heavy 3D gyro splash load
  useEffect(() => {
    let active = true;
    const minSplash = new Promise((resolve) => window.setTimeout(resolve, 680));
    Promise.all([refreshPublicStore(), minSplash]).finally(() => {
      if (active) setBooting(false);
    });
    return () => {
      active = false;
    };
  }, [refreshPublicStore]);

  // Smooth periodic refresh while signed in (keeps balance & deposit approval live)
  useEffect(() => {
    if (!user) return;
    const id = window.setInterval(() => {
      void refreshUserSession();
    }, 15000);
    return () => window.clearInterval(id);
  }, [user, refreshUserSession]);

  const navigate = useCallback(
    (next: AppRoute) => {
      if (next === route && next !== 'blog') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }
      if (transitionTimer.current) {
        window.clearTimeout(transitionTimer.current);
      }
      setTransitioning(true);
      transitionTimer.current = window.setTimeout(() => {
        if (next !== 'blog') setSelectedBlog(null);
        setRoute(next);
        window.scrollTo({ top: 0, behavior: 'auto' });
        setTransitioning(false);
      }, 280);
    },
    [route]
  );

  const handleOpenBlog = (blog: BlogPost) => {
    setSelectedBlog(blog);
    navigate('blog');
  };

  const handleAuthenticated = (profile: UserProfile, adminFlag: boolean) => {
    setUser(profile);
    setIsAdmin(adminFlag);
    void refreshUserSession();
  };

  const handleSignOut = async () => {
    await logoutAccount();
    setUser(null);
    setIsAdmin(false);
    setOrders([]);
    setDeposits([]);
    addToast('info', 'Signed out', 'Your session has been closed securely.');
    navigate('home');
  };

  const handleBuyCard = async (product: CardProduct, quantity: number) => {
    if (!user) {
      addToast('info', 'Account required', 'Please sign in or create an account to purchase cards.');
      navigate('signin');
      return;
    }

    if (user.status === 'blocked') {
      addToast('error', 'Account suspended', 'Please contact our support desk for help.');
      return;
    }

    const totalDue = Math.round(product.price * quantity * 100) / 100;
    if (user.balance + 0.0001 < totalDue) {
      const shortfall = Math.max(1, Math.ceil(totalDue - user.balance));
      setInsufficientModal({
        productTitle: product.title,
        quantity,
        totalDue,
        balance: user.balance,
        shortfall,
      });
      return;
    }

    setBuyingId(product.id);
    try {
      const res = await purchaseCardOrder(product.id, quantity);
      setUser(res.user);
      await Promise.all([refreshUserSession(), refreshPublicStore()]);
      addToast(
        'success',
        'Purchase complete',
        `${product.title} × ${quantity} unlocked in Dashboard → My Purchased Cards.`
      );
      navigate('dashboard');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'INSUFFICIENT_FUNDS') {
        const due = err.totalDue ?? totalDue;
        const bal = err.currentBalance ?? user.balance;
        setInsufficientModal({
          productTitle: product.title,
          quantity,
          totalDue: due,
          balance: bal,
          shortfall: Math.max(1, Math.ceil(due - bal)),
        });
      } else {
        addToast(
          'error',
          'Purchase failed',
          err instanceof Error ? err.message : 'Unable to complete purchase.'
        );
      }
    } finally {
      setBuyingId(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#06090D] text-[#EEF2F6]">
      <OrbitalLogoLoader
        visible={booting || transitioning}
        brandName={config.brandName}
        logoImageUrl={config.logoImageUrl}
        label={booting ? 'Initializing Storefront' : 'Loading'}
      />

      <Navbar
        currentRoute={route}
        onNavigate={navigate}
        user={user}
        isAdmin={isAdmin}
        onSignOut={handleSignOut}
        config={config}
      />

      <main className="flex-1">
        {route === 'home' && (
          <HomePage
            config={config}
            products={products}
            blogs={blogs}
            reviews={reviews}
            onNavigate={navigate}
            onBuyCard={handleBuyCard}
            onOpenBlog={handleOpenBlog}
            buyingId={buyingId}
          />
        )}

        {route === 'cards' && (
          <CardsPage
            config={config}
            products={products}
            onBuyCard={handleBuyCard}
            buyingId={buyingId}
          />
        )}

        {route === 'blog' && (
          <BlogPage
            config={config}
            blogs={blogs}
            selectedBlog={selectedBlog}
            onSelectBlog={setSelectedBlog}
          />
        )}

        {route === 'contact' && (
          <ContactPage
            config={config}
            user={user}
            onNavigate={navigate}
            onToast={addToast}
          />
        )}

        {(route === 'signin' || route === 'signup') && (
          <AuthPage
            mode={route}
            config={config}
            onNavigate={navigate}
            onAuthenticated={handleAuthenticated}
            onToast={addToast}
          />
        )}

        {route === 'dashboard' &&
          (user ? (
            <DashboardPage
              config={config}
              user={user}
              orders={orders}
              deposits={deposits}
              onRefreshUser={refreshUserSession}
              onNavigate={navigate}
              onToast={addToast}
            />
          ) : (
            <AuthPage
              mode="signin"
              config={config}
              onNavigate={navigate}
              onAuthenticated={handleAuthenticated}
              onToast={addToast}
            />
          ))}

        {route === 'add-funds' &&
          (user ? (
            <AddFundsPage
              config={config}
              user={user}
              deposits={deposits}
              suggestedAmount={suggestedDeposit}
              onRefreshUser={refreshUserSession}
              onNavigate={navigate}
              onToast={addToast}
            />
          ) : (
            <AuthPage
              mode="signin"
              config={config}
              onNavigate={navigate}
              onAuthenticated={handleAuthenticated}
              onToast={addToast}
            />
          ))}

        {route === 'admin' &&
          (user && isAdmin ? (
            <AdminPage
              config={config}
              currentUser={user}
              onPublicRefresh={refreshPublicStore}
              onUserUpdated={(updated) => setUser(updated)}
              onToast={addToast}
            />
          ) : (
            <div className="max-w-lg mx-auto px-4 py-24 text-center space-y-4">
              <ShieldAlert className="w-10 h-10 mx-auto text-rose-400" />
              <h1 className="font-display text-2xl font-bold text-[#F8FAFC]">
                Administrator Access Required
              </h1>
              <p className="text-sm text-[#94A3B8]">
                Sign in with your authorized Dark Mart Admin email and password to manage cards,
                deposits, users, and site settings.
              </p>
              <button
                type="button"
                onClick={() => navigate('signin')}
                className="btn-accent px-6 py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
              >
                {config.navSignIn || 'Sign In'}
              </button>
            </div>
          ))}
      </main>

      <Footer onNavigate={navigate} config={config} />

      {/* Insufficient Funds Modal (Exact card total — zero fees!) */}
      {insufficientModal && (
        <div
          className="fixed inset-0 z-[90] bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setInsufficientModal(null)}
        >
          <div
            className="surface-3d w-full max-w-md rounded-2xl border border-white/14 p-6 sm:p-7 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 text-amber-300 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-bold text-[#F8FAFC]">
                    Insufficient Wallet Funds
                  </h2>
                  <p className="text-xs text-[#94A3B8]">
                    Add funds via RedotPay to complete this order.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setInsufficientModal(null)}
                aria-label="Close"
                className="text-[#94A3B8] hover:text-white cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-[#070B10] p-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-[#94A3B8]">Item</span>
                <span className="font-medium text-[#F1F5F9] truncate max-w-[220px]">
                  {insufficientModal.productTitle} × {insufficientModal.quantity}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#94A3B8]">{config.totalLabel || 'Total'} Required</span>
                <span className="font-mono font-semibold tabular-nums text-[#F8FAFC]">
                  {formatCurrency(insufficientModal.totalDue)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[#94A3B8]">Your Balance</span>
                <span className="font-mono tabular-nums text-[#CBD5E1]">
                  {formatCurrency(insufficientModal.balance)}
                </span>
              </div>
              <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between">
                <span className="text-amber-300 font-medium">Amount Needed</span>
                <span className="font-mono font-bold tabular-nums text-amber-300">
                  {formatCurrency(insufficientModal.totalDue - insufficientModal.balance)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setInsufficientModal(null)}
                className="flex-1 h-11 rounded-lg border border-white/14 text-sm font-medium text-[#CBD5E1] hover:text-white cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setSuggestedDeposit(insufficientModal.shortfall);
                  setInsufficientModal(null);
                  navigate('add-funds');
                }}
                className="btn-accent flex-1 h-11 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <PlusCircle className="w-4 h-4" />
                {config.navAddFunds || 'Add Funds'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-[95] flex flex-col gap-2.5 max-w-sm w-[calc(100%-2.5rem)] pointer-events-none"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto rounded-xl border border-white/14 bg-[#0D131D]/95 backdrop-blur-xl px-4 py-3 shadow-2xl flex items-start gap-3"
          >
            {t.type === 'success' && (
              <CheckCircle2
                className="w-4 h-4 shrink-0 mt-0.5"
                style={{ color: 'var(--accent-light)' }}
              />
            )}
            {t.type === 'error' && (
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
            )}
            {t.type === 'warning' && (
              <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0 mt-0.5" />
            )}
            {t.type === 'info' && <Info className="w-4 h-4 text-sky-300 shrink-0 mt-0.5" />}
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[#F8FAFC]">{t.title}</div>
              {t.detail && (
                <div className="text-[11px] text-[#94A3B8] mt-0.5 leading-snug">{t.detail}</div>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              aria-label="Dismiss"
              className="text-[#64748B] hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
