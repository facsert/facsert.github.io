# 拾光集 · Shiguang Notes

一个基于 **Astro 5** 的静态个人博客：把 Markdown 放进目录，**目录名就是分组**；标签自动汇总成分类，发布日期自动生成时间归档，一次推送即可部署到 **GitHub Pages**。

![Astro](https://img.shields.io/badge/Astro-5.18-BC52EE?logo=astro&logoColor=white)
![Node](https://img.shields.io/badge/Node-%3E%3D18.17-5FA04E?logo=node.js&logoColor=white)
![License](https://img.shields.io/badge/Content-CC%20BY--NC--SA%204.0-d97757)

![首页预览](docs/screenshots/home.png)

## 功能

- **目录即分组**：`src/content/posts/git/xxx.md` 自动归入 `git` 分组；新增目录无需改代码，会立即生成对应的分组页面。
- **标签分类**：根据 frontmatter 的 `tags` 自动汇总，支持中英文标签，标签页列出该标签下的全部文章。
- **时间归档**：按年份、月份倒序整理全部文章，支持在归档中快速跳转。
- **站内搜索**：构建时生成静态索引，支持标题、摘要、标签、分组与正文检索；`Ctrl / ⌘ + K` 打开，方向键选择，回车跳转。
- **阅读体验**：文章目录（滚动高亮）、阅读进度条、上一篇 / 下一篇、相关文章推荐、代码块一键复制、复制文章链接。
- **明暗主题**：默认跟随系统，可手动切换并记住选择；代码高亮使用 Shiki 双主题。
- **响应式设计**：桌面端三栏 / 双栏布局，移动端抽屉菜单与自适应排版。
- **内容生态**：RSS、站点地图（sitemap）、`robots.txt`、Open Graph 元信息与默认分享图。
- **评论系统**：内置 Giscus（GitHub Discussions），填好配置即自动加载，未配置时展示占位提示。
- **零后端**：`output: 'static'`，构建产物是纯静态文件，可直接托管在 GitHub Pages。

### 界面预览

| 文章页 | 站内搜索 |
| --- | --- |
| ![文章页](docs/screenshots/post.png) | ![站内搜索](docs/screenshots/search.png) |
| **标签分类** | **时间归档** |
| ![分类页](docs/screenshots/categories.png) | ![归档页](docs/screenshots/archives.png) |

## 快速开始

环境要求：**Node.js >= 18.17.1**（推荐 Node 20 或 22，与 GitHub Actions 工作流一致）。

```bash
npm install
npm run dev       # 本地开发：http://localhost:4321
npm run build     # 类型检查 + 构建：输出到 dist/
npm run preview   # 预览构建产物：http://localhost:4321
npm run check     # 仅运行 astro check
```

> 如果 npm 在写入全局缓存时报权限错误，可以指定一个可写缓存目录：
> `npm_config_cache=/tmp/npm-cache-blog npm install`。
>
> 如果本机的 Astro 遥测在写入用户配置目录时报 `EPERM`，可以临时关闭遥测：
> `ASTRO_TELEMETRY_DISABLED=1 npm run build`。GitHub Actions 的 Linux 运行环境不受此影响。

## 项目结构

```text
.
├── .github/workflows/deploy.yml   # GitHub Pages 自动部署
├── docs/screenshots/              # README 使用的界面截图
├── public/
│   ├── favicon.svg
│   ├── og-default.png             # 默认社交分享图
│   └── .nojekyll                  # 允许 GitHub Pages 直接发布 _astro 目录
├── src/
│   ├── components/                # Header、Footer、卡片、封面、搜索弹窗等
│   ├── config/
│   │   ├── site.ts                # 站点名称、作者、导航、社交链接、Giscus
│   │   └── taxonomy.ts            # 分组展示名、简介、图标与主题色
│   ├── content.config.ts          # Markdown 集合与 frontmatter 校验
│   ├── content/posts/             # 博客正文（按目录分组）
│   │   ├── git/
│   │   ├── frontend/
│   │   ├── notes/
│   │   └── life/
│   ├── layouts/BaseLayout.astro
│   ├── lib/                       # 文章、分组、标签、归档、URL 工具与 Markdown base 插件
│   ├── pages/
│   │   ├── index.astro            # 首页
│   │   ├── archives.astro         # 时间归档
│   │   ├── about.astro            # 关于
│   │   ├── 404.astro
│   │   ├── groups/                # 分组列表与 [group] 详情
│   │   ├── categories/            # 标签列表与 [tag] 详情
│   │   ├── posts/[...id].astro    # 文章详情
│   │   ├── rss.xml.ts
│   │   ├── search-index.json.ts
│   │   └── robots.txt.ts
│   ├── scripts/                   # 主题、菜单、搜索、目录、代码复制、Giscus
│   └── styles/global.css          # 设计变量、明暗主题与全局样式
├── astro.config.mjs               # site / base、Markdown 插件、sitemap
├── package.json
└── tsconfig.json
```

## 写作指南

### 1. 用目录决定分组

把 Markdown 文件放进 `src/content/posts/` 下的某个目录即可：

```text
src/content/posts/
├── git/
│   ├── rebase-vs-merge.md          → 分组：git
│   └── conventional-commits.md     → 分组：git
├── frontend/
│   └── astro-content-collections.md → 分组：frontend
├── backend/                        → 新目录，自动出现新分组
│   └── hello.md                    → 分组：backend
└── root-post.md                    → 分组：uncategorized（未分组）
```

- 分组取文件**相对 `src/content/posts/` 路径的第一级目录名**。
- 多级子目录仍归入第一级分组，例如 `frontend/astro/content.md` 属于 `frontend`。
- 分组名用于生成 URL：`git` → `/groups/git/`。
- 想自定义分组的显示名称、简介、图标和主题色，在 `src/config/taxonomy.ts` 的 `groupMeta` 中登记即可；不登记也能正常工作，会使用目录名自动生成展示名与配色。
- 空目录不会生成分组；把文章移到别的目录，分组与 URL 会随之变化。

### 2. Frontmatter 字段

```yaml
---
title: "Rebase 还是 Merge：把提交历史整理成可读的故事"
description: "从真实协作场景出发，比较 merge 与 rebase 的差异。"
pubDate: 2026-11-18
updatedDate: 2026-12-02
tags: ["Git", "版本控制", "工作流"]
cover: /images/covers/my-cover.png   # 可选
author: "facsert"                    # 可选，默认使用站点作者
featured: true                       # 可选，首页精选
draft: false                         # 可选，草稿不会进入列表、RSS 与搜索
---

正文从这里开始，支持 GFM：表格、任务列表、删除线、代码围栏等。
```

| 字段 | 必填 | 说明 |
| --- | --- | --- |
| `title` | 是 | 文章标题，最长 120 字符。 |
| `description` | 否 | 摘要，最长 300 字符；未填写时自动截取正文。 |
| `pubDate` | 是 | 发布日期，`YYYY-MM-DD` 或 `YYYY-MM-DDTHH:mm:ss+08:00`，决定归档排序。 |
| `updatedDate` | 否 | 更新日期，文章头部会显示「更新于」。 |
| `tags` | 否 | 字符串数组，默认 `[]`；每个标签自动生成一个分类页。 |
| `cover` | 否 | 封面图片：`public/` 下的站内路径或外部 URL；缺省使用按分组自动生成的抽象封面。 |
| `author` | 否 | 覆盖默认作者。 |
| `featured` | 否 | 是否进入首页「精选与置顶」，默认 `false`。 |
| `draft` | 否 | 草稿，默认 `false`；为 `true` 时不生成详情页，也不出现在列表、归档、搜索和 RSS 中。 |

> 日期字段请统一使用 `pubDate`（旧字段 `pubDatetime` 会被视为未知字段）。带时间的日期建议写成带时区的 ISO 8601，例如 `2026-11-18T09:30:00+08:00`；`updatedDate` 可只写日期。
>
> 文章 URL 与分组完全由文件路径决定，frontmatter 中的 `slug` 字段会被忽略，无需填写。

### 3. 新增一篇文章

```bash
mkdir -p src/content/posts/backend
cat > src/content/posts/backend/hello.md <<'EOF'
---
title: "我的第一篇后端笔记"
description: "写清楚这篇文章想解决什么问题。"
pubDate: 2026-12-15
tags: ["后端", "笔记"]
---

## 从这里开始

把正文写在 frontmatter 下面即可。
EOF

npm run dev   # 打开 http://localhost:4321/posts/backend/hello/
```

### 4. Markdown 增强

- 启用 `remark-gfm`，支持表格、任务列表、删除线、自动链接。
- `rehype-slug` + `rehype-autolink-headings` 为二级、三级标题生成锚点，文章目录自动同步。
- 代码块由 Shiki 在构建时高亮（`github-light` / `github-dark`），自动带语言标签与复制按钮。
- 放在 `public/` 下的图片，在正文中用以 `/` 开头的路径引用，例如 `![示意图](/images/post/a.png)`（对应文件 `public/images/post/a.png`）。文章正文里的站内图片与链接会在构建时自动补上部署子路径（由 `src/lib/rehype-base-path.mjs` 处理）。
- 站内文章链接请写不含 base 的完整路径，例如 `[另一篇](/posts/frontend/astro-content-collections/)`；部署到子路径时会输出为 `/<仓库名>/posts/frontend/astro-content-collections/`。以 `#` 开头的锚点、`https://` 外链与 `//` 协议相对链接保持原样。

## 配置站点

### 站点信息、导航与评论

编辑 `src/config/site.ts`：

| 配置项 | 作用 |
| --- | --- |
| `title` / `titleEn` / `tagline` / `description` | 站点名称、英文副标题、标语与 SEO 描述。 |
| `author` / `authorInitial` / `bio` / `email` / `github` / `location` | 作者信息、页头签名与页脚社交链接。 |
| `githubRepo` | 源码仓库 `owner/repo`，用于文章页「在 GitHub 上编辑」链接，当前为 `facsert/facsert.github.io`。 |
| `foundedYear` / `license` | 页脚版权年份与内容许可说明。 |
| `nav` | 顶部导航。修改后保持路径以 `/` 开头，构建时会自动加部署前缀。 |
| `profile` | 页脚与关于页的「此刻」状态。 |
| `giscus` | 评论区配置，见下文。 |

### 开启 Giscus 评论

1. 把仓库设为公开，并在仓库 **Settings → Features → Discussions** 中启用 Discussions。
2. 安装 [giscus GitHub App](https://github.com/apps/giscus)，授权该仓库。
3. 打开 <https://giscus.app>，填入仓库名并选择 Discussion 分类，复制生成的 `data-repo`、`data-repo-id`、`data-category`、`data-category-id`。
4. 填进 `src/config/site.ts`：

```ts
giscus: {
  repo: 'facsert/facsert.github.io',
  repoId: 'R_xxxxxxxx',
  category: 'Announcements',
  categoryId: 'DIC_xxxxxxxx',
  mapping: 'pathname',
  reactionsEnabled: '1',
  inputPosition: 'top',
  lang: 'zh-CN',
},
```

`repo` 与 `repoId` 均非空时文章页才会加载评论区，否则显示「评论系统正在准备中」的占位提示。评论主题会跟随站点明暗主题切换。

### 分组展示与主题色

`src/config/taxonomy.ts` 中的 `groupMeta` 可配置每个分组的：

```ts
git: {
  name: 'Git 手记',
  english: 'VERSION CONTROL',
  description: '分支、变基、回滚与协作：把版本控制用得从容一点。',
  icon: 'git-branch',   // 可用图标见 src/components/Icon.astro
  tone: 'persimmon',    // persimmon | teal | ochre | plum | moss | slate
},
```

全局颜色、字体、间距等设计变量集中在 `src/styles/global.css` 顶部，明暗主题分别对应 `:root` 与 `html[data-theme='dark']`（同时尊重系统 `prefers-color-scheme`）。

## 部署到 GitHub Pages

当前项目配置的站点身份是 **facsert**，默认站点地址为 <https://facsert.github.io>。将仓库命名为 `facsert.github.io` 并推送到 `main` 后，工作流会自动部署到这个用户主页地址；如果使用其他仓库名（项目站点），`configure-pages` 会自动把访问路径切换为 `/<仓库名>/`。

仓库已包含完整的部署工作流 [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)，流程为：

1. 检出代码，安装 Node 22 并缓存 npm。
2. 运行 `actions/configure-pages@v5`，获取 Pages 的 `origin` 与 `base_path`。
3. `npm ci` 后执行 `npm run build`（包含 `astro check` 类型检查）。
4. 上传 `dist/` 为 Pages artifact。
5. 部署到 `github-pages` 环境。

### 第一次部署的步骤

1. 在 GitHub 新建仓库，把本项目推送到 `main` 分支：

   ```bash
   git init
   git add -A
   git commit -m "init: astro blog"
   git branch -M main
   git remote add origin https://github.com/facsert/facsert.github.io.git
   git push -u origin main
   ```

2. 打开仓库 **Settings → Pages → Build and deployment**，把 **Source** 设为 **GitHub Actions**。
   > 工作流使用默认的 `GITHUB_TOKEN`。该令牌不具备开启 Pages 的管理员权限，因此需要先在设置里启用 Pages，工作流中的 `configure-pages` 才能读取站点信息。
3. 推送后进入 **Actions → Deploy to GitHub Pages** 查看构建与部署进度。成功后站点地址为：
   - 项目仓库：`https://<用户名>.github.io/<仓库名>/`
   - 用户主页仓库（仓库名为 `<用户名>.github.io`）：`https://<用户名>.github.io/`
4. 部署完成后，可在 **Settings → Pages** 看到访问地址；之后每次推送到 `main` 都会自动重新部署。

### 子路径、自定义域名与环境变量

构建时的站点地址与部署子路径由 `astro.config.mjs` 决定：

| 场景 | 行为 |
| --- | --- |
| 项目站点（默认） | `configure-pages` 输出 `base_path="/<仓库名>"` 与 `origin`，工作流自动传入，生成的链接、CSS、搜索索引、RSS、sitemap 均带 `/<仓库名>/` 前缀。 |
| 用户站点 | `base_path` 为空，`base` 归一化为 `/`。 |
| 自定义域名 | 将 `base` 置为 `/`，`site` 使用自定义域名；可依赖 `configure-pages` 输出，也可在仓库变量中显式覆盖。 |
| 本地构建时模拟项目站点 | 运行 `GITHUB_REPOSITORY=facsert/shiguang-blog npm run build`，脚本会自动推断 `base=/shiguang-blog`。 |
| 本地构建任意子路径 | 运行 `BASE_PATH=/repo SITE_URL=https://facsert.github.io npm run build`；再以相同环境变量执行 `npm run preview`，访问 `http://localhost:4321/repo/`。 |

工作流读取以下 **可选** 仓库变量（**Settings → Secrets and variables → Actions → Variables**）：

| 变量 | 说明 | 示例 |
| --- | --- | --- |
| `SITE_URL` | 覆盖站点地址，主要用于自定义域名。 | `https://blog.example.com` |
| `BASE_PATH` | 覆盖部署子路径；自定义域名站点设为 `/`。 | `/shiguang-blog` 或 `/` |

> 说明：当 `BASE_PATH` 被显式设置（即使为空字符串）时，构建以该值为准；未设置时才根据 `GITHUB_REPOSITORY` 自动推断。工作流在未配置仓库变量时使用 `configure-pages` 的输出，因此自定义域名无需手改代码。

自定义域名的完整流程：

1. 先按上面的步骤完成一次 GitHub Pages 部署。
2. 在 **Settings → Pages → Custom domain** 填入域名并保存，按提示到 DNS 服务商添加 CNAME / A 记录，等待 GitHub 完成证书签发。
3. 如页面链接仍指向 `https://<用户名>.github.io/<仓库名>/`，到 **Actions Variables** 新增 `SITE_URL = https://你的域名` 与 `BASE_PATH = /`，然后在 **Actions** 中重新运行 `Deploy to GitHub Pages`。

### 部署检查清单

- [ ] 仓库 **Settings → Pages → Source** 已是 **GitHub Actions**。
- [ ] 默认分支为 `main`，或手动触发 `workflow_dispatch`。
- [ ] `npm run build` 在本地可通过（或直接查看 Actions 构建日志）。
- [ ] 部署后检查首页样式、文章页、`/<base>/search-index.json`、`/<base>/rss.xml` 与 `/<base>/sitemap-index.xml` 均可访问。
- [ ] 如启用评论，确认仓库为公开仓库、已启用 Discussions 并安装 giscus App。

## 可用脚本

| 命令 | 说明 |
| --- | --- |
| `npm run dev` / `npm start` | 启动 Astro 开发服务器（默认端口 4321）。 |
| `npm run build` | 先执行 `astro check`，再生成静态站点到 `dist/`。 |
| `npm run preview` | 本地预览 `dist/` 构建产物。 |
| `npm run check` | 仅做类型与内容集合校验。 |
| `npm run astro -- <args>` | 直接调用 Astro CLI。 |

## 常见问题

**新增目录后分组没有出现？**
确认目录里至少有一个 `.md` 文件，且 frontmatter 能通过 `astro check` 校验；`draft: true` 的草稿不参与列表和分组生成。

**搜索、样式或链接在 GitHub Pages 上出现 404？**
通常是 `base` 与仓库实际访问路径不一致。项目站点由工作流中的 `configure-pages` 自动注入 `base_path`；若手动设置了 `BASE_PATH` 变量，请确认它与 Pages 实际地址一致（项目站点为 `/仓库名`，自定义域名为 `/`）。

**标签 URL 是什么样的？**
标签会转成小写并用连字符连接空格等符号，例如 `版本控制` → `/categories/版本控制/`、`Front-End` → `/categories/front-end/`。

**想调整首页文案？**
首页主视觉、数据统计、精选 / 最新文章、分组与归档预览都在 `src/pages/index.astro` 中；作者签名、社交链接等在 `src/config/site.ts`。

**评论没有加载？**
`site.ts` 中的 `repo` 与 `repoId` 必须同时填写，并确保仓库公开、Discussions 已启用、giscus App 已授权；也请检查浏览器的第三方脚本拦截设置。

## 内容许可

博客中的文章与图片示例采用页脚标注的 **CC BY-NC-SA 4.0** 许可；你可以自由替换 `src/content/posts/` 下的全部示例内容、`site.ts` 中的身份信息与 `public/` 里的图片素材，开始写自己的博客。

---

Built with [Astro](https://astro.build) · Deployed with GitHub Pages.
