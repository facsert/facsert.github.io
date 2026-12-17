import { groupMeta, groupTones, type GroupMeta, type GroupTone } from '@/config/taxonomy';

export interface GroupInfo extends GroupMeta {
  slug: string;
  path: string;
  isCustom: boolean;
}

export interface FolderInfo extends GroupInfo {
  /** 规范化后的文件夹路径（相对 src/content/posts，根目录为空字符串） */
  folder: string;
  /** 所属的一级分组 */
  topGroup: string;
}

function hashString(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i += 1) {
    hash = (hash * 31 + input.charCodeAt(i)) >>> 0;
  }
  return hash;
}

/** 将文件名/id 中的中文或连字符目录名转换为可读的分组名称 */
function humanizeGroup(slug: string): string {
  if (/^[\x00-\x7F]+$/.test(slug)) {
    return slug
      .split(/[-_]+/)
      .filter(Boolean)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }
  return slug;
}

export function getToneFor(slug: string): GroupTone {
  const custom = groupMeta[slug];
  if (custom) return custom.tone;
  return groupTones[hashString(slug) % groupTones.length];
}

export function getGroupInfo(slug: string): GroupInfo {
  const custom = groupMeta[slug];
  if (custom) {
    return {
      ...custom,
      slug,
      path: `src/content/posts/${slug}/`,
      isCustom: true,
    };
  }

  const name = slug === 'uncategorized' ? '未分组' : humanizeGroup(slug);

  return {
    slug,
    name,
    english: slug === 'uncategorized' ? 'UNCATEGORIZED' : slug.toUpperCase(),
    description:
      slug === 'uncategorized'
        ? '直接放在 posts 根目录下的文章。'
        : `${name} 相关的学习笔记与实践记录。`,
    icon: 'folder',
    tone: getToneFor(slug),
    path: slug === 'uncategorized' ? 'src/content/posts/' : `src/content/posts/${slug}/`,
    isCustom: false,
  };
}

/** 根据文章所在文件夹推导侧边栏分组信息（沿用一级分组的图标、主题色与简介） */
export function getFolderInfo(folder: string): FolderInfo {
  const normalized = folder
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')
    .split('/')
    .filter(Boolean)
    .join('/');

  if (!normalized) {
    const base = getGroupInfo('uncategorized');
    return { ...base, folder: '', topGroup: 'uncategorized', slug: 'uncategorized' };
  }

  const [top, ...rest] = normalized.split('/');
  const base = getGroupInfo(top);
  const nested = rest.join(' / ');

  return {
    ...base,
    slug: normalized,
    folder: normalized,
    topGroup: top,
    name: nested ? `${base.name} / ${nested}` : base.name,
    english: nested ? nested.toUpperCase() : base.english,
    description: nested ? `${base.name}下的「${nested}」目录。` : base.description,
    path: `src/content/posts/${normalized}/`,
  };
}

/** 标签转 URL 片段：保留中英文与数字，其余字符折叠为连字符 */
export function tagToSlug(tag: string): string {
  const slug = tag
    .trim()
    .toLowerCase()
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-+|-+$/g, '');
  return slug || 'tag';
}
