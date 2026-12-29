// "Listen" button on every article (Articles and و الحمد لله), same idea as the
// read-aloud of القرآن حكاية: the browser's own voice reads the article from the
// title to the last paragraph, without stopping between paragraphs, highlights
// the one being read and scrolls the page with the voice.
// It reads the text as it is on the screen, so after EN / FR / عربي it reads the
// translation, in the matching voice. Free, nothing stored except the chosen
// speed (localStorage). Loaded by assets/site.js on article pages only.
(function () {
  var art = document.querySelector('.wrap.narrow > article');
  if (!art || !art.querySelector('h1') || !art.querySelector('.date')) return;
  var synth = window.speechSynthesis;
  if (!synth || !window.SpeechSynthesisUtterance) return;

  var LANGS = ['en', 'fr', 'ar'];
  function lang() {
    try { var v = localStorage.getItem('kbk-lang'); if (LANGS.indexOf(v) > -1) return v; } catch (e) {}
    var pl = document.documentElement.getAttribute('data-page-lang'); return pl === 'fr' ? 'fr' : (document.documentElement.lang === 'ar' ? 'ar' : 'en');
  }
  var T = {
    en: { listen: 'Listen', pause: 'Pause', stop: 'Stop', speed: 'Reading speed' },
    fr: { listen: 'Écouter', pause: 'Pause', stop: 'Arrêter', speed: 'Vitesse de lecture' },
    ar: { listen: 'استمع', pause: 'إيقاف مؤقت', stop: 'إيقاف', speed: 'سرعة القراءة' }
  };
  function t(k) { return T[lang()][k]; }

  // The reading list and the credits at the end are not read aloud
  var STOP = /^(to read further|further reading|read further|sources|references|pour aller plus loin|pour en savoir plus|à lire|lectures|références|للمزيد|مراجع|مصادر|قراءات)/i;
  (function markSkip() {
    var kids = Array.prototype.slice.call(art.children), cut = false;
    kids.forEach(function (k) {
      if (k.tagName === 'H2' && STOP.test(k.textContent.trim())) cut = true;
      if (cut || (k.classList && k.classList.contains('credits'))) k.setAttribute('data-ls-skip', '');
    });
  })();

  function paras() {
    return Array.prototype.slice.call(art.querySelectorAll('h1, h2, h3, p, li, blockquote')).filter(function (p) {
      if (p.closest('[data-ls-skip], figure, .eyebrow')) return false;
      if (p.tagName === 'P' && p.parentElement.closest('blockquote, li')) return false; // read once, with its parent
      return p.textContent.trim().length > 1;
    });
  }

  // ---- Player bar (bottom of the screen)
  function el(tag, cls, txt) { var x = document.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; }
  var bar = el('div', 'ls-player');
  bar.setAttribute('translate', 'no');
  var playB = el('button', 'ls-play'); playB.type = 'button';
  var speedB = el('button', 'ls-speed'); speedB.type = 'button';
  var stopB = el('button', 'ls-stop', '■'); stopB.type = 'button';
  bar.appendChild(playB); bar.appendChild(speedB); bar.appendChild(stopB);
  document.body.appendChild(bar);
  document.body.classList.add('has-ls');

  var SPEEDS = [1, 1.25, 1.5, 0.8];
  var sp = 0;
  try { var sv = +localStorage.getItem('kbk-ls-speed'); if (SPEEDS.indexOf(sv) > -1) sp = SPEEDS.indexOf(sv); } catch (e) {}

  var on = false, cur = null, token = 0, errs = 0;
  function show() {
    var L = lang();
    bar.dir = L === 'ar' ? 'rtl' : 'ltr';
    bar.lang = L;
    playB.textContent = on ? '❚❚ ' + t('pause') : '▶ ' + t('listen');
    speedB.textContent = String(SPEEDS[sp]).replace('.', L === 'fr' ? ',' : '.') + '×';
    speedB.title = t('speed'); speedB.setAttribute('aria-label', t('speed'));
    stopB.title = t('stop'); stopB.setAttribute('aria-label', t('stop'));
    stopB.hidden = !on && !cur;
  }
  show();
  // Labels follow EN / FR / عربي at once
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-gt-lang]')) {
      setTimeout(show, 50);
      if (on) { stopAll(); } // the text is about to change language
    }
  });

  // Main voice of the country (France, Saudi Arabia, US) first, a good one if possible
  function voice(L) {
    var LC = { ar: 'ar-sa', fr: 'fr-fr', en: 'en-us' }[L];
    var vs = synth.getVoices();
    function code(v) { return (v.lang || '').toLowerCase().replace('_', '-'); }
    function good(v) { return /google|natural|neural|premium|enhanced/i.test(v.name); }
    function best(list) { return list.filter(good)[0] || list[0] || null; }
    var exact = vs.filter(function (v) { return code(v) === LC; });
    if (exact.length) return best(exact);
    var mine = vs.filter(function (v) { return code(v).indexOf(L) === 0; });
    if (L === 'fr') {
      var notCA = mine.filter(function (v) { return code(v) !== 'fr-ca' && !/canad|qu[ée]b/i.test(v.name); });
      if (notCA.length) mine = notCA;
    }
    return best(mine);
  }
  // Text in the language actually on the screen: mostly Arabic letters → Arabic voice
  function langOf(txt) {
    var ar = (txt.match(/[؀-ۿ]/g) || []).length;
    var lat = (txt.match(/[A-Za-zÀ-ſ]/g) || []).length;
    if (ar > lat) return 'ar';
    var L = lang();
    return L === 'ar' ? 'en' : L; // Latin text while Arabic is picked: not translated yet
  }
  // Short pieces: some phones cut a long sentence after about 15 seconds
  function chunks(txt) {
    var out = [], buf = '';
    (txt.match(/[^.!?؟۔…:;]+[.!?؟۔…:;]*\s*/g) || [txt]).forEach(function (s) {
      if ((buf + s).length > 200 && buf) { out.push(buf); buf = ''; }
      buf += s;
    });
    if (buf.trim()) out.push(buf);
    return out;
  }
  function mark(p) {
    art.querySelectorAll('.ls-speaking').forEach(function (x) { x.classList.remove('ls-speaking'); });
    if (p) { p.classList.add('ls-speaking'); p.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
  }
  function firstVisible() {
    var all = paras();
    if (window.scrollY < 80) return all[0] || null; // top of the page: from the title
    for (var i = 0; i < all.length; i++) { if (all[i].getBoundingClientRect().bottom > 90) return all[i]; }
    return all[0] || null;
  }
  function say(p) {
    cur = p;
    mark(p);
    show();
    var txt = p.textContent.replace(/\s+/g, ' ').trim();
    var L = langOf(txt), v = voice(L);
    var parts = chunks(txt), k = 0, my = ++token;
    (function one() {
      if (my !== token || !on) return;
      if (k >= parts.length) {
        var all = paras(), nx = all[all.indexOf(p) + 1];
        return nx ? say(nx) : stopAll();
      }
      var u = new SpeechSynthesisUtterance(parts[k++]);
      u.lang = v ? v.lang.replace('_', '-') : { ar: 'ar-SA', fr: 'fr-FR', en: 'en-US' }[L];
      if (v) u.voice = v;
      u.rate = 0.95 * SPEEDS[sp];
      u.onend = function () { errs = 0; if (my === token) setTimeout(one, p.tagName.charAt(0) === 'H' ? 250 : 60); };
      u.onerror = function (e) {
        if (my !== token || e.error === 'interrupted' || e.error === 'canceled') return;
        if (++errs >= 3) return stopAll(); // the voice doesn't work on this device: stop rather than skip everything
        one();
      };
      synth.speak(u);
    })();
  }
  function stopAll() {
    on = false; cur = null; token++;
    synth.cancel();
    mark(null);
    show();
  }
  playB.addEventListener('click', function () {
    if (on) { // pause: stop the voice, keep the place (pause() is unreliable on phones)
      on = false; token++; synth.cancel(); show(); return;
    }
    on = true;
    synth.cancel();
    say(cur && document.contains(cur) ? cur : firstVisible());
  });
  stopB.addEventListener('click', stopAll);
  speedB.addEventListener('click', function () {
    sp = (sp + 1) % SPEEDS.length;
    try { localStorage.setItem('kbk-ls-speed', String(SPEEDS[sp])); } catch (e) {}
    show();
    if (on && cur) { synth.cancel(); say(cur); } // new speed from the start of this paragraph
  });
  // While listening, a tap on a paragraph makes the voice jump there
  art.addEventListener('click', function (e) {
    if (!on || (e.target.closest && e.target.closest('a'))) return;
    var p = e.target.closest && e.target.closest('h1, h2, h3, p, li, blockquote');
    if (p && paras().indexOf(p) > -1) { synth.cancel(); say(p); }
  });
  window.addEventListener('pagehide', function () { synth.cancel(); });
  if (synth.getVoices().length === 0 && 'onvoiceschanged' in synth) synth.onvoiceschanged = function () {};
})();
