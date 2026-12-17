const rawBase = import.meta.env.BASE_URL || '/';

/** 不带末尾斜杠的 base（根路径时为空字符串） */
export const basePath = rawBase === '/' ? '' : rawBase.replace(/\/+$/, '');

/**
 * 为站内绝对路径拼接部署 base，适配 GitHub Pages 的项目站点。
 * withBase('/posts/foo/') -> '/blog/posts/foo/' 或 '/posts/foo/'
 */
export function withBase(path = '/'): string {
  if (/^(?:[a-z]+:)?\/\//i.test(path) || path.startsWith('mailto:') || path.startsWith('#')) {
    return path;
  }
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${basePath}${normalized}` || '/';
}

/** 对路径中的每一段做 URL 编码，保留 / */
export function encodePath(path: string): string {
  return path
    .split('/')
    .filter(Boolean)
    .map((segment) => encodeURIComponent(segment))
    .join('/');
}

export function postUrl(id: string): string {
  return withBase(`/posts/${encodePath(id)}/`);
}

export function groupUrl(group: string): string {
  return withBase(`/groups/${encodeURIComponent(group)}/`);
}

/** 文件夹在分类页侧边栏的锚点 id，多级目录用 - 连接 */
export function folderAnchor(folder: string): string {
  const normalized = folder
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean);
  if (normalized.length === 0) return 'folder-root';
  return `folder-${normalized.map((segment) => encodeURIComponent(segment)).join('-')}`;
}

/** 直达分类页对应文件夹分组的链接 */
export function folderUrl(folder: string): string {
  return `${withBase('/categories/')}#${folderAnchor(folder)}`;
}

export function tagUrl(slug: string): string {
  return withBase(`/categories/${encodeURIComponent(slug)}/`);
}

/** 处理文章封面：外部链接原样返回，站内路径拼接 base */
export function assetUrl(path?: string): string | undefined {
  if (!path) return undefined;
  if (/^(?:https?:)?\/\//i.test(path) || path.startsWith('data:')) return path;
  return withBase(path);
}
