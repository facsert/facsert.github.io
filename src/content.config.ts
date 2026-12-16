import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

/**
 * Markdown 博客统一放在 src/content/posts 下。
 * 一级目录就是文章的分组，例如：
 *   src/content/posts/git/git-rebase.md  ->  git 组
 *   src/content/posts/frontend/astro.md  ->  frontend 组
 */
const posts = defineCollection({
  // 文章 id 一律由文件相对路径生成，忽略 frontmatter 里遗留的 slug 字段。
  // 这样分组始终取一级目录，也能避免不同文章写入相同 slug 时互相覆盖。
  loader: glob({
    pattern: '**/*.md',
    base: './src/content/posts',
    generateId: ({ entry }) => entry.replace(/\\/g, '/').replace(/\.md$/, ''),
  }),
  schema: z.object({
    title: z.string().max(120),
    description: z.string().max(300).optional(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    cover: z.string().optional(),
    author: z.string().optional(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
