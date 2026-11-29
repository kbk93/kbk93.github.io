// Mobile menu
(function () {
  var btn = document.querySelector('.menu-toggle');
  var nav = document.querySelector('.nav');
  if (btn && nav) {
    btn.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }
})();

// Lightbox for galleries: tap to open, swipe or arrows to browse
(function () {
  var links = Array.prototype.slice.call(document.querySelectorAll('.grid a, .lightbox'));
  if (!links.length) return;

  var lb = document.createElement('div');
  lb.className = 'lb';
  lb.setAttribute('role', 'dialog');
  lb.setAttribute('aria-modal', 'true');
  lb.innerHTML =
    '<span class="count"></span>' +
    '<figure><img alt=""><figcaption></figcaption></figure>' +
    '<button class="close" aria-label="Close">&times;</button>' +
    '<button class="prev" aria-label="Previous">&#8249;</button>' +
    '<button class="next" aria-label="Next">&#8250;</button>';
  document.body.appendChild(lb);

  var img = lb.querySelector('img');
  var cap = lb.querySelector('figcaption');
  var count = lb.querySelector('.count');
  var current = 0;

  function show(i) {
    current = (i + links.length) % links.length;
    var a = links[current];
    var thumb = a.querySelector('img');
    img.src = a.getAttribute('href');
    img.alt = thumb ? thumb.alt : '';
    cap.textContent = a.getAttribute('data-caption') || '';
    count.textContent = (current + 1) + ' / ' + links.length;
    // preload neighbours
    [current + 1, current - 1].forEach(function (n) {
      var l = links[(n + links.length) % links.length];
      (new Image()).src = l.getAttribute('href');
    });
  }
  function open(i) { show(i); lb.classList.add('open'); document.body.style.overflow = 'hidden'; }
  function close() { lb.classList.remove('open'); document.body.style.overflow = ''; img.src = ''; }

  links.forEach(function (a, i) {
    a.addEventListener('click', function (e) { e.preventDefault(); open(i); });
  });
  lb.querySelector('.close').addEventListener('click', close);
  lb.querySelector('.prev').addEventListener('click', function (e) { e.stopPropagation(); show(current - 1); });
  lb.querySelector('.next').addEventListener('click', function (e) { e.stopPropagation(); show(current + 1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) close(); });
  document.addEventListener('keydown', function (e) {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') show(current - 1);
    if (e.key === 'ArrowRight') show(current + 1);
  });

  var startX = null, startY = null;
  lb.addEventListener('touchstart', function (e) {
    startX = e.touches[0].clientX; startY = e.touches[0].clientY;
  }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    var dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
    else if (dy > 90) close();
    startX = null;
  });
})();

// Contact buttons: the address is rebuilt only when someone taps,
// so spam bots reading the page never see it.
(function () {
  function dec(t) { return atob(t).split('').reverse().join(''); }
  document.querySelectorAll('a.mail').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var addr = dec(a.getAttribute('data-u')) + '@' + dec(a.getAttribute('data-d'));
      var shown = a.parentNode.nextElementSibling;
      if (shown && shown.classList.contains('mail-shown')) {
        shown.textContent = addr;
        shown.hidden = false;
      }
      window.location.href = 'mailto:' + addr + '?subject=' + encodeURIComponent(a.getAttribute('data-s') || '');
    });
  });
})();

// Language switch (EN / FR / AR): automatic translation by GTranslate's free widget.
// Nothing is stored in the repo: each page is translated in the visitor's browser.
(function () {
  var header = document.querySelector('.header-inner');
  if (!header) return;
  var box = document.createElement('div');
  box.className = 'lang-switch gtranslate_wrapper notranslate';
  box.setAttribute('aria-label', 'Language');
  var toggle = header.querySelector('.menu-toggle');
  header.insertBefore(box, toggle || null);
  var brand = header.querySelector('.brand');
  if (brand) brand.classList.add('notranslate');

  // Original language of this page: Arabic when most of the main text is Arabic
  // (articles of و الحمد لله, or any future Arabic post), English otherwise.
  var main = document.querySelector('main');
  // The Al Mayadeen headlines on the home page are left out: they are Arabic news, not the page's own text.
  var copy = main ? main.cloneNode(true) : null;
  if (copy) copy.querySelectorAll('.news-feed').forEach(function (n) { n.remove(); });
  var txt = copy ? copy.textContent : '';
  var ar = (txt.match(/[\u0600-\u06FF]/g) || []).length;
  var lat = (txt.match(/[A-Za-z\u00C0-\u017F]/g) || []).length;
  var pageLang = ar > lat ? 'ar' : 'en';
  if (pageLang === 'ar') document.documentElement.lang = 'ar';

  // The chosen language is kept in the "googtrans" cookie as /from/to.
  // Fix the "from" part so moving between English and Arabic pages keeps working.
  (function () {
    var m = document.cookie.match(/(?:^|;\s*)googtrans=\/([^\/;]+)\/([^;]+)/);
    if (!m || m[1] === pageLang) return;
    var host = location.hostname, root = host.replace(/^www\./, '');
    function setAll(v, exp) {
      ['', '; domain=' + host, '; domain=.' + root].forEach(function (d) {
        document.cookie = 'googtrans=' + v + '; path=/' + d + (exp ? '; expires=Thu, 01 Jan 1970 00:00:00 GMT' : '');
      });
    }
    var to = decodeURIComponent(m[2]);
    if (to === pageLang) setAll('', true);
    else setAll('/' + pageLang + '/' + to, false);
  })();

  window.gtranslateSettings = {
    default_language: pageLang,
    languages: ['en', 'fr', 'ar'],
    native_language_names: true,
    wrapper_selector: '.lang-switch'
  };
  // Short labels so the three buttons fit next to the menu on a phone
  var labels = { en: 'EN', fr: 'FR', ar: 'عربي' };
  function relabel() {
    box.querySelectorAll('a[data-gt-lang]').forEach(function (a) {
      var l = labels[a.getAttribute('data-gt-lang')];
      if (l && a.textContent !== l) { a.textContent = l; a.title = a.getAttribute('data-gt-lang') === 'ar' ? 'العربية' : (l === 'FR' ? 'Français' : 'English'); }
    });
  }
  new MutationObserver(relabel).observe(box, { childList: true, subtree: true });

  var s = document.createElement('script');
  s.src = 'https://cdn.gtranslate.net/widgets/latest/ln.js';
  s.defer = true;
  document.body.appendChild(s);
})();

// Videos: tap the thumbnail to play the YouTube video right on the page
(function () {
  var btns = document.querySelectorAll('.vplay');
  if (!btns.length) return;
  var playing = null;
  function stop() {
    if (!playing) return;
    playing.frame.replaceWith(playing.btn);
    playing = null;
  }
  Array.prototype.forEach.call(btns, function (btn) {
    btn.addEventListener('click', function () {
      stop();
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(btn.getAttribute('data-id')) + '?autoplay=1&playsinline=1&rel=0';
      f.title = btn.getAttribute('aria-label');
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.setAttribute('allowfullscreen', '');
      btn.replaceWith(f);
      playing = { btn: btn, frame: f };
    });
  });
})();
