import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import {
  Check,
  KeyRound,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import type { AccentTheme, SiteConfig, UserProfile } from '../../types';
import { adminSaveSiteConfig, adminUpdateCredentials } from '../../services/apiService';
import { compressImageFile } from '../../utils/image';
import { ResilientImage } from '../ResilientImage';

interface AdminSettingsTabProps {
  config: SiteConfig;
  adminEmail: string;
  envManaged: boolean;
  isPrimaryAdmin: boolean;
  onSaved: () => Promise<void>;
  onUserUpdated: (user: UserProfile) => void;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', title: string, detail?: string) => void;
}

type SectionId =
  | 'brand'
  | 'nav'
  | 'hero'
  | 'cards-services'
  | 'about-team'
  | 'reviews-blog'
  | 'payments'
  | 'contact-faqs'
  | 'footer'
  | 'auth'
  | 'credentials';

const SECTIONS: Array<{ id: SectionId; label: string; keywords: string }> = [
  { id: 'brand', label: 'Theme & Logo', keywords: 'theme color accent emerald sapphire gold crimson logo brand name tagline' },
  { id: 'nav', label: 'Navigation', keywords: 'nav menu home cards blog contact sign in sign up add funds dashboard button' },
  { id: 'hero', label: 'Hero', keywords: 'hero headline eyebrow subtitle cta button image banner stats' },
  { id: 'cards-services', label: 'Cards & Services', keywords: 'catalog featured balance price buy now out of stock available total services' },
  { id: 'about-team', label: 'About & Team', keywords: 'about highlights leadership executive team founder director ceo portrait photo' },
  { id: 'reviews-blog', label: 'Reviews & Blog', keywords: 'reviews testimonials verified buyers blog stories heading kicker' },
  { id: 'payments', label: 'RedotPay & Funds', keywords: 'redotpay payment qr uid add funds screenshot timer minutes instructions' },
  { id: 'contact-faqs', label: 'Contact & FAQs', keywords: 'contact phone germany email support form faq questions answers' },
  { id: 'footer', label: 'Footer & Links', keywords: 'footer copyright legal social facebook instagram youtube google github linkedin' },
  { id: 'auth', label: 'Auth Copy', keywords: 'sign in sign up create account login subtitle note' },
  { id: 'credentials', label: 'Admin Login', keywords: 'admin email password credentials security change login' },
];

const THEME_SWATCHES: Array<{ id: AccentTheme; label: string; color: string }> = [
  { id: 'emerald', label: 'Emerald Platinum', color: '#10B981' },
  { id: 'sapphire', label: 'Sapphire Steel', color: '#3B82F6' },
  { id: 'gold', label: 'Champagne Gold', color: '#D4AF6A' },
  { id: 'crimson', label: 'Royal Crimson', color: '#E11D48' },
];

function ImageField({
  label,
  hint,
  value,
  onChange,
  onToast,
  maxChars = 350000,
}: {
  label: string;
  hint?: string;
  value: string;
  onChange: (next: string) => void;
  onToast: AdminSettingsTabProps['onToast'];
  maxChars?: number;
}) {
  const [busy, setBusy] = useState(false);

  const handleFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const dataUrl = await compressImageFile(file, 1080, maxChars);
      onChange(dataUrl);
      onToast('success', `${label} uploaded`, 'Click Save All Settings to publish.');
    } catch (err) {
      onToast('error', 'Upload failed', err instanceof Error ? err.message : 'Invalid image.');
    } finally {
      setBusy(false);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#CBD5E1]">{label}</span>
        {hint && <span className="text-[11px] text-[#64748B]">{hint}</span>}
      </div>
      <div className="flex flex-wrap gap-2">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Paste image URL (https://...) or leave blank"
          className="flex-1 min-w-[200px] h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-xs text-[#F1F5F9]"
        />
        <label className="h-10 px-3 rounded-lg border border-white/15 bg-white/[0.04] hover:bg-white/[0.08] text-xs font-medium text-[#F1F5F9] inline-flex items-center gap-1.5 cursor-pointer">
          <Upload className="w-3.5 h-3.5" />
          {busy ? 'Uploading...' : 'Upload'}
          <input type="file" accept="image/*" onChange={handleFile} className="hidden" />
        </label>
        {value && (
          <button
            type="button"
            onClick={() => onChange('')}
            className="h-10 px-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-xs text-rose-300 hover:bg-rose-500/20 cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>
      {value && (
        <ResilientImage
          src={value}
          alt={label}
          className="h-24 w-auto max-w-[220px] rounded-lg border border-white/12 object-cover bg-[#070B10]"
        />
      )}
    </div>
  );
}

function TextInput({
  label,
  value,
  onChange,
  placeholder,
  multiline = false,
  rows = 3,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  placeholder?: string;
  multiline?: boolean;
  rows?: number;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-medium text-[#CBD5E1]">{label}</span>
      {multiline ? (
        <textarea
          rows={rows}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full p-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9] placeholder-[#64748B]"
        />
      ) : (
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9] placeholder-[#64748B]"
        />
      )}
    </label>
  );
}

export function AdminSettingsTab({
  config,
  adminEmail,
  envManaged,
  isPrimaryAdmin,
  onSaved,
  onUserUpdated,
  onToast,
}: AdminSettingsTabProps) {
  const [draft, setDraft] = useState<SiteConfig>(config);
  const [section, setSection] = useState<SectionId>('brand');
  const [query, setQuery] = useState('');
  const [saving, setSaving] = useState(false);

  // Admin Login credentials form
  const [currentPassword, setCurrentPassword] = useState('');
  const [newEmail, setNewEmail] = useState(adminEmail);
  const [newPassword, setNewPassword] = useState('');
  const [savingCreds, setSavingCreds] = useState(false);

  useEffect(() => {
    setDraft(config);
  }, [config]);

  useEffect(() => {
    setNewEmail(adminEmail);
  }, [adminEmail]);

  const setField = <K extends keyof SiteConfig>(key: K, value: SiteConfig[K]) => {
    setDraft((prev) => ({ ...prev, [key]: value }));
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await adminSaveSiteConfig(draft);
      await onSaved();
      onToast('success', 'All website settings saved', 'Changes are live across your entire site.');
    } catch (err) {
      onToast('error', 'Save failed', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveCredentials = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      onToast('warning', 'Current password required');
      return;
    }
    setSavingCreds(true);
    try {
      const res = await adminUpdateCredentials({
        currentPassword,
        newEmail: newEmail.trim() || undefined,
        newPassword: newPassword || undefined,
      });
      setCurrentPassword('');
      setNewPassword('');
      onUserUpdated(res.user);
      await onSaved();
      onToast('success', 'Admin credentials updated', `Active Admin email: ${res.adminEmail}`);
    } catch (err) {
      onToast('error', 'Update failed', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setSavingCreds(false);
    }
  };

  const q = query.trim().toLowerCase();
  const visibleSections = q
    ? SECTIONS.filter(
        (s) => s.label.toLowerCase().includes(q) || s.keywords.toLowerCase().includes(q)
      )
    : SECTIONS;

  const isVisible = (id: SectionId) => (q ? visibleSections.some((s) => s.id === id) : section === id);

  return (
    <div className="space-y-6">
      {/* Top Sticky Save Bar + Quick Search */}
      <div className="surface-3d rounded-2xl border border-white/[0.1] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-[#64748B] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find any word, section, image, phone, QR, FAQ..."
            className="w-full h-10 pl-10 pr-3 rounded-lg border border-white/12 bg-[#070B10] text-xs text-[#F1F5F9] placeholder-[#64748B]"
          />
        </div>
        <button
          type="button"
          onClick={handleSave}
          disabled={saving}
          className="btn-accent px-5 h-10 rounded-lg text-xs font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shrink-0"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save All Website Settings'}
        </button>
      </div>

      {/* Section Pills */}
      {!q && (
        <div className="flex flex-wrap gap-1.5">
          {SECTIONS.map((s) => (
            <button
              key={s.id}
              type="button"
              onClick={() => setSection(s.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                section === s.id
                  ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-pale)]'
                  : 'border-white/10 bg-[#0B1017] text-[#94A3B8] hover:text-white'
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      )}

      {q && visibleSections.length === 0 && (
        <div className="surface-3d rounded-xl border border-white/[0.08] p-8 text-center text-xs text-[#94A3B8]">
          No setting sections match “{query}”. Try words like hero, logo, phone, redotpay, team,
          services, footer, or password.
        </div>
      )}

      {/* 1. THEME & LOGO */}
      {isVisible('brand') && (
        <section className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-5">
          <h3 className="font-display text-lg font-bold text-[#F8FAFC]">Theme, Brand & Logo</h3>

          <div className="space-y-2">
            <span className="text-xs font-medium text-[#CBD5E1] block">Website Accent Color</span>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {THEME_SWATCHES.map((sw) => {
                const active = draft.accentTheme === sw.id;
                return (
                  <button
                    key={sw.id}
                    type="button"
                    onClick={() => setField('accentTheme', sw.id)}
                    className={`p-3 rounded-xl border text-left flex items-center gap-2.5 cursor-pointer ${
                      active
                        ? 'border-white/40 bg-white/[0.08]'
                        : 'border-white/10 bg-[#070B10] hover:border-white/25'
                    }`}
                  >
                    <span
                      className="w-5 h-5 rounded-full shrink-0 flex items-center justify-center"
                      style={{ backgroundColor: sw.color }}
                    >
                      {active && <Check className="w-3 h-3 text-black" />}
                    </span>
                    <span className="text-xs font-medium text-[#F1F5F9]">{sw.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="Brand Name"
              value={draft.brandName}
              onChange={(v) => setField('brandName', v)}
            />
            <TextInput
              label="Tagline"
              value={draft.tagline}
              onChange={(v) => setField('tagline', v)}
            />
          </div>

          <ImageField
            label="Custom Logo Image"
            hint="Leave blank to use the default 3D hexagonal crest"
            value={draft.logoImageUrl}
            onChange={(v) => setField('logoImageUrl', v)}
            onToast={onToast}
            maxChars={280000}
          />
        </section>
      )}

      {/* 2. NAVIGATION LABELS */}
      {isVisible('nav') && (
        <section className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
            Navigation Bar & Menu Labels
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <TextInput label="Home Link" value={draft.navHome} onChange={(v) => setField('navHome', v)} />
            <TextInput label="Cards Link" value={draft.navCards} onChange={(v) => setField('navCards', v)} />
            <TextInput label="Blog Link" value={draft.navBlog} onChange={(v) => setField('navBlog', v)} />
            <TextInput label="Contact Link" value={draft.navContact} onChange={(v) => setField('navContact', v)} />
            <TextInput label="Sign In Button" value={draft.navSignIn} onChange={(v) => setField('navSignIn', v)} />
            <TextInput label="Sign Up Button" value={draft.navSignUp} onChange={(v) => setField('navSignUp', v)} />
            <TextInput label="Add Funds Button" value={draft.navAddFunds} onChange={(v) => setField('navAddFunds', v)} />
            <TextInput label="Dashboard Label" value={draft.navDashboard} onChange={(v) => setField('navDashboard', v)} />
          </div>
        </section>
      )}

      {/* 3. HERO */}
      {isVisible('hero') && (
        <section className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#F8FAFC]">Home Page Hero Section</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="Small Eyebrow Label"
              value={draft.heroEyebrow}
              onChange={(v) => setField('heroEyebrow', v)}
            />
            <TextInput
              label="Hero Visual Title"
              value={draft.heroCardLabel}
              onChange={(v) => setField('heroCardLabel', v)}
            />
          </div>
          <TextInput
            label="Main Headline"
            value={draft.heroHeadline}
            onChange={(v) => setField('heroHeadline', v)}
          />
          <TextInput
            label="Hero Description / Subtitle"
            value={draft.heroSubtitle}
            onChange={(v) => setField('heroSubtitle', v)}
            multiline
            rows={3}
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput
              label="Primary Button Text"
              value={draft.heroPrimaryCta}
              onChange={(v) => setField('heroPrimaryCta', v)}
            />
            <TextInput
              label="Secondary Button Text"
              value={draft.heroSecondaryCta}
              onChange={(v) => setField('heroSecondaryCta', v)}
            />
            <TextInput
              label="Hero Visual Sublabel"
              value={draft.heroCardSublabel}
              onChange={(v) => setField('heroCardSublabel', v)}
            />
          </div>

          <ImageField
            label="Custom Hero Image"
            hint="Leave blank for the interactive 3D floating virtual card showcase"
            value={draft.heroImageUrl}
            onChange={(v) => setField('heroImageUrl', v)}
            onToast={onToast}
            maxChars={400000}
          />

          <div className="pt-4 border-t border-white/[0.08] space-y-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#CBD5E1] cursor-pointer">
              <input
                type="checkbox"
                checked={draft.showHeroStats}
                onChange={(e) => setField('showHeroStats', e.target.checked)}
                className="accent-[var(--accent)]"
              />
              Show optional Hero stat boxes (off by default)
            </label>
            {draft.showHeroStats && (
              <div className="space-y-2.5">
                {draft.heroStats.map((st, idx) => (
                  <div key={idx} className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={st.value}
                      onChange={(e) => {
                        const next = [...draft.heroStats];
                        next[idx] = { ...next[idx], value: e.target.value };
                        setField('heroStats', next);
                      }}
                      placeholder="Value (e.g. 5,000+)"
                      className="w-40 h-9 px-3 rounded-lg border border-white/12 bg-[#070B10] text-xs text-[#F1F5F9]"
                    />
                    <input
                      type="text"
                      value={st.label}
                      onChange={(e) => {
                        const next = [...draft.heroStats];
                        next[idx] = { ...next[idx], label: e.target.value };
                        setField('heroStats', next);
                      }}
                      placeholder="Label"
                      className="flex-1 min-w-[160px] h-9 px-3 rounded-lg border border-white/12 bg-[#070B10] text-xs text-[#F1F5F9]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setField(
                          'heroStats',
                          draft.heroStats.filter((_, i) => i !== idx)
                        )
                      }
                      className="h-9 px-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
                <button
                  type="button"
                  onClick={() =>
                    setField('heroStats', [...draft.heroStats, { value: '', label: '' }])
                  }
                  className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-[#CBD5E1] inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Stat Box
                </button>
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. CARDS & SERVICES */}
      {isVisible('cards-services') && (
        <section className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-6">
          <div className="space-y-4">
            <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
              Cards Section & Tile Labels
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <TextInput label="Home Cards Kicker" value={draft.featuredKicker} onChange={(v) => setField('featuredKicker', v)} />
              <TextInput label="Home Cards Heading" value={draft.featuredHeading} onChange={(v) => setField('featuredHeading', v)} />
              <TextInput label="View All Button" value={draft.viewAllCardsLabel} onChange={(v) => setField('viewAllCardsLabel', v)} />
              <TextInput label="Cards Page Kicker" value={draft.cardsPageKicker} onChange={(v) => setField('cardsPageKicker', v)} />
              <TextInput label="Cards Page Heading" value={draft.cardsPageHeading} onChange={(v) => setField('cardsPageHeading', v)} />
              <TextInput label="Empty Catalog Text" value={draft.emptyCardsText} onChange={(v) => setField('emptyCardsText', v)} />
              <TextInput label="Buy Button Text" value={draft.buyNowLabel} onChange={(v) => setField('buyNowLabel', v)} />
              <TextInput label="Out of Stock Text" value={draft.outOfStockLabel} onChange={(v) => setField('outOfStockLabel', v)} />
              <TextInput label="Balance Label" value={draft.balanceLabel} onChange={(v) => setField('balanceLabel', v)} />
              <TextInput label="Price Label" value={draft.priceLabel} onChange={(v) => setField('priceLabel', v)} />
              <TextInput label="Available Word" value={draft.availableLabel} onChange={(v) => setField('availableLabel', v)} />
              <TextInput label="Total Word" value={draft.totalLabel} onChange={(v) => setField('totalLabel', v)} />
            </div>
            <TextInput
              label="Home Cards Subtitle"
              value={draft.featuredSubtitle}
              onChange={(v) => setField('featuredSubtitle', v)}
            />
            <TextInput
              label="Cards Page Subtitle"
              value={draft.cardsPageSubtitle}
              onChange={(v) => setField('cardsPageSubtitle', v)}
            />
          </div>

          <div className="pt-5 border-t border-white/[0.08] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-[#F8FAFC]">Our Services</h3>
              <button
                type="button"
                onClick={() =>
                  setField('services', [
                    ...draft.services,
                    {
                      num: String(draft.services.length + 1).padStart(2, '0'),
                      title: 'New Service',
                      body: 'Describe what you provide to your customers.',
                    },
                  ])
                }
                className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-[#E2E8F0] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Service
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextInput label="Services Kicker" value={draft.servicesKicker} onChange={(v) => setField('servicesKicker', v)} />
              <TextInput label="Services Heading" value={draft.servicesHeading} onChange={(v) => setField('servicesHeading', v)} />
            </div>
            <TextInput label="Services Subtitle" value={draft.servicesSubtitle} onChange={(v) => setField('servicesSubtitle', v)} />

            <div className="space-y-3">
              {draft.services.map((srv, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-white/[0.08] bg-[#070B10] p-4 space-y-2.5"
                >
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={srv.num}
                      onChange={(e) => {
                        const next = [...draft.services];
                        next[idx] = { ...next[idx], num: e.target.value };
                        setField('services', next);
                      }}
                      placeholder="01"
                      className="w-16 h-9 px-2.5 rounded-md border border-white/12 bg-[#0B1017] font-mono text-xs text-[#F1F5F9]"
                    />
                    <input
                      type="text"
                      value={srv.title}
                      onChange={(e) => {
                        const next = [...draft.services];
                        next[idx] = { ...next[idx], title: e.target.value };
                        setField('services', next);
                      }}
                      placeholder="Service title"
                      className="flex-1 h-9 px-3 rounded-md border border-white/12 bg-[#0B1017] text-sm text-[#F1F5F9]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setField(
                          'services',
                          draft.services.filter((_, i) => i !== idx)
                        )
                      }
                      className="h-9 px-2.5 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    value={srv.body}
                    onChange={(e) => {
                      const next = [...draft.services];
                      next[idx] = { ...next[idx], body: e.target.value };
                      setField('services', next);
                    }}
                    placeholder="Service description"
                    className="w-full p-2.5 rounded-md border border-white/12 bg-[#0B1017] text-xs text-[#CBD5E1]"
                  />
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* 5. ABOUT & TEAM */}
      {isVisible('about-team') && (
        <section className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-6">
          <div className="space-y-4">
            <h3 className="font-display text-lg font-bold text-[#F8FAFC]">About Section</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <TextInput label="About Kicker" value={draft.aboutKicker} onChange={(v) => setField('aboutKicker', v)} />
              <TextInput label="About Heading" value={draft.aboutTitle} onChange={(v) => setField('aboutTitle', v)} />
            </div>
            <TextInput label="About Paragraph" value={draft.aboutBody} onChange={(v) => setField('aboutBody', v)} multiline rows={4} />
            <TextInput label="About Button Label" value={draft.aboutCtaLabel} onChange={(v) => setField('aboutCtaLabel', v)} />
            <ImageField
              label="About Section Image"
              hint="Leave blank for the sleek Dark Mart crest monolith"
              value={draft.aboutImageUrl}
              onChange={(v) => setField('aboutImageUrl', v)}
              onToast={onToast}
              maxChars={400000}
            />

            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#CBD5E1]">About Highlight Boxes</span>
                <button
                  type="button"
                  onClick={() =>
                    setField('aboutHighlights', [
                      ...draft.aboutHighlights,
                      { title: 'New Highlight', body: '' },
                    ])
                  }
                  className="text-xs text-[var(--accent-light)] cursor-pointer"
                >
                  + Add Highlight
                </button>
              </div>
              {draft.aboutHighlights.map((hl, idx) => (
                <div key={idx} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                  <input
                    type="text"
                    value={hl.title}
                    onChange={(e) => {
                      const next = [...draft.aboutHighlights];
                      next[idx] = { ...next[idx], title: e.target.value };
                      setField('aboutHighlights', next);
                    }}
                    placeholder="Title"
                    className="sm:col-span-4 h-9 px-3 rounded-md border border-white/12 bg-[#070B10] text-xs text-[#F1F5F9]"
                  />
                  <input
                    type="text"
                    value={hl.body}
                    onChange={(e) => {
                      const next = [...draft.aboutHighlights];
                      next[idx] = { ...next[idx], body: e.target.value };
                      setField('aboutHighlights', next);
                    }}
                    placeholder="Description"
                    className="sm:col-span-7 h-9 px-3 rounded-md border border-white/12 bg-[#070B10] text-xs text-[#F1F5F9]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setField(
                        'aboutHighlights',
                        draft.aboutHighlights.filter((_, i) => i !== idx)
                      )
                    }
                    className="sm:col-span-1 h-9 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-300 flex items-center justify-center cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-5 border-t border-white/[0.08] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
                Executive Leadership (Home Page)
              </h3>
              <label className="inline-flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.showTeamSection}
                  onChange={(e) => setField('showTeamSection', e.target.checked)}
                  className="accent-[var(--accent)]"
                />
                Show Leadership Section
              </label>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <TextInput label="Team Kicker" value={draft.teamKicker} onChange={(v) => setField('teamKicker', v)} />
              <TextInput label="Team Heading" value={draft.teamHeading} onChange={(v) => setField('teamHeading', v)} />
              <TextInput label="Team Subtitle" value={draft.teamSubtitle} onChange={(v) => setField('teamSubtitle', v)} />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
              {/* Leader 1 */}
              <div className="rounded-xl border border-white/[0.08] bg-[#070B10] p-4 space-y-3">
                <div className="text-xs font-semibold text-[var(--accent-light)]">Leader #1</div>
                <TextInput
                  label="Full Name"
                  value={draft.teamFounder.name}
                  onChange={(v) => setField('teamFounder', { ...draft.teamFounder, name: v })}
                />
                <TextInput
                  label="Role / Title"
                  value={draft.teamFounder.role}
                  onChange={(v) => setField('teamFounder', { ...draft.teamFounder, role: v })}
                />
                <TextInput
                  label="Short Bio"
                  value={draft.teamFounder.bio}
                  onChange={(v) => setField('teamFounder', { ...draft.teamFounder, bio: v })}
                  multiline
                  rows={2}
                />
                <ImageField
                  label="Portrait Photo"
                  hint="Blank = metallic initials"
                  value={draft.teamFounder.imageUrl || ''}
                  onChange={(v) => setField('teamFounder', { ...draft.teamFounder, imageUrl: v })}
                  onToast={onToast}
                  maxChars={320000}
                />
              </div>

              {/* Leader 2 */}
              <div className="rounded-xl border border-white/[0.08] bg-[#070B10] p-4 space-y-3">
                <div className="text-xs font-semibold text-[var(--accent-light)]">Leader #2</div>
                <TextInput
                  label="Full Name"
                  value={draft.teamDirector.name}
                  onChange={(v) => setField('teamDirector', { ...draft.teamDirector, name: v })}
                />
                <TextInput
                  label="Role / Title"
                  value={draft.teamDirector.role}
                  onChange={(v) => setField('teamDirector', { ...draft.teamDirector, role: v })}
                />
                <TextInput
                  label="Short Bio"
                  value={draft.teamDirector.bio}
                  onChange={(v) => setField('teamDirector', { ...draft.teamDirector, bio: v })}
                  multiline
                  rows={2}
                />
                <ImageField
                  label="Portrait Photo"
                  hint="Blank = metallic initials"
                  value={draft.teamDirector.imageUrl || ''}
                  onChange={(v) => setField('teamDirector', { ...draft.teamDirector, imageUrl: v })}
                  onToast={onToast}
                  maxChars={320000}
                />
              </div>
            </div>
          </div>
        </section>
      )}

      {/* 6. REVIEWS & BLOG HEADINGS */}
      {isVisible('reviews-blog') && (
        <section className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
            Reviews & Blog Section Headings
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput label="Reviews Kicker" value={draft.reviewsKicker} onChange={(v) => setField('reviewsKicker', v)} />
            <TextInput label="Reviews Heading" value={draft.reviewsHeading} onChange={(v) => setField('reviewsHeading', v)} />
            <TextInput label="Blog Kicker" value={draft.blogKicker} onChange={(v) => setField('blogKicker', v)} />
            <TextInput label="Blog Heading" value={draft.blogHeading} onChange={(v) => setField('blogHeading', v)} />
            <TextInput label="Read All Stories Button" value={draft.readAllStoriesLabel} onChange={(v) => setField('readAllStoriesLabel', v)} />
          </div>
          <TextInput
            label="Blog Page Subtitle"
            value={draft.blogPageSubtitle}
            onChange={(v) => setField('blogPageSubtitle', v)}
          />
        </section>
      )}

      {/* 7. REDOTPAY & ADD FUNDS */}
      {isVisible('payments') && (
        <section className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-5">
          <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
            RedotPay & Add Funds Page
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <TextInput label="Page Kicker" value={draft.addFundsKicker} onChange={(v) => setField('addFundsKicker', v)} />
            <TextInput label="Page Heading" value={draft.addFundsHeading} onChange={(v) => setField('addFundsHeading', v)} />
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5E1]">Review Timer (Minutes)</span>
              <input
                type="number"
                min="1"
                max="120"
                value={draft.timerMinutes}
                onChange={(e) =>
                  setField('timerMinutes', Math.max(1, Math.min(120, Number(e.target.value) || 10)))
                }
                className="w-full h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] font-mono text-sm text-[#F1F5F9]"
              />
            </label>
            <TextInput label="Step 1 Label" value={draft.step1Label} onChange={(v) => setField('step1Label', v)} />
            <TextInput label="Step 2 Label" value={draft.step2Label} onChange={(v) => setField('step2Label', v)} />
            <TextInput label="Step 2 Heading" value={draft.step2Heading} onChange={(v) => setField('step2Heading', v)} />
            <TextInput label="Submit Proof Button" value={draft.submitProofButton} onChange={(v) => setField('submitProofButton', v)} />
          </div>
          <TextInput label="Top Funding Note" value={draft.exchangeRateNote} onChange={(v) => setField('exchangeRateNote', v)} />
          <TextInput label="Step 2 Subtitle" value={draft.step2Subtitle} onChange={(v) => setField('step2Subtitle', v)} />

          <div className="pt-4 border-t border-white/[0.08] space-y-4">
            <div className="flex items-center justify-between">
              <h4 className="text-sm font-semibold text-[#F1F5F9]">Deposit Payment Methods</h4>
              <button
                type="button"
                onClick={() =>
                  setField('paymentMethods', [
                    ...draft.paymentMethods,
                    {
                      id: `pm_${Date.now().toString(36)}`,
                      name: 'RedotPay',
                      accountTitle: 'Dark Mart',
                      accountUid: '',
                      secondaryDetail: 'USD / USDT',
                      instructions: 'Send transfer and upload receipt screenshot below.',
                      qrImageUrl: '',
                    },
                  ])
                }
                className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-[#E2E8F0] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add Method
              </button>
            </div>

            {draft.paymentMethods.map((pm, idx) => (
              <div
                key={pm.id || idx}
                className="rounded-xl border border-white/[0.09] bg-[#070B10] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[var(--accent-light)]">
                    Method #{idx + 1}: {pm.name}
                  </span>
                  {draft.paymentMethods.length > 1 && (
                    <button
                      type="button"
                      onClick={() =>
                        setField(
                          'paymentMethods',
                          draft.paymentMethods.filter((_, i) => i !== idx)
                        )
                      }
                      className="text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
                    >
                      Remove
                    </button>
                  )}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <TextInput
                    label="Method Name"
                    value={pm.name}
                    onChange={(v) => {
                      const next = [...draft.paymentMethods];
                      next[idx] = { ...next[idx], name: v };
                      setField('paymentMethods', next);
                    }}
                  />
                  <TextInput
                    label="Account Title"
                    value={pm.accountTitle}
                    onChange={(v) => {
                      const next = [...draft.paymentMethods];
                      next[idx] = { ...next[idx], accountTitle: v };
                      setField('paymentMethods', next);
                    }}
                  />
                  <TextInput
                    label="RedotPay UID / Wallet ID"
                    value={pm.accountUid}
                    onChange={(v) => {
                      const next = [...draft.paymentMethods];
                      next[idx] = { ...next[idx], accountUid: v };
                      setField('paymentMethods', next);
                    }}
                  />
                  <TextInput
                    label="Sub-Label (e.g. USD / USDT)"
                    value={pm.secondaryDetail || ''}
                    onChange={(v) => {
                      const next = [...draft.paymentMethods];
                      next[idx] = { ...next[idx], secondaryDetail: v };
                      setField('paymentMethods', next);
                    }}
                  />
                </div>
                <TextInput
                  label="Buyer Transfer Instructions"
                  value={pm.instructions}
                  onChange={(v) => {
                    const next = [...draft.paymentMethods];
                    next[idx] = { ...next[idx], instructions: v };
                    setField('paymentMethods', next);
                  }}
                  multiline
                  rows={2}
                />
                <ImageField
                  label={`${pm.name} QR Code Image`}
                  hint="Upload your real RedotPay QR"
                  value={pm.qrImageUrl || ''}
                  onChange={(v) => {
                    const next = [...draft.paymentMethods];
                    next[idx] = { ...next[idx], qrImageUrl: v };
                    setField('paymentMethods', next);
                  }}
                  onToast={onToast}
                  maxChars={320000}
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 8. CONTACT & FAQS */}
      {isVisible('contact-faqs') && (
        <section className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-5">
          <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
            Contact Page & Quick Answers (FAQs)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput label="Contact Kicker" value={draft.contactKicker} onChange={(v) => setField('contactKicker', v)} />
            <TextInput label="Contact Heading" value={draft.contactHeading} onChange={(v) => setField('contactHeading', v)} />
            <TextInput label="Phone Label" value={draft.contactPhoneLabel} onChange={(v) => setField('contactPhoneLabel', v)} />
            <TextInput label="Phone Number (blank = hide)" value={draft.contactPhone} onChange={(v) => setField('contactPhone', v)} placeholder="+49 30 8941 2600" />
            <TextInput label="Email Label" value={draft.contactEmailLabel} onChange={(v) => setField('contactEmailLabel', v)} />
            <TextInput label="Public Email (blank = hide)" value={draft.contactEmail} onChange={(v) => setField('contactEmail', v)} placeholder="Leave blank to keep hidden" />
            <TextInput label="Support Box Title" value={draft.contactTicketTitle} onChange={(v) => setField('contactTicketTitle', v)} />
            <TextInput label="Form Heading" value={draft.contactFormHeading} onChange={(v) => setField('contactFormHeading', v)} />
          </div>
          <TextInput label="Contact Subtitle" value={draft.contactSubtitle} onChange={(v) => setField('contactSubtitle', v)} />
          <TextInput label="Support Box Note" value={draft.contactTicketNote} onChange={(v) => setField('contactTicketNote', v)} />
          <TextInput label="Form Subtitle" value={draft.contactFormSubtitle} onChange={(v) => setField('contactFormSubtitle', v)} />

          <div className="pt-4 border-t border-white/[0.08] space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#F1F5F9]">FAQs</span>
              <button
                type="button"
                onClick={() => setField('faqs', [...draft.faqs, { q: '', a: '' }])}
                className="px-3 py-1.5 rounded-lg border border-white/15 text-xs text-[#E2E8F0] inline-flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" /> Add FAQ
              </button>
            </div>
            {draft.faqs.map((faq, idx) => (
              <div
                key={idx}
                className="rounded-xl border border-white/[0.08] bg-[#070B10] p-3.5 space-y-2"
              >
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    value={faq.q}
                    onChange={(e) => {
                      const next = [...draft.faqs];
                      next[idx] = { ...next[idx], q: e.target.value };
                      setField('faqs', next);
                    }}
                    placeholder="Question"
                    className="flex-1 h-9 px-3 rounded-md border border-white/12 bg-[#0B1017] text-xs text-[#F1F5F9]"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setField(
                        'faqs',
                        draft.faqs.filter((_, i) => i !== idx)
                      )
                    }
                    className="h-9 px-2.5 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <textarea
                  rows={2}
                  value={faq.a}
                  onChange={(e) => {
                    const next = [...draft.faqs];
                    next[idx] = { ...next[idx], a: e.target.value };
                    setField('faqs', next);
                  }}
                  placeholder="Answer"
                  className="w-full p-2.5 rounded-md border border-white/12 bg-[#0B1017] text-xs text-[#CBD5E1]"
                />
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 9. FOOTER & SOCIAL LINKS */}
      {isVisible('footer') && (
        <section className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-5">
          <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
            Footer Copy & 6 Social Media Links
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <TextInput label="Explore Heading" value={draft.footerExploreHeading} onChange={(v) => setField('footerExploreHeading', v)} />
            <TextInput label="Account Heading" value={draft.footerAccountHeading} onChange={(v) => setField('footerAccountHeading', v)} />
            <TextInput label="Contact Heading" value={draft.footerContactHeading} onChange={(v) => setField('footerContactHeading', v)} />
            <TextInput label="Payment Label" value={draft.footerPaymentLabel} onChange={(v) => setField('footerPaymentLabel', v)} />
            <TextInput label="Payment Value" value={draft.footerPaymentValue} onChange={(v) => setField('footerPaymentValue', v)} />
            <TextInput label="Copyright Line" value={draft.copyrightText} onChange={(v) => setField('copyrightText', v)} />
          </div>
          <TextInput label="Footer Description" value={draft.footerDescription} onChange={(v) => setField('footerDescription', v)} multiline rows={2} />
          <TextInput label="Footer Legal Note" value={draft.footerLegalNote} onChange={(v) => setField('footerLegalNote', v)} multiline rows={2} />

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 pt-3 border-t border-white/[0.08]">
            {(['facebook', 'instagram', 'youtube', 'google', 'github', 'linkedin'] as const).map(
              (key) => (
                <TextInput
                  key={key}
                  label={`${key.charAt(0).toUpperCase() + key.slice(1)} URL`}
                  value={draft.socialLinks[key] || ''}
                  onChange={(v) =>
                    setField('socialLinks', { ...draft.socialLinks, [key]: v })
                  }
                  placeholder={`https://${key}.com/...`}
                />
              )
            )}
          </div>
        </section>
      )}

      {/* 10. AUTH PAGE COPY */}
      {isVisible('auth') && (
        <section className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-4">
          <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
            Sign In / Sign Up Page Text
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <TextInput label="Sign In Title" value={draft.signInTitle} onChange={(v) => setField('signInTitle', v)} />
            <TextInput label="Sign Up Title" value={draft.signUpTitle} onChange={(v) => setField('signUpTitle', v)} />
            <TextInput label="Sign In Subtitle" value={draft.signInSubtitle} onChange={(v) => setField('signInSubtitle', v)} />
            <TextInput label="Sign Up Subtitle" value={draft.signUpSubtitle} onChange={(v) => setField('signUpSubtitle', v)} />
          </div>
          <TextInput label="Auth Footer Note" value={draft.authFooterNote} onChange={(v) => setField('authFooterNote', v)} />
        </section>
      )}

      {/* 11. ADMIN LOGIN CREDENTIALS */}
      {isVisible('credentials') && (
        <form
          onSubmit={handleSaveCredentials}
          className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-4 max-w-xl"
        >
          <h3 className="font-display text-lg font-bold text-[#F8FAFC] flex items-center gap-2">
            <KeyRound className="w-4 h-4" style={{ color: 'var(--accent-light)' }} />
            Primary Admin Login Credentials
          </h3>

          {!isPrimaryAdmin ? (
            <p className="text-xs text-[#94A3B8]">
              Only the Primary Admin account can change the primary Admin email or password.
            </p>
          ) : envManaged ? (
            <p className="text-xs text-amber-200 leading-relaxed">
              Your Admin password is currently managed via the <code className="font-mono">ADMIN_PASSWORD</code>{' '}
              environment secret. Update it inside Settings → Secrets to change it.
            </p>
          ) : (
            <>
              <p className="text-xs text-[#94A3B8]">
                Update your Admin login email or password. Changing either immediately signs out old
                tokens and refreshes your current session.
              </p>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#CBD5E1]">Admin Email Address</span>
                <input
                  type="email"
                  value={newEmail}
                  onChange={(e) => setNewEmail(e.target.value)}
                  required
                  className="w-full h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] font-mono text-xs text-[#F1F5F9]"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#CBD5E1]">
                  Current Admin Password *
                </span>
                <input
                  type="password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                  autoComplete="current-password"
                  className="w-full h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#CBD5E1]">
                  New Admin Password (leave blank to keep current)
                </span>
                <input
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  minLength={newPassword ? 6 : undefined}
                  autoComplete="new-password"
                  placeholder="Min 6 characters"
                  className="w-full h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
                />
              </label>
              <button
                type="submit"
                disabled={savingCreds}
                className="btn-accent px-5 py-2.5 rounded-lg text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {savingCreds ? 'Updating...' : 'Update Admin Login'}
              </button>
            </>
          )}
        </form>
      )}
    </div>
  );
}
