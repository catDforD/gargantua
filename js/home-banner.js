(function() {
  function initHomeBanner() {
    var api = window.__HOME_BANNER__;
    if (!api || !Array.isArray(api.slots) || !api.slots.length) return;

    var banner = document.getElementById('banner');
    var xfade = document.querySelector('[data-home-banner-xfade]');
    var mask = banner ? banner.querySelector('.mask') : null;
    var clock = document.querySelector('[data-home-clock]');
    var hourEl = clock ? clock.querySelector('[data-home-clock-hour]') : null;
    var minuteEl = clock ? clock.querySelector('[data-home-clock-minute]') : null;
    var timeEl = clock ? clock.querySelector('[data-home-clock-time]') : null;
    var icons = clock ? Array.prototype.slice.call(clock.querySelectorAll('[data-clock-icon]')) : [];

    var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var activeSlotId = api.initial ? api.initial.id : null;
    var transitionToken = 0;
    var tickTimer = null;

    function pad2(n) {
      return n < 10 ? '0' + n : String(n);
    }

    function formatCssUrl(url) {
      return 'url("' + String(url || '').replace(/"/g, '\\"') + '")';
    }

    function updateClockTime(date) {
      if (!clock) return;
      var hh = pad2(date.getHours());
      var mm = pad2(date.getMinutes());
      if (hourEl) hourEl.textContent = hh;
      if (minuteEl) minuteEl.textContent = mm;
      if (timeEl) timeEl.setAttribute('datetime', hh + ':' + mm);
    }

    function updateClockSlot(slot) {
      if (!clock || !slot) return;
      clock.setAttribute('data-slot', slot.id);
      icons.forEach(function(svg) {
        svg.classList.toggle('is-active', svg.getAttribute('data-clock-icon') === slot.icon);
      });
      clock.hidden = false;
    }

    function imageFor(slot) {
      return api.imageFor ? api.imageFor(slot) : slot.image;
    }

    function applyMask(slot) {
      if (!mask || !slot) return;
      mask.style.backgroundColor = 'rgba(0, 0, 0, ' + slot.maskAlpha + ')';
      mask.style.setProperty('--banner-top-scrim', String(slot.topScrim));
    }

    function applySlotImmediate(slot) {
      if (!slot) return;
      activeSlotId = slot.id;
      document.documentElement.setAttribute('data-home-banner-slot', slot.id);

      if (banner) {
        banner.style.backgroundImage = formatCssUrl(imageFor(slot));
        banner.style.backgroundPosition = slot.position || 'center center';
      }
      applyMask(slot);
      updateClockSlot(slot);
    }

    function transitionToSlot(slot) {
      if (!slot || slot.id === activeSlotId) return;
      activeSlotId = slot.id;
      document.documentElement.setAttribute('data-home-banner-slot', slot.id);

      if (!banner || !xfade || reduceMotion) {
        applySlotImmediate(slot);
        return;
      }

      transitionToken += 1;
      var token = transitionToken;
      var preloader = new Image();

      preloader.onload = function() {
        if (token !== transitionToken) return;

        var settled = false;
        var finish = function() {
          if (settled || token !== transitionToken) return;
          settled = true;
          banner.style.backgroundImage = formatCssUrl(imageFor(slot));
          banner.style.backgroundPosition = slot.position || 'center center';
          xfade.style.transition = 'none';
          xfade.style.opacity = '0';
          xfade.style.backgroundImage = '';
          void xfade.offsetWidth;
          xfade.style.transition = '';
        };

        xfade.style.transition = 'none';
        xfade.style.opacity = '0';
        xfade.style.backgroundImage = formatCssUrl(imageFor(slot));
        xfade.style.backgroundPosition = slot.position || 'center center';
        void xfade.offsetWidth;
        xfade.style.transition = '';

        xfade.addEventListener('transitionend', finish, { once: true });
        window.setTimeout(finish, 1400);

        applyMask(slot);
        updateClockSlot(slot);
        xfade.style.opacity = '1';
      };

      preloader.onerror = function() {
        if (token !== transitionToken) return;
        applySlotImmediate(slot);
      };

      preloader.src = imageFor(slot);
    }

    function syncNow(immediate) {
      var now = new Date();
      updateClockTime(now);
      var matched = api.matchSlot(now);
      if (!matched) return;
      if (matched.id !== activeSlotId) {
        if (immediate) {
          applySlotImmediate(matched);
        } else {
          transitionToSlot(matched);
        }
      } else {
        updateClockSlot(matched);
      }
    }

    function scheduleNextTick() {
      if (tickTimer) {
        window.clearTimeout(tickTimer);
        tickTimer = null;
      }
      var now = new Date();
      var msToNextMinute = (60 - now.getSeconds()) * 1000 - now.getMilliseconds() + 60;
      var delay = Math.max(250, msToNextMinute);
      tickTimer = window.setTimeout(function() {
        syncNow(false);
        scheduleNextTick();
      }, delay);
    }

    document.addEventListener('visibilitychange', function() {
      if (document.visibilityState === 'visible') {
        syncNow(false);
        scheduleNextTick();
      }
    });

    window.addEventListener('focus', function() {
      syncNow(false);
      scheduleNextTick();
    });

    syncNow(true);
    scheduleNextTick();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initHomeBanner);
  } else {
    initHomeBanner();
  }
})();
