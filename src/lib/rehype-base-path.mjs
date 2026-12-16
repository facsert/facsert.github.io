/**
 * 将 Markdown 正文里的站内根路径（以 / 开头）补上部署 base。
 * - 链接：<a href="/posts/foo/">      -> /<base>/posts/foo/
 * - 图片：<img src="/images/a.png">   -> /<base>/images/a.png
 * - 视频 / 音频：src、poster 同理
 *
 * 相对路径（./a.png、../a.png）交给 Astro / Vite 处理；协议链接、// 开头的外链、
 * 纯锚点（#xxx）以及 mailto: 等保持原样。
 */
export default function rehypeBasePath(options = {}) {
  const base =
    typeof options.base === 'string' && options.base !== '/'
      ? options.base.replace(/\/+$/, '')
      : '';

  if (!base) return () => undefined;

  const attributesFor = (tagName) => {
    if (tagName === 'a') return ['href'];
    if (tagName === 'img' || tagName === 'source' || tagName === 'video' || tagName === 'audio') {
      return tagName === 'img' ? ['src'] : ['src', 'poster'];
    }
    if (tagName === 'track') return ['src'];
    return [];
  };

  const walk = (node) => {
    if (node?.type === 'element' && node.properties) {
      for (const attr of attributesFor(node.tagName)) {
        const value = node.properties[attr];
        if (typeof value === 'string' && value.startsWith('/') && !value.startsWith('//')) {
          node.properties[attr] = `${base}${value}`;
        }
      }
    }
    if (Array.isArray(node?.children)) {
      for (const child of node.children) walk(child);
    }
  };

  return (tree) => {
    walk(tree);
  };
}
