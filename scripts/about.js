// Renders the minimalist portfolio About page (source/about/index.md) from
// `source/_data/about.yml`. Enable with `about_page: true`.

const crypto = require('crypto');
const fs = require('fs');

// Include renderer code in the cache fingerprint so edits to this file also
// trigger re-rendering without needing `hexo clean`.
const RENDER_STAMP = crypto.createHash('sha1').update(fs.readFileSync(__filename, 'utf8')).digest('hex').slice(0, 8);

const DEFAULT_SECTION_ORDER = ['projects', 'awards', 'experience', 'publications'];

const SECTION_META = {
  projects: { id: 'about-projects', title: '项目经历' },
  awards: { id: 'about-awards', title: '获奖与荣誉' },
  experience: { id: 'about-experience', title: '教育与经历' },
  publications: { id: 'about-publications', title: '论文与研究' }
};

function escapeHtml(value) {
  return String(value == null ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function toList(value) {
  if (value == null || value === '') return [];
  return Array.isArray(value) ? value : [value];
}

function isSafeUrl(url) {
  const value = String(url || '').trim();
  if (!value || value === '#') return false;
  return /^(https?:\/\/|\/|mailto:)/i.test(value);
}

function isExternalUrl(url) {
  return /^https?:\/\//i.test(String(url || '').trim());
}

function resolvePageData(data) {
  if (!data.about_data) return data;

  const dataFiles = hexo.locals && hexo.locals.get ? hexo.locals.get('data') : {};
  const external = dataFiles && dataFiles[data.about_data];
  if (!external) {
    hexo.log.warn(`About data file not found: ${data.about_data}`);
    return data;
  }

  return { ...data, ...external };
}

function aboutFingerprint(name) {
  const dataFiles = hexo.locals && hexo.locals.get ? hexo.locals.get('data') : {};
  const external = dataFiles && dataFiles[name];
  if (!external) return '';

  return crypto.createHash('sha1').update(`${RENDER_STAMP}:${JSON.stringify(external)}`).digest('hex').slice(0, 16);
}

function resolveProjectUrl(project) {
  const direct = String(project.url || '').trim();
  if (isSafeUrl(direct)) return direct;

  const firstLink = toList(project.links).find((item) => item && isSafeUrl(item.url));
  return firstLink ? String(firstLink.url).trim() : '';
}

function renderActionLinks(links) {
  const items = toList(links)
    .map((item) => {
      if (!item || typeof item !== 'object') return '';
      const label = String(item.label || '').trim();
      const url = String(item.url || '').trim();
      if (!label || !isSafeUrl(url)) return '';

      const external = isExternalUrl(url);
      const target = external ? ' target="_blank" rel="noreferrer"' : '';
      const arrow = external ? '&#8599;&#xfe0e;' : '&#8594;&#xfe0e;';
      return `<a class="ab-link" href="${escapeHtml(url)}"${target}>${escapeHtml(label)}<span class="ab-link__arrow" aria-hidden="true">${arrow}</span></a>`;
    })
    .filter(Boolean);

  return items.length ? `<div class="ab-links">${items.join('')}</div>` : '';
}

function renderHero(profile, activeSections) {
  const bio = toList(profile.bio).map((line) => String(line || '').trim()).filter(Boolean);
  const cvUrl = String(profile.cv_url || '').trim();
  const cvLabel = String(profile.cv_label || '简历 PDF').trim();

  const navItems = activeSections.map((section) => {
    const meta = SECTION_META[section.key];
    return `<a class="ab-nav__link" href="#${meta.id}" data-ab-jump="${meta.id}">${escapeHtml(meta.title)}</a>`;
  });

  if (isSafeUrl(cvUrl)) {
    const target = isExternalUrl(cvUrl) ? ' target="_blank" rel="noreferrer"' : '';
    navItems.push(`<a class="ab-nav__link" href="${escapeHtml(cvUrl)}"${target}>${escapeHtml(cvLabel)} &#8599;&#xfe0e;</a>`);
  }

  if (!bio.length && !navItems.length) return '';

  return [
    '<section class="ab-intro" aria-label="个人概览">',
    bio.length
      ? `<div class="ab-intro__bio">${bio.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join('')}</div>`
      : '',
    navItems.length ? `<nav class="ab-nav" aria-label="板块导航">${navItems.join('')}</nav>` : '',
    '</section>'
  ].join('\n');
}

function renderSectionHead(meta, asideHtml = '') {
  return [
    '<header class="ab-section__head">',
    `<h2 class="ab-section__title">${escapeHtml(meta.title)}</h2>`,
    asideHtml ? `<div class="ab-section__aside">${asideHtml}</div>` : '',
    '</header>'
  ].join('\n');
}

function renderProjectCover(project) {
  const image = String(project.image || '').trim();
  const coverTitle = String(project.cover_title || project.title || '').trim();

  if (image && isSafeUrl(image)) {
    const pos = project.image_position ? ` style="object-position:${escapeHtml(project.image_position)}"` : '';
    return [
      '<div class="ab-stage ab-stage--image">',
      `<img src="${escapeHtml(image)}" alt="${escapeHtml(project.title)} 预览图" loading="lazy"${pos}>`,
      '</div>'
    ].join('');
  }

  return [
    '<div class="ab-stage ab-stage--placeholder" aria-hidden="true">',
    `<strong class="ab-stage__title">${escapeHtml(coverTitle)}</strong>`,
    '</div>'
  ].join('');
}

function renderProjectCard(project, isFeatured) {
  const category = String(project.category || '').trim();
  const period = String(project.period || '').trim();
  const role = String(project.role || '').trim();
  const summary = String(project.summary || '').trim();
  const url = resolveProjectUrl(project);
  const metaLine = [period, role].filter(Boolean).join(' · ');

  const cardClass = isFeatured ? 'ab-featured-card' : 'ab-project-card';
  const bodyClass = isFeatured ? 'ab-featured-card__body' : 'ab-project-card__body';

  const inner = [
    isFeatured ? renderProjectCover(project) : '',
    `<div class="${bodyClass}">`,
    `<h3 class="ab-card-title">${escapeHtml(project.title)}</h3>`,
    summary ? `<p class="ab-summary">${escapeHtml(summary)}</p>` : '',
    metaLine ? `<p class="ab-meta-line">${escapeHtml(metaLine)}</p>` : '',
    '</div>'
  ].filter(Boolean).join('\n');

  if (url) {
    const target = isExternalUrl(url) ? ' target="_blank" rel="noreferrer"' : '';
    return `<a class="${cardClass} is-linked" href="${escapeHtml(url)}"${target} data-ab-project data-ab-category="${escapeHtml(category)}">\n${inner}\n</a>`;
  }

  return `<article class="${cardClass}" data-ab-project data-ab-category="${escapeHtml(category)}">\n${inner}\n</article>`;
}

function renderProjectsSection(projects) {
  const meta = SECTION_META.projects;
  const categories = [...new Set(projects.map((p) => String(p.category || '').trim()).filter(Boolean))];
  const featured = projects.filter((p) => Boolean(p.featured));
  const secondary = projects.filter((p) => !p.featured);

  const filterBar = categories.length >= 2
    ? [
      '<div class="ab-filters" role="group" aria-label="按项目类别筛选">',
      '<button class="ab-filter-btn is-active" type="button" data-ab-filter="" aria-pressed="true">全部</button>',
      categories
        .map((cat) => `<button class="ab-filter-btn" type="button" data-ab-filter="${escapeHtml(cat)}" aria-pressed="false">${escapeHtml(cat)}</button>`)
        .join(''),
      '</div>'
    ].join('')
    : '';

  return [
    `<section class="ab-section" id="${meta.id}">`,
    renderSectionHead(meta, filterBar),
    featured.length
      ? `<div class="ab-featured-grid" data-ab-project-group>${featured.map((p) => renderProjectCard(p, true)).join('\n')}</div>`
      : '',
    secondary.length
      ? `<div class="ab-project-grid" data-ab-project-group>${secondary.map((p) => renderProjectCard(p, false)).join('\n')}</div>`
      : '',
    '<p class="ab-empty" data-ab-project-empty hidden>当前分类下暂无项目。</p>',
    '</section>'
  ].join('\n');
}

function renderAwardsSection(awards, limit) {
  const meta = SECTION_META.awards;
  const visibleLimit = Number(limit) > 0 ? Number(limit) : 8;
  const hasOverflow = awards.length > visibleLimit;

  const rows = awards
    .map((award, index) => {
      const year = String(award.year || '').trim();
      const title = String(award.title || '').trim();
      const trail = String(award.note || award.level || '').trim();
      const link = String(award.link || '').trim();
      const hiddenAttr = hasOverflow && index >= visibleLimit ? ' data-ab-award-extra hidden' : '';

      const titleHtml = isSafeUrl(link)
        ? `<a class="ab-row__link" href="${escapeHtml(link)}"${isExternalUrl(link) ? ' target="_blank" rel="noreferrer"' : ''}>${escapeHtml(title)}<span class="ab-link__arrow" aria-hidden="true">${isExternalUrl(link) ? '&#8599;&#xfe0e;' : '&#8594;&#xfe0e;'}</span></a>`
        : escapeHtml(title);

      return [
        `<li class="ab-row"${hiddenAttr}>`,
        `<span class="ab-row__time">${escapeHtml(year || '—')}</span>`,
        `<span class="ab-row__title">${titleHtml}</span>`,
        trail ? `<span class="ab-row__trail">${escapeHtml(trail)}</span>` : '',
        '</li>'
      ].filter(Boolean).join('\n');
    })
    .join('\n');

  const toggleBtn = hasOverflow
    ? `<button class="ab-more-btn" type="button" data-ab-awards-toggle data-more-count="${awards.length - visibleLimit}" aria-expanded="false">展开其余 ${awards.length - visibleLimit} 项</button>`
    : '';

  return [
    `<section class="ab-section" id="${meta.id}">`,
    renderSectionHead(meta),
    `<ol class="ab-list">${rows}</ol>`,
    toggleBtn,
    '</section>'
  ].join('\n');
}

function renderExperienceSection(experience) {
  const meta = SECTION_META.experience;

  const items = experience
    .map((entry) => {
      const period = String(entry.period || '').trim();
      const org = String(entry.org || '').trim();
      const role = String(entry.role || '').trim();
      const isCurrent = Boolean(entry.current);

      return [
        `<li class="ab-row${isCurrent ? ' is-current' : ''}">`,
        `<span class="ab-row__time">${escapeHtml(period || '—')}</span>`,
        `<span class="ab-row__title">${escapeHtml(org)}</span>`,
        role ? `<span class="ab-row__trail">${escapeHtml(role)}</span>` : '',
        '</li>'
      ].filter(Boolean).join('\n');
    })
    .join('\n');

  return [
    `<section class="ab-section" id="${meta.id}">`,
    renderSectionHead(meta),
    `<ol class="ab-list">${items}</ol>`,
    '</section>'
  ].join('\n');
}

function renderAuthorList(authors, selfNames) {
  const selfSet = new Set(toList(selfNames).map((name) => String(name || '').trim()).filter(Boolean));
  const list = toList(authors).map((name) => String(name || '').trim()).filter(Boolean);
  if (!list.length) return '';

  return list
    .map((author) => {
      const normalized = author.replace(/[*†‡]+$/, '').trim();
      const isSelf = selfSet.has(author) || selfSet.has(normalized);
      return isSelf ? `<strong class="ab-pub__self">${escapeHtml(author)}</strong>` : escapeHtml(author);
    })
    .join(', ');
}

function renderPublicationsSection(publications) {
  const meta = SECTION_META.publications;

  const items = publications
    .map((pub, index) => {
      const venue = String(pub.venue || '').trim();
      const status = String(pub.status || '').trim();
      const highlight = String(pub.highlight || '').trim();
      const title = String(pub.title || '').trim();
      const tldr = String(pub.tldr || '').trim();
      const authorsHtml = renderAuthorList(pub.authors, pub.self_names);
      const bibtex = String(pub.bibtex || '').trim();
      const bibId = `ab-bib-${index}`;
      const venueLine = [venue, status, highlight].filter(Boolean).join(' · ');

      const linksHtml = renderActionLinks(pub.links);
      const bibButton = bibtex
        ? `<button class="ab-link ab-link--btn" type="button" data-ab-bib-toggle="${bibId}" aria-expanded="false" aria-controls="${bibId}">BibTeX</button>`
        : '';

      const actionsBar = linksHtml || bibButton
        ? `<div class="ab-pub__actions">${linksHtml}${bibButton}</div>`
        : '';

      const bibDrawer = bibtex
        ? [
          `<div class="ab-bib" id="${bibId}" hidden>`,
          '<div class="ab-bib__bar">',
          '<span>BibTeX</span>',
          '<button class="ab-bib__copy" type="button" data-ab-bib-copy>复制</button>',
          '</div>',
          `<pre class="ab-bib__code"><code>${escapeHtml(bibtex)}</code></pre>`,
          '</div>'
        ].join('')
        : '';

      return [
        '<article class="ab-pub-item">',
        venueLine ? `<p class="ab-pub__venue">${escapeHtml(venueLine)}</p>` : '',
        `<h3 class="ab-pub__title">${escapeHtml(title)}</h3>`,
        authorsHtml ? `<p class="ab-pub__authors">${authorsHtml}</p>` : '',
        tldr ? `<p class="ab-summary">${escapeHtml(tldr)}</p>` : '',
        actionsBar,
        bibDrawer,
        '</article>'
      ].join('\n');
    })
    .join('\n');

  return [
    `<section class="ab-section" id="${meta.id}">`,
    renderSectionHead(meta),
    `<div class="ab-pub-list">${items}</div>`,
    '</section>'
  ].join('\n');
}

function renderPage(data) {
  const pageData = resolvePageData(data);
  const fingerprint = aboutFingerprint(pageData.about_data || 'about');
  const payload = pageData.about || {};

  const profile = payload.profile || {};
  const projects = toList(payload.projects).filter((item) => item && item.title);
  const awards = toList(payload.awards).filter((item) => item && item.title);
  const experience = toList(payload.experience).filter((item) => item && (item.org || item.role));
  const publications = toList(payload.publications).filter((item) => item && item.title);

  const sectionData = { projects, awards, experience, publications };

  const configuredOrder = toList(payload.sections)
    .map((key) => String(key || '').trim())
    .filter((key) => Object.prototype.hasOwnProperty.call(SECTION_META, key));
  const order = configuredOrder.length ? configuredOrder : DEFAULT_SECTION_ORDER;

  const activeSections = order
    .filter((key) => sectionData[key] && sectionData[key].length > 0)
    .map((key) => ({ key, count: sectionData[key].length }));

  const renderedSections = activeSections.map((section) => {
    switch (section.key) {
      case 'projects':
        return renderProjectsSection(projects);
      case 'awards':
        return renderAwardsSection(awards, payload.awards_visible_limit);
      case 'experience':
        return renderExperienceSection(experience);
      case 'publications':
        return renderPublicationsSection(publications);
      default:
        return '';
    }
  });

  return [
    `<div class="ab-layout"${fingerprint ? ` data-ab-data="${fingerprint}"` : ''}>`,
    renderHero(profile, activeSections),
    renderedSections.join('\n'),
    '</div>'
  ].join('\n');
}

hexo.extend.filter.register('before_post_render', function beforePostRender(data) {
  if (!data.about_page) return data;

  data.content = `{% raw %}${renderPage(data)}{% endraw %}`;
  return data;
});

hexo.extend.filter.register('before_generate', function invalidateAboutCache() {
  const page = this.model('Page').findOne({ source: 'about/index.md' });
  if (!page || page.content == null) return;

  const fingerprint = aboutFingerprint(page.about_data || 'about');
  if (!fingerprint || page.content.includes(`data-ab-data="${fingerprint}"`)) return;

  this.log.debug('About data changed, re-rendering %s', page.source);
  const data = page.toObject();
  delete data.content;
  return page.replace(data);
}, 5);
