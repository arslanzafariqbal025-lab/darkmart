import { ArrowLeft, Calendar, Clock, User } from 'lucide-react';
import type { BlogPost, SiteConfig } from '../types';
import { ResilientImage } from '../components/ResilientImage';

interface BlogPageProps {
  config: SiteConfig;
  blogs: BlogPost[];
  selectedBlog: BlogPost | null;
  onSelectBlog: (blog: BlogPost | null) => void;
}

export function BlogPage({ config, blogs, selectedBlog, onSelectBlog }: BlogPageProps) {
  const published = blogs.filter((b) => b.published);

  if (selectedBlog) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <button
          type="button"
          onClick={() => onSelectBlog(null)}
          className="inline-flex items-center gap-2 text-sm text-[#94A3B8] hover:text-white mb-8 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to {config.navBlog || 'Blog'}
        </button>

        <article className="space-y-6">
          <div className="space-y-3">
            <p
              className="text-xs font-semibold uppercase tracking-[0.2em]"
              style={{ color: 'var(--accent-light)' }}
            >
              {selectedBlog.category}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#F8FAFC] leading-tight">
              {selectedBlog.title}
            </h1>
            <div className="flex flex-wrap items-center gap-4 text-xs text-[#94A3B8] pt-1">
              <span className="inline-flex items-center gap-1.5">
                <User className="w-3.5 h-3.5" />
                {selectedBlog.author}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5" />
                {selectedBlog.publishedDate}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5" />
                {selectedBlog.readTime}
              </span>
            </div>
          </div>

          {selectedBlog.coverImage && (
            <div className="rounded-2xl overflow-hidden border border-white/12 bg-[#0B1017]">
              <ResilientImage
                src={selectedBlog.coverImage}
                alt={selectedBlog.title}
                logoImageUrl={config.logoImageUrl}
                className="w-full aspect-[16/9] object-cover"
              />
            </div>
          )}

          <div className="space-y-4 text-base text-[#CBD5E1] leading-relaxed pt-2">
            {selectedBlog.content
              .split(/\n{2,}/)
              .filter((p) => p.trim())
              .map((para, idx) => (
                <p key={idx} className="whitespace-pre-line">
                  {para}
                </p>
              ))}
          </div>
        </article>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
      <div className="max-w-2xl space-y-2.5 mb-12">
        {config.blogKicker && (
          <p
            className="text-xs font-semibold uppercase tracking-[0.2em]"
            style={{ color: 'var(--accent-light)' }}
          >
            {config.blogKicker}
          </p>
        )}
        <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F8FAFC]">
          {config.blogHeading}
        </h1>
        {config.blogPageSubtitle && (
          <p className="text-base text-[#94A3B8] leading-relaxed">{config.blogPageSubtitle}</p>
        )}
      </div>

      {published.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {published.map((post) => (
            <article
              key={post.id}
              onClick={() => onSelectBlog(post)}
              className="surface-3d group rounded-2xl border border-white/[0.09] hover:border-white/[0.18] overflow-hidden flex flex-col cursor-pointer transition-colors"
            >
              <div className="aspect-[16/10] w-full overflow-hidden bg-[#0B1017]">
                <ResilientImage
                  src={post.coverImage}
                  alt={post.title}
                  logoImageUrl={config.logoImageUrl}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs text-[#94A3B8]">
                    <span className="font-medium" style={{ color: 'var(--accent-light)' }}>
                      {post.category}
                    </span>
                    <span>{post.readTime}</span>
                  </div>
                  <h2 className="font-display text-lg font-semibold text-[#F1F5F9] leading-snug group-hover:text-white">
                    {post.title}
                  </h2>
                  <p className="text-sm text-[#94A3B8] leading-relaxed line-clamp-3">
                    {post.excerpt}
                  </p>
                </div>
                <div className="pt-3 border-t border-white/[0.07] flex items-center justify-between text-xs text-[#64748B]">
                  <span className="text-[#CBD5E1] font-medium truncate">{post.author}</span>
                  <span className="shrink-0">{post.publishedDate}</span>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="surface-3d rounded-2xl border border-white/[0.08] p-16 text-center text-sm text-[#94A3B8]">
          No stories published yet. Add blog posts in the Admin Panel.
        </div>
      )}
    </div>
  );
}
