import type { MetadataRoute } from 'next';
import { DOC_SLUGS } from '@/lib/docs';
import { SITE } from '@/lib/site';

export default function sitemap(): MetadataRoute.Sitemap {
  const pages = ['', '/network', '/wallet', '/mining', '/developers', '/tokenomics', '/roadmap', '/about', '/code-signing'];
  return [
    ...pages.map((p) => ({ url: `${SITE.url}${p}`, changeFrequency: 'weekly' as const, priority: p === '' ? 1 : 0.7 })),
    ...DOC_SLUGS.map((slug) => ({ url: `${SITE.url}/docs/${slug}`, changeFrequency: 'monthly' as const, priority: 0.5 })),
  ];
}
