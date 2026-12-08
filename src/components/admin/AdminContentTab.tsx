import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { BookOpen, Edit3, Mail, Plus, Star, Trash2, Upload } from 'lucide-react';
import type { BlogPost, ClientReview, ContactMessage } from '../../types';
import {
  adminCreateBlog,
  adminCreateReview,
  adminDeleteBlog,
  adminDeleteMessage,
  adminDeleteReview,
  adminUpdateBlog,
  adminUpdateMessageStatus,
  adminUpdateReview,
} from '../../services/apiService';
import { compressImageFile } from '../../utils/image';
import { ResilientImage } from '../ResilientImage';

interface AdminContentTabProps {
  blogs: BlogPost[];
  reviews: ClientReview[];
  messages: ContactMessage[];
  onRefresh: () => Promise<void>;
  onToast: (type: 'success' | 'error' | 'info' | 'warning', title: string, detail?: string) => void;
}

const EMPTY_BLOG = {
  title: '',
  category: 'Buyer Story',
  excerpt: '',
  content: '',
  coverImage: '',
  author: '',
  readTime: '3 min read',
  publishedDate: new Date().toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric',
  }),
  published: true,
};

const EMPTY_REVIEW = {
  clientName: '',
  role: 'Verified Buyer',
  country: 'Germany',
  rating: '5',
  comment: '',
  cardUsed: '',
  isActive: true,
};

