import { useEffect, useState, type FormEvent } from 'react';
import {
  Check,
  Clock,
  Copy,
  CreditCard,
  Eye,
  EyeOff,
  History,
  KeyRound,
  PlusCircle,
  ShoppingBag,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import type {
  AppRoute,
  CardStockSecret,
  DepositRequest,
  OrderRecord,
  SiteConfig,
  UserProfile,
} from '../types';
import { changeOwnPassword, fetchCardSecret, updateOwnProfile } from '../services/apiService';
import { formatCountdown, formatCurrency } from '../utils/image';
import { Tilt3DCard } from '../components/Tilt3DCard';
import { VirtualCardVisual } from '../components/VirtualCardVisual';

interface DashboardPageProps {
  config: SiteConfig;
  user: UserProfile;
  orders: OrderRecord[];
  deposits: DepositRequest[];
  onRefreshUser: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', title: string, detail?: string) => void;
}

type DashTab = 'cards' | 'deposits' | 'profile';

export function DashboardPage({
  config,
  user,
  orders,
  deposits,
  onRefreshUser,
  onNavigate,
  onToast,
}: DashboardPageProps) {
  const [tab, setTab] = useState<DashTab>('cards');
  const [secrets, setSecrets] = useState<Record<string, CardStockSecret>>({});
  const [loadingSecret, setLoadingSecret] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Profile state
  const [fullName, setFullName] = useState(user.fullName);
  const [country, setCountry] = useState(user.country || '');
  const [savingProfile, setSavingProfile] = useState(false);

  // Change password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [savingPass, setSavingPass] = useState(false);

  useEffect(() => {
    setFullName(user.fullName);
    setCountry(user.country || '');
  }, [user.fullName, user.country]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const toggleReveal = async (stockId: string) => {
    if (secrets[stockId]) {
      setSecrets((prev) => {
        const next = { ...prev };
        delete next[stockId];
        return next;
      });
      return;
    }
    setLoadingSecret(stockId);
    try {
      const secret = await fetchCardSecret(stockId);
      setSecrets((prev) => ({ ...prev, [stockId]: secret }));
    } catch (err) {
      onToast(
        'error',
        'Could not reveal card',
        err instanceof Error ? err.message : 'Try again.'
      );
    } finally {
      setLoadingSecret(null);
    }
  };

  const copyValue = async (key: string, value: string, label: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      onToast('success', `${label} copied`);
      window.setTimeout(() => setCopiedKey(null), 1500);
    } catch {
      onToast('info', label, value);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await updateOwnProfile({ fullName: fullName.trim(), country: country.trim() });
      await onRefreshUser();
      onToast('success', 'Profile updated');
    } catch (err) {
      onToast('error', 'Update failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (e: FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 6) {
      onToast('warning', 'Password too short', 'Use at least 6 characters.');
      return;
    }
    if (newPassword !== confirmNewPassword) {
      onToast('warning', 'Mismatch', 'New passwords do not match.');
      return;
    }
    setSavingPass(true);
    try {
      await changeOwnPassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
      onToast('success', 'Password changed', 'Your account password has been updated.');
    } catch (err) {
      onToast(
        'error',
        'Could not change password',
        err instanceof Error ? err.message : 'Check your current password.'
      );
    } finally {
      setSavingPass(false);
    }
  };

  const formatDate = (ms?: number) => {
    if (!ms) return '—';
    return new Date(ms).toLocaleString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      {/* Top Greeting + Quick Actions */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: 'var(--accent-light)' }}
          >
            {config.navDashboard || 'Dashboard'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8FAFC] mt-1">
            Welcome, {user.fullName}
          </h1>
          <p className="text-sm text-[#94A3B8] mt-1">{user.email}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onNavigate('add-funds')}
            className="btn-accent px-5 py-2.5 rounded-lg text-sm font-semibold inline-flex items-center gap-2 cursor-pointer"
          >
            <PlusCircle className="w-4 h-4" />
            {config.navAddFunds || 'Add Funds'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('cards')}
            className="px-5 py-2.5 rounded-lg border border-white/15 bg-white/[0.03] hover:bg-white/[0.07] text-sm font-semibold text-[#F1F5F9] inline-flex items-center gap-2 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            {config.navCards || 'Browse Cards'}
          </button>
        </div>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="surface-3d rounded-2xl border border-white/[0.09] p-5">
          <div className="flex items-center justify-between text-xs text-[#94A3B8]">
            <span>Wallet Balance</span>
            <Wallet className="w-4 h-4" style={{ color: 'var(--accent-light)' }} />
          </div>
          <div
            className="font-mono text-2xl sm:text-3xl font-bold tabular-nums mt-2"
            style={{ color: 'var(--accent-light)' }}
          >
            {formatCurrency(user.balance)}
          </div>
        </div>

        <div className="surface-3d rounded-2xl border border-white/[0.09] p-5">
          <div className="text-xs text-[#94A3B8]">Total Deposited</div>
          <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#F8FAFC] mt-2">
            {formatCurrency(user.totalDeposited)}
          </div>
        </div>

        <div className="surface-3d rounded-2xl border border-white/[0.09] p-5">
          <div className="text-xs text-[#94A3B8]">Total Spent</div>
          <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#F8FAFC] mt-2">
            {formatCurrency(user.totalSpent)}
          </div>
        </div>

        <div className="surface-3d rounded-2xl border border-white/[0.09] p-5">
          <div className="text-xs text-[#94A3B8]">Purchased Orders</div>
          <div className="font-mono text-2xl sm:text-3xl font-bold tabular-nums text-[#F8FAFC] mt-2">
            {orders.length}
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {[
          { id: 'cards' as const, label: `My Purchased Cards (${orders.length})`, icon: CreditCard },
          { id: 'deposits' as const, label: `Deposits (${deposits.length})`, icon: History },
          { id: 'profile' as const, label: 'Account Settings', icon: UserIcon },
        ].map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-4 py-2 rounded-lg text-sm font-medium inline-flex items-center gap-2 transition-colors cursor-pointer ${
                active
                  ? 'bg-white/[0.1] text-white'
                  : 'text-[#94A3B8] hover:text-white hover:bg-white/[0.04]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {label}
            </button>
          );
        })}
      </div>

      {/* Tab 1: Purchased Cards Vault */}
      {tab === 'cards' && (
        <div className="space-y-5">
          {orders.length === 0 ? (
            <div className="surface-3d rounded-2xl border border-white/[0.08] p-12 text-center space-y-4">
              <p className="text-sm text-[#94A3B8]">
                You have not purchased any virtual cards yet.
              </p>
              <div className="flex flex-wrap justify-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('add-funds')}
                  className="btn-accent px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
                >
                  {config.navAddFunds || 'Add Funds'}
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('cards')}
                  className="px-5 py-2.5 rounded-lg border border-white/15 text-sm font-semibold text-[#F1F5F9] cursor-pointer"
                >
                  {config.navCards || 'Browse Cards'}
                </button>
              </div>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-5"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/[0.08]">
                  <div>
                    <div className="text-xs text-[#94A3B8]">
                      Order <span className="font-mono text-[#CBD5E1]">{order.id}</span> ·{' '}
                      {formatDate(order.createdAtMs)}
                    </div>
                    <h3 className="font-display text-xl font-bold text-[#F8FAFC] mt-0.5">
                      {order.productTitle}{' '}
                      <span className="text-sm font-mono text-[#94A3B8]">× {order.quantity}</span>
                    </h3>
                  </div>
                  <div className="text-left sm:text-right">
                    <div className="text-xs text-[#94A3B8]">Total Paid</div>
                    <div
                      className="font-mono text-lg font-bold tabular-nums"
                      style={{ color: 'var(--accent-light)' }}
                    >
                      {formatCurrency(order.totalPaid)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {order.stockIds.map((stockId, idx) => {
                    const sec = secrets[stockId];
                    const busy = loadingSecret === stockId;
                    return (
                      <div
                        key={stockId}
                        className="rounded-xl border border-white/[0.09] bg-[#070B10] p-4 space-y-4"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#CBD5E1]">
                            Card #{idx + 1} · {order.category}
                          </span>
                          <button
                            type="button"
                            onClick={() => toggleReveal(stockId)}
                            disabled={busy}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-white/15 bg-white/[0.04] hover:bg-white/[0.09] text-xs font-medium text-[#F1F5F9] cursor-pointer"
                          >
                            {sec ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            {busy ? 'Loading...' : sec ? 'Hide Details' : 'Reveal Card'}
                          </button>
                        </div>

                        {sec ? (
                          <>
                            <Tilt3DCard maxTilt={7} className="rounded-xl">
                              <VirtualCardVisual
                                network={order.category.toUpperCase().slice(0, 12)}
                                category={order.category}
                                balance={order.unitBalance}
                                theme="emerald"
                                brandName={config.brandName}
                                logoImageUrl={config.logoImageUrl}
                                cardNumber={sec.cardNumber}
                                expiry={sec.expiry || '12/29'}
                                cvv={sec.cvv}
                                holderName={sec.holderName || user.fullName}
                                compact
                              />
                            </Tilt3DCard>
                            <div className="space-y-2 text-xs">
                              {[
                                { label: 'Number / Code', val: sec.cardNumber, k: `${stockId}-num` },
                                sec.expiry
                                  ? { label: 'Expiry', val: sec.expiry, k: `${stockId}-exp` }
                                  : null,
                                sec.cvv
                                  ? { label: 'CVV', val: sec.cvv, k: `${stockId}-cvv` }
                                  : null,
                                sec.pin
                                  ? { label: 'PIN / Key', val: sec.pin, k: `${stockId}-pin` }
                                  : null,
                              ]
                                .filter((x): x is { label: string; val: string; k: string } => Boolean(x))
                                .map((row) => (
                                  <div
                                    key={row.k}
                                    className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white/[0.03] border border-white/[0.06]"
                                  >
                                    <span className="text-[#94A3B8]">{row.label}</span>
                                    <div className="flex items-center gap-2 min-w-0">
                                      <span className="font-mono text-[#F8FAFC] truncate">
                                        {row.val}
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() => copyValue(row.k, row.val, row.label)}
                                        className="text-[#94A3B8] hover:text-white cursor-pointer shrink-0"
                                      >
                                        {copiedKey === row.k ? (
                                          <Check
                                            className="w-3.5 h-3.5"
                                            style={{ color: 'var(--accent-light)' }}
                                          />
                                        ) : (
                                          <Copy className="w-3.5 h-3.5" />
                                        )}
                                      </button>
                                    </div>
                                  </div>
                                ))}
                              {sec.billingAddress && (
                                <p className="text-[#94A3B8] pt-1">
                                  <strong className="text-[#CBD5E1]">Billing:</strong>{' '}
                                  {sec.billingAddress}
                                </p>
                              )}
                              {sec.notes && (
                                <p className="text-[#94A3B8] leading-relaxed">{sec.notes}</p>
                              )}
                            </div>
                          </>
                        ) : (
                          <div className="py-6 text-center text-xs text-[#64748B]">
                            Protected inside your private vault. Click <strong className="text-[#CBD5E1]">Reveal Card</strong> to view & copy credentials.
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Tab 2: Deposit History */}
      {tab === 'deposits' && (
        <div className="surface-3d rounded-2xl border border-white/[0.09] overflow-hidden">
          {deposits.length === 0 ? (
            <div className="p-12 text-center space-y-3">
              <p className="text-sm text-[#94A3B8]">No deposit requests yet.</p>
              <button
                type="button"
                onClick={() => onNavigate('add-funds')}
                className="btn-accent px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer"
              >
                {config.navAddFunds || 'Add Funds'}
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-white/[0.08] text-xs uppercase tracking-wider text-[#64748B]">
                  <tr>
                    <th className="px-5 py-3.5">Method</th>
                    <th className="px-5 py-3.5">Amount</th>
                    <th className="px-5 py-3.5">Reference</th>
                    <th className="px-5 py-3.5">Status</th>
                    <th className="px-5 py-3.5">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.06]">
                  {deposits.map((dep) => {
                    const remaining = dep.timerExpiresAtMs - nowMs;
                    return (
                      <tr key={dep.id} className="hover:bg-white/[0.02]">
                        <td className="px-5 py-4 font-medium text-[#F1F5F9]">{dep.method}</td>
                        <td className="px-5 py-4 font-mono tabular-nums text-[#F8FAFC]">
                          {formatCurrency(
                            dep.status === 'approved' && dep.approvedAmount
                              ? dep.approvedAmount
                              : dep.amount
                          )}
                        </td>
                        <td className="px-5 py-4 font-mono text-xs text-[#94A3B8]">
                          {dep.transactionRef || '—'}
                        </td>
                        <td className="px-5 py-4">
                          {dep.status === 'pending' && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
                              <Clock className="w-3.5 h-3.5" />
                              Pending · {remaining > 0 ? formatCountdown(remaining) : 'Reviewing'}
                            </span>
                          )}
                          {dep.status === 'approved' && (
                            <span
                              className="text-xs font-semibold"
                              style={{ color: 'var(--accent-light)' }}
                            >
                              Approved
                            </span>
                          )}
                          {dep.status === 'rejected' && (
                            <span className="text-xs font-semibold text-rose-400">
                              Rejected{dep.adminNote ? ` · ${dep.adminNote}` : ''}
                            </span>
                          )}
                        </td>
                        <td className="px-5 py-4 text-xs text-[#94A3B8]">
                          {formatDate(dep.createdAtMs)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 3: Profile & Change Password */}
      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <form
            onSubmit={handleSaveProfile}
            className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#F8FAFC]">Profile Details</h2>
            <label className="block space-y-1.5">
              <span className="text-xs text-[#CBD5E1]">Full Name</span>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
                className="w-full h-11 px-3.5 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs text-[#CBD5E1]">Email</span>
              <input
                type="email"
                value={user.email}
                readOnly
                className="w-full h-11 px-3.5 rounded-lg border border-white/10 bg-[#070B10]/60 text-sm text-[#94A3B8] cursor-not-allowed"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs text-[#CBD5E1]">Country</span>
              <input
                type="text"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                className="w-full h-11 px-3.5 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
            </label>
            <button
              type="submit"
              disabled={savingProfile}
              className="btn-accent px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {savingProfile ? 'Saving...' : 'Save Profile'}
            </button>
          </form>

          <form
            onSubmit={handleChangePassword}
            className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-4"
          >
            <h2 className="font-display text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
              <KeyRound className="w-4 h-4" style={{ color: 'var(--accent-light)' }} />
              Change Password
            </h2>
            <label className="block space-y-1.5">
              <span className="text-xs text-[#CBD5E1]">Current Password</span>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                required
                autoComplete="current-password"
                className="w-full h-11 px-3.5 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs text-[#CBD5E1]">New Password</span>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
                className="w-full h-11 px-3.5 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-xs text-[#CBD5E1]">Confirm New Password</span>
              <input
                type="password"
                value={confirmNewPassword}
                onChange={(e) => setConfirmNewPassword(e.target.value)}
                required
                minLength={6}
                autoComplete="new-password"
                className="w-full h-11 px-3.5 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
            </label>
            <button
              type="submit"
              disabled={savingPass}
              className="btn-accent px-5 py-2.5 rounded-lg text-sm font-semibold cursor-pointer disabled:opacity-50"
            >
              {savingPass ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
