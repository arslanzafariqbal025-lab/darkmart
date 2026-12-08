import { useCallback, useEffect, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  CreditCard,
  Eye,
  KeyRound,
  LayoutDashboard,
  RefreshCw,
  Settings,
  Shield,
  ShoppingBag,
  Users,
  Wallet,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AdminOverviewPayload,
  DepositRequest,
  SiteConfig,
  UserProfile,
} from '../types';
import { mergeSiteConfig } from '../data/defaults';
import {
  adminResetUserPassword,
  adminSeedDefaults,
  adminUpdateUserBalance,
  adminUpdateUserRole,
  adminUpdateUserStatus,
  fetchAdminOverview,
  fetchDepositProofImage,
  reviewDepositRequest,
} from '../services/apiService';
import { formatCurrency } from '../utils/image';
import { AdminCardsTab } from '../components/admin/AdminCardsTab';
import { AdminContentTab } from '../components/admin/AdminContentTab';
import { AdminSettingsTab } from '../components/admin/AdminSettingsTab';

interface AdminPageProps {
  config: SiteConfig;
  currentUser: UserProfile;
  onPublicRefresh: () => Promise<void>;
  onUserUpdated: (user: UserProfile) => void;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', title: string, detail?: string) => void;
}

type AdminTab = 'overview' | 'deposits' | 'users' | 'orders' | 'cards' | 'content' | 'settings';

