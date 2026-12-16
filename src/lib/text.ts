export function stripMarkdown(input = ''): string {
  return input
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/~~~[\s\S]*?~~~/g, ' ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/<\/?[^>]+>/g, ' ')
    .replace(/\{\/\*[\s\S]*?\*\/\}/g, ' ')
    .replace(/[*_~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export interface ReadingStats {
  minutes: number;
  words: number;
}

/** 中文按 300 字/分钟、英文按 220 词/分钟估算阅读时长 */
export function getReadingStats(body = ''): ReadingStats {
  const text = stripMarkdown(body);
  const cjk = text.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g)?.length ?? 0;
  const latinWords =
    text.replace(/[\u3400-\u4dbf\u4e00-\u9fff]/g, ' ').match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g)
      ?.length ?? 0;
  const words = cjk + latinWords;
  const minutes = Math.max(1, Math.ceil(cjk / 300 + latinWords / 220));
  return { minutes, words };
}

export function createExcerpt(body = '', limit = 132): string {
  const text = stripMarkdown(body);
  if (text.length <= limit) return text;
  return `${text.slice(0, limit).trimEnd()}…`;
}

export function formatDate(date: Date, style: 'long' | 'numeric' | 'short' = 'long'): string {
  if (style === 'numeric') {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${y}.${m}.${d}`;
  }
  if (style === 'short') {
    const m = String(date.getMonth() + 1).padStart(2, '0');
    const d = String(date.getDate()).padStart(2, '0');
    return `${m}.${d}`;
  }
  return new Intl.DateTimeFormat('zh-CN', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    timeZone: 'Asia/Shanghai',
  }).format(date);
}

export function padNumber(value: number, length = 2): string {
  return String(value).padStart(length, '0');
}

export function formatCount(count: number): string {
  return count >= 1000 ? `${(count / 1000).toFixed(1)}k` : String(count);
}
