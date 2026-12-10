// Injects homepage-only time-based banner wallpaper rotation and navbar
// sun/moon clock pill from `source/_data/home-banner.yml`.

const ALLOWED_ICONS = new Set(['sunrise', 'sun', 'afternoon', 'sunset', 'moon']);

const CLOCK_ICONS = {
  sunrise:
    '<svg class="home-clock__svg home-clock__svg--sunrise" data-clock-icon="sunrise" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<defs>' +
    '<linearGradient id="hc-grad-sunrise" x1="12" y1="10.5" x2="12" y2="18.2" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0%" stop-color="#ffe7a6"/>' +
    '<stop offset="100%" stop-color="#ff9957"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<path d="M12 4.6v2.2M6.7 7.3l1.55 1.55M17.3 7.3l-1.55 1.55M4.2 13.1l2.05.55M19.8 13.1l-2.05.55" stroke="#ffd98a" stroke-width="1.65" stroke-linecap="round"/>' +
    '<path d="M7.1 17.8a4.9 4.9 0 0 1 9.8 0Z" fill="url(#hc-grad-sunrise)"/>' +
    '<path d="M3.6 17.8h16.8" stroke="#ffe7be" stroke-opacity="0.82" stroke-width="1.6" stroke-linecap="round"/>' +
    '</svg>',
  sun:
    '<svg class="home-clock__svg home-clock__svg--sun" data-clock-icon="sun" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<defs>' +
    '<radialGradient id="hc-grad-sun" cx="42%" cy="38%" r="65%">' +
    '<stop offset="0%" stop-color="#fff6c7"/>' +
    '<stop offset="65%" stop-color="#ffda68"/>' +
    '<stop offset="100%" stop-color="#f7b438"/>' +
    '</radialGradient>' +
    '</defs>' +
    '<circle cx="12" cy="12" r="4.5" fill="url(#hc-grad-sun)"/>' +
    '<path d="M12 3.2v2.1M12 18.7v2.1M3.2 12h2.1M18.7 12h2.1M5.78 5.78l1.48 1.48M16.74 16.74l1.48 1.48M18.22 5.78l-1.48 1.48M7.26 16.74l-1.48 1.48" stroke="#ffe588" stroke-width="1.7" stroke-linecap="round"/>' +
    '</svg>',
  afternoon:
    '<svg class="home-clock__svg home-clock__svg--afternoon" data-clock-icon="afternoon" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<defs>' +
    '<radialGradient id="hc-grad-afternoon" cx="40%" cy="35%" r="68%">' +
    '<stop offset="0%" stop-color="#fff0b3"/>' +
    '<stop offset="100%" stop-color="#ffb648"/>' +
    '</radialGradient>' +
    '<linearGradient id="hc-grad-cloud" x1="10" y1="11" x2="11" y2="19" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0%" stop-color="#fffdf8" stop-opacity="0.96"/>' +
    '<stop offset="100%" stop-color="#e5eef6" stop-opacity="0.86"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<path d="M14.7 3.6v1.7M19.1 5.4l-1.2 1.2M20.8 9.8h-1.7M10.3 5.4l1.2 1.2" stroke="#ffd87d" stroke-width="1.5" stroke-linecap="round"/>' +
    '<circle cx="14.7" cy="9.8" r="3.6" fill="url(#hc-grad-afternoon)"/>' +
    '<path d="M7.2 18.5h8.3a2.95 2.95 0 0 0 .36-5.88 4.2 4.2 0 0 0-8.1-1.08A2.75 2.75 0 0 0 7.2 18.5Z" fill="url(#hc-grad-cloud)"/>' +
    '</svg>',
  sunset:
    '<svg class="home-clock__svg home-clock__svg--sunset" data-clock-icon="sunset" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<defs>' +
    '<linearGradient id="hc-grad-sunset" x1="12" y1="10.2" x2="12" y2="16.2" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0%" stop-color="#ffd084"/>' +
    '<stop offset="55%" stop-color="#ff8a5b"/>' +
    '<stop offset="100%" stop-color="#f25c54"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<path d="M12 5.4v2M6.8 8.2l1.45 1.45M17.2 8.2l-1.45 1.45" stroke="#ffad73" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="M7.3 15.8a4.7 4.7 0 0 1 9.4 0Z" fill="url(#hc-grad-sunset)"/>' +
    '<path d="M3.6 15.8h16.8" stroke="#ffd2a6" stroke-opacity="0.88" stroke-width="1.6" stroke-linecap="round"/>' +
    '<path d="M7.2 18.9h9.6" stroke="#ffad84" stroke-opacity="0.58" stroke-width="1.45" stroke-linecap="round"/>' +
    '</svg>',
  moon:
    '<svg class="home-clock__svg home-clock__svg--moon" data-clock-icon="moon" viewBox="0 0 24 24" fill="none" aria-hidden="true">' +
    '<defs>' +
    '<linearGradient id="hc-grad-moon" x1="6" y1="5" x2="18" y2="19" gradientUnits="userSpaceOnUse">' +
    '<stop offset="0%" stop-color="#fff8dc"/>' +
    '<stop offset="100%" stop-color="#c9e0ff"/>' +
    '</linearGradient>' +
    '</defs>' +
    '<path d="M17.7 14.55A6.55 6.55 0 0 1 9.45 6.3a6.75 6.75 0 1 0 8.25 8.25Z" fill="url(#hc-grad-moon)"/>' +
    '<path d="M17.1 4.6l.48 1.28 1.28.48-1.28.48-.48 1.28-.48-1.28-1.28-.48 1.28-.48.48-1.28Z" fill="#fff4c4"/>' +
    '<circle cx="19.8" cy="9.9" r="0.95" fill="#d9ebff" fill-opacity="0.9"/>' +
    '</svg>',
};

