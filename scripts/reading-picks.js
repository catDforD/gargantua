// Injects the homepage-only floating reading/video picks widget from
// `source/_data/reading-picks.yml`.

const ICON_SPARK =
  '<svg class="picks-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">' +
  '<path d="M5.5 3.75h9a1.25 1.25 0 0 1 1.25 1.25v11.25L10 13.15l-5.75 3.1V5A1.25 1.25 0 0 1 5.5 3.75Z" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>' +
  '</svg>';

const ICON_ARTICLE =
  '<svg class="picks-badge__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
  '<path d="M3.5 3.25h9m-9 3.25h9m-9 3.25h6.25m-6.25 3.25h4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/>' +
  '</svg>';

const ICON_VIDEO =
  '<svg class="picks-badge__icon" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
  '<path d="M5.5 3.85 12.25 8 5.5 12.15V3.85Z" fill="currentColor"/>' +
  '</svg>';

const ICON_ARROW =
  '<svg class="picks-item__arrow" viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
  '<path d="M5.25 10.75 10.75 5.25m0 0H6.25m4.5 0v4.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
  '</svg>';

const ICON_CLOSE =
  '<svg viewBox="0 0 16 16" fill="none" aria-hidden="true">' +
  '<path d="M4.5 4.5 11.5 11.5M11.5 4.5 4.5 11.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>' +
  '</svg>';

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeUrl(raw) {
  const value = String(raw || '').trim();
  if (/^https?:\/\//i.test(value) || value.startsWith('/')) {
    return value;
  }
  return '';
}

function normalizeType(raw) {
  const value = String(raw || '').trim().toLowerCase();
  if (value === 'video' || value === '视频') return 'video';
  return 'article';
}

function isHomepage(data) {
  const pagePath = String(data && data.path ? data.path : '');
  return pagePath === 'index.html' || /^page\/\d+\/index\.html$/.test(pagePath);
}

function loadPicksData(hexoInstance) {
  const dataFiles = hexoInstance.locals && hexoInstance.locals.get
    ? hexoInstance.locals.get('data')
    : {};
  const raw = dataFiles && (dataFiles['reading-picks'] || dataFiles.reading_picks);
  if (!raw) return null;

  const list = Array.isArray(raw) ? raw : Array.isArray(raw.items) ? raw.items : [];
  const items = list
    .map((entry) => {
      if (!entry || typeof entry !== 'object') return null;
      const title = String(entry.title || '').trim();
      const url = sanitizeUrl(entry.url || entry.link);
      if (!title || !url) return null;
      return {
        title,
        url,
        type: normalizeType(entry.type),
        note: String(entry.note || '').trim(),
      };
    })
    .filter(Boolean);

  if (!items.length) return null;

  return {
    title: (!Array.isArray(raw) && raw.title) ? String(raw.title).trim() : '拾贝 · 精选阅读',
    buttonLabel: (!Array.isArray(raw) && raw.button_label) ? String(raw.button_label).trim() : '精选阅读',
    items,
  };
}

function renderItem(item) {
  const isVideo = item.type === 'video';
  const typeLabel = isVideo ? '视频' : '文章';
  const typeIcon = isVideo ? ICON_VIDEO : ICON_ARTICLE;
  const noteHtml = item.note
    ? `<p class="picks-item__note">${escapeHtml(item.note)}</p>`
    : '';

  return [
    `<li class="picks-item" data-pick-type="${item.type}">`,
    `<a class="picks-item__link" href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">`,
    '<div class="picks-item__top">',
    `<span class="picks-badge picks-badge--${item.type}">${typeIcon}<span>${typeLabel}</span></span>`,
    `<span class="picks-item__title">${escapeHtml(item.title)}</span>`,
    ICON_ARROW,
    '</div>',
    noteHtml,
    '</a>',
    '</li>',
  ].join('');
}

function renderWidget(picks) {
  const countText = String(picks.items.length).padStart(2, '0');
  const itemsHtml = picks.items.map(renderItem).join('');

  return [
    '<div class="picks-backdrop" data-picks-backdrop aria-hidden="true"></div>',
    '<aside class="picks-dock is-over-banner" data-picks-dock aria-label="推荐阅读悬浮窗">',
    '<section class="picks-panel" id="reading-picks-panel" data-picks-panel role="dialog" aria-modal="false" aria-labelledby="reading-picks-title" aria-hidden="true" hidden>',
    '<header class="picks-panel__header">',
    '<div class="picks-panel__heading">',
    `<h2 class="picks-panel__title" id="reading-picks-title">${escapeHtml(picks.title)}</h2>`,
    `<span class="picks-panel__total" data-picks-total>${picks.items.length} 篇</span>`,
    '</div>',
    '<button class="picks-panel__close" type="button" data-picks-close aria-label="收起推荐阅读">',
    ICON_CLOSE,
    '</button>',
    '</header>',
    '<div class="picks-filters" role="tablist" aria-label="按类型筛选">',
    '<button class="picks-filter is-active" type="button" role="tab" aria-selected="true" data-picks-filter="all">全部</button>',
    '<button class="picks-filter" type="button" role="tab" aria-selected="false" data-picks-filter="article">文章</button>',
    '<button class="picks-filter" type="button" role="tab" aria-selected="false" data-picks-filter="video">视频</button>',
    '</div>',
    `<ul class="picks-list" data-picks-list>${itemsHtml}</ul>`,
    '<p class="picks-empty" data-picks-empty hidden>这个分类暂时还没有收录。</p>',
    '</section>',
    `<button class="picks-trigger" type="button" data-picks-trigger aria-expanded="false" aria-controls="reading-picks-panel">`,
    '<span class="picks-trigger__dot" aria-hidden="true"></span>',
    ICON_SPARK,
    `<span class="picks-trigger__label">${escapeHtml(picks.buttonLabel)}</span>`,
    `<span class="picks-trigger__count">${countText}</span>`,
    '</button>',
    '</aside>',
  ].join('');
}

hexo.extend.filter.register('after_render:html', function injectReadingPicks(html, data) {
  if (!isHomepage(data)) return html;

  const picks = loadPicksData(this);
  if (!picks) return html;

  const root = this.config.root || '/';
  const styleTag = `<link rel="stylesheet" href="${root}css/reading-picks.css">`;
  const scriptTag = `<script src="${root}js/reading-picks.js" defer></script>`;
  const widgetHtml = renderWidget(picks);

  return html
    .replace('</head>', `${styleTag}\n</head>`)
    .replace('</body>', `${widgetHtml}\n${scriptTag}\n</body>`);
});
