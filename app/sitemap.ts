import type { MetadataRoute } from 'next';
import { publishedPosts } from '@/lib/public/data';
import { siteOrigin } from '@/lib/site-origin';

export const dynamic = 'force-dynamic';

export default function sitemap(): MetadataRoute.Sitemap {
  const origin = siteOrigin();
  return [
    ...['/', '/courses', '/schedule', '/tests', '/blog', '/contact'].map((pathname) => ({ url: new URL(pathname, origin).href })),
    ...publishedPosts().map((post) => ({
      url: new URL(`/blog/${encodeURIComponent(post.slug)}`, origin).href,
      lastModified: post.updated_at,
    })),
  ];
}
