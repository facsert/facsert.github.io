import { getCollection, type CollectionEntry } from 'astro:content';
import { createExcerpt, getReadingStats, stripMarkdown } from '@/lib/text';
import { getGroupInfo, getToneFor, tagToSlug, type GroupInfo } from '@/lib/taxonomy';
import type { GroupTone } from '@/config/taxonomy';

export type PostEntry = CollectionEntry<'posts'>;

export interface BlogPost extends PostEntry {
  group: string;
  readingTime: number;
  wordCount: number;
  excerpt: string;
}

export interface TagSummary {
  name: string;
  slug: string;
  count: number;
  latest: BlogPost;
  posts: BlogPost[];
}

export interface GroupSummary {
  slug: string;
  info: GroupInfo;
  count: number;
  latest: BlogPost;
  posts: BlogPost[];
}

export interface ArchiveMonth {
  month: number;
  label: string;
  posts: BlogPost[];
}

export interface ArchiveYear {
  year: number;
  count: number;
  months: ArchiveMonth[];
}

/**
 * 根据文件相对路径推导分组：
 *   git/rebase.md       -> git
 *   frontend/astro/a.md -> frontend
 *   root-post.md        -> uncategorized
 */
export function getGroupFromId(id: string): string {
  const segments = id
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean);
  return segments.length > 1 ? segments[0] : 'uncategorized';
}

function enrichPost(entry: PostEntry): BlogPost {
  const stats = getReadingStats(entry.body ?? '');
  return {
    ...entry,
    group: getGroupFromId(entry.id),
    readingTime: stats.minutes,
    wordCount: stats.words,
    excerpt: entry.data.description?.trim() || createExcerpt(entry.body ?? ''),
  };
}

function sortByDateDesc(a: BlogPost, b: BlogPost): number {
  const diff = b.data.pubDate.getTime() - a.data.pubDate.getTime();
  return diff !== 0 ? diff : a.id.localeCompare(b.id);
}

/** 获取全部已发布文章（draft: true 的文章不会进入列表、RSS 与搜索） */
export async function getAllPosts(): Promise<BlogPost[]> {
  const entries = await getCollection('posts', ({ data }) => !data.draft);
  return entries.map(enrichPost).sort(sortByDateDesc);
}

export async function getPostById(id: string): Promise<BlogPost | undefined> {
  const posts = await getAllPosts();
  return posts.find((post) => post.id === id);
}

export function getFeaturedPosts(posts: BlogPost[], limit = 3): BlogPost[] {
  const featured = posts.filter((post) => post.data.featured);
  const rest = posts.filter((post) => !post.data.featured);
  return [...featured, ...rest].slice(0, limit);
}

export function getGroupSummaries(posts: BlogPost[]): GroupSummary[] {
  const map = new Map<string, BlogPost[]>();
  for (const post of posts) {
    const list = map.get(post.group) ?? [];
    list.push(post);
    map.set(post.group, list);
  }

  return [...map.entries()]
    .map(([slug, groupPosts]) => {
      const sorted = [...groupPosts].sort(sortByDateDesc);
      return {
        slug,
        info: getGroupInfo(slug),
        count: sorted.length,
        latest: sorted[0],
        posts: sorted,
      };
    })
    .sort((a, b) => b.count - a.count || a.info.name.localeCompare(b.info.name, 'zh-CN'));
}

export function getTagSummaries(posts: BlogPost[]): TagSummary[] {
  const map = new Map<string, { name: string; posts: BlogPost[] }>();
  for (const post of posts) {
    for (const rawTag of post.data.tags) {
      const name = rawTag.trim();
      if (!name) continue;
      const existing = map.get(tagToSlug(name)) ?? { name, posts: [] };
      if (!existing.posts.some((item) => item.id === post.id)) {
        existing.posts.push(post);
      }
      map.set(tagToSlug(name), existing);
    }
  }

  return [...map.entries()]
    .map(([slug, value]) => {
      const sorted = [...value.posts].sort(sortByDateDesc);
      return {
        name: value.name,
        slug,
        count: sorted.length,
        latest: sorted[0],
        posts: sorted,
      };
    })
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'zh-CN'));
}

export function getRelatedPosts(post: BlogPost, all: BlogPost[], limit = 3): BlogPost[] {
  const tags = new Set(post.data.tags);
  return all
    .filter((item) => item.id !== post.id)
    .map((item) => {
      const sharedTags = item.data.tags.filter((tag) => tags.has(tag)).length;
      const score = sharedTags * 4 + (item.group === post.group ? 2 : 0);
      return { item, score };
    })
    .sort((a, b) => b.score - a.score || b.item.data.pubDate.getTime() - a.item.data.pubDate.getTime())
    .slice(0, limit)
    .map(({ item }) => item);
}

export function getAdjacentPosts(
  post: BlogPost,
  posts: BlogPost[]
): { newer?: BlogPost; older?: BlogPost } {
  const index = posts.findIndex((item) => item.id === post.id);
  if (index === -1) return {};
  return {
    newer: index > 0 ? posts[index - 1] : undefined,
    older: index < posts.length - 1 ? posts[index + 1] : undefined,
  };
}

/** 按年份、月份对文章归档，保持时间倒序 */
export function buildArchive(posts: BlogPost[]): ArchiveYear[] {
  const years = new Map<number, Map<number, BlogPost[]>>();
  for (const post of [...posts].sort(sortByDateDesc)) {
    const year = post.data.pubDate.getFullYear();
    const month = post.data.pubDate.getMonth() + 1;
    const months = years.get(year) ?? new Map<number, BlogPost[]>();
    const list = months.get(month) ?? [];
    list.push(post);
    months.set(month, list);
    years.set(year, months);
  }

  return [...years.entries()]
    .sort(([a], [b]) => b - a)
    .map(([year, months]) => {
      const monthList = [...months.entries()]
        .sort(([a], [b]) => b - a)
        .map(([month, list]) => ({
          month,
          label: `${month} 月`,
          posts: list,
        }));
      return {
        year,
        count: monthList.reduce((sum, month) => sum + month.posts.length, 0),
        months: monthList,
      };
    });
}

export { getGroupInfo, getToneFor, tagToSlug, stripMarkdown, type GroupTone };
