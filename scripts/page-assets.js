hexo.extend.filter.register('after_render:html', function(html, data) {
  if (!data.page) return html;

  const assets = [];
  if (data.page.about_page) assets.push('about');
  if (data.page.recommendations_page) assets.push('recommendations');
  if (data.page.leetcode_page) assets.push('leetcode');
  if (data.path === 'moments/index.html') assets.push('moments');
  if (data.path === 'works/index.html') assets.push('works');
  if (data.path === 'graph/index.html') {
    const css = '<link rel="stylesheet" href="/graph/assets/knowledge-graph.css">';
    return html.replace(css, '').replace('</head>', css + '\n</head>');
  }
  if (!assets.length) return html;

  const root = this.config.root;
  const styles = assets.map((name) => `<link rel="stylesheet" href="${root}css/${name}.css">`).join('\n');
  const scripts = assets.filter((name) => name !== 'works')
    .map((name) => `<script defer src="${root}js/${name}.js"></script>`).join('\n');
  return html.replace('</head>', `${styles}\n</head>`).replace('</body>', `${scripts}\n</body>`);
});

// Fluid emits a small placeholder GIF before swapping in the article image.
// Reserve the final ratio even while the GIF is the current source.
hexo.extend.filter.register('after_render:html', function optimizeAssets(html) {
  if (!html.includes('id="fluid-configs"')) return html;

  const sizes = this.locals.get('data')['image-sizes'] || {};
  html = html.replace(/<img src="\/(?:\.\.\/)?img\/doc\/([^"]+)"[^>]*>/g, (tag, name) => {
    const size = sizes['/img/doc/' + name];
    if (!size || /\s(?:width|height|style)=/.test(tag)) return tag;
    const [width, height] = size;
    return tag.replace('<img ', `<img width="${width}" height="${height}" style="height:auto;aspect-ratio:${width}/${height}" decoding="async" `);
  });

  if (!/<pre[\s>]/i.test(html)) {
    html = html.replace(/<link id="highlight-css(?:-dark)?"[^>]*>/g, '')
      .replace(/<script src=[^>]*\/clipboard\.min\.js"?><\/script>/g, '')
      .replace('<script>Fluid.plugins.codeWidget();</script>', '');
  }
  if (!/<img\b[^>]*\slazyload\b/.test(html)) {
    html = html.replace(/<script\s+src="[^"]*\/img-lazyload\.js"\s*><\/script>/g, '');
  }
  if (!/<img\b/i.test(html)) {
    html = html.replace(/<link\s+rel="stylesheet" href="[^"]*\/jquery\.fancybox\.min\.css"\s*\/>/g, '')
      .replace(/<script>\s*Fluid\.utils\.createScript\('[^']*\/jquery\.fancybox\.min\.js',[^<]*<\/script>/g, '');
  }

  // Keep the theme's statistics URL but start it separately from DOMContentLoaded.
  return html.replace(/<script defer src="([^"]+\/busuanzi\.pure\.mini\.js)"\s*><\/script>/,
    '<script type="text/plain" data-statistics-src="$1"></script>')
    .replace('<script src="/js/custom.js">', '<script defer src="/js/custom.js">');
}, 30);
