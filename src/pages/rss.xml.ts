import rss from '@astrojs/rss';
import type { APIContext } from 'astro';
import { siteConfig } from '@/config/site';
import { getAllPosts } from '@/lib/posts';
import { postUrl, withBase } from '@/lib/url';

export async function GET(context: APIContext) {
  const posts = await getAllPosts();
  const origin = context.site ?? new URL('https://example.com');
  // RSS 的 channel link 应指向站点根路径（包含 GitHub Pages 项目子路径）
  const site = new URL(withBase('/'), origin);

  return rss({
    title: siteConfig.title,
    description: siteConfig.description,
    site,
    trailingSlash: false,
    items: posts.map((post) => ({
      title: post.data.title,
      pubDate: post.data.pubDate,
      description: post.data.description || post.excerpt,
      link: new URL(postUrl(post.id), site).href,
      categories: post.data.tags,
      author: siteConfig.email,
    })),
    customData: `<language>zh-CN</language><copyright>${siteConfig.author} · ${siteConfig.title}</copyright>`,
  });
}
