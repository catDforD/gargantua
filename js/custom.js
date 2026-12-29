document.addEventListener('DOMContentLoaded', function() {
  var qqIconLink = document.querySelector('.about-icons a[aria-label^="QQ:"]');
  if (qqIconLink) {
    qqIconLink.removeAttribute('href');
    qqIconLink.removeAttribute('target');
    qqIconLink.classList.add('icon-static');
  }

  var momentsFeed = document.querySelector('#moments-feed');
  if (!momentsFeed) return;

  var escapeHtml = function(value) {
    var element = document.createElement('span');
    element.textContent = value == null ? '' : String(value);
    return element.innerHTML;
  };

  var formatMomentDate = function(value) {
    var date = new Date(String(value).replace(' ', 'T'));
    if (Number.isNaN(date.getTime())) return escapeHtml(value);

    return new Intl.DateTimeFormat('zh-CN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  var renderMoment = function(moment) {
    var card = document.createElement('article');
    card.className = 'moment-card';

    var header = document.createElement('header');
    header.className = 'moment-card__header';
    header.innerHTML = [
      '<img class="moment-card__avatar" src="/img/head/4862.webp" alt="Gargantua 的头像">',
      '<div class="moment-card__identity">',
      '<strong>Gargantua</strong>',
      '<div class="moment-card__meta">',
      '<time datetime="', escapeHtml(moment.date), '">', formatMomentDate(moment.date), '</time>',
      moment.location ? '<span>· ' + escapeHtml(moment.location) + '</span>' : '',
      moment.mood ? '<span class="moment-card__mood">' + escapeHtml(moment.mood) + '</span>' : '',
      '</div>',
      '</div>'
    ].join('');

    var body = document.createElement('div');
    body.className = 'moment-card__body';
    body.innerHTML = moment.html || '';

    card.appendChild(header);
    card.appendChild(body);

    if (Array.isArray(moment.images) && moment.images.length) {
      var images = document.createElement('div');
      images.className = 'moment-card__images';
      images.dataset.count = String(moment.images.length);
      moment.images.forEach(function(image) {
        var figure = document.createElement('figure');
        figure.innerHTML = '<img loading="lazy" src="' + escapeHtml(image.thumbnail || image.src) + '" alt="' + escapeHtml(image.alt) + '">';
        var imageElement = figure.querySelector('img');
        if (image.position && /^[\w.%\s-]+$/.test(image.position)) {
          imageElement.style.objectPosition = image.position;
        }
        if (image.height && /^\d+(\.\d+)?(px|rem)?$/.test(image.height)) {
          figure.style.setProperty('--moment-image-height', /^[\d.]+$/.test(image.height) ? image.height + 'px' : image.height);
        }
        imageElement.dataset.fullSrc = image.src;
        imageElement.tabIndex = 0;
        imageElement.setAttribute('role', 'button');
        imageElement.setAttribute('aria-label', '点击放大图片');
        images.appendChild(figure);
      });
      card.appendChild(images);
    }

    return card;
  };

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

  var showLightboxImage = function(index) {
    currentIndex = (index + lightboxImages.length) % lightboxImages.length;
    var image = lightboxImages[currentIndex];
    lightboxImage.src = image.dataset.fullSrc || image.currentSrc || image.src;
    lightboxImage.alt = image.alt || '动态图片';
  };

  var closeLightbox = function() {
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
    showLightboxImage(lightboxImages.indexOf(image));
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

  fetch('/moments/data.json')
    .then(function(response) {
      if (!response.ok) throw new Error('Unable to load moments');
      return response.json();
    })
    .then(function(moments) {
      momentsFeed.replaceChildren();
      if (!moments.length) {
        momentsFeed.innerHTML = '<p class="moments-status">还没有动态，写下第一条吧。</p>';
        return;
      }
      moments.forEach(function(moment) {
        momentsFeed.appendChild(renderMoment(moment));
      });
    })
    .catch(function() {
      momentsFeed.innerHTML = '<p class="moments-status">动态暂时无法加载，请稍后再试。</p>';
    });
});
