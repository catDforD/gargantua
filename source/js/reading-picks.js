(function() {
  function initReadingPicks() {
    var dock = document.querySelector('[data-picks-dock]');
    if (!dock) return;

    var trigger = dock.querySelector('[data-picks-trigger]');
    var panel = dock.querySelector('[data-picks-panel]');
    var closeBtn = dock.querySelector('[data-picks-close]');
    var backdrop = document.querySelector('[data-picks-backdrop]');
    var filterButtons = Array.prototype.slice.call(dock.querySelectorAll('[data-picks-filter]'));
    var items = Array.prototype.slice.call(dock.querySelectorAll('[data-pick-type]'));
    var totalEl = dock.querySelector('[data-picks-total]');
    var emptyEl = dock.querySelector('[data-picks-empty]');

    if (!trigger || !panel) return;

    var isOpen = false;
    var closeTimer = null;
    var rafPending = false;
    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function openPanel() {
      if (isOpen) return;
      isOpen = true;
      if (closeTimer) {
        clearTimeout(closeTimer);
        closeTimer = null;
      }

      panel.hidden = false;
      panel.setAttribute('aria-hidden', 'false');
      trigger.setAttribute('aria-expanded', 'true');
      if (backdrop) {
        backdrop.classList.add('is-open');
        backdrop.setAttribute('aria-hidden', 'false');
      }

      window.requestAnimationFrame(function() {
        panel.classList.add('is-open');
      });
    }

    function closePanel(restoreFocus) {
      if (!isOpen) return;
      isOpen = false;

      panel.classList.remove('is-open');
      panel.setAttribute('aria-hidden', 'true');
      trigger.setAttribute('aria-expanded', 'false');
      if (backdrop) {
        backdrop.classList.remove('is-open');
        backdrop.setAttribute('aria-hidden', 'true');
      }

      var finishHide = function() {
        if (!isOpen) {
          panel.hidden = true;
        }
      };

      if (reduceMotion) {
        finishHide();
      } else {
        closeTimer = window.setTimeout(finishHide, 240);
      }

      if (restoreFocus) {
        trigger.focus();
      }
    }

    function applyFilter(filterType) {
      var visibleCount = 0;

      filterButtons.forEach(function(btn) {
        var active = btn.getAttribute('data-picks-filter') === filterType;
        btn.classList.toggle('is-active', active);
        btn.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      items.forEach(function(item) {
        var matched = filterType === 'all' || item.getAttribute('data-pick-type') === filterType;
        item.hidden = !matched;
        if (matched) visibleCount += 1;
      });

      if (totalEl) {
        totalEl.textContent = visibleCount + ' 篇';
      }
      if (emptyEl) {
        emptyEl.hidden = visibleCount > 0;
      }
    }

    function syncPositionAndTheme() {
      rafPending = false;

      var board = document.getElementById('board');
      if (board) {
        var boardTop = board.getBoundingClientRect().top;
        var overBanner = boardTop > window.innerHeight - 64;
        dock.classList.toggle('is-over-banner', overBanner);
      }

      var scrollTopBtn = document.getElementById('scroll-top-button');
      var shouldLift = false;
      if (scrollTopBtn && window.innerWidth > 640) {
        var bottomVal = parseFloat(scrollTopBtn.style.bottom);
        var btnRect = scrollTopBtn.getBoundingClientRect();
        var btnVisible = (Number.isFinite(bottomVal) && bottomVal > 0) ||
          (btnRect.height > 0 && btnRect.top < window.innerHeight - 4);
        if (btnVisible) {
          var triggerRect = trigger.getBoundingClientRect();
          var overlapsX = btnRect.left < triggerRect.right + 12 && btnRect.right > triggerRect.left - 12;
          shouldLift = overlapsX;
        }
      }
      dock.classList.toggle('is-above-scroll-top', shouldLift);
    }

    function scheduleSync() {
      if (rafPending) return;
      rafPending = true;
      window.requestAnimationFrame(syncPositionAndTheme);
    }

    trigger.addEventListener('click', function() {
      if (isOpen) {
        closePanel(false);
      } else {
        openPanel();
      }
    });

    if (closeBtn) {
      closeBtn.addEventListener('click', function() {
        closePanel(true);
      });
    }

    if (backdrop) {
      backdrop.addEventListener('click', function() {
        closePanel(false);
      });
    }

    filterButtons.forEach(function(btn) {
      btn.addEventListener('click', function() {
        applyFilter(btn.getAttribute('data-picks-filter') || 'all');
      });
    });

    document.addEventListener('click', function(event) {
      if (!isOpen) return;
      if (dock.contains(event.target)) return;
      closePanel(false);
    });

    document.addEventListener('keydown', function(event) {
      if (event.key === 'Escape' && isOpen) {
        closePanel(true);
      }
    });

    window.addEventListener('scroll', scheduleSync, { passive: true });
    window.addEventListener('resize', scheduleSync, { passive: true });
    syncPositionAndTheme();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initReadingPicks);
  } else {
    initReadingPicks();
  }
})();