export function AdminPage({
  config,
  currentUser,
  onPublicRefresh,
  onUserUpdated,
  onToast,
}: AdminPageProps) {
  const [tab, setTab] = useState<AdminTab>('overview');
  const [data, setData] = useState<AdminOverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);

  // Deposit proof modal
  const [proofDep, setProofDep] = useState<DepositRequest | null>(null);
  const [proofImg, setProofImg] = useState('');
  const [loadingProof, setLoadingProof] = useState(false);
  const [creditInput, setCreditInput] = useState('');
  const [adminNote, setAdminNote] = useState('');
  const [reviewing, setReviewing] = useState(false);

  // User balance / password inputs keyed by uid
  const [balInputs, setBalInputs] = useState<Record<string, string>>({});
  const [pwInputs, setPwInputs] = useState<Record<string, string>>({});

  const loadAll = useCallback(async () => {
    try {
      const overview = await fetchAdminOverview();
      setData(overview);
      const me = overview.users.find((u) => u.uid === currentUser.uid);
      if (me) onUserUpdated(me);
    } catch (err) {
      onToast(
        'error',
        'Could not load admin data',
        err instanceof Error ? err.message : 'Please try again.'
      );
    } finally {
      setLoading(false);
    }
  }, [currentUser.uid, onToast, onUserUpdated]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const refreshBoth = useCallback(async () => {
    await Promise.all([loadAll(), onPublicRefresh()]);
  }, [loadAll, onPublicRefresh]);

  const openProof = async (dep: DepositRequest) => {
    setProofDep(dep);
    setCreditInput(String(dep.amount));
    setAdminNote(dep.adminNote || '');
    setProofImg('');
    setLoadingProof(true);
    try {
      const img = await fetchDepositProofImage(dep.id);
      setProofImg(img);
    } catch (err) {
      onToast('warning', 'Screenshot unavailable', err instanceof Error ? err.message : '');
    } finally {
      setLoadingProof(false);
    }
  };

  const handleReview = async (decision: 'approved' | 'rejected') => {
    if (!proofDep) return;
    setReviewing(true);
    try {
      await reviewDepositRequest(
        proofDep.id,
        decision,
        decision === 'approved' ? Number(creditInput) || proofDep.amount : 0,
        adminNote.trim()
      );
      setProofDep(null);
      await loadAll();
      onToast(
        decision === 'approved' ? 'success' : 'info',
        decision === 'approved' ? 'Deposit approved & credited' : 'Deposit rejected'
      );
    } catch (err) {
      onToast('error', 'Action failed', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setReviewing(false);
    }
  };

  const handleRestoreStarters = async () => {
    setSeeding(true);
    try {
      await adminSeedDefaults();
      await refreshBoth();
      onToast('success', 'Starter items restored', 'Missing default cards, blogs & reviews added.');
    } catch (err) {
      onToast('error', 'Restore failed', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setSeeding(false);
    }
  };

  const liveConfig = data?.siteConfig ? mergeSiteConfig(data.siteConfig) : config;
  const users = data?.users || [];
  const deposits = data?.deposits || [];
  const orders = data?.orders || [];
  const products = data?.products || [];
  const blogs = data?.blogs || [];
  const reviews = data?.reviews || [];
  const messages = data?.messages || [];

  const pendingDeposits = deposits.filter((d) => d.status === 'pending');
  const totalRevenue = orders.reduce((sum, o) => sum + (o.totalPaid || 0), 0);
  const totalWallets = users.reduce((sum, u) => sum + (u.balance || 0), 0);
  const unreadMessages = messages.filter((m) => m.status === 'new').length;

  const formatDate = (ms?: number) =>
    ms
      ? new Date(ms).toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '—';

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 space-y-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p
            className="text-xs font-semibold uppercase tracking-[0.2em] flex items-center gap-1.5"
            style={{ color: 'var(--accent-light)' }}
          >
            <Shield className="w-3.5 h-3.5" />
            Admin Control Panel
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8FAFC] mt-1">
            {liveConfig.brandName} Command Center
          </h1>
          <p className="text-xs text-[#94A3B8] mt-1">
            Signed in as <span className="font-mono text-[#CBD5E1]">{currentUser.email}</span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => void refreshBoth()}
            className="px-3.5 py-2 rounded-lg border border-white/14 bg-white/[0.03] hover:bg-white/[0.08] text-xs font-medium text-[#E2E8F0] inline-flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleRestoreStarters}
            disabled={seeding}
            className="px-3.5 py-2 rounded-lg border border-white/14 bg-white/[0.03] hover:bg-white/[0.08] text-xs font-medium text-[#CBD5E1] cursor-pointer disabled:opacity-50"
          >
            {seeding ? 'Restoring...' : 'Restore Missing Starters'}
          </button>
        </div>
      </div>

      {/* Main Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-white/[0.08] pb-3">
        {[
          { id: 'overview' as const, label: 'Overview', icon: LayoutDashboard },
          {
            id: 'deposits' as const,
            label: `Deposits (${pendingDeposits.length} pending)`,
            icon: Wallet,
          },
          { id: 'users' as const, label: `Users (${users.length})`, icon: Users },
          { id: 'orders' as const, label: `Orders (${orders.length})`, icon: ShoppingBag },
          { id: 'cards' as const, label: `Cards & Vault (${products.length})`, icon: CreditCard },
          {
            id: 'content' as const,
            label: `Blogs & Inbox${unreadMessages ? ` (${unreadMessages})` : ''}`,
            icon: BookOpen,
          },
          { id: 'settings' as const, label: 'Site Settings (A–Z)', icon: Settings },
        ].map(({ id, label, icon: Icon }) => {
          const active = tab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                active
                  ? 'btn-accent'
                  : 'border border-white/10 bg-[#0B1017] text-[#94A3B8] hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {label}
            </button>
          );
        })}
      </div>

      {loading && !data ? (
        <div className="surface-3d rounded-2xl border border-white/[0.08] p-16 text-center text-sm text-[#94A3B8]">
          Loading admin dashboard...
        </div>
      ) : (
        <>
          {/* OVERVIEW */}
          {tab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="surface-3d rounded-2xl border border-white/[0.09] p-5">
                  <div className="text-xs text-[#94A3B8]">Pending Deposits</div>
                  <div className="font-mono text-3xl font-bold tabular-nums text-amber-300 mt-1.5">
                    {pendingDeposits.length}
                  </div>
                </div>
                <div className="surface-3d rounded-2xl border border-white/[0.09] p-5">
                  <div className="text-xs text-[#94A3B8]">Registered Users</div>
                  <div className="font-mono text-3xl font-bold tabular-nums text-[#F8FAFC] mt-1.5">
                    {users.length}
                  </div>
                </div>
                <div className="surface-3d rounded-2xl border border-white/[0.09] p-5">
                  <div className="text-xs text-[#94A3B8]">Total Order Sales</div>
                  <div
                    className="font-mono text-3xl font-bold tabular-nums mt-1.5"
                    style={{ color: 'var(--accent-light)' }}
                  >
                    {formatCurrency(totalRevenue)}
                  </div>
                </div>
                <div className="surface-3d rounded-2xl border border-white/[0.09] p-5">
                  <div className="text-xs text-[#94A3B8]">User Wallet Balances</div>
                  <div className="font-mono text-3xl font-bold tabular-nums text-[#F8FAFC] mt-1.5">
                    {formatCurrency(totalWallets)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="surface-3d rounded-2xl border border-white/[0.09] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                      Pending RedotPay Deposits
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('deposits')}
                      className="text-xs text-[var(--accent-light)] cursor-pointer"
                    >
                      View all
                    </button>
                  </div>
                  {pendingDeposits.length === 0 ? (
                    <p className="text-xs text-[#64748B] py-4">No pending deposits right now.</p>
                  ) : (
                    pendingDeposits.slice(0, 5).map((dep) => (
                      <div
                        key={dep.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#070B10] px-4 py-3 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="font-semibold text-[#F1F5F9] truncate">
                            {dep.userName} · {formatCurrency(dep.amount)}
                          </div>
                          <div className="text-[#94A3B8] truncate">
                            {dep.method} · {formatDate(dep.createdAtMs)}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openProof(dep)}
                          className="btn-accent px-3 py-1.5 rounded-md font-semibold cursor-pointer shrink-0"
                        >
                          Review
                        </button>
                      </div>
                    ))
                  )}
                </div>

                <div className="surface-3d rounded-2xl border border-white/[0.09] p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h2 className="font-display text-base font-bold text-[#F8FAFC]">
                      Newest Joined Users
                    </h2>
                    <button
                      type="button"
                      onClick={() => setTab('users')}
                      className="text-xs text-[var(--accent-light)] cursor-pointer"
                    >
                      Manage users
                    </button>
                  </div>
                  {users.slice(0, 6).map((u) => (
                    <div
                      key={u.uid}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.07] bg-[#070B10] px-4 py-2.5 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-semibold text-[#F1F5F9] truncate">
                          {u.fullName}{' '}
                          {u.isAdmin && (
                            <span style={{ color: 'var(--accent-light)' }}>(Admin)</span>
                          )}
                        </div>
                        <div className="text-[#94A3B8] truncate">{u.email}</div>
                      </div>
                      <span className="font-mono tabular-nums text-[#E2E8F0] shrink-0">
                        {formatCurrency(u.balance)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* DEPOSITS */}
          {tab === 'deposits' && (
            <div className="surface-3d rounded-2xl border border-white/[0.09] overflow-hidden">
              {deposits.length === 0 ? (
                <div className="p-12 text-center text-sm text-[#94A3B8]">
                  No deposit submissions yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.08] uppercase tracking-wider text-[#64748B]">
                      <tr>
                        <th className="px-4 py-3.5">User</th>
                        <th className="px-4 py-3.5">Method</th>
                        <th className="px-4 py-3.5">Requested</th>
                        <th className="px-4 py-3.5">Reference</th>
                        <th className="px-4 py-3.5">Status</th>
                        <th className="px-4 py-3.5">Date</th>
                        <th className="px-4 py-3.5 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {deposits.map((dep) => (
                        <tr key={dep.id} className="hover:bg-white/[0.02]">
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-[#F1F5F9]">{dep.userName}</div>
                            <div className="text-[#94A3B8]">{dep.userEmail}</div>
                          </td>
                          <td className="px-4 py-3.5 text-[#E2E8F0]">{dep.method}</td>
                          <td className="px-4 py-3.5 font-mono tabular-nums text-[#F8FAFC]">
                            {formatCurrency(dep.amount)}
                          </td>
                          <td className="px-4 py-3.5 font-mono text-[#94A3B8]">
                            {dep.transactionRef || '—'}
                          </td>
                          <td className="px-4 py-3.5 capitalize">
                            <span
                              className={
                                dep.status === 'approved'
                                  ? 'text-emerald-400 font-semibold'
                                  : dep.status === 'rejected'
                                    ? 'text-rose-400 font-semibold'
                                    : 'text-amber-300 font-semibold'
                              }
                            >
                              {dep.status}
                            </span>
                          </td>
                          <td className="px-4 py-3.5 text-[#94A3B8]">
                            {formatDate(dep.createdAtMs)}
                          </td>
                          <td className="px-4 py-3.5 text-right">
                            <button
                              type="button"
                              onClick={() => openProof(dep)}
                              className="px-3 py-1.5 rounded-md border border-white/15 bg-white/[0.04] hover:bg-white/[0.1] text-[#F1F5F9] inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Inspect
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* USERS */}
          {tab === 'users' && (
            <div className="space-y-3">
              {users.map((u) => (
                <div
                  key={u.uid}
                  className="surface-3d rounded-2xl border border-white/[0.09] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-display text-base font-bold text-[#F8FAFC]">
                        {u.fullName}
                      </span>
                      {u.isPrimaryAdmin && (
                        <span
                          className="text-[11px] font-semibold"
                          style={{ color: 'var(--accent-light)' }}
                        >
                          Primary Admin
                        </span>
                      )}
                      {u.isAdmin && !u.isPrimaryAdmin && (
                        <span className="text-[11px] font-semibold text-sky-300">Admin</span>
                      )}
                      {u.status === 'blocked' && (
                        <span className="text-[11px] font-semibold text-rose-400">Blocked</span>
                      )}
                    </div>
                    <div className="text-xs text-[#94A3B8] font-mono break-all">{u.email}</div>
                    <div className="text-xs text-[#CBD5E1] font-mono tabular-nums pt-1">
                      Balance:{' '}
                      <strong style={{ color: 'var(--accent-light)' }}>
                        {formatCurrency(u.balance)}
                      </strong>{' '}
                      · Deposited: {formatCurrency(u.totalDeposited)} · Spent:{' '}
                      {formatCurrency(u.totalSpent)} · Orders: {u.ordersCount}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Balance Adjust */}
                    <input
                      type="number"
                      step="0.01"
                      placeholder="USD"
                      value={balInputs[u.uid] || ''}
                      onChange={(e) => setBalInputs({ ...balInputs, [u.uid]: e.target.value })}
                      className="w-24 h-9 px-2.5 rounded-lg border border-white/12 bg-[#070B10] font-mono text-xs text-[#F1F5F9]"
                    />
                    <button
                      type="button"
                      onClick={async () => {
                        const val = Number(balInputs[u.uid]);
                        if (!Number.isFinite(val)) return;
                        await adminUpdateUserBalance(u.uid, 'add', val);
                        setBalInputs({ ...balInputs, [u.uid]: '' });
                        await loadAll();
                        onToast('success', 'Balance added', `${u.fullName}: +${formatCurrency(val)}`);
                      }}
                      className="h-9 px-3 rounded-lg btn-accent text-xs font-semibold cursor-pointer"
                    >
                      +Add
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        const val = Number(balInputs[u.uid]);
                        if (!Number.isFinite(val)) return;
                        await adminUpdateUserBalance(u.uid, 'set', val);
                        setBalInputs({ ...balInputs, [u.uid]: '' });
                        await loadAll();
                        onToast('success', 'Balance set', `${u.fullName}: ${formatCurrency(val)}`);
                      }}
                      className="h-9 px-3 rounded-lg border border-white/15 text-xs text-[#E2E8F0] hover:bg-white/[0.08] cursor-pointer"
                    >
                      Set
                    </button>

                    {/* Password Reset & Status/Role for non-primary users */}
                    {!u.isPrimaryAdmin && (
                      <>
                        <div className="flex items-center gap-1">
                          <input
                            type="password"
                            placeholder="New pass"
                            value={pwInputs[u.uid] || ''}
                            onChange={(e) => setPwInputs({ ...pwInputs, [u.uid]: e.target.value })}
                            className="w-28 h-9 px-2.5 rounded-lg border border-white/12 bg-[#070B10] text-xs text-[#F1F5F9]"
                          />
                          <button
                            type="button"
                            onClick={async () => {
                              const np = pwInputs[u.uid] || '';
                              if (np.length < 6) {
                                onToast('warning', 'Min 6 chars', 'Enter at least 6 characters.');
                                return;
                              }
                              await adminResetUserPassword(u.uid, np);
                              setPwInputs({ ...pwInputs, [u.uid]: '' });
                              onToast('success', 'Password reset', `Updated for ${u.email}`);
                            }}
                            title="Reset user password"
                            className="h-9 px-2.5 rounded-lg border border-white/15 text-xs text-[#CBD5E1] hover:text-white cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateUserRole(u.uid, !u.isAdmin);
                            await loadAll();
                            onToast('info', u.isAdmin ? 'Admin role removed' : 'Granted Admin role');
                          }}
                          className="h-9 px-3 rounded-lg border border-white/15 text-xs text-[#CBD5E1] hover:text-white cursor-pointer"
                        >
                          {u.isAdmin ? 'Demote' : 'Make Admin'}
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            await adminUpdateUserStatus(
                              u.uid,
                              u.status === 'blocked' ? 'active' : 'blocked'
                            );
                            await loadAll();
                            onToast(
                              'info',
                              u.status === 'blocked' ? 'User unblocked' : 'User blocked'
                            );
                          }}
                          className="h-9 px-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-xs text-rose-300 cursor-pointer"
                        >
                          {u.status === 'blocked' ? 'Unblock' : 'Block'}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* ORDERS */}
          {tab === 'orders' && (
            <div className="surface-3d rounded-2xl border border-white/[0.09] overflow-hidden">
              {orders.length === 0 ? (
                <div className="p-12 text-center text-sm text-[#94A3B8]">No card orders yet.</div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/[0.08] uppercase tracking-wider text-[#64748B]">
                      <tr>
                        <th className="px-4 py-3.5">Order ID</th>
                        <th className="px-4 py-3.5">Buyer</th>
                        <th className="px-4 py-3.5">Card</th>
                        <th className="px-4 py-3.5">Qty</th>
                        <th className="px-4 py-3.5">Total Paid</th>
                        <th className="px-4 py-3.5">Date</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td className="px-4 py-3.5 font-mono text-[#CBD5E1]">{o.id}</td>
                          <td className="px-4 py-3.5">
                            <div className="font-semibold text-[#F1F5F9]">{o.userName}</div>
                            <div className="text-[#94A3B8]">{o.userEmail}</div>
                          </td>
                          <td className="px-4 py-3.5 text-[#F1F5F9]">{o.productTitle}</td>
                          <td className="px-4 py-3.5 font-mono tabular-nums">{o.quantity}</td>
                          <td
                            className="px-4 py-3.5 font-mono font-semibold tabular-nums"
                            style={{ color: 'var(--accent-light)' }}
                          >
                            {formatCurrency(o.totalPaid)}
                          </td>
                          <td className="px-4 py-3.5 text-[#94A3B8]">
                            {formatDate(o.createdAtMs)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* CARDS & VAULT */}
          {tab === 'cards' && (
            <AdminCardsTab
              config={liveConfig}
              products={products}
              onRefresh={refreshBoth}
              onToast={onToast}
            />
          )}

          {/* CONTENT & INBOX */}
          {tab === 'content' && (
            <AdminContentTab
              blogs={blogs}
              reviews={reviews}
              messages={messages}
              onRefresh={refreshBoth}
              onToast={onToast}
            />
          )}

          {/* FULL A-TO-Z SETTINGS */}
          {tab === 'settings' && (
            <AdminSettingsTab
              config={liveConfig}
              adminEmail={data?.adminEmail || currentUser.email}
              envManaged={Boolean(data?.envManaged)}
              isPrimaryAdmin={Boolean(currentUser.isPrimaryAdmin)}
              onSaved={refreshBoth}
              onUserUpdated={onUserUpdated}
              onToast={onToast}
            />
          )}
        </>
      )}

      {/* Deposit Proof Inspection Modal */}
      {proofDep && (
        <div
          className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setProofDep(null)}
        >
          <div
            className="surface-3d w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-2xl border border-white/15 p-6 space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display text-xl font-bold text-[#F8FAFC]">
                  Verify {proofDep.method} Receipt
                </h3>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  {proofDep.userName} ({proofDep.userEmail}) · Requested{' '}
                  <strong className="text-white">{formatCurrency(proofDep.amount)}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setProofDep(null)}
                className="text-[#94A3B8] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#05080C] p-3 flex items-center justify-center min-h-[200px]">
              {loadingProof ? (
                <span className="text-xs text-[#94A3B8]">Loading screenshot...</span>
              ) : proofImg ? (
                <img
                  src={proofImg}
                  alt="Customer payment receipt"
                  className="max-h-80 w-auto rounded-lg object-contain"
                />
              ) : (
                <span className="text-xs text-[#64748B]">No image attached.</span>
              )}
            </div>

            {proofDep.status === 'pending' && (
              <div className="space-y-3">
                <label className="block space-y-1">
                  <span className="text-xs text-[#CBD5E1]">USD Amount to Credit</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    value={creditInput}
                    onChange={(e) => setCreditInput(e.target.value)}
                    className="w-full h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] font-mono text-sm text-[#F1F5F9]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs text-[#CBD5E1]">Admin Note (Optional)</span>
                  <input
                    type="text"
                    value={adminNote}
                    onChange={(e) => setAdminNote(e.target.value)}
                    placeholder="Reason if rejecting or reference note"
                    className="w-full h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-xs text-[#F1F5F9]"
                  />
                </label>
                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => handleReview('approved')}
                    className="btn-accent flex-1 h-11 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Approve & Credit Wallet
                  </button>
                  <button
                    type="button"
                    disabled={reviewing}
                    onClick={() => handleReview('rejected')}
                    className="flex-1 h-11 rounded-lg border border-rose-500/35 bg-rose-500/12 text-rose-200 hover:bg-rose-500/20 text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                  >
                    <XCircle className="w-4 h-4" />
                    Reject Deposit
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
