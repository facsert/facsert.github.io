import { fileURLToPath } from 'node:url';
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import remarkGfm from 'remark-gfm';
import rehypeSlug from 'rehype-slug';
import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeBasePath from './src/lib/rehype-base-path.mjs';

/**
 * GitHub Pages 项目站点会部署在 https://<owner>.github.io/<repo>/ 下。
 * - 只要设置了 BASE_PATH（即使是空字符串），就以它为准：
 *   configure-pages 对自定义域名会输出空的 base_path，此时站点位于根路径
 * - 未设置 BASE_PATH 时，根据仓库名自动推断：
 *   <owner>.github.io 仓库使用根路径，其余仓库使用 /<repo>
 */
function normalizeBase(value) {
  if (!value || value === '/') return '/';
  return `/${value.replace(/^\/+|\/+$/g, '')}`;
}

const repoName = process.env.GITHUB_REPOSITORY?.split('/')[1] ?? '';
const inferredBase =
  repoName && !repoName.toLowerCase().endsWith('.github.io') ? `/${repoName}` : '/';
const base = normalizeBase(
  process.env.BASE_PATH !== undefined ? process.env.BASE_PATH : inferredBase,
);

// 站点默认指向 facsert 的 GitHub Pages 主页；GitHub Actions 中会由 configure-pages
// 注入实际 origin / base_path，自定义域名时可用 SITE_URL 覆盖。
const owner = process.env.GITHUB_REPOSITORY_OWNER || 'facsert';
const site = process.env.SITE_URL || `https://${owner}.github.io`;

export default defineConfig({
  site,
  base,
  output: 'static',
  trailingSlash: 'ignore',
  integrations: [sitemap()],
  markdown: {
    remarkPlugins: [remarkGfm],
    rehypePlugins: [
      rehypeSlug,
      [
        rehypeAutolinkHeadings,
        {
          behavior: 'append',
          properties: {
            className: ['heading-anchor'],
            ariaHidden: 'true',
            tabIndex: -1,
          },
          content: { type: 'text', value: '#' },
        },
      ],
      [rehypeBasePath, { base }],
    ],
    shikiConfig: {
      themes: {
        light: 'github-light',
        dark: 'github-dark',
      },
      defaultColor: false,
      wrap: true,
    },
  },
  vite: {
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  },
});
