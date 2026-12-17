/**
 * 文章页交互：
 * - 顶部阅读进度条
 * - 桌面端 / 移动端目录高亮
 * - 代码块工具栏与复制按钮
 * - 复制文章链接
 * - 按需加载 Giscus 评论区并跟随主题切换
 */

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // 继续尝试兜底方案
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    return ok;
  } catch {
    return false;
  }
}

function initReadingProgress(): void {
  const article = document.querySelector<HTMLElement>('[data-article]');
  const bar = document.querySelector<HTMLElement>('[data-reading-progress]');
  if (!article || !bar) return;

  const update = () => {
    // 详情页用 display: contents 让头部、正文与侧栏共享网格，
    // 此时 article 自身没有盒子，改为取子元素范围的并集来计算进度。
    const rects = Array.from(article.children)
      .map((child) => child.getBoundingClientRect())
      .filter((rect) => rect.height > 0);
    if (rects.length === 0) return;
    const top = Math.min(...rects.map((rect) => rect.top));
    const bottom = Math.max(...rects.map((rect) => rect.bottom));
    const articleTop = window.scrollY + top;
    const total = bottom - top - window.innerHeight;
    const progress = total > 0 ? (window.scrollY - articleTop) / total : window.scrollY > articleTop ? 1 : 0;
    bar.style.transform = `scaleX(${Math.min(1, Math.max(0, progress))})`;
  };

  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
}

function initToc(): void {
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]'));
  if (links.length === 0) return;

  const targets = new Map<string, HTMLElement>();
  for (const link of links) {
    const slug = link.dataset.target;
    if (!slug || targets.has(slug)) continue;
    const element = document.getElementById(slug);
    if (element) targets.set(slug, element);
  }
  const ordered = Array.from(targets.entries());
  if (ordered.length === 0) return;

  let activeSlug = '';
  const setActive = (slug: string) => {
    if (slug === activeSlug) return;
    activeSlug = slug;
    for (const link of links) {
      const isActive = link.dataset.target === slug;
      link.classList.toggle('is-active', isActive);
      if (isActive) {
        link.setAttribute('aria-current', 'location');
      } else {
        link.removeAttribute('aria-current');
      }
    }
  };

  const update = () => {
    const threshold = 132;
    let current = '';
    for (const [slug, element] of ordered) {
      if (element.getBoundingClientRect().top <= threshold) {
        current = slug;
      } else if (!current) {
        break;
      }
    }
    setActive(current);
  };

  update();
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
}

function enhanceCodeBlocks(): void {
  const blocks = document.querySelectorAll<HTMLPreElement>('.prose pre');

  blocks.forEach((pre) => {
    if (pre.closest('.code-block')) return;

    const code = pre.querySelector('code');
    const classLanguage = (code?.className ?? '').match(/language-([\w+#.-]+)/)?.[1];
    const language = (pre.dataset.language || classLanguage || 'code').toLowerCase();

    const wrapper = document.createElement('div');
    wrapper.className = 'code-block';

    const bar = document.createElement('div');
    bar.className = 'code-block__bar';

    const left = document.createElement('span');
    left.className = 'code-block__left';

    const dots = document.createElement('span');
    dots.className = 'code-block__dots';
    dots.setAttribute('aria-hidden', 'true');
    dots.innerHTML = '<i></i><i></i><i></i>';

    const label = document.createElement('span');
    label.className = 'code-block__lang';
    label.textContent = language === 'plaintext' || language === 'txt' ? 'text' : language;

    left.append(dots, label);

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'code-block__copy';
    button.setAttribute('aria-label', '复制代码');
    button.innerHTML =
      '<svg class="icon" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"></rect><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"></path></svg><span>复制</span>';

    const text = code?.textContent ?? pre.textContent ?? '';
    let resetTimer: number | undefined;

    button.addEventListener('click', async () => {
      const copied = await copyText(text);
      const textNode = button.querySelector('span');
      if (textNode) textNode.textContent = copied ? '已复制' : '复制失败';
      button.classList.toggle('is-copied', copied);
      window.clearTimeout(resetTimer);
      resetTimer = window.setTimeout(() => {
        if (textNode) textNode.textContent = '复制';
        button.classList.remove('is-copied');
      }, 1800);
    });

    bar.append(left, button);
    pre.parentNode?.insertBefore(wrapper, pre);
    wrapper.append(bar, pre);
  });
}

function initCopyLink(): void {
  const button = document.querySelector<HTMLButtonElement>('[data-copy-link]');
  if (!button) return;
  const label = button.querySelector('span');
  let timer: number | undefined;

  button.addEventListener('click', async () => {
    const copied = await copyText(window.location.href);
    if (label) label.textContent = copied ? '链接已复制' : '复制失败';
    button.classList.toggle('is-copied', copied);
    window.clearTimeout(timer);
    timer = window.setTimeout(() => {
      if (label) label.textContent = '复制文章链接';
      button.classList.remove('is-copied');
    }, 1800);
  });
}

function initGiscus(): void {
  const host = document.querySelector<HTMLElement>('[data-giscus]');
  if (!host) return;

  const { repo, repoId, category, categoryId, mapping, reactionsEnabled, inputPosition, lang } =
    host.dataset;
  if (!repo || !repoId) return;

  const giscusTheme = () => (document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light');

  const script = document.createElement('script');
  script.src = 'https://giscus.app/client.js';
  script.async = true;
  script.crossOrigin = 'anonymous';

  const attributes: Record<string, string> = {
    'data-repo': repo,
    'data-repo-id': repoId,
    'data-category': category || 'Announcements',
    'data-mapping': mapping || 'pathname',
    'data-strict': '0',
    'data-reactions-enabled': reactionsEnabled || '1',
    'data-emit-metadata': '0',
    'data-input-position': inputPosition || 'top',
    'data-theme': giscusTheme(),
    'data-lang': lang || 'zh-CN',
    'data-loading': 'lazy',
  };

  if (categoryId) attributes['data-category-id'] = categoryId;

  for (const [key, value] of Object.entries(attributes)) {
    script.setAttribute(key, value);
  }

  host.appendChild(script);

  window.addEventListener('themechange', () => {
    const frame = host.querySelector<HTMLIFrameElement>('iframe.giscus-frame');
    frame?.contentWindow?.postMessage({ giscus: { setConfig: { theme: giscusTheme() } } }, 'https://giscus.app');
  });
}

initReadingProgress();
initToc();
enhanceCodeBlocks();
initCopyLink();
initGiscus();
