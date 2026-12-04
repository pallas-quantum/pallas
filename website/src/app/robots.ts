import type { MetadataRoute } from 'next';
import { SITE } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/api/', '/explorer/search', '/explorer/no-result'] }],
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
