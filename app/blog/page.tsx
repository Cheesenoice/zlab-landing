import type { Metadata } from 'next';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { ArticleCard } from '@/components/portal/ArticleCard';
import { EmptyState } from '@/components/portal/EmptyState';
import { PageHeader } from '@/components/portal/PageHeader';
import { PublicFrame } from '@/components/portal/PublicFrame';
import { publishedPosts, webUrl } from '@/lib/public/data';
import { blogTabs, fold, inBlogCategory } from '@/lib/public/editorial';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Bài viết & kinh nghiệm học | ZLAB',
  description: 'Kinh nghiệm học IELTS, luyện Speaking, tích lũy từ vựng và chọn lộ trình tiếng Anh cùng ZLAB Nhà Bè.',
  alternates: { canonical: '/blog' },
};

export default async function BlogPage({ searchParams }: { searchParams: Promise<{ category?: string; q?: string }> }) {
  const filters = await searchParams;
  const category = blogTabs.find(([key]) => key === filters.category)?.[0] ?? 'all';
  const search = typeof filters.q === 'string' ? filters.q.trim().slice(0, 100) : '';
  const terms = fold(search).split(/\s+/).filter(Boolean);
  const articles = publishedPosts().filter((article) => {
    const searchable = fold(`${article.title} ${article.excerpt ?? ''} ${article.category}`);
    return inBlogCategory(article.category, category) && terms.every((term) => searchable.includes(term));
  });
  const featured = category === 'all' && !search ? articles[0] : undefined;
  const list = featured ? articles.slice(1) : articles;

  return (
    <PublicFrame current="/blog">
      <PageHeader title="Bài viết & kinh nghiệm học" description="Cách luyện từng kỹ năng IELTS, học từ vựng và tìm lộ trình phù hợp với bạn." />
      <div className="portal-filter-row">
        <nav className="portal-tabs" aria-label="Chủ đề bài viết">
          {blogTabs.map(([key, label]) => {
            const params = new URLSearchParams();
            if (key !== 'all') params.set('category', key);
            if (search) params.set('q', search);
            return <Link key={key} href={params.size ? `/blog?${params}` : '/blog'} aria-current={key === category ? 'page' : undefined}>{label}</Link>;
          })}
        </nav>
        <form className="portal-search" action="/blog">
          {category !== 'all' && <input type="hidden" name="category" value={category} />}
          <label htmlFor="blog-search" className="sr-only">Tìm bài viết</label>
          <input id="blog-search" name="q" type="search" placeholder="Tìm bài viết…" maxLength={100} defaultValue={search} />
          <button className="portal-icon-button" type="submit" aria-label="Tìm bài viết"><Search size={19} /></button>
        </form>
      </div>
      {featured && <ArticleCard article={featured} image={webUrl(featured.cover_image) ?? '/assets/study-campaign.webp'} featured />}
      {list.length > 0 && <div className="portal-article-grid">{list.map((article) => <ArticleCard key={article.id} article={article} image={webUrl(article.cover_image)} />)}</div>}
      {!articles.length && <EmptyState title="Chưa tìm thấy bài viết" description="Thử từ khóa khác hoặc xem tất cả chủ đề."
        action={<Link className="portal-button portal-button-quiet" href="/blog">Xem tất cả bài viết</Link>} />}
    </PublicFrame>
  );
}
