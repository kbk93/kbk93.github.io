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
    '<figure><img alt=""><figcaption><p class="lb-cap"></p><div class="lb-note" hidden><span class="lb-label notranslate" translate="no"></span><p></p></div></figcaption></figure>' +
    '<button class="close" aria-label="Close">&times;</button>' +
    '<button class="prev" aria-label="Previous">&#8249;</button>' +
    '<button class="next" aria-label="Next">&#8250;</button>';
  document.body.appendChild(lb);

  var img = lb.querySelector('img');
  var fig = lb.querySelector('figure');
  var cap = lb.querySelector('.lb-cap');
  var noteBox = lb.querySelector('.lb-note');
  var count = lb.querySelector('.count');
  var current = 0;

  // Note under each caricature. By hand: data-note on the link. Otherwise written by a free AI
  // when the caricature is posted (.github/workflows/caricature-notes.yml), read here.
  var notes = {};
  function fillNote() {
    var a = links[current];
    var t = a.getAttribute('data-note') || notes[a.getAttribute('href').split('?')[0]] || '';
    if (t === '-') t = '';
    var l = 'en';
    try { l = localStorage.getItem('kbk-lang') || l; } catch (e) {}
    noteBox.firstChild.textContent = l === 'ar' ? 'ملاحظة' : 'Note';
    noteBox.lastChild.textContent = t;
    noteBox.hidden = !t;
    lb.classList.toggle('has-note', !!t);
  }
  if (/^\/caricatures\/./.test(location.pathname) && window.fetch) {
    fetch('https://raw.githubusercontent.com/kbk93/kbk93.github.io/caricature-notes/notes.json')
      .then(function (r) { return r.json(); })
      .then(function (n) {
        Object.keys(n).forEach(function (k) { notes[k.split('?')[0]] = n[k]; });
        if (lb.classList.contains('open') && noteBox.hidden) fillNote();
      }).catch(function () {});
  }

  function show(i) {
    current = (i + links.length) % links.length;
    var a = links[current];
    var thumb = a.querySelector('img');
    img.src = a.getAttribute('href');
    img.alt = thumb ? thumb.alt : '';
    cap.textContent = a.getAttribute('data-caption') || '';
    cap.hidden = !cap.textContent;
    fillNote();
    fig.scrollTop = 0;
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
  // Link from the home page's latest images: #img=<file name> opens that image
  var want = /^#img=(.+)$/.exec(location.hash);
  if (want) {
    var key = decodeURIComponent(want[1]);
    links.some(function (a, i) {
      var f = (a.getAttribute('href') || '').split('/').pop().split('?')[0].replace(/\.[a-z0-9]+$/i, '');
      if (f !== key) return false;
      a.scrollIntoView({ block: 'center' });
      open(i);
      return true;
    });
  }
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

  var startX = null, startY = null, startTop = 0;
  lb.addEventListener('touchstart', function (e) {
    startX = e.touches[0].clientX; startY = e.touches[0].clientY; startTop = fig.scrollTop;
  }, { passive: true });
  lb.addEventListener('touchend', function (e) {
    if (startX === null) return;
    var dx = e.changedTouches[0].clientX - startX;
    var dy = e.changedTouches[0].clientY - startY;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) show(current + (dx < 0 ? 1 : -1));
    else if (dy > 90 && startTop <= 0) close();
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
  // The live headlines on the News pages are left out: they are news, not the page's own text.
  var copy = main ? main.cloneNode(true) : null;
  if (copy) copy.querySelectorAll('.news-feed').forEach(function (n) { n.remove(); });
  var txt = copy ? copy.textContent : '';
  var ar = (txt.match(/[\u0600-\u06FF]/g) || []).length;
  var lat = (txt.match(/[A-Za-z\u00C0-\u017F]/g) || []).length;
  var pageLang = ar > lat ? 'ar' : 'en';
  // An article can say its own language (<div data-src-lang="fr" hidden>): French posts
  var forced = main && main.querySelector('[data-src-lang]');
  if (forced && ['en', 'fr', 'ar'].indexOf(forced.getAttribute('data-src-lang')) > -1) pageLang = forced.getAttribute('data-src-lang');
  if (pageLang !== 'en') document.documentElement.lang = pageLang;
  // The page's own language, kept apart: the translator later changes <html lang>
  document.documentElement.setAttribute('data-page-lang', pageLang);

  // The language the visitor picked is remembered in the browser ("kbk-lang"),
  // so it stays the same on every page until they pick another one.
  // The translator itself reads the "googtrans" cookie (/from/to): it is rebuilt
  // from that choice on each page, before the translator loads.
  var LANGS = ['en', 'fr', 'ar'];
  var host = location.hostname, root = host.replace(/^www\./, '');
  function setCookie(v, exp) {
    ['', '; domain=' + host, '; domain=.' + root].forEach(function (d) {
      document.cookie = 'googtrans=' + v + '; path=/' + d + (exp ? '; expires=Thu, 01 Jan 1970 00:00:00 GMT' : '');
    });
  }
  function getSaved() {
    try { var v = localStorage.getItem('kbk-lang'); if (LANGS.indexOf(v) > -1) return v; } catch (e) {}
    // Older visits: take the choice from the cookie
    var m = document.cookie.match(/(?:^|;\s*)googtrans=\/([^\/;]+)\/([^;]+)/);
    if (m) { var t = decodeURIComponent(m[2]); if (LANGS.indexOf(t) > -1) return t; }
    return null;
  }
  function save(l) { try { localStorage.setItem('kbk-lang', l); } catch (e) {} }
  var chosen = getSaved();
  if (chosen) save(chosen);
  if (!chosen || chosen === pageLang) setCookie('', true);
  else setCookie('/' + pageLang + '/' + chosen, false);

  // Remember each tap on EN / FR / عربي (taken before the translator handles it)
  box.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-gt-lang]') : null;
    if (!a) return;
    var l = a.getAttribute('data-gt-lang');
    if (LANGS.indexOf(l) < 0) return;
    save(l);
    if (l === pageLang) setCookie('', true);
    else setCookie('/' + pageLang + '/' + l, false);
  }, true);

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

