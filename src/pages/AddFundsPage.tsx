import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  Clock,
  Copy,
  FileCheck2,
  LayoutDashboard,
  ShoppingBag,
  Upload,
} from 'lucide-react';
import type { AppRoute, DepositRequest, SiteConfig, UserProfile } from '../types';
import { submitDepositProof } from '../services/apiService';
import { compressImageFile, formatCountdown, formatCurrency } from '../utils/image';
import { QrCodeMatrix } from '../components/QrCodeMatrix';

interface AddFundsPageProps {
  config: SiteConfig;
  user: UserProfile;
  deposits: DepositRequest[];
  suggestedAmount?: number | null;
  onRefreshUser: () => Promise<void>;
  onNavigate: (route: AppRoute) => void;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', title: string, detail?: string) => void;
}

export function AddFundsPage({
  config,
  user,
  deposits,
  suggestedAmount,
  onRefreshUser,
  onNavigate,
  onToast,
}: AddFundsPageProps) {
  const methods = config.paymentMethods.length > 0 ? config.paymentMethods : [];
  const [selectedId, setSelectedId] = useState(methods[0]?.id || 'redotpay');
  const activeMethod = methods.find((m) => m.id === selectedId) || methods[0];

  const [amount, setAmount] = useState(suggestedAmount ? String(suggestedAmount) : '50');
  const [txRef, setTxRef] = useState('');
  const [proofData, setProofData] = useState('');
  const [proofName, setProofName] = useState('');
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedUid, setCopiedUid] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const fileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (suggestedAmount && suggestedAmount > 0) {
      setAmount(String(suggestedAmount));
    }
  }, [suggestedAmount]);

  useEffect(() => {
    const id = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const activePending = deposits.find((d) => d.status === 'pending');

  const handleCopyUid = async () => {
    if (!activeMethod?.accountUid) return;
    try {
      await navigator.clipboard.writeText(activeMethod.accountUid);
      setCopiedUid(true);
      onToast('success', 'UID copied', `${activeMethod.name} UID copied to clipboard.`);
      window.setTimeout(() => setCopiedUid(false), 1800);
    } catch {
      onToast('warning', 'Copy manually', activeMethod.accountUid);
    }
  };

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCompressing(true);
    try {
      const compressed = await compressImageFile(file, 1080, 900000);
      setProofData(compressed);
      setProofName(file.name);
      onToast('success', 'Receipt ready', file.name);
    } catch (err) {
      onToast('error', 'Invalid image', err instanceof Error ? err.message : 'Choose a JPG/PNG image.');
    } finally {
      setCompressing(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      onToast('warning', 'Invalid amount', 'Please enter a valid USD deposit amount.');
      return;
    }
    if (!proofData) {
      onToast('warning', 'Screenshot required', 'Please upload your payment receipt screenshot.');
      return;
    }

    setSubmitting(true);
    try {
      await submitDepositProof({
        method: activeMethod?.name || 'RedotPay',
        amount: numAmount,
        transactionRef: txRef.trim(),
        proofFileName: proofName || 'receipt.jpg',
        imageData: proofData,
      });
      setTxRef('');
      setProofData('');
      setProofName('');
      await onRefreshUser();
      onToast(
        'success',
        'Receipt submitted',
        `Your ${config.timerMinutes || 10}-minute review timer has started.`
      );
    } catch (err) {
      onToast('error', 'Submission failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const presets = [25, 50, 100, 250];

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-8">
      {/* Header Row */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2">
          {config.addFundsKicker && (
            <p
              className="text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: 'var(--accent-light)' }}
            >
              {config.addFundsKicker}
            </p>
          )}
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8FAFC]">
            {config.addFundsHeading || 'Add Funds'}
          </h1>
          {config.exchangeRateNote && (
            <p className="text-sm text-[#94A3B8] max-w-2xl">{config.exchangeRateNote}</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="px-4 py-2.5 rounded-xl border border-white/12 bg-[#0B1017] text-xs">
            <span className="text-[#94A3B8] block">Current Balance</span>
            <span
              className="font-mono text-base font-bold tabular-nums"
              style={{ color: 'var(--accent-light)' }}
            >
              {formatCurrency(user.balance)}
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('cards')}
            className="px-4 py-3 rounded-xl border border-white/12 bg-white/[0.03] hover:bg-white/[0.07] text-xs font-semibold text-[#F1F5F9] inline-flex items-center gap-2 cursor-pointer"
          >
            <ShoppingBag className="w-4 h-4" />
            {config.navCards || 'Buy Cards'}
          </button>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="px-4 py-3 rounded-xl border border-white/12 bg-white/[0.03] hover:bg-white/[0.07] text-xs font-semibold text-[#F1F5F9] inline-flex items-center gap-2 cursor-pointer"
          >
            <LayoutDashboard className="w-4 h-4" />
            {config.navDashboard || 'Dashboard'}
          </button>
        </div>
      </div>

      {/* Live Pending Deposit Countdown Banner */}
      {activePending && (
        <div
          className="rounded-2xl border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          style={{
            borderColor: 'var(--accent-border)',
            backgroundColor: 'var(--accent-soft)',
          }}
        >
          <div className="flex items-start gap-3.5">
            <Clock
              className="w-6 h-6 shrink-0 mt-0.5"
              style={{ color: 'var(--accent-light)' }}
            />
            <div>
              <div className="text-sm font-semibold text-[#F8FAFC]">
                Deposit Pending Verification · {formatCurrency(activePending.amount)} via{' '}
                {activePending.method}
              </div>
              <p className="text-xs text-[#CBD5E1] mt-1">
                Our team is checking your uploaded screenshot. Once approved, funds appear in your
                wallet automatically.
              </p>
            </div>
          </div>
          <div className="text-left sm:text-right shrink-0">
            <div className="text-[11px] uppercase tracking-wider text-[#94A3B8]">
              Review Timer
            </div>
            <div
              className="font-mono text-2xl font-bold tabular-nums"
              style={{ color: 'var(--accent-pale)' }}
            >
              {activePending.timerExpiresAtMs > nowMs
                ? formatCountdown(activePending.timerExpiresAtMs - nowMs)
                : 'In Queue'}
            </div>
          </div>
        </div>
      )}

      {/* Payment Method Tabs (only shown when Admin adds >1 method) */}
      {methods.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {methods.map((m) => {
            const active = m.id === activeMethod?.id;
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSelectedId(m.id)}
                className={`px-4 py-2.5 rounded-lg text-sm font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'text-white'
                    : 'border-white/12 bg-[#0B1017] text-[#94A3B8] hover:text-white'
                }`}
                style={
                  active
                    ? {
                        borderColor: 'var(--accent-border)',
                        backgroundColor: 'var(--accent-soft)',
                        color: 'var(--accent-pale)',
                      }
                    : undefined
                }
              >
                {m.name}
              </button>
            );
          })}
        </div>
      )}

      {/* Two-Column Step Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Step 1: RedotPay QR & UID */}
        {activeMethod && (
          <div className="lg:col-span-5 surface-3d rounded-2xl border border-white/[0.09] p-6 sm:p-7 space-y-6">
            <div>
              <div
                className="text-xs font-semibold uppercase tracking-[0.18em]"
                style={{ color: 'var(--accent-light)' }}
              >
                {config.step1Label || 'Step 01 · Send Payment'}
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F8FAFC] mt-1">
                {activeMethod.name}
              </h2>
              {activeMethod.secondaryDetail && (
                <p className="text-xs text-[#94A3B8] mt-1">{activeMethod.secondaryDetail}</p>
              )}
            </div>

            <div className="flex justify-center py-2">
              <QrCodeMatrix
                value={`${activeMethod.name}:${activeMethod.accountUid}`}
                label={activeMethod.name}
                imageUrl={activeMethod.qrImageUrl}
              />
            </div>

            <div className="space-y-3 border-t border-white/[0.08] pt-5">
              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
                  Account Name
                </div>
                <div className="text-sm font-semibold text-[#F1F5F9] mt-0.5">
                  {activeMethod.accountTitle}
                </div>
              </div>

              <div>
                <div className="text-[11px] uppercase tracking-wider text-[#64748B]">
                  {activeMethod.name} UID
                </div>
                <div className="mt-1 flex items-center justify-between gap-2 rounded-lg border border-white/12 bg-[#070B10] px-3.5 py-2.5">
                  <span className="font-mono text-sm font-semibold tabular-nums text-[#F8FAFC] break-all">
                    {activeMethod.accountUid}
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyUid}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold shrink-0 cursor-pointer"
                    style={{ color: 'var(--accent-light)' }}
                  >
                    {copiedUid ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedUid ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              {activeMethod.instructions && (
                <p className="text-xs text-[#94A3B8] leading-relaxed pt-1">
                  {activeMethod.instructions}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Step 2: Upload Payment Screenshot */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-7 surface-3d rounded-2xl border border-white/[0.09] p-6 sm:p-8 space-y-6"
        >
          <div>
            <div
              className="text-xs font-semibold uppercase tracking-[0.18em]"
              style={{ color: 'var(--accent-light)' }}
            >
              {config.step2Label || 'Step 02 · Submit Receipt'}
            </div>
            <h2 className="font-display text-2xl font-bold text-[#F8FAFC] mt-1">
              {config.step2Heading || 'Upload Payment Screenshot'}
            </h2>
            {config.step2Subtitle && (
              <p className="text-sm text-[#94A3B8] mt-1">{config.step2Subtitle}</p>
            )}
          </div>

          <div className="space-y-2.5">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5E1]">Amount Sent (USD)</span>
              <input
                type="number"
                step="0.01"
                min="1"
                max="100000"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
                className="w-full h-12 px-4 rounded-lg border border-white/12 bg-[#070B10] font-mono text-lg font-semibold tabular-nums text-[#F8FAFC]"
              />
            </label>
            <div className="flex flex-wrap gap-2">
              {presets.map((val) => (
                <button
                  key={val}
                  type="button"
                  onClick={() => setAmount(String(val))}
                  className="px-3.5 py-1.5 rounded-md border border-white/12 bg-white/[0.03] hover:bg-white/[0.08] font-mono text-xs tabular-nums text-[#E2E8F0] cursor-pointer"
                >
                  ${val}
                </button>
              ))}
            </div>
          </div>

          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#CBD5E1]">
              Transaction ID / Reference (Optional)
            </span>
            <input
              type="text"
              value={txRef}
              onChange={(e) => setTxRef(e.target.value)}
              placeholder="Paste RedotPay order or transfer reference"
              className="w-full h-11 px-3.5 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9] placeholder-[#64748B]"
            />
          </label>

          {/* Screenshot Upload Area */}
          <div className="space-y-2">
            <span className="text-xs font-medium text-[#CBD5E1] block">
              Payment Screenshot (JPG, PNG, WEBP)
            </span>
            <input
              ref={fileRef}
              type="file"
              accept="image/*"
              onChange={handleFile}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              disabled={compressing}
              className="w-full rounded-xl border border-dashed border-white/20 hover:border-[var(--accent)] bg-[#070B10] p-6 flex flex-col items-center justify-center gap-2 text-center transition-colors cursor-pointer"
            >
              {proofData ? (
                <>
                  <img
                    src={proofData}
                    alt="Uploaded payment receipt preview"
                    className="max-h-48 rounded-lg border border-white/10 object-contain mb-2"
                  />
                  <span
                    className="inline-flex items-center gap-1.5 text-xs font-semibold"
                    style={{ color: 'var(--accent-light)' }}
                  >
                    <FileCheck2 className="w-4 h-4" />
                    {proofName || 'Screenshot attached'} · Click to replace
                  </span>
                </>
              ) : (
                <>
                  <Upload className="w-6 h-6 text-[#94A3B8]" />
                  <span className="text-sm font-medium text-[#F1F5F9]">
                    {compressing ? 'Preparing image...' : 'Select Transfer Screenshot'}
                  </span>
                  <span className="text-xs text-[#64748B]">
                    Clearly show amount, date, and RedotPay confirmation
                  </span>
                </>
              )}
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting || compressing}
            className="btn-accent w-full h-12 rounded-lg text-sm font-semibold cursor-pointer disabled:opacity-50"
          >
            {submitting
              ? 'Submitting...'
              : config.submitProofButton || 'Submit Screenshot & Start Timer'}
          </button>
        </form>
      </div>
    </div>
  );
}
