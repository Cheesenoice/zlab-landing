import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { ArticleCard } from '@/components/portal/ArticleCard';
import { MarkdownView } from '@/components/portal/MarkdownView';
import { PublicFrame } from '@/components/portal/PublicFrame';
import { publishedPost, publishedPosts, webUrl } from '@/lib/public/data';
import { localDate } from '@/lib/public/shared';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const article = publishedPost(slug);
  if (!article) return { title: 'Không tìm thấy bài viết | ZLAB', robots: { index: false } };
  const title = article.seo_title || article.title;
  const description = article.seo_description || article.excerpt || undefined;
  const canonical = `/blog/${encodeURIComponent(article.slug)}`;
  const cover = webUrl(article.cover_image) ?? '/assets/logo.png';
  return {
    title, description,
    alternates: { canonical },
    openGraph: { type: 'article', title, description, url: canonical, images: [cover],
      publishedTime: article.published_at ?? undefined, modifiedTime: article.updated_at },
    twitter: { card: 'summary_large_image', title, description, images: [cover] },
  };
}

export default async function ArticlePage({ params }: Props) {
  const { slug } = await params;
  const article = publishedPost(slug);
  if (!article) notFound();
  const cover = webUrl(article.cover_image);
  const related = publishedPosts().filter((item) => item.id !== article.id)
    .sort((a, b) => Number(b.category === article.category) - Number(a.category === article.category)).slice(0, 3);
  const minutes = Math.max(1, Math.ceil(article.content_md.trim().split(/\s+/).length / 210));

  return (
    <PublicFrame current="/blog">
      <article className="portal-article-detail">
        <Link href="/blog" className="portal-text-link"><ArrowLeft size={17} /> Tất cả bài viết</Link>
        <header>
          <p className="portal-article-category">{article.category}</p>
          <h1>{article.title}</h1>
          {article.excerpt && <p className="portal-article-lead">{article.excerpt}</p>}
          <p className="portal-article-meta">{article.published_at && <time dateTime={article.published_at}>{localDate(article.published_at)} · </time>}{minutes} phút đọc</p>
        </header>
        {cover && <img className="portal-article-cover" src={cover} alt="" />}
        <MarkdownView markdown={article.content_md} />
      </article>
      {related.length > 0 && <section className="portal-related" aria-labelledby="related-heading">
        <h2 id="related-heading">Đọc thêm</h2>
        <div className="portal-article-grid">{related.map((item) => <ArticleCard key={item.id} article={item} image={webUrl(item.cover_image)} />)}</div>
      </section>}
    </PublicFrame>
  );
}