// Article lists: no summary under each title, just a clear "click to read" line
// (the summary stays in the HTML for search engines, hidden by style.css).
(function () {
  document.querySelectorAll('.post-list .post-item > div').forEach(function (box) {
    if (box.querySelector('.read-more')) return;
    var s = document.createElement('span');
    s.className = 'read-more';
    s.setAttribute('translate', 'no');
    s.setAttribute('data-t-en', 'Click to read the article \u2192');
    s.setAttribute('data-t-fr', 'Cliquez pour lire l\u2019article \u2192');
    s.setAttribute('data-t-ar', '\u0627\u0636\u063A\u0637 \u0644\u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0645\u0642\u0627\u0644 \u2190');
    s.setAttribute('data-t-dir', '1');
    s.textContent = 'Click to read the article \u2192';
    box.appendChild(s);
  });
})();

// Texts written by hand in EN / FR / AR (attributes data-t-en, data-t-fr, data-t-ar,
// added by build.py: menu, footer, page و الحمد لله and its pages). The one matching
// the language picked with EN / FR / عربي is shown at once, without waiting for
// the translator (which skips them: translate="no"). With no choice yet, the page's
// own language is used. data-t-dir="1": right-to-left in Arabic, left-to-right otherwise.
(function () {
  var LANGS = ['en', 'fr', 'ar'];
  function pick() {
    try { var v = localStorage.getItem('kbk-lang'); if (LANGS.indexOf(v) > -1) return v; } catch (e) {}
    var pl = document.documentElement.getAttribute('data-page-lang'); return pl === 'fr' ? 'fr' : (document.documentElement.lang === 'ar' ? 'ar' : 'en');
  }
  function apply() {
    var l = pick();
    document.querySelectorAll('[data-t-en]').forEach(function (el) {
      var v = el.getAttribute('data-t-' + l);
      if (v !== null && el.textContent !== v) el.textContent = v;
      el.setAttribute('lang', l);
    });
    document.querySelectorAll('[data-t-dir]').forEach(function (el) {
      el.setAttribute('dir', l === 'ar' ? 'rtl' : 'ltr');
    });
  }
  apply();
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-gt-lang]')) setTimeout(apply, 30);
  });
})();

