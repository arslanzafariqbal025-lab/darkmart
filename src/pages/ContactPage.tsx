import { useState, type FormEvent } from 'react';
import { ChevronDown, Mail, MessageSquare, Phone, Send } from 'lucide-react';
import type { AppRoute, SiteConfig, UserProfile } from '../types';
import { submitContactMessage } from '../services/apiService';

interface ContactPageProps {
  config: SiteConfig;
  user: UserProfile | null;
  onNavigate: (route: AppRoute) => void;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', title: string, detail?: string) => void;
}

export function ContactPage({ config, user, onNavigate, onToast }: ContactPageProps) {
  const [name, setName] = useState(user?.fullName || '');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) {
      onToast('info', 'Sign in required', 'Please sign in first to send a support message.');
      onNavigate('signin');
      return;
    }
    if (!subject.trim() || !message.trim()) {
      onToast('warning', 'Missing fields', 'Please fill out both the subject and message.');
      return;
    }
    setSubmitting(true);
    try {
      await submitContactMessage({
        name: name.trim() || user.fullName,
        email: email.trim() || user.email,
        subject: subject.trim(),
        message: message.trim(),
      });
      setSubject('');
      setMessage('');
      onToast('success', 'Message sent', 'Your inquiry has been delivered to our support inbox.');
    } catch (err) {
      onToast('error', 'Failed to send', err instanceof Error ? err.message : 'Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const hasPhone = Boolean(config.contactPhone?.trim());
  const hasEmail = Boolean(config.contactEmail?.trim());

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
      <div className="max-w-2xl space-y-2.5 mb-12">
        {config.contactKicker && (
          <p
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: 'var(--accent-light)' }}
          >
            {config.contactKicker}
          </p>
        )}
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F8FAFC]">
          {config.contactHeading}
        </h1>
        {config.contactSubtitle && (
          <p className="text-base text-[#94A3B8] leading-relaxed">{config.contactSubtitle}</p>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Direct Desk Cards & Editable FAQs */}
        <div className="lg:col-span-5 space-y-5">
          {hasPhone && (
            <div className="surface-3d rounded-2xl border border-white/[0.09] p-5 flex items-start gap-4">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-light)' }}
              >
                <Phone className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs text-[#94A3B8]">
                  {config.contactPhoneLabel || 'Phone (Germany)'}
                </div>
                <div className="font-mono text-base font-semibold tabular-nums text-[#F8FAFC] mt-0.5">
                  {config.contactPhone}
                </div>
              </div>
            </div>
          )}

          {hasEmail && (
            <div className="surface-3d rounded-2xl border border-white/[0.09] p-5 flex items-start gap-4">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-light)' }}
              >
                <Mail className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs text-[#94A3B8]">
                  {config.contactEmailLabel || 'Email'}
                </div>
                <div className="text-sm font-medium text-[#F8FAFC] mt-0.5 break-all">
                  {config.contactEmail}
                </div>
              </div>
            </div>
          )}

          {(config.contactTicketTitle || config.contactTicketNote) && (
            <div className="surface-3d rounded-2xl border border-white/[0.09] p-5 flex items-start gap-4">
              <div
                className="w-10 h-10 rounded-lg flex items-center justify-center shrink-0"
                style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-light)' }}
              >
                <MessageSquare className="w-4 h-4" />
              </div>
              <div>
                <div className="text-sm font-semibold text-[#F8FAFC]">
                  {config.contactTicketTitle}
                </div>
                <p className="text-xs text-[#94A3B8] leading-relaxed mt-1">
                  {config.contactTicketNote}
                </p>
              </div>
            </div>
          )}

          {config.faqs.length > 0 && (
            <div className="pt-4 space-y-2.5">
              <h2 className="font-display text-lg font-semibold text-[#F1F5F9]">
                Quick Answers
              </h2>
              {config.faqs.map((faq, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={`${faq.q}-${idx}`}
                    className="rounded-xl border border-white/[0.09] bg-[#0B1017] overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-4 py-3.5 text-left flex items-center justify-between gap-3 text-sm font-medium text-[#F1F5F9] cursor-pointer"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-[#94A3B8] shrink-0 transition-transform ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 text-xs text-[#94A3B8] leading-relaxed border-t border-white/[0.06] pt-3">
                        {faq.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Support Ticket Form */}
        <div className="lg:col-span-7">
          <form
            onSubmit={handleSubmit}
            className="surface-3d rounded-2xl border border-white/[0.09] p-6 sm:p-8 space-y-5"
          >
            <div>
              <h2 className="font-display text-2xl font-bold text-[#F8FAFC]">
                {config.contactFormHeading || 'Send a Support Message'}
              </h2>
              {config.contactFormSubtitle && (
                <p className="text-sm text-[#94A3B8] mt-1">{config.contactFormSubtitle}</p>
              )}
            </div>

            {!user && (
              <div className="rounded-xl border border-white/12 bg-white/[0.03] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-[#CBD5E1]">
                <span>Please sign in to submit a tracked support ticket to our team.</span>
                <button
                  type="button"
                  onClick={() => onNavigate('signin')}
                  className="btn-accent px-4 py-2 rounded-md font-semibold cursor-pointer shrink-0"
                >
                  {config.navSignIn || 'Sign In'}
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#CBD5E1]">Your Name</span>
                <input
                  type="text"
                  value={name || user?.fullName || ''}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full name"
                  required
                  className="w-full h-11 px-3.5 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9] placeholder-[#64748B]"
                />
              </label>
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#CBD5E1]">Your Email</span>
                <input
                  type="email"
                  value={email || user?.email || ''}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  required
                  className="w-full h-11 px-3.5 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9] placeholder-[#64748B]"
                />
              </label>
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5E1]">Subject</span>
              <input
                type="text"
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="Deposit question, card inquiry, or order help"
                required
                className="w-full h-11 px-3.5 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9] placeholder-[#64748B]"
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#CBD5E1]">Message</span>
              <textarea
                rows={5}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Share details of your request..."
                required
                className="w-full p-3.5 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9] placeholder-[#64748B] resize-y"
              />
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="btn-accent w-full sm:w-auto px-6 py-3 rounded-lg text-sm font-semibold inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
