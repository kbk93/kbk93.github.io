// The waiting bar of the whole site: what is going on, a bar and its percentage.
// Loaded in the <head> of every page, before the other scripts. Nothing stored in the repo.
//   KBKProgress({ id, title, sub, why, est, small, delay, real, since, lang }) → { node, set, busy, learn, done, stop }
//     id     what is awaited: its usual time is remembered in the visitor's browser under this name
//     title / sub / why   a text, or [English, French, Arabic]
//     est    usual time in ms, the first time only       small  one line: text, percentage, thin bar
//     delay  ms before it shows (nothing flashes when it is quick)
//     real   true when set() gives the real percentage: the bar then never moves by itself
//     node   to be put in the page. Taking it out is enough to end it: the time it took is learned
//     set(p, title)  at least p %         busy(text)  it takes longer, here is why
//     done(learn)    100 %, a short moment to see it → Promise      stop()  taken out, nothing learned
//   KBKProgress.on(element, id, est, options)  adds the thin bar under a text already there
// When nothing tells how far things are (AIs and most sites send everything in one go), the bar
// follows the usual time, slows down near the end and never says 100 % before it is really there.
(function () {
  if (window.KBKProgress) return;
  var MS = 'kbk-wait-ms', LANGS = ['en', 'fr', 'ar'];
  var T = {
    left: ['About {n} seconds left', 'Encore environ {n} secondes', 'بقي حوالي {n} ثانية'],
    leftFew: ['About {n} seconds left', 'Encore environ {n} secondes', 'بقي حوالي {n} ثوانٍ'],
    soon: ['Almost ready…', 'Presque prêt…', 'على وشك الانتهاء…'],
    slow: ['Taking a little longer than usual…', 'C’est un peu plus long que d’habitude…', 'يستغرق الأمر وقتًا أطول قليلًا من المعتاد…'],
    ready: ['Ready', 'C’est prêt', 'جاهز']
  };
  function known() { try { return JSON.parse(localStorage.getItem(MS) || '{}') || {}; } catch (e) { return {}; } }
  function lang() {
    try { var v = localStorage.getItem('kbk-lang'); if (LANGS.indexOf(v) > -1) return v; } catch (e) {}
    return 'en';
  }
  function digits(n, l) { return l === 'ar' ? String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }) : String(n); }
  function el(tag, cls) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    n.setAttribute('translate', 'no');
    n.appendChild(document.createTextNode(''));
    return n;
  }
  // Only the text node changes, never the children: the pages that watch their content stay quiet
  function put(n, v) { if (n.firstChild.nodeValue !== v) n.firstChild.nodeValue = v; }

  function KBKProgress(o) {
    var fixed = o.lang, l = fixed || lang();
    var name = o.id + '.' + (fixed || ''), usual = +known()[name] || 0;
    var est = usual || o.est || 8000, t0 = o.since || Date.now(), start = t0, from = 0, at = 0;
    var note = '', over = false, mounted = false, spoiled = !!o.since || !!o.real;
    function say(x) { return Array.isArray(x) ? x[LANGS.indexOf(l)] : x || ''; }

    var node = document.createElement('div');
    node.className = 'kb-load notranslate' + (o.small ? ' thin' : '');
    node.setAttribute('translate', 'no');
    var title = el('p', 'kb-load-title'), sub = el('p', 'kb-load-sub'), pct = el('span', 'kb-load-pct');
    var track = document.createElement('div'), fill = document.createElement('i'), time = el('p', 'kb-load-time'), why = el('p', 'kb-load-why');
    title.setAttribute('role', 'status');
    pct.setAttribute('aria-hidden', 'true');
    track.className = 'kb-load-track';
    track.setAttribute('role', 'progressbar');
    track.setAttribute('aria-valuemin', '0');
    track.setAttribute('aria-valuemax', '100');
    track.appendChild(fill);
    if (o.title) node.appendChild(title);
    if (o.sub) node.appendChild(sub);
    node.appendChild(pct);
    node.appendChild(track);
    if (!o.small) node.appendChild(time);
    if (o.why) node.appendChild(why);

    function words() {
      node.setAttribute('dir', l === 'ar' ? 'rtl' : 'ltr');
      node.setAttribute('lang', l);
      put(title, say(o.title)); put(sub, say(o.sub)); put(why, say(o.why));
      track.setAttribute('aria-label', say(o.title) || say(['Loading', 'Chargement', 'جارٍ التحميل']));
    }
    function paint(v) {
      at = v;
      var n = Math.floor(v);
      put(pct, digits(n, l) + (l === 'ar' ? '٪' : l === 'fr' ? '\u00a0%' : '%'));
      fill.style.width = v.toFixed(1) + '%';
      track.setAttribute('aria-valuenow', n);
    }
    function tick() {
      if (over) return;
      if (!fixed && lang() !== l) { l = lang(); words(); }
      var now = Date.now(), gone = now - start, left = est - gone;
      if (!o.real) paint(Math.max(at, from + (98 - from) * (1 - Math.exp(-1.9 * gone / est))));
      else paint(at);
      node.classList.toggle('late', now - t0 < (o.delay || 0));
      var x = Math.ceil(left / 5000) * 5;
      put(time, say(note) || (o.real ? '' : left > 4000 ? say(x <= 10 ? T.leftFew : T.left).replace('{n}', digits(x, l)) : gone < est * 1.4 ? say(T.soon) : say(T.slow)));
    }
    function learn() {
      if (spoiled) return;
      spoiled = true;
      var all = known(), took = Math.min(120000, Math.max(300, Date.now() - t0));
      all[name] = Math.round(usual ? (usual + took) / 2 : took);
      try { localStorage.setItem(MS, JSON.stringify(all)); } catch (e) {}
    }
    words(); paint(0); tick();
    var timer = setInterval(function () {
      if (node.isConnected) { mounted = true; tick(); return; }
      if (!mounted && Date.now() - t0 < 5000) return;
      clearInterval(timer);
      if (mounted && !over) learn();
    }, 200);

    return {
      node: node,
      set: function (p, ti) {
        if (over) return;
        if (ti) { o.title = ti; words(); }
        if (p > at) { at = from = Math.min(99, p); start = Date.now(); }
        tick();
      },
      busy: function (msg) { note = msg; spoiled = true; from = at; start = Date.now(); tick(); },
      learn: learn,
      done: function (ok) {
        if (ok) learn();
        over = true;
        clearInterval(timer);
        node.classList.add('done');
        paint(100);
        put(time, say(T.ready));
        return new Promise(function (go) { setTimeout(go, node.isConnected && !node.classList.contains('late') ? 650 : 0); });
      },
      stop: function () { over = true; spoiled = true; clearInterval(timer); node.remove(); }
    };
  }
  KBKProgress.on = function (box, id, est, o) {
    var q = { id: id, est: est, small: true };
    for (var k in o || {}) q[k] = o[k];
    var p = KBKProgress(q);
    box.appendChild(p.node);
    return p;
  };
  window.KBKProgress = KBKProgress;

  // Waiting texts written in the pages themselves (Random, News, Museum): each gets its bar,
  // which leaves with the text when the content arrives.
  function pages() {
    document.querySelectorAll('.rnd-wait, .news-wait, .mz-count').forEach(function (n) {
      // Written in three languages: its text is set again by the pages, so the bar stands below it
      if (n.hasAttribute('data-t-en')) {
        var p = KBKProgress({ id: 'museum', est: 2500, small: true, delay: 250 });
        n.after(p.node);
        new MutationObserver(function (x, mo) { mo.disconnect(); p.learn(); p.stop(); }).observe(n, { attributes: true, attributeFilter: ['data-t-en'] });
        return;
      }
      var sec = n.closest('section[id], [data-name]');
      KBKProgress.on(n, n.className.split(' ')[0] + (sec ? '.' + (sec.id || sec.getAttribute('data-name')) : ''), n.classList.contains('news-wait') ? 4000 : 2500, { delay: 250 });
    });
    // YouTube videos: the veil with a bar already used in Lisicafé
    if (document.querySelector('.vplay') || location.pathname === '/random/') {
      var s = document.createElement('script');
      s.src = '/assets/vload.js?v=20261214';
      document.body.appendChild(s);
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', pages); else pages();
})();
