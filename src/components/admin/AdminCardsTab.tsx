import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Edit3, KeyRound, Plus, Trash2, Upload, X } from 'lucide-react';
import type { CardProduct, CardStockSlot, CardStyleTheme, SiteConfig } from '../../types';
import {
  adminAddCardStock,
  adminCreateCard,
  adminDeleteCard,
  adminDeleteCardStock,
  adminFetchCardStock,
  adminUpdateCard,
} from '../../services/apiService';
import { compressImageFile, formatCurrency } from '../../utils/image';
import { VirtualCardVisual } from '../VirtualCardVisual';

interface AdminCardsTabProps {
  config: SiteConfig;
  products: CardProduct[];
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', title: string, detail?: string) => void;
}

const THEMES: CardStyleTheme[] = [
  'obsidian',
  'emerald',
  'platinum',
  'gold',
  'crimson',
  'slate',
  'bronze',
];

const EMPTY_FORM = {
  title: '',
  category: '',
  network: '',
  description: '',
  imageUrl: '',
  cardBalance: '50',
  price: '50',
  availablePieces: '0',
  styleTheme: 'obsidian' as CardStyleTheme,
  featured: true,
  isActive: true,
};

export function AdminCardsTab({ config, products, onRefresh, onToast }: AdminCardsTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [uploadingImg, setUploadingImg] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  // Vault Modal state
  const [vaultProduct, setVaultProduct] = useState<CardProduct | null>(null);
  const [slots, setSlots] = useState<CardStockSlot[]>([]);
  const [loadingVault, setLoadingVault] = useState(false);
  const [addingSlot, setAddingSlot] = useState(false);
  const [secretForm, setSecretForm] = useState({
    cardNumber: '',
    expiry: '12/29',
    cvv: '',
    holderName: 'DARK MART PREPAID',
    pin: '',
    billingAddress: '',
    notes: '',
  });

  const startEdit = (p: CardProduct) => {
    setEditingId(p.id);
    setForm({
      title: p.title,
      category: p.category,
      network: p.network,
      description: p.description || '',
      imageUrl: p.imageUrl || '',
      cardBalance: String(p.cardBalance),
      price: String(p.price),
      availablePieces: String(p.availablePieces),
      styleTheme: p.styleTheme || 'obsidian',
      featured: Boolean(p.featured),
      isActive: Boolean(p.isActive),
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const resetForm = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
  };

  const handleUploadImage = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingImg(true);
    try {
      const dataUrl = await compressImageFile(file, 960, 380000);
      setForm((prev) => ({ ...prev, imageUrl: dataUrl }));
      onToast('success', 'Card image uploaded');
    } catch (err) {
      onToast('error', 'Upload failed', err instanceof Error ? err.message : 'Invalid image.');
    } finally {
      setUploadingImg(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.category.trim()) {
      onToast('warning', 'Missing fields', 'Please enter a card title and custom category.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        title: form.title.trim(),
        category: form.category.trim(),
        network: form.network.trim() || form.category.trim().toUpperCase().slice(0, 18),
        description: form.description.trim(),
        imageUrl: form.imageUrl.trim(),
        cardBalance: Math.max(0.01, Number(form.cardBalance) || 10),
        price: Math.max(0.01, Number(form.price) || Number(form.cardBalance) || 10),
        availablePieces: Math.max(0, Math.floor(Number(form.availablePieces) || 0)),
        styleTheme: form.styleTheme,
        featured: form.featured,
        isActive: form.isActive,
      };
      if (editingId) {
        await adminUpdateCard(editingId, payload);
        onToast('success', 'Card updated', payload.title);
      } else {
        await adminCreateCard(payload);
        onToast('success', 'Card created', payload.title);
      }
      resetForm();
      await onRefresh();
    } catch (err) {
      onToast('error', 'Save failed', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (p: CardProduct) => {
    try {
      await adminDeleteCard(p.id);
      if (editingId === p.id) resetForm();
      await onRefresh();
      onToast('info', 'Card deleted', p.title);
    } catch (err) {
      onToast('error', 'Delete failed', err instanceof Error ? err.message : 'Try again.');
    }
  };

  const openVault = async (p: CardProduct) => {
    setVaultProduct(p);
    setLoadingVault(true);
    try {
      const list = await adminFetchCardStock(p.id);
      setSlots(list);
    } catch (err) {
      onToast('error', 'Could not load vault', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setLoadingVault(false);
    }
  };

  const handleAddSecret = async (e: FormEvent) => {
    e.preventDefault();
    if (!vaultProduct) return;
    if (!secretForm.cardNumber.trim()) {
      onToast('warning', 'Required', 'Enter the card number or voucher code.');
      return;
    }
    setAddingSlot(true);
    try {
      await adminAddCardStock(vaultProduct.id, {
        cardNumber: secretForm.cardNumber.trim(),
        expiry: secretForm.expiry.trim(),
        cvv: secretForm.cvv.trim(),
        holderName: secretForm.holderName.trim(),
        pin: secretForm.pin.trim(),
        billingAddress: secretForm.billingAddress.trim(),
        notes: secretForm.notes.trim(),
      });
      setSecretForm({
        cardNumber: '',
        expiry: '12/29',
        cvv: '',
        holderName: 'DARK MART PREPAID',
        pin: '',
        billingAddress: '',
        notes: '',
      });
      const list = await adminFetchCardStock(vaultProduct.id);
      setSlots(list);
      await onRefresh();
      onToast('success', 'Voucher added to vault', 'Available stock count updated.');
    } catch (err) {
      onToast('error', 'Failed to add voucher', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setAddingSlot(false);
    }
  };

  const handleDeleteSlot = async (slotId: string) => {
    if (!vaultProduct) return;
    try {
      await adminDeleteCardStock(vaultProduct.id, slotId);
      const list = await adminFetchCardStock(vaultProduct.id);
      setSlots(list);
      await onRefresh();
      onToast('info', 'Vault slot removed');
    } catch (err) {
      onToast('error', 'Remove failed', err instanceof Error ? err.message : 'Try again.');
    }
  };

  return (
    <div className="space-y-8">
      {/* Create / Edit Card Form + Live Preview */}
      <form
        onSubmit={handleSubmit}
        className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#F8FAFC]">
              {editingId ? 'Edit Virtual Card' : 'Add New Virtual Card'}
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Type any custom category name and paste/upload your own card image link (or leave
              blank for the 3D metallic card). Zero extra service fees are added.
            </p>
          </div>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-[#CBD5E1] hover:text-white cursor-pointer"
            >
              Cancel Edit
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-[#CBD5E1]">Card Title *</span>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g., Visa Virtual Prepaid $100"
                required
                className="w-full h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5E1]">
                Category (Type anything) *
              </span>
              <input
                type="text"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="Visa, Gaming, Gift Card, Travel..."
                required
                className="w-full h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5E1]">Network / Corner Label</span>
              <input
                type="text"
                value={form.network}
                onChange={(e) => setForm({ ...form, network: e.target.value })}
                placeholder="VISA, MASTERCARD, PUBG UC..."
                className="w-full h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5E1]">Card Balance (USD) *</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={form.cardBalance}
                onChange={(e) => setForm({ ...form, cardBalance: e.target.value })}
                required
                className="w-full h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] font-mono text-sm tabular-nums text-[#F1F5F9]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5E1]">Selling Price (USD) *</span>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
                required
                className="w-full h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] font-mono text-sm tabular-nums text-[#F1F5F9]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5E1]">Available Pieces</span>
              <input
                type="number"
                min="0"
                value={form.availablePieces}
                onChange={(e) => setForm({ ...form, availablePieces: e.target.value })}
                className="w-full h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] font-mono text-sm tabular-nums text-[#F1F5F9]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5E1]">Metallic Finish Theme</span>
              <select
                value={form.styleTheme}
                onChange={(e) =>
                  setForm({ ...form, styleTheme: e.target.value as CardStyleTheme })
                }
                className="w-full h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9] capitalize"
              >
                {THEMES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </label>

            <div className="sm:col-span-2 space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5E1] block">
                Custom Card Image URL or Upload (Optional)
              </span>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="https://... (leave blank for 3D metallic card)"
                  className="flex-1 min-w-[200px] h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-xs text-[#F1F5F9]"
                />
                <input
                  ref={fileRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadImage}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  disabled={uploadingImg}
                  className="px-3 h-10 rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-[#F1F5F9] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Upload className="w-3.5 h-3.5" />
                  {uploadingImg ? 'Uploading...' : 'Upload'}
                </button>
                {form.imageUrl && (
                  <button
                    type="button"
                    onClick={() => setForm((prev) => ({ ...prev, imageUrl: '' }))}
                    className="px-3 h-10 rounded-lg border border-rose-500/35 bg-rose-500/10 text-xs font-medium text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    Clear Image
                  </button>
                )}
              </div>
            </div>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-[#CBD5E1]">Short Description</span>
              <textarea
                rows={2}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe where buyers can use this virtual card..."
                className="w-full p-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
            </label>

            <div className="sm:col-span-2 flex flex-wrap items-center gap-6 text-xs text-[#CBD5E1]">
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.featured}
                  onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                  className="accent-[var(--accent)]"
                />
                Show on Home Page (Featured)
              </label>
              <label className="inline-flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={form.isActive}
                  onChange={(e) => setForm({ ...form, isActive: e.target.checked })}
                  className="accent-[var(--accent)]"
                />
                Visible in Storefront (Active)
              </label>
            </div>
          </div>

          {/* Live Preview */}
          <div className="lg:col-span-4 space-y-3">
            <div className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Live Card Preview
            </div>
            <VirtualCardVisual
              network={form.network || form.category.toUpperCase().slice(0, 12) || 'VIRTUAL'}
              category={form.category || 'Category'}
              balance={Number(form.cardBalance) || 0}
              theme={form.styleTheme}
              imageUrl={form.imageUrl}
              brandName={config.brandName}
              logoImageUrl={config.logoImageUrl}
            />
            <div className="flex items-center justify-between text-xs text-[#94A3B8] pt-1">
              <span>Selling Price:</span>
              <span
                className="font-mono font-semibold tabular-nums"
                style={{ color: 'var(--accent-light)' }}
              >
                {formatCurrency(Number(form.price) || 0)}
              </span>
            </div>
            <button
              type="submit"
              disabled={saving}
              className="btn-accent w-full h-11 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              {saving ? 'Saving...' : editingId ? 'Save Changes' : 'Add Card to Store'}
            </button>
          </div>
        </div>
      </form>

      {/* Cards List */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {products.map((p) => (
          <div
            key={p.id}
            className="surface-3d rounded-2xl border border-white/[0.09] p-4 flex flex-col gap-3"
          >
            <VirtualCardVisual
              network={p.network}
              category={p.category}
              balance={p.cardBalance}
              theme={p.styleTheme}
              imageUrl={p.imageUrl}
              brandName={config.brandName}
              logoImageUrl={config.logoImageUrl}
              compact
            />
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div
                  className="text-[11px] font-medium truncate"
                  style={{ color: 'var(--accent-light)' }}
                >
                  {p.category} {!p.isActive && '· Hidden'} {p.featured && '· Featured'}
                </div>
                <h3 className="font-display text-base font-semibold text-[#F8FAFC] truncate">
                  {p.title}
                </h3>
              </div>
              <span className="font-mono text-xs tabular-nums text-[#CBD5E1] shrink-0">
                {p.availablePieces} pcs
              </span>
            </div>
            <div className="flex items-center justify-between text-xs border-y border-white/[0.07] py-2 font-mono tabular-nums">
              <span className="text-[#94A3B8]">Bal: {formatCurrency(p.cardBalance)}</span>
              <span style={{ color: 'var(--accent-light)' }}>
                Price: {formatCurrency(p.price)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => openVault(p)}
                className="flex-1 h-9 rounded-lg border border-white/14 bg-white/[0.04] hover:bg-white/[0.09] text-xs font-semibold text-[#F1F5F9] inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <KeyRound className="w-3.5 h-3.5" style={{ color: 'var(--accent-light)' }} />
                Vault
              </button>
              <button
                type="button"
                onClick={() => startEdit(p)}
                className="h-9 px-3 rounded-lg border border-white/14 bg-white/[0.03] hover:bg-white/[0.08] text-xs text-[#E2E8F0] inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                Edit
              </button>
              <button
                type="button"
                onClick={() => handleDelete(p)}
                aria-label="Delete card"
                className="h-9 px-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {/* Secret Voucher Vault Modal */}
      {vaultProduct && (
        <div
          className="fixed inset-0 z-[90] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setVaultProduct(null)}
        >
          <div
            className="surface-3d w-full max-w-2xl max-h-[88vh] overflow-y-auto rounded-2xl border border-white/15 p-6 space-y-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.08] pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-[#F8FAFC]">
                  Card Vault · {vaultProduct.title}
                </h3>
                <p className="text-xs text-[#94A3B8] mt-0.5">
                  Pre-load licensed card numbers or gift voucher codes. Each purchase delivers one
                  available slot privately to the buyer.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVaultProduct(null)}
                className="text-[#94A3B8] hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSecret} className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <input
                type="text"
                value={secretForm.cardNumber}
                onChange={(e) => setSecretForm({ ...secretForm, cardNumber: e.target.value })}
                placeholder="Card Number or Voucher Code *"
                required
                className="sm:col-span-2 h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] font-mono text-xs text-[#F1F5F9]"
              />
              <input
                type="text"
                value={secretForm.expiry}
                onChange={(e) => setSecretForm({ ...secretForm, expiry: e.target.value })}
                placeholder="Expiry (e.g. 12/29)"
                className="h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] font-mono text-xs text-[#F1F5F9]"
              />
              <input
                type="text"
                value={secretForm.cvv}
                onChange={(e) => setSecretForm({ ...secretForm, cvv: e.target.value })}
                placeholder="CVV / Security Code"
                className="h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] font-mono text-xs text-[#F1F5F9]"
              />
              <input
                type="text"
                value={secretForm.holderName}
                onChange={(e) => setSecretForm({ ...secretForm, holderName: e.target.value })}
                placeholder="Holder Name"
                className="h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-xs text-[#F1F5F9]"
              />
              <input
                type="text"
                value={secretForm.pin}
                onChange={(e) => setSecretForm({ ...secretForm, pin: e.target.value })}
                placeholder="PIN / Redeem Key (Optional)"
                className="h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] font-mono text-xs text-[#F1F5F9]"
              />
              <input
                type="text"
                value={secretForm.billingAddress}
                onChange={(e) => setSecretForm({ ...secretForm, billingAddress: e.target.value })}
                placeholder="Billing Address (Optional)"
                className="sm:col-span-2 h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-xs text-[#F1F5F9]"
              />
              <input
                type="text"
                value={secretForm.notes}
                onChange={(e) => setSecretForm({ ...secretForm, notes: e.target.value })}
                placeholder="Usage note for buyer (Optional)"
                className="sm:col-span-2 h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-xs text-[#F1F5F9]"
              />
              <button
                type="submit"
                disabled={addingSlot}
                className="btn-accent sm:col-span-2 h-10 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {addingSlot ? 'Adding...' : 'Add Voucher to Vault (+1 Stock)'}
              </button>
            </form>

            <div className="space-y-2">
              <div className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Stored Slots ({slots.length})
              </div>
              {loadingVault ? (
                <p className="text-xs text-[#94A3B8] py-4">Loading vault...</p>
              ) : slots.length === 0 ? (
                <p className="text-xs text-[#64748B] py-4">
                  No credentials loaded for this card yet.
                </p>
              ) : (
                <div className="divide-y divide-white/[0.07] rounded-xl border border-white/[0.08] bg-[#070B10]">
                  {slots.map((s) => (
                    <div
                      key={s.id}
                      className="px-4 py-3 flex items-center justify-between gap-3 text-xs"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-[#F1F5F9]">{s.label}</div>
                        <div className="text-[11px] text-[#64748B]">
                          {s.status === 'available'
                            ? 'Ready for delivery'
                            : `Sold · Order ${s.orderId || '—'}`}
                        </div>
                      </div>
                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className={`text-[11px] font-semibold ${
                            s.status === 'available' ? 'text-emerald-400' : 'text-[#94A3B8]'
                          }`}
                        >
                          {s.status}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteSlot(s.id)}
                          aria-label="Remove slot"
                          className="text-rose-400 hover:text-rose-300 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
