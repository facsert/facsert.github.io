import type { APIRoute } from 'astro';
import { getAllPosts, getGroupInfo } from '@/lib/posts';
import { formatDate, stripMarkdown } from '@/lib/text';
import { postUrl } from '@/lib/url';

/**
 * 构建时生成的站内搜索索引：/search-index.json
 * 搜索框在首次打开时才按需加载，避免把全文塞进每个页面。
 */
export const GET: APIRoute = async () => {
  const posts = await getAllPosts();

  const documents = posts.map((post) => {
    const plain = stripMarkdown(post.body ?? '').replace(/\s+/g, ' ').trim();
    return {
      title: post.data.title,
      description: post.data.description || post.excerpt,
      tags: post.data.tags,
      group: post.group,
      groupName: getGroupInfo(post.group).name,
      url: postUrl(post.id),
      date: formatDate(post.data.pubDate, 'numeric'),
      readingTime: post.readingTime,
      content: plain.slice(0, 2600),
    };
  });

  return new Response(JSON.stringify(documents), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
