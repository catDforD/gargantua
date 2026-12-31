const fs = require('node:fs');
const path = require('node:path');
const yaml = require('js-yaml');

const momentsDirectory = path.join(hexo.base_dir, 'moments');

function parseDate(value, fallback) {
  const text = String(value || fallback).trim();
  const hasTimezone = /(?:Z|[+-]\d{2}:?\d{2})$/i.test(text);
  const normalized = hasTimezone ? text : `${text.replace(' ', 'T')}+08:00`;
  const timestamp = Date.parse(normalized);

  return Number.isFinite(timestamp) ? timestamp : 0;
}

function thumbnailFor(src) {
  if (!src.startsWith('/img/') || src.includes('..') || /[?#]/.test(src)) return '';
  const thumbnail = `/img/moment-thumbs${src}.webp`;
  return fs.existsSync(path.join(hexo.source_dir, thumbnail.slice(1))) ? thumbnail : '';
}

function parseImages(value) {
  const values = Array.isArray(value) ? value : value ? [value] : [];

  return values
    .map((item) => {
      if (typeof item === 'string') return { src: item, thumbnail: thumbnailFor(item), alt: '', position: '', height: '' };
      if (!item || typeof item !== 'object' || !item.src) return null;
      return {
        src: String(item.src),
        thumbnail: thumbnailFor(String(item.src)),
        alt: String(item.alt || ''),
        position: item.position ? String(item.position) : '',
        height: item.height ? String(item.height) : '',
      };
    })
    .filter(Boolean);
}

function parseMoment(fileName) {
  const filePath = path.join(momentsDirectory, fileName);
  const source = fs.readFileSync(filePath, 'utf8');
  const match = source.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);

  if (!match) {
    throw new Error(`${fileName}: missing YAML front matter`);
  }

  const metadata = yaml.load(match[1], { schema: yaml.JSON_SCHEMA }) || {};
  if (metadata.published === false || metadata.draft === true) return null;

  const body = match[2].trim();
  const date = String(metadata.date || fileName.replace(/\.md$/, ''));
  const html = body
    ? hexo.render.renderSync({ text: body, engine: 'md' }).trim()
    : '';

  return {
    id: String(metadata.id || fileName.replace(/\.md$/, '')),
    date,
    timestamp: parseDate(date, fileName),
    mood: metadata.mood ? String(metadata.mood) : '',
    location: metadata.location ? String(metadata.location) : '',
    images: parseImages(metadata.images),
    html,
  };
}

const formatter = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai', year: 'numeric', month: 'long', day: 'numeric',
  hour: '2-digit', minute: '2-digit',
});

function escapeHtml(text) {
  return text.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function renderImage(image, eager, single) {
  const preview = image.thumbnail || image.src;
  const small = image.thumbnail.replace('/moment-thumbs/', '/moment-thumbs/small/');
  const useSmall = !single && small && fs.existsSync(path.join(hexo.source_dir, small.slice(1)));
  const position = /^[\w.%\s-]+$/.test(image.position) ? ` style="object-position:${image.position}"` : '';
  const height = /^\d+(\.\d+)?(px|rem)?$/.test(image.height) ? image.height.replace(/(\d)$/, '$1px') : '';
  const style = height ? ` style="--moment-image-height:${height}"` : '';
  const size = hexo.locals.get('data')['image-sizes']?.[preview];
  const dimensions = size ? ` width="${size[0]}" height="${size[1]}"` : '';
  const attr = eager ? 'src' : 'data-preview';
  const source = useSmall ? `<source media="(max-width: 767px)" ${attr}set="${escapeHtml(small)}">` : '';
  return `<figure${style}><picture>${source}<img ${attr}="${escapeHtml(preview)}" decoding="async"${dimensions} alt="${escapeHtml(image.alt)}"${position} data-full-src="${escapeHtml(image.src)}" tabindex="0" role="button" aria-label="点击放大图片"></picture></figure>`;
}

function renderMoment(entry, index) {
  const count = entry.images.length;
  const images = entry.images.map((image, i) => renderImage(image, index === 0 && i < 2, count === 1));
  return [
    `<article class="moment-card" id="${escapeHtml(entry.id)}">`,
    '<header class="moment-card__header">',
    '<img class="moment-card__avatar" src="/img/head/4862.webp" alt="Gargantua 的头像">',
    '<div class="moment-card__identity"><strong>Gargantua</strong><div class="moment-card__meta">',
    `<time datetime="${escapeHtml(entry.date)}">${entry.timestamp ? formatter.format(entry.timestamp) : escapeHtml(entry.date)}</time>`,
    entry.location ? `<span>· ${escapeHtml(entry.location)}</span>` : '',
    entry.mood ? `<span class="moment-card__mood">${escapeHtml(entry.mood)}</span>` : '',
    '</div></div></header>',
    `<div class="moment-card__body">${entry.html}</div>`,
    count ? `<div class="moment-card__images" data-count="${count}">${images.join('')}</div>` : '',
    '</article>',
  ].join('');
}

let entries = [];
hexo.extend.generator.register('moments-feed', () => {
  const files = fs.existsSync(momentsDirectory) ? fs.readdirSync(momentsDirectory) : [];
  entries = files
    .filter((fileName) => fileName.endsWith('.md') && fileName !== 'README.md')
    .map(parseMoment)
    .filter(Boolean)
    .sort((left, right) => right.timestamp - left.timestamp);

  return { path: 'moments/data.json', data: JSON.stringify(entries) };
});

// Render from the same sorted snapshot as the JSON feed, without waiting on a second request.
hexo.extend.filter.register('after_render:html', function renderFeed(html, data) {
  if (data.path !== 'moments/index.html') return html;
  const cards = entries.length ? entries.map(renderMoment).join('') : '<p class="moments-status">还没有动态，写下第一条吧。</p>';
  return html.replace(/<p class="moments-status">.*?<\/p>/, () => cards);
});
