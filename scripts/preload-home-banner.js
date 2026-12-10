hexo.extend.filter.register('after_render:html', function(html, data) {
  if (data.path !== 'index.html') return html;

  // When timed home-banner slots are configured, scripts/home-banner.js handles
  // dynamic preloading for the visitor's active time slot instead of preloading
  // the static fallback wallpaper unconditionally.
  const dataFiles = this.locals && this.locals.get ? this.locals.get('data') : {};
  const bannerConfig = dataFiles && (dataFiles['home-banner'] || dataFiles.home_banner);
  const rawSlots = Array.isArray(bannerConfig)
    ? bannerConfig
    : (bannerConfig && Array.isArray(bannerConfig.slots) ? bannerConfig.slots : []);
  if (rawSlots.length > 0) return html;

  const banner = this.theme.config.index.banner_img;
  if (!banner || typeof banner !== 'string') return html;
  const url = /^(?:[a-z]+:)?\/\//i.test(banner)
    ? banner
    : this.config.root + banner.replace(/^\/+/, '');
  const escapedUrl = url.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  const preload = `<link rel="preload" as="image" fetchpriority="high" href="${escapedUrl}">`;
  return html.replace(/<head(\s[^>]*)?>/i, (head) => `${head}\n  ${preload}`);
});
