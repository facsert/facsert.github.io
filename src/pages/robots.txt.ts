import type { APIContext } from 'astro';
import { withBase } from '@/lib/url';

export function GET(context: APIContext) {
  const site = context.site ?? new URL('https://example.com');
  const sitemap = new URL(withBase('/sitemap-index.xml'), site).href;

  return new Response(`User-agent: *\nAllow: /\n\nSitemap: ${sitemap}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
