---
title: "Astro 内容集合：让 Markdown 博客拥有类型安全"
description: "用 Content Collections 管理本地 Markdown，从目录到分组、从 frontmatter 到排序，一次理清。"
pubDate: 2026-12-06T00:00:00+08:00
tags: ["Astro", "前端", "Markdown"]
featured: true
---

这个博客本身就是用 Astro 搭起来的。最让我喜欢的一点是：写文章只需要一个 Markdown 文件，类型检查、分组、标签、归档全部在构建时完成，没有数据库，也没有运行时服务。

## 内容放在哪里

约定所有文章放在 `src/content/posts` 下，**一级目录就是分组**：

```text
src/content/posts/
├── git/
│   └── rebase-vs-merge.md
├── frontend/
│   └── astro-content-collections.md
└── notes/
    └── write-to-think.md
```

`git/` 下的文章自动归入 `git` 分组，`frontend/` 下的归入 `frontend`。根目录下的文章会进入 `uncategorized`。

## 开启 Content Layer

Astro 5 推荐通过 `glob` loader 加载 Markdown，再配合 Zod 校验 frontmatter：

```ts
// src/content.config.ts
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

const posts = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/posts' }),
  schema: z.object({
    title: z.string().max(120),
    description: z.string().max(300).optional(),
    pubDate: z.coerce.date(),
    updatedDate: z.coerce.date().optional(),
    tags: z.array(z.string()).default([]),
    cover: z.string().optional(),
    featured: z.boolean().default(false),
    draft: z.boolean().default(false),
  }),
});

export const collections = { posts };
```

`pubDate: z.coerce.date()` 允许我们在 frontmatter 里直接写 `2026-12-06`，不用手动处理时区。若某个字段写错，构建阶段就会报错并指出文件位置。

## 读取与过滤

获取文章列表的代码可以集中封装在一个函数里：

```ts
import { getCollection, type CollectionEntry } from 'astro:content';

export async function getAllPosts() {
  const entries = await getCollection('posts', ({ data }) => !data.draft);

  return entries
    .sort((a, b) => b.data.pubDate.valueOf() - a.data.pubDate.valueOf())
    .map((entry) => ({ ...entry, group: entry.id.split('/')[0] }));
}
```

这里有几个小细节：

- 过滤 `draft: true`，草稿不会出现在任何列表和搜索索引里。
- 按 `pubDate` 倒序，首页、归档和标签页共享同一份排序结果。
- `entry.id` 默认是相对文件路径（去掉扩展名），`split('/')[0]` 就是分组名。

## 渲染文章正文

在动态路由里，`render()` 会同时返回渲染好的 `<Content />` 组件和标题列表：

```astro
---
import { render } from 'astro:content';

export async function getStaticPaths() {
  const posts = await getAllPosts();
  return posts.map((post) => ({
    params: { id: post.id },
    props: { post },
  }));
}

const { post } = Astro.props;
const { Content, headings } = await render(post);
---

<article>
  <h1>{post.data.title}</h1>
  <Content />
</article>
```

`headings` 已经包含标题层级、文本和 slug，目录不需要额外解析 HTML。

## 从条目派生分类与归档

有了统一的数据结构，标签页、分组页和归档页都只是对数组做聚合：

```ts
const tags = new Map<string, Post[]>();
const groups = new Map<string, Post[]>();
const archive = new Map<number, Map<number, Post[]>>();
```

`getStaticPaths` 把每个标签、每个分组、每个月份都变成静态路由。构建完成后，整个站点就是一组可以直接托管的 HTML 文件。

> 静态不代表简陋。搜索索引、RSS 和站点地图同样可以在构建时生成，用户端需要付出的只是加载一份很小的 JSON。

## 一个容易忽略的点

构建时生成的静态路由数量取决于内容。如果以后文章非常多（几千篇），增量内容缓存和合理拆分页面会变得重要；在个人博客的量级下，目前的做法仍然足够简单可靠。

如果你也在用 Astro，欢迎从一个小集合开始。先把内容和类型定好，页面只是它们的投影。
