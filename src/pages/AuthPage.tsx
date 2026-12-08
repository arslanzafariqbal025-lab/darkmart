import { useEffect, useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import type { AppRoute, AuthStatus, SiteConfig, UserProfile } from '../types';
import {
  ApiError,
  claimAdminSetup,
  fetchAuthStatus,
  loginAccount,
  registerAccount,
} from '../services/apiService';
import { DarkMartLogoMark } from '../components/BrandLogo';

interface AuthPageProps {
  mode: 'signin' | 'signup';
  config: SiteConfig;
  onNavigate: (route: AppRoute) => void;
  onAuthenticated: (user: UserProfile, isAdmin: boolean) => void;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', title: string, detail?: string) => void;
}

export function AuthPage({
  mode,
  config,
  onNavigate,
  onAuthenticated,
  onToast,
}: AuthPageProps) {
  const [authStatus, setAuthStatus] = useState<AuthStatus | null>(null);
  const [setupMode, setSetupMode] = useState(false);

  const [fullName, setFullName] = useState('');
  const [country, setCountry] = useState('Germany');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setErrorMsg('');
    setSetupMode(false);
    setPassword('');
    setConfirmPassword('');
  }, [mode]);

  useEffect(() => {
    let active = true;
    fetchAuthStatus()
      .then((status) => {
        if (active) setAuthStatus(status);
      })
      .catch(() => {
        // Non-fatal
      });
    return () => {
      active = false;
    };
  }, []);

  const enterAdminSetup = (prefillPassword = '') => {
    setSetupMode(true);
    setErrorMsg('');
    setEmail(authStatus?.adminEmail || 'darkmart804.uk@gmail.com');
    setFullName('Dark Mart Admin');
    if (prefillPassword) {
      setPassword(prefillPassword);
      setConfirmPassword(prefillPassword);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setErrorMsg('Please enter your email address and password.');
      return;
    }

    if (setupMode) {
      if (password.length < 6) {
        setErrorMsg('Admin password must be at least 6 characters.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match. Please confirm your admin password.');
        return;
      }
      setLoading(true);
      try {
        const res = await claimAdminSetup({
          email: cleanEmail,
          password,
          fullName: fullName.trim() || 'Dark Mart Admin',
        });
        onToast('success', 'Admin access configured', 'Welcome to the Dark Mart Admin Panel.');
        onAuthenticated(res.user, true);
        onNavigate('admin');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Unable to complete admin setup.');
      } finally {
        setLoading(false);
      }
      return;
    }

    if (mode === 'signup') {
      if (!fullName.trim()) {
        setErrorMsg('Please enter your full name.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('Password must be at least 6 characters long.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Passwords do not match.');
        return;
      }
      setLoading(true);
      try {
        const res = await registerAccount({
          fullName: fullName.trim(),
          email: cleanEmail,
          password,
          country: country.trim() || 'Germany',
        });
        onToast('success', 'Account created', `Welcome to ${config.brandName}, ${res.user.fullName}.`);
        onAuthenticated(res.user, res.isAdmin);
        onNavigate('dashboard');
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : 'Could not create account.');
      } finally {
        setLoading(false);
      }
      return;
    }

    // Standard Sign In
    setLoading(true);
    try {
      const res = await loginAccount({ email: cleanEmail, password });
      onToast(
        'success',
        res.isAdmin ? 'Admin signed in' : 'Signed in',
        `Welcome back, ${res.user.fullName}.`
      );
      onAuthenticated(res.user, res.isAdmin);
      onNavigate(res.isAdmin ? 'admin' : 'dashboard');
    } catch (err) {
      if (err instanceof ApiError && err.code === 'ADMIN_SETUP_REQUIRED') {
        enterAdminSetup(password);
        onToast(
          'info',
          'First-time Admin setup',
          'Confirm your chosen password below to activate Admin login once.'
        );
      } else {
        setErrorMsg(err instanceof Error ? err.message : 'Sign in failed.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-14rem)] flex items-center justify-center px-4 py-14 sm:py-20 bg-architectural-grid">
      <div className="w-full max-w-md space-y-5">
        {/* One-time inline first-run Admin setup prompt */}
        {authStatus?.adminSetupRequired && !setupMode && mode === 'signin' && (
          <div
            className="rounded-xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{
              borderColor: 'var(--accent-border)',
              backgroundColor: 'var(--accent-soft)',
            }}
          >
            <div className="space-y-0.5 min-w-0">
              <div
                className="text-xs font-semibold flex items-center gap-1.5"
                style={{ color: 'var(--accent-pale)' }}
              >
                <ShieldCheck className="w-4 h-4 shrink-0" />
                First-Time Admin Setup Required
              </div>
              <p className="text-xs text-[#CBD5E1] leading-relaxed">
                Set your one-time password for{' '}
                <span className="font-mono text-white break-all">{authStatus.adminEmail}</span> to
                unlock the Admin Panel.
              </p>
            </div>
            <button
              type="button"
              onClick={() => enterAdminSetup()}
              className="btn-accent px-3.5 py-2 rounded-lg text-xs font-semibold shrink-0 cursor-pointer"
            >
              Set Admin Password
            </button>
          </div>
        )}

        <div className="surface-3d rounded-2xl border border-white/[0.1] p-7 sm:p-9 shadow-[0_28px_80px_rgba(0,0,0,0.75)]">
          {/* Brand Header */}
          <div className="flex flex-col items-center text-center mb-7">
            <DarkMartLogoMark
              logoImageUrl={config.logoImageUrl}
              brandName={config.brandName}
              className="w-12 h-12 mb-3.5"
            />
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#F8FAFC]">
              {setupMode
                ? 'Activate Admin Account'
                : mode === 'signin'
                  ? config.signInTitle || 'Sign In'
                  : config.signUpTitle || 'Create Account'}
            </h1>
            <p className="text-sm text-[#94A3B8] mt-1.5 max-w-xs leading-relaxed">
              {setupMode
                ? 'Choose and confirm your private password once. It will be securely hashed on the server.'
                : mode === 'signin'
                  ? config.signInSubtitle
                  : config.signUpSubtitle}
            </p>
          </div>

          {/* Mode Tabs */}
          {!setupMode && (
            <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-[#070B10] border border-white/[0.08] mb-6">
              <button
                type="button"
                onClick={() => onNavigate('signin')}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'signin'
                    ? 'bg-white/[0.1] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {config.navSignIn || 'Sign In'}
              </button>
              <button
                type="button"
                onClick={() => onNavigate('signup')}
                className={`py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  mode === 'signup'
                    ? 'bg-white/[0.1] text-white'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                {config.navSignUp || 'Sign Up'}
              </button>
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="mb-5 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3.5 flex items-start gap-2.5 text-xs text-rose-200 leading-relaxed"
            >
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {(mode === 'signup' || setupMode) && (
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#CBD5E1]">Full Name</span>
                <div className="relative">
                  <User className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={setupMode ? 'Dark Mart Admin' : 'Enter your full name'}
                    required
                    autoComplete="name"
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9] placeholder-[#64748B]"
                  />
                </div>
              </label>
            )}

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5E1]">Email Address</span>
              <div className="relative">
                <Mail className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  readOnly={setupMode}
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                  className={`w-full h-11 pl-10 pr-3.5 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9] placeholder-[#64748B] ${
                    setupMode ? 'opacity-80 cursor-not-allowed font-mono text-xs' : ''
                  }`}
                />
              </div>
            </label>

            {mode === 'signup' && !setupMode && (
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#CBD5E1]">Country</span>
                <input
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  placeholder="Germany, UAE, UK, USA..."
                  className="w-full h-11 px-3.5 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9] placeholder-[#64748B]"
                />
              </label>
            )}

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5E1]">
                {setupMode ? 'New Admin Password' : 'Password'}
              </span>
              <div className="relative">
                <Lock className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPass ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signin' && !setupMode ? 'Enter password' : 'Min 6 characters'}
                  required
                  minLength={setupMode || mode === 'signup' ? 6 : 1}
                  autoComplete={mode === 'signin' && !setupMode ? 'current-password' : 'new-password'}
                  className="w-full h-11 pl-10 pr-10 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9] placeholder-[#64748B]"
                />
                <button
                  type="button"
                  onClick={() => setShowPass((v) => !v)}
                  aria-label={showPass ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#CBD5E1] cursor-pointer"
                >
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </label>

            {(mode === 'signup' || setupMode) && (
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#CBD5E1]">Confirm Password</span>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    required
                    minLength={6}
                    autoComplete="new-password"
                    className="w-full h-11 pl-10 pr-3.5 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9] placeholder-[#64748B]"
                  />
                </div>
              </label>
            )}

            <button
              type="submit"
              disabled={loading}
              className="btn-accent w-full h-11 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 mt-2"
            >
              <span>
                {loading
                  ? 'Please wait...'
                  : setupMode
                    ? 'Claim Admin & Sign In'
                    : mode === 'signin'
                      ? config.navSignIn || 'Sign In'
                      : config.navSignUp || 'Create Account'}
              </span>
              {!loading && <ArrowRight className="w-4 h-4" />}
            </button>

            {setupMode && (
              <button
                type="button"
                onClick={() => {
                  setSetupMode(false);
                  setErrorMsg('');
                  setEmail('');
                  setPassword('');
                  setConfirmPassword('');
                }}
                className="w-full py-2 text-xs text-[#94A3B8] hover:text-white cursor-pointer"
              >
                Back to Standard Sign In
              </button>
            )}
          </form>

          {config.authFooterNote && (
            <p className="mt-6 pt-5 border-t border-white/[0.07] text-center text-xs text-[#64748B] leading-relaxed">
              {config.authFooterNote}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