export function AdminContentTab({
  blogs,
  reviews,
  messages,
  onRefresh,
  onToast,
}: AdminContentTabProps) {
  const [sub, setSub] = useState<'blogs' | 'reviews' | 'inbox'>('blogs');

  // Blog state
  const [editBlogId, setEditBlogId] = useState<string | null>(null);
  const [blogForm, setBlogForm] = useState(EMPTY_BLOG);
  const [savingBlog, setSavingBlog] = useState(false);
  const [uploadingCover, setUploadingCover] = useState(false);
  const coverFileRef = useRef<HTMLInputElement | null>(null);

  // Review state
  const [editRevId, setEditRevId] = useState<string | null>(null);
  const [revForm, setRevForm] = useState(EMPTY_REVIEW);
  const [savingRev, setSavingRev] = useState(false);

  const handleUploadCover = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    try {
      const dataUrl = await compressImageFile(file, 1080, 400000);
      setBlogForm((prev) => ({ ...prev, coverImage: dataUrl }));
      onToast('success', 'Blog cover uploaded');
    } catch (err) {
      onToast('error', 'Upload failed', err instanceof Error ? err.message : 'Invalid image.');
    } finally {
      setUploadingCover(false);
      if (coverFileRef.current) coverFileRef.current.value = '';
    }
  };

  const submitBlog = async (e: FormEvent) => {
    e.preventDefault();
    setSavingBlog(true);
    try {
      const payload = {
        ...blogForm,
        title: blogForm.title.trim(),
        category: blogForm.category.trim() || 'Buyer Story',
        excerpt: blogForm.excerpt.trim(),
        content: blogForm.content.trim(),
        coverImage: blogForm.coverImage.trim(),
        author: blogForm.author.trim() || 'Verified Buyer',
        readTime: blogForm.readTime.trim() || '3 min read',
        publishedDate: blogForm.publishedDate.trim() || '2026',
      };
      if (editBlogId) {
        await adminUpdateBlog(editBlogId, payload);
        onToast('success', 'Blog post updated');
      } else {
        await adminCreateBlog(payload);
        onToast('success', 'Blog post published');
      }
      setEditBlogId(null);
      setBlogForm(EMPTY_BLOG);
      await onRefresh();
    } catch (err) {
      onToast('error', 'Save failed', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setSavingBlog(false);
    }
  };

  const submitReview = async (e: FormEvent) => {
    e.preventDefault();
    setSavingRev(true);
    try {
      const payload = {
        clientName: revForm.clientName.trim(),
        role: revForm.role.trim() || 'Verified Buyer',
        country: revForm.country.trim() || 'Germany',
        rating: Math.min(5, Math.max(1, Number(revForm.rating) || 5)),
        comment: revForm.comment.trim(),
        cardUsed: revForm.cardUsed.trim(),
        isActive: revForm.isActive,
      };
      if (editRevId) {
        await adminUpdateReview(editRevId, payload);
        onToast('success', 'Review updated');
      } else {
        await adminCreateReview(payload);
        onToast('success', 'Review added');
      }
      setEditRevId(null);
      setRevForm(EMPTY_REVIEW);
      await onRefresh();
    } catch (err) {
      onToast('error', 'Save failed', err instanceof Error ? err.message : 'Try again.');
    } finally {
      setSavingRev(false);
    }
  };

  const newMsgs = messages.filter((m) => m.status === 'new').length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'blogs' as const, label: `Blogs (${blogs.length})`, icon: BookOpen },
          { id: 'reviews' as const, label: `Buyer Reviews (${reviews.length})`, icon: Star },
          {
            id: 'inbox' as const,
            label: `Support Inbox (${messages.length}${newMsgs > 0 ? ` · ${newMsgs} new` : ''})`,
            icon: Mail,
          },
        ].map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setSub(id)}
            className={`px-4 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-2 border cursor-pointer ${
              sub === id
                ? 'border-[var(--accent-border)] bg-[var(--accent-soft)] text-[var(--accent-pale)]'
                : 'border-white/12 bg-[#0B1017] text-[#94A3B8] hover:text-white'
            }`}
          >
            <Icon className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* BLOGS */}
      {sub === 'blogs' && (
        <div className="space-y-6">
          <form
            onSubmit={submitBlog}
            className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
                {editBlogId ? 'Edit Blog Post' : 'Create Blog Post'}
              </h3>
              {editBlogId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditBlogId(null);
                    setBlogForm(EMPTY_BLOG);
                  }}
                  className="text-xs text-[#94A3B8] hover:text-white cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <input
                type="text"
                value={blogForm.title}
                onChange={(e) => setBlogForm({ ...blogForm, title: e.target.value })}
                placeholder="Post Title *"
                required
                className="sm:col-span-2 h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
              <input
                type="text"
                value={blogForm.category}
                onChange={(e) => setBlogForm({ ...blogForm, category: e.target.value })}
                placeholder="Category (e.g. Buyer Story)"
                className="h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
              <input
                type="text"
                value={blogForm.author}
                onChange={(e) => setBlogForm({ ...blogForm, author: e.target.value })}
                placeholder="Author · City (e.g. Daniel K. · Berlin)"
                className="h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
              <input
                type="text"
                value={blogForm.publishedDate}
                onChange={(e) => setBlogForm({ ...blogForm, publishedDate: e.target.value })}
                placeholder="Published Date"
                className="h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
              <input
                type="text"
                value={blogForm.readTime}
                onChange={(e) => setBlogForm({ ...blogForm, readTime: e.target.value })}
                placeholder="Read time (e.g. 3 min read)"
                className="h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />

              <div className="sm:col-span-2 space-y-2">
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    value={blogForm.coverImage}
                    onChange={(e) => setBlogForm({ ...blogForm, coverImage: e.target.value })}
                    placeholder="Cover Image URL (https://...)"
                    className="flex-1 min-w-[200px] h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-xs text-[#F1F5F9]"
                  />
                  <input
                    ref={coverFileRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadCover}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => coverFileRef.current?.click()}
                    disabled={uploadingCover}
                    className="h-10 px-3 rounded-lg border border-white/15 bg-white/[0.04] text-xs font-medium text-[#F1F5F9] inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    {uploadingCover ? 'Uploading...' : 'Upload'}
                  </button>
                  {blogForm.coverImage && (
                    <button
                      type="button"
                      onClick={() => setBlogForm((prev) => ({ ...prev, coverImage: '' }))}
                      className="h-10 px-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-xs text-rose-300 cursor-pointer"
                    >
                      Clear Image
                    </button>
                  )}
                </div>
                {blogForm.coverImage && (
                  <ResilientImage
                    src={blogForm.coverImage}
                    alt="Cover preview"
                    className="w-48 aspect-[16/10] object-cover rounded-lg border border-white/12"
                  />
                )}
              </div>

              <textarea
                rows={2}
                value={blogForm.excerpt}
                onChange={(e) => setBlogForm({ ...blogForm, excerpt: e.target.value })}
                placeholder="Short summary / excerpt *"
                required
                className="sm:col-span-2 p-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
              <textarea
                rows={5}
                value={blogForm.content}
                onChange={(e) => setBlogForm({ ...blogForm, content: e.target.value })}
                placeholder="Full blog story (use blank lines between paragraphs) *"
                required
                className="sm:col-span-2 p-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={blogForm.published}
                  onChange={(e) => setBlogForm({ ...blogForm, published: e.target.checked })}
                  className="accent-[var(--accent)]"
                />
                Published
              </label>
              <button
                type="submit"
                disabled={savingBlog}
                className="btn-accent px-5 py-2.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                {savingBlog ? 'Saving...' : editBlogId ? 'Save Blog' : 'Publish Blog'}
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {blogs.map((b) => (
              <div
                key={b.id}
                className="surface-3d rounded-xl border border-white/[0.09] overflow-hidden flex flex-col"
              >
                <ResilientImage
                  src={b.coverImage}
                  alt={b.title}
                  className="w-full aspect-[16/10] object-cover"
                />
                <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                  <div>
                    <div className="text-[11px]" style={{ color: 'var(--accent-light)' }}>
                      {b.category} {!b.published && '· Draft'}
                    </div>
                    <h4 className="font-display text-sm font-semibold text-[#F8FAFC] mt-0.5 line-clamp-2">
                      {b.title}
                    </h4>
                    <p className="text-xs text-[#94A3B8] mt-1 line-clamp-2">{b.excerpt}</p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-white/[0.07]">
                    <button
                      type="button"
                      onClick={() => {
                        setEditBlogId(b.id);
                        setBlogForm({
                          title: b.title,
                          category: b.category,
                          excerpt: b.excerpt,
                          content: b.content,
                          coverImage: b.coverImage || '',
                          author: b.author,
                          readTime: b.readTime,
                          publishedDate: b.publishedDate,
                          published: b.published,
                        });
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="flex-1 h-8 rounded-md border border-white/14 text-xs text-[#E2E8F0] inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" /> Edit
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteBlog(b.id);
                        await onRefresh();
                        onToast('info', 'Blog removed');
                      }}
                      className="h-8 px-2.5 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REVIEWS */}
      {sub === 'reviews' && (
        <div className="space-y-6">
          <form
            onSubmit={submitReview}
            className="surface-3d rounded-2xl border border-white/[0.09] p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#F8FAFC]">
                {editRevId ? 'Edit Buyer Review' : 'Add Buyer Review'}
              </h3>
              {editRevId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditRevId(null);
                    setRevForm(EMPTY_REVIEW);
                  }}
                  className="text-xs text-[#94A3B8] hover:text-white cursor-pointer"
                >
                  Cancel Edit
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <input
                type="text"
                value={revForm.clientName}
                onChange={(e) => setRevForm({ ...revForm, clientName: e.target.value })}
                placeholder="Buyer Name *"
                required
                className="h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
              <input
                type="text"
                value={revForm.country}
                onChange={(e) => setRevForm({ ...revForm, country: e.target.value })}
                placeholder="City, Country"
                className="h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
              <input
                type="text"
                value={revForm.cardUsed}
                onChange={(e) => setRevForm({ ...revForm, cardUsed: e.target.value })}
                placeholder="Card Purchased (e.g. Visa $50)"
                className="h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
              <select
                value={revForm.rating}
                onChange={(e) => setRevForm({ ...revForm, rating: e.target.value })}
                className="h-10 px-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              >
                <option value="5">5 Stars</option>
                <option value="4">4 Stars</option>
                <option value="3">3 Stars</option>
              </select>
              <textarea
                rows={3}
                value={revForm.comment}
                onChange={(e) => setRevForm({ ...revForm, comment: e.target.value })}
                placeholder="Review comment about the purchased card *"
                required
                className="sm:col-span-2 lg:col-span-4 p-3 rounded-lg border border-white/12 bg-[#070B10] text-sm text-[#F1F5F9]"
              />
            </div>

            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs text-[#CBD5E1] cursor-pointer">
                <input
                  type="checkbox"
                  checked={revForm.isActive}
                  onChange={(e) => setRevForm({ ...revForm, isActive: e.target.checked })}
                  className="accent-[var(--accent)]"
                />
                Visible on Home Page
              </label>
              <button
                type="submit"
                disabled={savingRev}
                className="btn-accent px-5 py-2 rounded-lg text-xs font-semibold cursor-pointer"
              >
                {savingRev ? 'Saving...' : editRevId ? 'Save Review' : 'Add Review'}
              </button>
            </div>
          </form>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {reviews.map((r) => (
              <div
                key={r.id}
                className="surface-3d rounded-xl border border-white/[0.09] p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[#F8FAFC]">
                      {r.clientName} · <span className="text-[#94A3B8]">{r.country}</span>
                    </span>
                    <span style={{ color: 'var(--accent-light)' }}>{'★'.repeat(r.rating)}</span>
                  </div>
                  {r.cardUsed && (
                    <div className="text-[11px] font-mono text-[#94A3B8] mt-0.5">{r.cardUsed}</div>
                  )}
                  <p className="text-xs text-[#CBD5E1] mt-2 leading-relaxed">“{r.comment}”</p>
                </div>
                <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/[0.07]">
                  <button
                    type="button"
                    onClick={() => {
                      setEditRevId(r.id);
                      setRevForm({
                        clientName: r.clientName,
                        role: r.role,
                        country: r.country,
                        rating: String(r.rating),
                        comment: r.comment,
                        cardUsed: r.cardUsed || '',
                        isActive: r.isActive,
                      });
                    }}
                    className="h-8 px-3 rounded-md border border-white/14 text-xs text-[#E2E8F0] cursor-pointer"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await adminDeleteReview(r.id);
                      await onRefresh();
                      onToast('info', 'Review deleted');
                    }}
                    className="h-8 px-2.5 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-300 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SUPPORT INBOX */}
      {sub === 'inbox' && (
        <div className="space-y-3">
          {messages.length === 0 ? (
            <div className="surface-3d rounded-xl border border-white/[0.08] p-10 text-center text-sm text-[#94A3B8]">
              No support messages yet.
            </div>
          ) : (
            messages.map((m) => (
              <div
                key={m.id}
                className="surface-3d rounded-xl border border-white/[0.09] p-5 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-[#F8FAFC]">{m.subject}</div>
                    <div className="text-xs text-[#94A3B8] mt-0.5">
                      {m.name} ({m.email}) ·{' '}
                      {m.createdAtMs ? new Date(m.createdAtMs).toLocaleString('en-US') : ''}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={m.status}
                      onChange={async (e) => {
                        await adminUpdateMessageStatus(
                          m.id,
                          e.target.value as 'new' | 'read' | 'replied'
                        );
                        await onRefresh();
                      }}
                      className="h-8 px-2.5 rounded-md border border-white/14 bg-[#070B10] text-xs text-[#F1F5F9]"
                    >
                      <option value="new">New</option>
                      <option value="read">Read</option>
                      <option value="replied">Replied</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminDeleteMessage(m.id);
                        await onRefresh();
                        onToast('info', 'Message deleted');
                      }}
                      className="h-8 px-2.5 rounded-md border border-rose-500/30 bg-rose-500/10 text-rose-300 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <p className="text-sm text-[#CBD5E1] whitespace-pre-line leading-relaxed">
                  {m.message}
                </p>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
