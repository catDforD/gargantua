const fs = require('node:fs');
const path = require('node:path');

// Runs after the viewport meta tag, before stylesheets delay the first paint.
function prepareBanner({ fallback, variants, height }) {
  const home = window.__HOME_BANNER__;
  const medium = matchMedia('(max-width: 1024px)');
  const square = matchMedia('(max-width: 575px) and (max-aspect-ratio: ' + height + '/100)');

  function select(slot) {
    const sizes = variants[slot.image];
    if (!sizes) return slot.image;
    if (square.matches && sizes.square && slot.position === 'center center') return sizes.square;
    return medium.matches && sizes.medium || slot.image;
  }

  const current = () => home ? home.matchSlot(new Date()) : fallback;
  if (home) home.imageFor = select;
  const link = document.createElement('link');
  link.id = 'banner-preload';
  link.rel = 'preload';
  link.as = 'image';
  link.href = select(home ? home.initial : fallback);
  link.setAttribute('fetchpriority', 'high');
  document.head.appendChild(link);

  function resize() {
    const banner = document.getElementById('banner');
    if (banner) banner.style.backgroundImage = 'url("' + select(current()) + '")';
  }
  medium.addEventListener('change', resize);
  square.addEventListener('change', resize);
}

hexo.extend.filter.register('after_render:html', function preloadBanner(html) {
  const timed = html.includes('id="home-banner-bootstrap"');
  const banner = html.match(/<div id="banner"[^>]*style="background: url\('([^'"]+)'\)[^"]*">/);
  if (!timed && !banner) return html;

  const height = html.match(/class="header-inner" style="height: (\d+)vh;/)?.[1] || '100';
  const fallback = { image: banner?.[1], position: 'center center' };
  const variants = {};
  const urls = timed ? html.match(/\/img\/bg\/[\w-]+\.webp/g) || [] : [fallback.image];
  for (const url of new Set(urls)) {
    if (!/^\/img\/bg\/[\w-]+\.webp$/.test(url)) continue;
    const sizes = {};
    for (const size of ['medium', 'square']) {
      const file = '/img/bg/' + size + '/' + path.basename(url);
      if (fs.existsSync(path.join(this.source_dir, file))) sizes[size] = file;
    }
    variants[url] = sizes;
  }

  const args = JSON.stringify({ fallback, variants, height }).replace(/</g, '\\u003c');
  const script = `<script>(${prepareBanner})(${args});</script>`;
  const output = html.replace(/<meta name="viewport"[^>]*>/, (tag) => tag + '\n' + script);
  if (timed || !banner || output === html) return output;

  // Keep Fluid's inline backgroundImage (also read by its progress bar).
  const tag = banner[0].replace(/url\('[^']+'\)/, '#141e28');
  const apply = `<script>document.currentScript.parentElement.style.backgroundImage='url("'+document.getElementById("banner-preload").href+'")';</script>`;
  const original = banner[1].replace(/["'()\\<>]/g, encodeURIComponent);
  return output.replace(banner[0], () => tag + apply)
    .replace('</head>', () => `<noscript><style>#banner{background-image:url("${original}")!important}</style></noscript></head>`);
}, 20);
