export interface SocialLink {
  label: string;
  href: string;
  icon: string;
  external?: boolean;
}

export interface GiscusConfig {
  repo: string;
  repoId: string;
  category: string;
  categoryId: string;
  mapping: 'pathname' | 'url' | 'title' | 'og:title' | 'specific' | 'number';
  reactionsEnabled: '0' | '1';
  inputPosition: 'top' | 'bottom';
  lang: string;
}

/**
 * 站点全局信息：修改这里即可换成你自己的博客身份。
 */
export const siteConfig = {
  title: '拾光集',
  titleEn: 'SHIGUANG NOTES',
  author: 'facsert',
  authorEn: 'Facsert',
  authorInitial: 'Ding',
  tagline: '把思考写下来，让时间有迹可循。',
  description:
    '拾光集是一个关于代码、工具与日常思考的个人博客。记录 Git、前端工程、读书笔记与生活里值得留住的片段。',
  bio: '一名喜欢把复杂问题讲清楚的前端工程师。白天写代码，晚上写字，偶尔拍照、读书、散步。',
  location: '深圳 · 中国',
  email: 'hello@example.com',
  github: 'https://github.com/facsert',
  /** 博客源码仓库（owner/repo），用于文章页的「在 GitHub 上编辑」链接 */
  githubRepo: 'facsert/facsert.github.io',
  foundedYear: 2024,
  license: 'CC BY-NC-SA 4.0',
  rss: true,
  nav: [
    { label: '首页', href: '/' },
    { label: '分组', href: '/groups/' },
    { label: '分类', href: '/categories/' },
    { label: '归档', href: '/archives/' },
    { label: '关于', href: '/about/' },
  ],
  /**
   * 开启评论：填入 https://giscus.app 生成的配置，并确保仓库已安装 giscus app。
   * 留空时文章页不会渲染评论区。
   */
  giscus: {
    repo: '',
    repoId: '',
    category: 'Announcements',
    categoryId: '',
    mapping: 'pathname',
    reactionsEnabled: '1',
    inputPosition: 'top',
    lang: 'zh-CN',
  } satisfies GiscusConfig,
  /**
   * 图片封面目录：博客 frontmatter 中的 cover 可填写 /images/covers/xxx.jpg，
   * 未填写时会自动使用按分组生成的抽象封面。
   */
  profile: {
    now: '正在学习 Astro 与内容型产品',
    reading: '《置身事内》',
    building: '拾光集 · 个人知识花园',
  },
};

export const socialLinks: SocialLink[] = [
  { label: 'GitHub', href: siteConfig.github, icon: 'github', external: true },
  { label: 'Email', href: `mailto:${siteConfig.email}`, icon: 'mail' },
  { label: 'RSS', href: '/rss.xml', icon: 'rss' },
];

export type SiteConfig = typeof siteConfig;
