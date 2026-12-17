import { initArchivePagination, initPaginatedLists } from '@/scripts/pagination';

interface SearchDoc {
  title: string;
  description: string;
  tags: string[];
  group: string;
  groupName: string;
  url: string;
  date: string;
  readingTime: number;
  content: string;
}

const html = document.documentElement;
const THEME_KEY = 'shiguang-theme';
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------------------------------- 主题 ---------------------------------- */

function currentTheme(): 'light' | 'dark' {
  return html.dataset.theme === 'dark' ? 'dark' : 'light';
}

function syncThemeUI(): void {
  const theme = currentTheme();
  const meta = document.querySelector<HTMLMetaElement>('[data-theme-color]');
  if (meta) meta.content = theme === 'dark' ? '#141310' : '#f6f2ea';
  document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((button) => {
    button.setAttribute('aria-label', theme === 'dark' ? '切换到浅色主题' : '切换到深色主题');
    button.setAttribute('title', theme === 'dark' ? '切换到浅色主题' : '切换到深色主题');
  });
}

function setTheme(theme: 'light' | 'dark', persist = true): void {
  html.dataset.theme = theme;
  if (persist) {
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      /* 无痕模式下忽略存储失败 */
    }
  }
  syncThemeUI();
  window.dispatchEvent(new CustomEvent('themechange', { detail: { theme } }));
}

function readStoredTheme(): string | null {
  try {
    return localStorage.getItem(THEME_KEY);
  } catch {
    return null;
  }
}

syncThemeUI();

document.querySelectorAll<HTMLButtonElement>('[data-theme-toggle]').forEach((button) => {
  button.addEventListener('click', () => {
    setTheme(currentTheme() === 'dark' ? 'light' : 'dark');
  });
});

window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', (event) => {
  if (!readStoredTheme()) {
    setTheme(event.matches ? 'dark' : 'light', false);
  }
});

/* -------------------------------- 导航与滚动 -------------------------------- */

const header = document.querySelector<HTMLElement>('[data-header]');
const backToTop = document.querySelector<HTMLButtonElement>('[data-back-to-top]');
let scrollTicking = false;

function updateScrollUI(): void {
  header?.classList.toggle('is-scrolled', window.scrollY > 8);
  backToTop?.classList.toggle('is-visible', window.scrollY > 560);
  scrollTicking = false;
}

window.addEventListener(
  'scroll',
  () => {
    if (!scrollTicking) {
      scrollTicking = true;
      window.requestAnimationFrame(updateScrollUI);
    }
  },
  { passive: true }
);
updateScrollUI();

backToTop?.addEventListener('click', () => {
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
});

const nav = document.querySelector<HTMLElement>('[data-nav]');
const menuToggle = document.querySelector<HTMLButtonElement>('[data-menu-toggle]');

function setMenu(open: boolean): void {
  if (!nav || !menuToggle) return;
  nav.classList.toggle('is-open', open);
  menuToggle.setAttribute('aria-expanded', String(open));
  menuToggle.setAttribute('aria-label', open ? '关闭导航菜单' : '打开导航菜单');
}

menuToggle?.addEventListener('click', () => {
  setMenu(!nav?.classList.contains('is-open'));
});

nav?.querySelectorAll('a').forEach((link) => {
  link.addEventListener('click', () => setMenu(false));
});

document.addEventListener('click', (event) => {
  if (!nav?.classList.contains('is-open')) return;
  const target = event.target as Node;
  if (nav.contains(target) || menuToggle?.contains(target)) return;
  setMenu(false);
});

window.addEventListener('keydown', (event) => {
  if (event.key === 'Escape') setMenu(false);
});

window.addEventListener('resize', () => {
  if (window.innerWidth > 940) setMenu(false);
});

/* --------------------------------- 滚动显现 -------------------------------- */

const revealItems = document.querySelectorAll<HTMLElement>('[data-reveal]');

