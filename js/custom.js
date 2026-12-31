(function() {
  function saveBandwidth() {
    var connection = navigator.connection;
    return connection && (connection.saveData || /2g|3g/.test(connection.effectiveType));
  }

  var stats = document.querySelector('script[data-statistics-src]');
  if (stats) {
    window.addEventListener('load', function() {
      var script = document.createElement('script');
      script.async = true;
      script.fetchPriority = 'low';
      script.src = stats.dataset.statisticsSrc;
      document.head.appendChild(script);
    }, { once: true });
  }

  // Hint only the next HTML document. Navigation stays native even if the hint is ignored.
  var supported = document.createElement('link').relList;
  if (!supported.supports || !supported.supports('prefetch')) return;
  var seen = new Set();
  var busy = false;
  var timer;
  var pending;

  function prefetch(link) {
    if (busy || seen.size >= 3 || document.hidden || !navigator.onLine || saveBandwidth()) return;
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    if (link.origin !== location.origin || link.hash || link.search || link.pathname === location.pathname) return;
    if (!link.pathname.endsWith('/') || /^\/(works|photos|img|audio|video)\/.+/.test(link.pathname)) return;
    if (seen.has(link.href)) return;

    seen.add(link.href);
    busy = true;
    var hint = document.createElement('link');
    hint.rel = 'prefetch';
    hint.as = 'document';
    hint.fetchPriority = 'low';
    hint.href = link.href;
    hint.onload = hint.onerror = function() { busy = false; };
    document.head.appendChild(hint);
  }

  function cancel() {
    window.clearTimeout(timer);
    pending = null;
  }

  function schedule(event) {
    if (event.pointerType === 'touch') return;
    var link = event.target.closest('a[href]');
    if (!link || link === pending) return;
    cancel();
    pending = link;
    timer = window.setTimeout(function() { prefetch(link); }, 120);
  }

  function leave(event) {
    if (pending && !pending.contains(event.relatedTarget)) cancel();
  }

  document.addEventListener('pointerover', schedule);
  document.addEventListener('pointerout', leave);
  document.addEventListener('focusin', schedule);
  document.addEventListener('focusout', leave);
  document.addEventListener('pointerdown', function(event) {
    if (event.pointerType === 'touch') prefetch(event.target.closest('a[href]'));
  }, { passive: true });
})();