function isHomepage(data) {
  const pagePath = String(data && data.path ? data.path : '');
  return pagePath === 'index.html' || /^page\/\d+\/index\.html$/.test(pagePath);
}

function parseMinutes(raw) {
  const match = String(raw || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (hours === 24 && minutes === 0) return 1440;
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59) return null;
  return hours * 60 + minutes;
}

function clampAlpha(value, fallback) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.max(0, Math.min(1, num));
}

function resolveAssetUrl(raw, root) {
  const value = String(raw || '').trim();
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith('/')) {
    return root + value.replace(/^\/+/, '');
  }
  return '';
}

function sanitizePosition(raw) {
  const value = String(raw || '').trim();
  if (value && /^[a-z0-9.%\s-]+$/i.test(value)) {
    return value;
  }
  return 'center center';
}

function escapeJsonForScript(value) {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

function escapeCssUrl(url) {
  return String(url || '').replace(/["'()\\\r\n]/g, '\\$&');
}

function loadBannerSchedule(hexoInstance) {
  const dataFiles = hexoInstance.locals && hexoInstance.locals.get
    ? hexoInstance.locals.get('data')
    : {};
  const raw = dataFiles && (dataFiles['home-banner'] || dataFiles.home_banner);
  if (!raw) return null;

  const root = hexoInstance.config.root || '/';
  const defaultMask = clampAlpha(
    hexoInstance.theme && hexoInstance.theme.config && hexoInstance.theme.config.index
      ? hexoInstance.theme.config.index.banner_mask_alpha
      : 0.3,
    0.3
  );
  const rawList = Array.isArray(raw) ? raw : Array.isArray(raw.slots) ? raw.slots : [];

  const slots = rawList
    .map((entry, idx) => {
      if (!entry || typeof entry !== 'object') return null;
      const startMin = parseMinutes(entry.start);
      const endMin = parseMinutes(entry.end);
      const image = resolveAssetUrl(entry.image, root);
      if (startMin === null || endMin === null || !image) return null;

      const rawId = String(entry.id || `slot-${idx}`).trim().toLowerCase();
      const id = /^[a-z0-9_-]+$/.test(rawId) ? rawId : `slot-${idx}`;
      const rawIcon = String(entry.icon || 'sun').trim().toLowerCase();
      const icon = ALLOWED_ICONS.has(rawIcon) ? rawIcon : 'sun';

      return {
        id,
        startMin: startMin === 1440 ? 0 : startMin,
        endMin,
        image,
        icon,
        maskAlpha: clampAlpha(entry.mask_alpha, defaultMask),
        topScrim: clampAlpha(entry.top_scrim, 0.2),
        position: sanitizePosition(entry.position),
      };
    })
    .filter(Boolean);

  if (!slots.length) return null;
  return { slots };
}

function renderClockHtml() {
  const iconsMarkup = Object.values(CLOCK_ICONS).join('');
  return [
    '<div class="home-clock" data-home-clock hidden role="status" aria-label="当前时间">',
    `<span class="home-clock__icon" data-home-clock-icon aria-hidden="true">${iconsMarkup}</span>`,
    '<time class="home-clock__time" data-home-clock-time>',
    '<span data-home-clock-hour></span><span class="home-clock__colon" aria-hidden="true">:</span><span data-home-clock-minute></span>',
    '</time>',
    '</div>',
  ].join('');
}

function renderHeadBootstrapScript(schedule) {
  const configJson = escapeJsonForScript(schedule.slots);
  return (
    '<script id="home-banner-bootstrap">(function(){' +
    `var slots=${configJson};` +
    'function matchSlot(d){' +
    'var m=d.getHours()*60+d.getMinutes();' +
    'for(var i=0;i<slots.length;i++){' +
    'var s=slots[i];' +
    'if(s.startMin<s.endMin){if(m>=s.startMin&&m<s.endMin)return s;}' +
    'else if(s.startMin>s.endMin){if(m>=s.startMin||m<s.endMin)return s;}' +
    'else{return s;}' +
    '}' +
    'return slots[slots.length-1]||slots[0];' +
    '}' +
    'var now=new Date();' +
    'var active=matchSlot(now);' +
    'window.__HOME_BANNER__={slots:slots,matchSlot:matchSlot,initial:active,initialDate:now};' +
    'if(!active)return;' +
    'document.documentElement.setAttribute("data-home-banner-slot",active.id);' +
    'var link=document.createElement("link");' +
    'link.rel="preload";link.as="image";link.href=active.image;' +
    'link.setAttribute("fetchpriority","high");' +
    'document.head.appendChild(link);' +
    '})();</script>'
  );
}

function renderBannerHydrateScript() {
  return (
    '<script>(function(){' +
    'var api=window.__HOME_BANNER__;' +
    'if(!api||!api.initial)return;' +
    'var s=api.initial,now=api.initialDate||new Date();' +
    'var banner=document.getElementById("banner");' +
    'if(banner){' +
    'banner.style.backgroundImage=\'url("\'+s.image.replace(/"/g,\'\\\\"\')+\'")\';' +
    'banner.style.backgroundPosition=s.position||"center center";' +
    'var mask=banner.querySelector(".mask");' +
    'if(mask){' +
    'mask.style.backgroundColor="rgba(0, 0, 0, "+s.maskAlpha+")";' +
    'mask.style.setProperty("--banner-top-scrim",String(s.topScrim));' +
    '}' +
    '}' +
    'var clock=document.querySelector("[data-home-clock]");' +
    'if(clock){' +
    'var hh=String(now.getHours()).padStart(2,"0");' +
    'var mm=String(now.getMinutes()).padStart(2,"0");' +
    'var hEl=clock.querySelector("[data-home-clock-hour]");' +
    'var mEl=clock.querySelector("[data-home-clock-minute]");' +
    'var tEl=clock.querySelector("[data-home-clock-time]");' +
    'if(hEl)hEl.textContent=hh;' +
    'if(mEl)mEl.textContent=mm;' +
    'if(tEl)tEl.setAttribute("datetime",hh+":"+mm);' +
    'var icons=clock.querySelectorAll("[data-clock-icon]");' +
    'for(var i=0;i<icons.length;i++){' +
    'icons[i].classList.toggle("is-active",icons[i].getAttribute("data-clock-icon")===s.icon);' +
    '}' +
    'clock.setAttribute("data-slot",s.id);' +
    'clock.hidden=false;' +
    '}' +
    '})();</script>'
  );
}

hexo.extend.filter.register('after_render:html', function injectHomeBanner(html, data) {
  if (!isHomepage(data)) return html;

  const schedule = loadBannerSchedule(this);
  if (!schedule) return html;

  const root = this.config.root || '/';
  const fallbackRaw =
    (this.theme && this.theme.config && this.theme.config.index && this.theme.config.index.banner_img)
    || schedule.slots[schedule.slots.length - 1].image;
  const fallbackUrl = resolveAssetUrl(fallbackRaw, root) || schedule.slots[0].image;

  const headBootstrap = renderHeadBootstrapScript(schedule);
  const styleTag = `<link rel="stylesheet" href="${root}css/home-banner.css">`;
  const noscriptStyle = `<noscript><style>#banner{background-image:url("${escapeCssUrl(fallbackUrl)}")!important;}</style></noscript>`;
  const clockHtml = renderClockHtml();
  const hydrateScript = renderBannerHydrateScript();
  const runtimeScript = `<script src="${root}js/home-banner.js" defer></script>`;

  let output = html;

  // Insert early preload bootstrap right after <head> so the active slot image
  // starts fetching immediately before styles/body finish parsing.
  output = output.replace(/<head(\s[^>]*)?>/i, (head) => `${head}\n  ${headBootstrap}`);

  // Add stylesheet and no-JS fallback before </head>.
  output = output.replace('</head>', `${styleTag}\n  ${noscriptStyle}\n</head>`);

  // Strip the hardcoded static background URL on #banner so the browser preload
  // scanner does not wastefully download the fallback wallpaper before JS swaps it,
  // and insert the crossfade overlay layer inside #banner.
  output = output.replace(
    /<div\s+id="banner"([^>]*?)style="[^"]*"([^>]*)>/i,
    '<div id="banner"$1style="background: #141e28 no-repeat center center; background-size: cover;"$2>\n  <div class="home-banner-xfade" data-home-banner-xfade aria-hidden="true"></div>'
  );

  // Inject the celestial clock pill into #navbar > .container (right side on desktop,
  // before the hamburger button on mobile).
  output = output.replace(
    /(<nav\s+id="navbar"[\s\S]*?<\/div>)(\s*<\/div>\s*<\/nav>)/i,
    `$1\n    ${clockHtml}$2`
  );

  // Synchronously hydrate banner image & clock immediately after </header>,
  // before first paint and before Fluid's boot.js runs.
  output = output.replace('</header>', `${hydrateScript}\n  </header>`);

  // Load deferred runtime script for live clock ticks, crossfade transitions,
  // and smooth scroll fade-out.
  output = output.replace('</body>', `${runtimeScript}\n</body>`);

  return output;
});