if (!('IntersectionObserver' in window) || reduceMotion) {
  revealItems.forEach((item) => item.classList.add('is-visible'));
} else {
  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.06, rootMargin: '0px 0px -36px 0px' }
  );
  revealItems.forEach((item) => revealObserver.observe(item));
}

/* --------------------------------- 全文搜索 -------------------------------- */

const searchDialog = document.querySelector<HTMLDialogElement>('[data-search-dialog]');

if (searchDialog) {
  const input = searchDialog.querySelector<HTMLInputElement>('[data-search-input]');
  const status = searchDialog.querySelector<HTMLElement>('[data-search-status]');
  const resultsList = searchDialog.querySelector<HTMLUListElement>('[data-search-results]');
  const emptyBox = searchDialog.querySelector<HTMLElement>('[data-search-empty]');
  const emptyTitle = searchDialog.querySelector<HTMLElement>('[data-search-empty-title]');
  const emptyText = searchDialog.querySelector<HTMLElement>('[data-search-empty-text]');
  const indexUrl = searchDialog.dataset.indexUrl ?? '/search-index.json';

  let searchIndex: SearchDoc[] | null = null;
  let loading: Promise<void> | null = null;
  let currentResults: SearchDoc[] = [];
  let activeIndex = -1;
  let searchTimer: number | undefined;

  const normalise = (value: string): string => value.toLocaleLowerCase().trim();
  const escapeHtml = (value: string): string =>
    value.replace(/[&<>"']/g, (character) => {
      const map: Record<string, string> = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;',
      };
      return map[character] ?? character;
    });
  const escapeRegExp = (value: string): string => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const formatDate = (value: string): string => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return '';
    return `${date.getFullYear()}.${String(date.getMonth() + 1).padStart(2, '0')}.${String(
      date.getDate()
    ).padStart(2, '0')}`;
  };

  function countOccurrences(haystack: string, needle: string): number {
    if (!needle) return 0;
    let count = 0;
    let position = 0;
    while (count < 4) {
      const found = haystack.indexOf(needle, position);
      if (found === -1) break;
      count += 1;
      position = found + needle.length;
    }
    return count;
  }

  function setEmpty(mode: 'default' | 'no-results' | 'loading' | 'error', query = ''): void {
    if (!emptyBox || !emptyTitle || !emptyText) return;
    emptyBox.hidden = false;
    resultsList?.classList.remove('has-results');
    if (mode === 'default') {
      emptyTitle.textContent = '从一个关键词开始';
      emptyText.textContent = '可以搜索文章标题、标签、分组或正文内容。';
    } else if (mode === 'loading') {
      emptyTitle.textContent = '正在检索…';
      emptyText.textContent = '首次搜索会加载静态全文索引，请稍候。';
    } else if (mode === 'error') {
      emptyTitle.textContent = '索引暂时没有加载成功';
      emptyText.textContent = '刷新页面后再试一次，或者直接浏览归档页面。';
    } else {
      emptyTitle.textContent = `没有找到与「${query}」相关的内容`;
      emptyText.textContent = '试试更短的关键词，或者换一个标签、分组名。';
    }
  }

  function loadIndex(): Promise<void> {
    if (searchIndex) return Promise.resolve();
    if (loading) return loading;
    loading = fetch(indexUrl)
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json() as Promise<SearchDoc[]>;
      })
      .then((data) => {
        searchIndex = Array.isArray(data) ? data : [];
      })
      .catch((error: unknown) => {
        loading = null;
        throw error;
      });
    return loading;
  }

  function scoreDocument(doc: SearchDoc, tokens: string[], phrase: string): number {
    const title = normalise(doc.title);
    const description = normalise(doc.description);
    const groupName = normalise(doc.groupName);
    const group = normalise(doc.group);
    const tags = doc.tags.map(normalise);
    const content = normalise(doc.content);
    let score = 0;

    for (const token of tokens) {
      let tokenScore = 0;
      if (title === token) tokenScore += 60;
      else if (title.startsWith(token)) tokenScore += 32;
      else if (title.includes(token)) tokenScore += 18;

      if (tags.some((tag) => tag === token)) tokenScore += 22;
      else if (tags.some((tag) => tag.includes(token) || token.includes(tag))) tokenScore += 10;

      if (group === token || groupName === token) tokenScore += 14;
      else if (groupName.includes(token)) tokenScore += 7;

      if (description.includes(token)) tokenScore += 6;
      tokenScore += Math.min(countOccurrences(content, token), 4);

      if (tokenScore === 0) return 0;
      score += tokenScore;
    }

    if (phrase && title.includes(phrase)) score += 34;
    if (phrase && description.includes(phrase)) score += 8;
    if (phrase && tags.includes(phrase)) score += 18;
    return score;
  }

  function highlight(text: string, tokens: string[]): string {
    let output = escapeHtml(text);
    const usable = [...new Set(tokens.filter((token) => token.length > 0))].sort(
      (a, b) => b.length - a.length
    );
    for (const token of usable) {
      const pattern = new RegExp(`(${escapeRegExp(escapeHtml(token))})`, 'gi');
      output = output.replace(pattern, '<mark>$1</mark>');
    }
    return output;
  }

  function updateActive(nextIndex: number): void {
    if (!resultsList || currentResults.length === 0) return;
    const options = Array.from(resultsList.querySelectorAll<HTMLElement>('[data-result-index]'));
    activeIndex = (nextIndex + options.length) % options.length;
    options.forEach((option, index) => {
      const active = index === activeIndex;
      option.setAttribute('aria-selected', String(active));
      option.querySelector('.search-result')?.classList.toggle('is-active', active);
      if (active) option.scrollIntoView({ block: 'nearest' });
    });
    input?.setAttribute('aria-activedescendant', `search-option-${activeIndex}`);
  }

  function renderResults(docs: SearchDoc[], tokens: string[]): void {
    if (!resultsList) return;
    currentResults = docs;
    activeIndex = 0;
    resultsList.innerHTML = docs
      .map((doc, index) => {
        const tagHtml = doc.tags
          .slice(0, 4)
          .map((tag) => `<span class="search-result__tag">#${escapeHtml(tag)}</span>`)
          .join('');
        return `
          <li id="search-option-${index}" role="option" aria-selected="${index === 0}" data-result-index="${index}">
            <a class="search-result${index === 0 ? ' is-active' : ''}" href="${escapeHtml(doc.url)}">
              <span class="search-result__top">
                <span class="search-result__group">${escapeHtml(doc.groupName)}</span>
                <span>${formatDate(doc.date)}</span>
                <span>· ${doc.readingTime} 分钟</span>
              </span>
              <span class="search-result__title">${highlight(doc.title, tokens)}</span>
              <span class="search-result__desc">${highlight(doc.description, tokens)}</span>
              ${tagHtml ? `<span class="search-result__tags">${tagHtml}</span>` : ''}
              <span class="search-result__arrow" aria-hidden="true">↗</span>
            </a>
          </li>`;
      })
      .join('');
    resultsList.classList.add('has-results');
    if (emptyBox) emptyBox.hidden = true;
    input?.setAttribute('aria-activedescendant', 'search-option-0');
  }

  function runSearch(rawQuery: string): void {
    const query = rawQuery.trim();
    if (!query) {
      currentResults = [];
      activeIndex = -1;
      if (resultsList) {
        resultsList.innerHTML = '';
        resultsList.classList.remove('has-results');
      }
      input?.removeAttribute('aria-activedescendant');
      setEmpty('default');
      if (status) status.textContent = '输入关键词开始搜索';
      return;
    }

    if (!searchIndex) {
      setEmpty('loading');
      if (status) status.textContent = '正在加载索引…';
      loadIndex()
        .then(() => runSearch(input?.value ?? query))
        .catch(() => {
          setEmpty('error');
          if (status) status.textContent = '索引加载失败';
        });
      return;
    }

    const phrase = normalise(query);
    const tokens = phrase.split(/\s+/).filter(Boolean);
    const matches = searchIndex
      .map((doc) => ({ doc, score: scoreDocument(doc, tokens, phrase) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score || new Date(b.doc.date).getTime() - new Date(a.doc.date).getTime())
      .slice(0, 8);

    if (matches.length === 0) {
      currentResults = [];
      activeIndex = -1;
      if (resultsList) resultsList.innerHTML = '';
      input?.removeAttribute('aria-activedescendant');
      setEmpty('no-results', query);
      if (status) status.textContent = '没有匹配结果';
      return;
    }

    renderResults(
      matches.map((item) => item.doc),
      tokens
    );
    if (status) status.textContent = `找到 ${matches.length} 篇相关文章`;
  }

  function openSearch(): void {
    if (!searchDialog) return;
    if (!searchDialog.open) {
      if (typeof searchDialog.showModal === 'function') searchDialog.showModal();
      else searchDialog.setAttribute('open', '');
    }
    html.classList.add('search-open');
    window.setTimeout(() => {
      input?.focus();
      input?.select();
    }, 30);
    if (input?.value.trim()) runSearch(input.value);
    loadIndex()
      .then(() => {
        if (input?.value.trim()) runSearch(input.value);
      })
      .catch(() => {
        if (searchIndex === null && input?.value.trim()) {
          setEmpty('error');
          if (status) status.textContent = '索引加载失败';
        }
      });
  }

  function closeSearch(): void {
    if (!searchDialog) return;
    if (typeof searchDialog.close === 'function') searchDialog.close();
    else searchDialog.removeAttribute('open');
    html.classList.remove('search-open');
  }

  document.querySelectorAll<HTMLButtonElement>('[data-search-open]').forEach((button) => {
    button.addEventListener('click', openSearch);
  });

  searchDialog.querySelectorAll<HTMLButtonElement>('[data-search-close]').forEach((button) => {
    button.addEventListener('click', closeSearch);
  });

  searchDialog.addEventListener('click', (event) => {
    if (event.target === searchDialog) closeSearch();
  });

  searchDialog.addEventListener('close', () => {
    html.classList.remove('search-open');
  });

  searchDialog.querySelectorAll<HTMLButtonElement>('[data-search-suggestion]').forEach((button) => {
    button.addEventListener('click', () => {
      if (!input) return;
      input.value = button.dataset.searchSuggestion ?? '';
      runSearch(input.value);
      input.focus();
    });
  });

  input?.addEventListener('input', () => {
    window.clearTimeout(searchTimer);
    searchTimer = window.setTimeout(() => runSearch(input.value), 70);
  });

  searchDialog.addEventListener('keydown', (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      closeSearch();
      return;
    }
    if (event.key === 'ArrowDown' && currentResults.length > 0) {
      event.preventDefault();
      updateActive(activeIndex + 1);
    } else if (event.key === 'ArrowUp' && currentResults.length > 0) {
      event.preventDefault();
      updateActive(activeIndex - 1);
    } else if (event.key === 'Enter' && currentResults.length > 0) {
      event.preventDefault();
      const target = currentResults[activeIndex] ?? currentResults[0];
      if (target) closeSearch();
      if (target) window.location.href = target.url;
    }
  });

  window.addEventListener('keydown', (event) => {
    const target = event.target as HTMLElement | null;
    const isTyping =
      target?.tagName === 'INPUT' ||
      target?.tagName === 'TEXTAREA' ||
      target?.tagName === 'SELECT' ||
      target?.isContentEditable;

    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if (searchDialog.open) closeSearch();
      else openSearch();
    } else if (event.key === '/' && !isTyping && !searchDialog.open && !event.metaKey && !event.ctrlKey) {
      event.preventDefault();
      openSearch();
    }
  });

  const isMac = /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
  document.querySelectorAll<HTMLElement>('[data-search-kbd]').forEach((element) => {
    element.textContent = isMac ? '⌘K' : 'Ctrl K';
  });
}

/* --------------------------------- 列表分页 -------------------------------- */

initPaginatedLists();
initArchivePagination();
