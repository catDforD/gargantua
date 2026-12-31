(function() {
  var momentsFeed = document.querySelector('#moments-feed');
  if (!momentsFeed) return;

  function loadPreview(image) {
    if (!image.dataset.preview) return;
    var source = image.parentElement.querySelector('source');
    if (source) source.srcset = source.dataset.previewset;
    image.src = image.dataset.preview;
    image.removeAttribute('data-preview');
  }

  var pending = momentsFeed.querySelectorAll('img[data-preview]');
  if ('IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function(entries) {
      entries.forEach(function(entry) {
        if (!entry.isIntersecting) return;
        observer.unobserve(entry.target);
        loadPreview(entry.target);
      });
    }, { rootMargin: '320px 0px' });
    pending.forEach(function(image) { observer.observe(image); });
  } else {
    pending.forEach(loadPreview);
  }

  var lightbox = document.createElement('div');
  lightbox.className = 'moment-lightbox';
  lightbox.setAttribute('role', 'dialog');
  lightbox.setAttribute('aria-modal', 'true');
  lightbox.setAttribute('aria-label', '图片预览');
  lightbox.setAttribute('aria-hidden', 'true');
  lightbox.innerHTML = [
    '<button class="moment-lightbox__close" type="button" aria-label="关闭图片预览"></button>',
    '<button class="moment-lightbox__nav moment-lightbox__nav--prev" type="button" aria-label="上一张"></button>',
    '<img class="moment-lightbox__image" alt="">',
    '<button class="moment-lightbox__nav moment-lightbox__nav--next" type="button" aria-label="下一张"></button>'
  ].join('');
  document.body.appendChild(lightbox);

  var lightboxImage = lightbox.querySelector('.moment-lightbox__image');
  var prevButton = lightbox.querySelector('.moment-lightbox__nav--prev');
  var nextButton = lightbox.querySelector('.moment-lightbox__nav--next');
  var lightboxImages = [];
  var currentIndex = 0;
  var returnFocus = null;

  var loadingImage;
  var neighbor = new Image();

  function preloadNeighbor(direction) {
    var connection = navigator.connection;
    if (lightboxImages.length < 2 || document.hidden) return;
    if (connection && (connection.saveData || /2g|3g/.test(connection.effectiveType))) return;
    var next = (currentIndex + direction + lightboxImages.length) % lightboxImages.length;
    neighbor.fetchPriority = 'low';
    neighbor.src = lightboxImages[next].dataset.fullSrc;
  }

  var showLightboxImage = function(index) {
    var direction = index < currentIndex ? -1 : 1;
    currentIndex = (index + lightboxImages.length) % lightboxImages.length;
    var image = lightboxImages[currentIndex];
    loadPreview(image);
    lightboxImage.src = image.currentSrc || image.src;
    lightboxImage.alt = image.alt || '动态图片';

    if (loadingImage) loadingImage.removeAttribute('src');
    var full = new Image();
    loadingImage = full;
    full.className = lightboxImage.className;
    full.alt = lightboxImage.alt;
    full.decoding = 'async';
    function displayFull() {
      if (loadingImage !== full) return;
      lightboxImage.replaceWith(full);
      lightboxImage = full;
      loadingImage = null;
      preloadNeighbor(direction);
    }
    if (!full.decode) full.onload = displayFull;
    full.src = image.dataset.fullSrc;
    if (full.decode) full.decode().then(displayFull).catch(function() {
      // Keep the preview when the full image fails or the user skips it.
      if (loadingImage === full) loadingImage = null;
    });
  };

  var closeLightbox = function() {
    if (loadingImage) loadingImage.removeAttribute('src');
    loadingImage = null;
    neighbor.removeAttribute('src');
    lightbox.classList.remove('is-open');
    if (returnFocus) returnFocus.focus({ preventScroll: true });
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('moment-lightbox-open');
    lightboxImage.removeAttribute('src');
  };

  var openLightbox = function(image) {
    lightboxImages = Array.from(image.closest('.moment-card__images').querySelectorAll('img'));
    returnFocus = image;
    prevButton.hidden = lightboxImages.length < 2;
    nextButton.hidden = lightboxImages.length < 2;
    currentIndex = lightboxImages.indexOf(image);
    showLightboxImage(currentIndex);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('moment-lightbox-open');
    lightbox.querySelector('.moment-lightbox__close').focus();
  };

  momentsFeed.addEventListener('click', function(event) {
    var image = event.target.closest('.moment-card__images img');
    if (image) openLightbox(image);
  });

  momentsFeed.addEventListener('keydown', function(event) {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    var image = event.target.closest('.moment-card__images img');
    if (!image) return;
    event.preventDefault();
    openLightbox(image);
  });

  lightbox.addEventListener('click', function(event) {
    if (event.target === lightbox || event.target.closest('.moment-lightbox__close')) {
      closeLightbox();
    } else if (event.target === prevButton) {
      showLightboxImage(currentIndex - 1);
    } else if (event.target === nextButton) {
      showLightboxImage(currentIndex + 1);
    }
  });

  document.addEventListener('keydown', function(event) {
    if (!lightbox.classList.contains('is-open')) return;
    if (event.key === 'Escape') {
      closeLightbox();
      return;
    }
    if (lightboxImages.length < 2 || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    showLightboxImage(currentIndex + (event.key === 'ArrowLeft' ? -1 : 1));
  });
})();
