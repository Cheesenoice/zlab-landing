import Link from 'next/link';
import { ArrowUpRight, BookOpen } from 'lucide-react';
import type { ArticleSummary } from '@/lib/public/data';
import { localDate } from '@/lib/public/shared';

export function ArticleCard({ article, image, featured = false }: { article: ArticleSummary; image?: string; featured?: boolean }) {
  const minutes = Math.max(1, Math.ceil(article.text_length / 950));
  return (
    <article className={`portal-article-card${featured ? ' portal-article-featured' : ''}`}>
      {image && <Link href={`/blog/${encodeURIComponent(article.slug)}`} className="portal-article-image" tabIndex={-1} aria-hidden="true">
        <img src={image} alt="" loading={featured ? 'eager' : 'lazy'} />
      </Link>}
      <div className="portal-article-content">
        <p className="portal-article-category"><BookOpen size={16} aria-hidden="true" />{article.category}</p>
        <h2><Link href={`/blog/${encodeURIComponent(article.slug)}`}>{article.title} <ArrowUpRight size={21} aria-hidden="true" /></Link></h2>
        {article.excerpt && <p className="portal-article-excerpt">{article.excerpt}</p>}
        <p className="portal-article-meta">{article.published_at && <time dateTime={article.published_at}>{localDate(article.published_at)} · </time>}{minutes} phút đọc</p>
      </div>
    </article>
  );
}
