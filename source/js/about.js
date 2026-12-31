document.addEventListener('DOMContentLoaded', function() {
  var qqIconLink = document.querySelector('.about-icons a[aria-label^="QQ:"]');
  if (qqIconLink) {
    qqIconLink.removeAttribute('href');
    qqIconLink.removeAttribute('target');
    qqIconLink.classList.add('icon-static');
  }

  var layout = document.querySelector('.ab-layout');
  if (!layout) return;

  // 1. Project category filter
  var filterButtons = Array.prototype.slice.call(layout.querySelectorAll('[data-ab-filter]'));
  var projectItems = Array.prototype.slice.call(layout.querySelectorAll('[data-ab-project]'));
  var projectGroups = Array.prototype.slice.call(layout.querySelectorAll('[data-ab-project-group]'));
  var projectEmpty = layout.querySelector('[data-ab-project-empty]');

  if (filterButtons.length && projectItems.length) {
    var applyFilter = function(category) {
      var visibleTotal = 0;

      projectItems.forEach(function(item) {
        var matched = !category || item.dataset.abCategory === category;
        item.hidden = !matched;
        if (matched) visibleTotal += 1;
      });

      projectGroups.forEach(function(group) {
        var hasVisible = Boolean(group.querySelector('[data-ab-project]:not([hidden])'));
        group.hidden = !hasVisible;
      });

      if (projectEmpty) {
        projectEmpty.hidden = visibleTotal !== 0;
      }
    };

    filterButtons.forEach(function(button) {
      button.addEventListener('click', function() {
        var selected = button.dataset.abFilter || '';
        filterButtons.forEach(function(btn) {
          var isActive = btn === button;
          btn.classList.toggle('is-active', isActive);
          btn.setAttribute('aria-pressed', String(isActive));
        });
        applyFilter(selected);
      });
    });
  }

  // 2. Smooth anchor navigation
  var jumpLinks = Array.prototype.slice.call(layout.querySelectorAll('[data-ab-jump]'));
  jumpLinks.forEach(function(link) {
    link.addEventListener('click', function(event) {
      var targetId = link.dataset.abJump;
      var target = targetId ? document.getElementById(targetId) : null;
      if (!target) return;

      event.preventDefault();
      var reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      target.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' });
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', '#' + targetId);
      }
    });
  });

  // 3. Awards expand / collapse
  var awardsToggle = layout.querySelector('[data-ab-awards-toggle]');
  if (awardsToggle) {
    var extraAwards = Array.prototype.slice.call(layout.querySelectorAll('[data-ab-award-extra]'));
    var moreCount = awardsToggle.dataset.moreCount || String(extraAwards.length);

    awardsToggle.addEventListener('click', function() {
      var expanded = awardsToggle.getAttribute('aria-expanded') === 'true';
      var next = !expanded;
      extraAwards.forEach(function(row) {
        row.hidden = !next;
      });
      awardsToggle.setAttribute('aria-expanded', String(next));
      awardsToggle.textContent = next ? '收起' : '展开其余 ' + moreCount + ' 项';
    });
  }

  // 4. Publications BibTeX toggle & copy (ready when enabled)
  var bibToggles = Array.prototype.slice.call(layout.querySelectorAll('[data-ab-bib-toggle]'));
  bibToggles.forEach(function(button) {
    button.addEventListener('click', function() {
      var drawer = document.getElementById(button.dataset.abBibToggle);
      if (!drawer) return;

      var next = drawer.hidden;
      drawer.hidden = !next;
      button.setAttribute('aria-expanded', String(next));
    });
  });

  var copyButtons = Array.prototype.slice.call(layout.querySelectorAll('[data-ab-bib-copy]'));
  copyButtons.forEach(function(button) {
    button.addEventListener('click', function() {
      var drawer = button.closest('.ab-bib');
      var code = drawer ? drawer.querySelector('code') : null;
      var text = code ? code.textContent : '';
      if (!text) return;

      var markCopied = function() {
        button.textContent = '已复制';
        button.classList.add('is-copied');
        window.setTimeout(function() {
          button.textContent = '复制';
          button.classList.remove('is-copied');
        }, 1600);
      };

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(markCopied).catch(function() {});
      } else {
        var area = document.createElement('textarea');
        area.value = text;
        area.setAttribute('readonly', '');
        area.style.position = 'fixed';
        area.style.opacity = '0';
        document.body.appendChild(area);
        area.select();
        try {
          document.execCommand('copy');
          markCopied();
        } catch (err) {
          // ignore fallback copy errors
        }
        document.body.removeChild(area);
      }
    });
  });
});
