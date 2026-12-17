/**
 * 列表分页：数量切换（5 / 10 / 15）+ 页码导航。
 * 页码与每页数量会同步到 URL 查询参数（page / size），刷新或分享链接时可恢复。
 */

export interface PagerOptions {
  root: HTMLElement;
  items: HTMLElement[];
  defaultSize: number;
  sizes: number[];
  /** 每次可见性变化后的回调（归档时间线用它隐藏空月份 / 空年份） */
  onUpdate?: () => void;
  /** 翻页后滚动回到的锚点 */
  scrollTarget?: HTMLElement | null;
}

const DEFAULT_SIZES = [5, 10, 15];

function parseSizes(raw: string | undefined): number[] {
  const parsed = (raw ?? '')
    .split(',')
    .map((value) => Number.parseInt(value.trim(), 10))
    .filter((value) => Number.isFinite(value) && value > 0);
  return parsed.length > 0 ? [...new Set(parsed)].sort((a, b) => a - b) : DEFAULT_SIZES;
}

/** 页码较多时只展示首尾与当前页附近，中间用省略号折叠 */
function buildPageList(current: number, totalPages: number): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages: Array<number | 'ellipsis'> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(totalPages - 1, current + 1);

  if (start > 2) pages.push('ellipsis');
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < totalPages - 1) pages.push('ellipsis');
  pages.push(totalPages);

  return pages;
}

export function initPager(options: PagerOptions): void {
  const { root, items, defaultSize, sizes, onUpdate } = options;
  const total = items.length;

  const summary = root.querySelector<HTMLElement>('[data-pager-summary]');
  const sizeButtons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-pager-size]'));
  const nav = root.querySelector<HTMLElement>('[data-pager-nav]');
  const numbers = root.querySelector<HTMLElement>('[data-pager-numbers]');
  const prev = root.querySelector<HTMLButtonElement>('[data-pager-prev]');
  const next = root.querySelector<HTMLButtonElement>('[data-pager-next]');

  const params = new URLSearchParams(window.location.search);
  const requestedSize = Number.parseInt(params.get('size') ?? '', 10);
  let size = sizes.includes(requestedSize) ? requestedSize : sizes.includes(defaultSize) ? defaultSize : sizes[0];

  const requestedPage = Number.parseInt(params.get('page') ?? '', 10);
  let page = Number.isFinite(requestedPage) && requestedPage > 0 ? requestedPage : 1;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const totalPages = (): number => Math.max(1, Math.ceil(total / size));

  function syncUrl(): void {
    const url = new URL(window.location.href);
    if (page > 1) url.searchParams.set('page', String(page));
    else url.searchParams.delete('page');
    if (size !== defaultSize) url.searchParams.set('size', String(size));
    else url.searchParams.delete('size');
    window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
  }

  function render(): void {
    const pageCount = totalPages();
    page = Math.min(Math.max(1, page), pageCount);

    const startIndex = (page - 1) * size;
    const endIndex = Math.min(startIndex + size, total);

    items.forEach((item, index) => {
      const visible = index >= startIndex && index < endIndex;
      item.hidden = !visible;
      if (visible) {
        item.querySelectorAll<HTMLElement>('[data-reveal]').forEach((element) => {
          element.classList.add('is-visible');
        });
      }
    });

    if (summary) {
      summary.textContent = total === 0 ? '共 0 篇' : `显示 ${startIndex + 1}–${endIndex} 篇 · 共 ${total} 篇`;
    }

    sizeButtons.forEach((button) => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.pagerSize) === size));
    });

    if (nav && numbers && prev && next) {
      numbers.textContent = '';
      nav.hidden = pageCount <= 1;

      buildPageList(page, pageCount).forEach((value) => {
        if (value === 'ellipsis') {
          const ellipsis = document.createElement('span');
          ellipsis.className = 'pager__ellipsis';
          ellipsis.setAttribute('aria-hidden', 'true');
          ellipsis.textContent = '…';
          numbers.appendChild(ellipsis);
          return;
        }

        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'pager__btn pager__page';
        button.dataset.pagerPage = String(value);
        button.textContent = String(value);
        if (value === page) {
          button.setAttribute('aria-current', 'page');
          button.setAttribute('aria-label', `第 ${value} 页，当前页`);
        } else {
          button.setAttribute('aria-label', `第 ${value} 页`);
        }
        numbers.appendChild(button);
      });

      prev.disabled = page <= 1;
      next.disabled = page >= pageCount;
    }

    onUpdate?.();
    syncUrl();
  }

  function goTo(targetPage: number): void {
    page = Math.min(Math.max(1, targetPage), totalPages());
    render();
    const target = options.scrollTarget ?? root;
    target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
  }

  sizeButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const nextSize = Number(button.dataset.pagerSize);
      if (!sizes.includes(nextSize) || nextSize === size) return;
      size = nextSize;
      page = 1;
      render();
    });
  });

  nav?.addEventListener('click', (event) => {
    const target = event.target as HTMLElement | null;
    const button = target?.closest<HTMLButtonElement>('button');
    if (!button || button.disabled) return;

    if (button.dataset.pagerPage) {
      goTo(Number(button.dataset.pagerPage));
      return;
    }
    if (button === prev) goTo(page - 1);
    else if (button === next) goTo(page + 1);
  });

  render();
}

/** 普通文章列表（首页最近更新、分类页全部文章、标签页） */
export function initPaginatedLists(): void {
  document.querySelectorAll<HTMLElement>('[data-paginated]').forEach((root) => {
    const items = Array.from(root.querySelectorAll<HTMLElement>('[data-pager-item]'));
    const sizes = parseSizes(root.dataset.pageSizes);
    const defaultSize = Number.parseInt(root.dataset.defaultPageSize ?? '', 10) || sizes[Math.min(1, sizes.length - 1)];
    initPager({ root, items, defaultSize: sizes.includes(defaultSize) ? defaultSize : sizes[0], sizes, scrollTarget: root });
  });
}

/** 归档时间线分页：隐藏空月份与空年份，并隐藏年份快捷导航（其锚点可能不在当前页） */
export function initArchivePagination(): void {
  document.querySelectorAll<HTMLElement>('[data-archive-root]').forEach((root) => {
    const timeline = root.querySelector<HTMLElement>('[data-archive-timeline]');
    if (!timeline) return;

    const items = Array.from(timeline.querySelectorAll<HTMLElement>('[data-archive-item]'));
    const months = Array.from(timeline.querySelectorAll<HTMLElement>('[data-archive-month]'));
    const years = Array.from(timeline.querySelectorAll<HTMLElement>('[data-archive-year]'));
    const yearNav = root.querySelector<HTMLElement>('[data-archive-yearnav]');
    const sizes = parseSizes(root.dataset.pageSizes);
    const defaultSize = Number.parseInt(root.dataset.defaultPageSize ?? '', 10) || sizes[Math.min(1, sizes.length - 1)];

    initPager({
      root,
      items,
      defaultSize: sizes.includes(defaultSize) ? defaultSize : sizes[0],
      sizes,
      scrollTarget: root,
      onUpdate: () => {
        months.forEach((month) => {
          month.hidden = !month.querySelector<HTMLElement>('[data-archive-item]:not([hidden])');
        });
        years.forEach((year) => {
          year.hidden = !year.querySelector<HTMLElement>('[data-archive-item]:not([hidden])');
        });
        if (yearNav) yearNav.hidden = true;
      },
    });
  });
}
