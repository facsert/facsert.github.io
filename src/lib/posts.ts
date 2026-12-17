import { getCollection, type CollectionEntry } from 'astro:content';
import { createExcerpt, getReadingStats, stripMarkdown } from '@/lib/text';
import {
  getFolderInfo,
  getGroupInfo,
  getToneFor,
  tagToSlug,
  type FolderInfo,
  type GroupInfo,
} from '@/lib/taxonomy';
import { folderAnchor, withBase } from '@/lib/url';
import type { GroupTone } from '@/config/taxonomy';

export type PostEntry = CollectionEntry<'posts'>;

export interface BlogPost extends PostEntry {
  group: string;
  folder: string;
  readingTime: number;
  wordCount: number;
  excerpt: string;
  /** 正文第一张真实图片的地址，用作列表缩略图；没有时回退到生成封面 */
  thumbnail?: string;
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
  /** 该分组下按路径排序的第一个文件夹，用于「查看分类」直达 */
  primaryFolder: string;
  count: number;
  latest: BlogPost;
  posts: BlogPost[];
}

export interface FolderSummary {
  folder: string;
  anchor: string;
  info: FolderInfo;
  count: number;
  /** 该文件夹内按发布时间最新的文章 */
  latest: BlogPost;
  /** 按文件名排序的文章列表 */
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

/** 文章所在文件夹：git/rebase.md -> git；frontend/CSS/a.md -> frontend/CSS；根目录文章 -> '' */
export function getFolderFromId(id: string): string {
  const normalized = id.replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
  const index = normalized.lastIndexOf('/');
  return index === -1 ? '' : normalized.slice(0, index);
}

/** 文章文件名（带扩展名）：git/git-3-rebase.md -> git-3-rebase.md */
export function getPostFileName(id: string): string {
  const normalized = id.replace(/\\/g, '/');
  return normalized.slice(normalized.lastIndexOf('/') + 1);
}

const fileNameCollator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
const folderCollator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/** 同目录内按博客文件名排序（数字按数值大小，如 git-2 在 git-10 之前） */
export function sortByFileName(a: BlogPost, b: BlogPost): number {
  return fileNameCollator.compare(getPostFileName(a.id), getPostFileName(b.id)) || a.id.localeCompare(b.id);
}

/**
 * 博客正文中引用的图片资源（以 ?url 形式原样引入）。
 * 文章没有显式 cover 时，用正文第一张真实图片作为列表缩略图，
 * 让缩略图与文章内容相关，而不是所有文章共用抽象封面。
 */
const postImageUrls = import.meta.glob<string>('/src/content/posts/**/*.{png,jpg,jpeg,webp,avif,gif}', {
  eager: true,
  query: '?url',
  import: 'default',
});

const markdownImage = /!\[[^\]]*\]\(\s*<?([^)\s>]+)>?(?:\s+["'][^)]*["'])?\s*\)/;

/** 去掉围栏代码块、行内代码与 HTML 注释，避免把示例语法误认成图片 */
function stripCodeFromMarkdown(body: string): string {
  const lines: string[] = [];
  let fence: { char: string; length: number } | undefined;
  for (const line of body.split(/\r?\n/)) {
    const marker = /^ {0,3}(`{3,}|~{3,})/.exec(line);
    if (fence) {
      if (marker && marker[1][0] === fence.char && marker[1].length >= fence.length) fence = undefined;
      lines.push('');
      continue;
    }
    if (marker) {
      fence = { char: marker[1][0], length: marker[1].length };
      lines.push('');
      continue;
    }
    lines.push(line);
  }
  return lines
    .join('\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/`[^`\n]*`/g, '');
}

function normalizeRelativePath(path: string): string {
  const segments: string[] = [];
  for (const segment of path.split('/')) {
    if (!segment || segment === '.') continue;
    if (segment === '..') segments.pop();
    else segments.push(segment);
  }
  return segments.join('/');
}

/** 文章正文第一张可用的图片地址；相对路径以文章所在目录为基准 */
export function getPostThumbnail(entry: Pick<PostEntry, 'id' | 'body'>): string | undefined {
  if (!entry.body) return undefined;
  const match = markdownImage.exec(stripCodeFromMarkdown(entry.body));
  if (!match) return undefined;
  let src = match[1].trim();
  if (!src) return undefined;
  if (/^(?:https?:)?\/\//i.test(src) || src.startsWith('data:')) return src;
  try {
    src = decodeURIComponent(src);
  } catch {
    // 保留原始写法，交给下面的路径匹配
  }
  if (src.startsWith('/')) return withBase(src);
  const dir = entry.id.replace(/\\/g, '/').split('/').slice(0, -1).join('/');
  const key = `/src/content/posts/${normalizeRelativePath(`${dir}/${src}`)}`;
  return postImageUrls[key];
}

function enrichPost(entry: PostEntry): BlogPost {
  const stats = getReadingStats(entry.body ?? '');
  return {
    ...entry,
    group: getGroupFromId(entry.id),
    folder: getFolderFromId(entry.id),
    readingTime: stats.minutes,
    wordCount: stats.words,
    excerpt: entry.data.description?.trim() || createExcerpt(entry.body ?? ''),
    thumbnail: getPostThumbnail(entry),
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
      const folders = [...new Set(sorted.map((post) => post.folder))].sort((a, b) => folderCollator.compare(a, b));
      return {
        slug,
        info: getGroupInfo(slug),
        primaryFolder: folders.find((folder) => folder === slug) ?? folders[0] ?? slug,
        count: sorted.length,
        latest: sorted[0],
        posts: sorted,
      };
    })
    .sort((a, b) => b.count - a.count || a.info.name.localeCompare(b.info.name, 'zh-CN'));
}

/** 以文章实际所在文件夹为粒度分组，文件夹按路径升序，组内文章按文件名升序 */
export function getFolderSummaries(posts: BlogPost[]): FolderSummary[] {
  const map = new Map<string, BlogPost[]>();
  for (const post of posts) {
    const list = map.get(post.folder) ?? [];
    list.push(post);
    map.set(post.folder, list);
  }

  return [...map.entries()]
    .map(([folder, folderPosts]) => {
      const sorted = [...folderPosts].sort(sortByFileName);
      const latest = [...folderPosts].sort(sortByDateDesc)[0];
      return {
        folder,
        anchor: folderAnchor(folder),
        info: getFolderInfo(folder),
        count: sorted.length,
        latest,
        posts: sorted,
      };
    })
    .sort((a, b) => {
      if (a.folder === b.folder) return 0;
      if (!a.folder) return 1;
      if (!b.folder) return -1;
      return folderCollator.compare(a.folder, b.folder);
    });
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
): { prev?: BlogPost; next?: BlogPost } {
  const folderPosts = posts.filter((item) => item.folder === post.folder).sort(sortByFileName);
  const index = folderPosts.findIndex((item) => item.id === post.id);
  if (index === -1) return {};
  return {
    prev: index > 0 ? folderPosts[index - 1] : undefined,
    next: index < folderPosts.length - 1 ? folderPosts[index + 1] : undefined,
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

export { getFolderInfo, getGroupInfo, getToneFor, tagToSlug, stripMarkdown, type GroupTone };