// Text size on every page: two small buttons A− / A+ in the bottom corner.
// They zoom the page content (not the header), like the browser zoom, so text,
// images and games stay in proportion. The choice is kept in this browser only.
(function () {
  var main = document.querySelector('main');
  if (!main) return;
  var STEPS = [0.85, 0.92, 1, 1.1, 1.2, 1.35, 1.5];
  var i = 2;
  try { var v = localStorage.getItem('kbk-zoom'); if (v !== null && +v >= 0 && +v < STEPS.length) i = +v; } catch (e) {}
  var TIP = {
    en: ['Smaller text', 'Bigger text'], fr: ['Texte plus petit', 'Texte plus grand'], ar: ['تصغير النص', 'تكبير النص']
  };
  var box = document.createElement('div');
  box.className = 'text-size notranslate';
  box.setAttribute('translate', 'no');
  var minus = document.createElement('button');
  var plus = document.createElement('button');
  minus.type = plus.type = 'button';
  minus.innerHTML = 'A<span>−</span>';
  plus.innerHTML = 'A<span>+</span>';
  box.appendChild(minus);
  box.appendChild(plus);
  document.body.appendChild(box);
  function lang() {
    try { var l = localStorage.getItem('kbk-lang'); if (TIP[l]) return l; } catch (e) {}
    var pl = document.documentElement.getAttribute('data-page-lang'); return pl === 'fr' ? 'fr' : (document.documentElement.lang === 'ar' ? 'ar' : 'en');
  }
  function apply() {
    main.style.zoom = STEPS[i] === 1 ? '' : STEPS[i];
    minus.disabled = i === 0;
    plus.disabled = i === STEPS.length - 1;
    var tip = TIP[lang()];
    minus.title = tip[0]; minus.setAttribute('aria-label', tip[0]);
    plus.title = tip[1]; plus.setAttribute('aria-label', tip[1]);
  }
  function step(d) {
    i = Math.max(0, Math.min(STEPS.length - 1, i + d));
    try { localStorage.setItem('kbk-zoom', i); } catch (e) {}
    apply();
  }
  minus.addEventListener('click', function () { step(-1); });
  plus.addEventListener('click', function () { step(1); });
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-gt-lang]')) setTimeout(apply, 40);
  });
  apply();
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

// News-channel ticker under the header: Tunisia date and time, what's new, headlines
(function () {
  var s = document.createElement('script');
  s.src = '/assets/ticker.js?v=20261215';
  s.defer = true;
  document.body.appendChild(s);
})();

// Visit counter for the Stats page (/stats/): numbers only, nothing stored on GitHub
(function () {
  var s = document.createElement('script');
  s.src = '/assets/hits.js?v=20261218';
  s.defer = true;
  document.body.appendChild(s);
})();

// Adhkar bar under the ticker: one dhikr every 7 seconds
(function () {
  var s = document.createElement('script');
  s.src = '/assets/adhkar.js?v=20261215';
  s.defer = true;
  document.body.appendChild(s);
})();

// "Listen" button on every article: the browser reads it aloud (assets/listen.js)
(function () {
  if (!document.querySelector('.wrap.narrow > article')) return;
  var s = document.createElement('script');
  s.src = '/assets/listen.js?v=20261220';
  s.defer = true;
  document.body.appendChild(s);
})();

// Text inside the images translated into the language picked (assets/img-translate.js)
(function () {
  if (!document.querySelector('main img')) return;
  var s = document.createElement('script');
  s.src = '/assets/img-translate.js?v=20261214b';
  s.defer = true;
  document.body.appendChild(s);
})();

// Animated logo: one effect at a time, well spaced, never the same twice in a row
(function () {
  var fx = document.querySelector('.brand .logo-fx');
  if (!fx) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var effects = ['fx-shine', 'fx-glow', 'fx-jelly', 'fx-spin', 'fx-flip', 'fx-hop', 'fx-wiggle', 'fx-wink', 'fx-heart'];
  var bag = [], last = '', timer = null;
  function next() {
    if (!bag.length) {
      bag = effects.slice();
      for (var i = bag.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
      if (bag[bag.length - 1] === last) bag.unshift(bag.pop());
    }
    return bag.pop();
  }
  function schedule(ms) {
    clearTimeout(timer);
    timer = setTimeout(play, ms);
  }
  function play() {
    if (document.hidden) { schedule(4000); return; }
    var name = next();
    last = name;
    fx.className = 'logo-fx';
    void fx.offsetWidth;
    fx.classList.add(name);
    var dur = { 'fx-shine': 1500, 'fx-glow': 2600, 'fx-jelly': 1100, 'fx-spin': 1400, 'fx-flip': 2150, 'fx-hop': 1200, 'fx-wiggle': 1300, 'fx-wink': 1500, 'fx-heart': 1400 }[name] || 2000;
    setTimeout(function () {
      fx.className = 'logo-fx';
      schedule(9000 + Math.random() * 9000);
    }, dur + 150);
  }
  schedule(2500 + Math.random() * 1500);
})();
