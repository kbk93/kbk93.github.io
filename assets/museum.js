// Museum (/arts/museum/) and its press room (/arts/museum/press/).
// Nothing to maintain: the visitor's browser reads the site's own data (categories.json, galleries.json).
// A collection = a room, an artwork = a framed picture with its label, a caricature = a press clipping.
// Whatever is posted from /manage/ hangs itself, new collections and themes included.
// Labels (style, theme): written by hand in galleries.json ("style", "theme"), otherwise by the free robot
// (build/museum_labels.py → branch museum-labels), otherwise those of the room (build/data/museum.json).
// Titles: his own (galleries.json), otherwise the short one written by the same robot (titles.json, same branch).
(function () {
  'use strict';
  var box = document.getElementById('museum');
  if (!box) return;
  var PRESS = box.hasAttribute('data-press');
  var D = '/build/data/', RAW = 'https://raw.githubusercontent.com/kbk93/kbk93.github.io/';
  var WALLS = ['#1d3b2e', '#642a25', '#1c4254', '#4b2033', '#363e47', '#a5472c', '#1f4c49', '#2a3565'];
  var FRAMES = ['gold', 'walnut', 'black', 'white'];
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---------- tools ----------
  function lang() {
    try { var v = localStorage.getItem('kbk-lang'); if (/^(en|fr|ar)$/.test(v)) return v; } catch (e) {}
    return 'en';
  }
  function el(tag, cls, parent) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (parent) parent.appendChild(n);
    return n;
  }
  // Text in the three languages: assets/site.js switches it when a language button is tapped
  function tr(n, t) {
    n.setAttribute('translate', 'no');
    ['en', 'fr', 'ar'].forEach(function (l, i) { n.setAttribute('data-t-' + l, t[i]); });
    n.textContent = t[['en', 'fr', 'ar'].indexOf(lang())];
    n.lang = lang();
    return n;
  }
  function txt(n, s) { n.textContent = s; n.dir = 'auto'; return n; }   // translated by assets/i18n.js
  function hash(s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; }
  function get(u, ms) {
    return Promise.race([
      fetch(u, { cache: 'no-cache' }).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }),
      new Promise(function (ok) { setTimeout(function () { ok(null); }, ms); })
    ]);
  }
  function stamp(src) {
    var m = /-(20\d{6})-(\d{6}|\d{4})(?!\d)/.exec(src);
    if (m) return m[1] + (m[2] + '00').slice(0, 6);
    m = /\/(20\d\d)\/(\d\d)\//.exec(src);
    return m ? m[1] + m[2] + '00000000' : '';
  }
  function when(src) {      // [en, fr, ar]: the day when it is known, otherwise the month
    var s = stamp(src);
    if (!s) return ['', '', ''];
    var day = +s.slice(6, 8), d = new Date(+s.slice(0, 4), +s.slice(4, 6) - 1, day || 1);
    var o = { month: 'long', year: 'numeric' };
    if (day) o.day = 'numeric';
    return ['en-GB', 'fr-FR', 'ar-TN-u-nu-latn'].map(function (l) { return d.toLocaleDateString(l, o); });
  }
  function fileKey(src) { return src.split('/').pop().split('?')[0].replace(/\.[a-z0-9]+$/i, ''); }
  function sized(src, w) { return src.charAt(0) === '/' ? src : src + '?w=' + w; }
  // Names given by the phone or by an old import are not titles (same rule as untitled() in build/museum_labels.py).
  // Without a title of his own, a picture takes the short one written by the free robot.
  var TITLES = {};
  function title(it) {
    var t = (it.title || '').trim();
    if (/^(artwork|\w+ caricature) [\w.]+$/i.test(t) || /^[a-f0-9#]{12,}/i.test(t) || /^(img|dsc|pxl|image|photo|screenshot)[ _-]*\d+/i.test(t)) t = '';
    return t || TITLES[it.src] || '';
  }
  function number(it) { var m = /^artwork 0*(\d+)$/i.exec(it.title || ''); return m ? m[1] : ''; }
  function untitled(it) {
    var n = number(it);
    return n ? ['Untitled, no. ' + n, 'Sans titre, n° ' + n, 'بلا عنوان، رقم ' + n] : ['Untitled', 'Sans titre', 'بلا عنوان'];
  }
  function count(n, one, many) { return n + ' ' + (n === 1 ? one : many); }
  function newest(list) { return list.reduce(function (a, it) { var t = stamp(it.src); return t > a ? t : a; }, ''); }
  function byDate(a, b) { var x = stamp(a.it.src), y = stamp(b.it.src); return x === y ? a.i - b.i : x < y ? 1 : -1; }

  // Pictures are only loaded when the visitor gets near them
  function load(img) {
    var src = img.getAttribute('data-src');
    if (!src) return;
    img.removeAttribute('data-src');
    img.onload = function () { img.classList.remove('wait'); };
    img.onerror = function () {
      var bare = src.split('?')[0];
      if (img.getAttribute('src') !== bare) { img.src = bare; return; }
      var h = img.closest('.mz-hang, .cl');
      if (h) h.hidden = true;
    };
    img.src = src;
  }
  function watcher(root, margin, fn) {
    if (!window.IntersectionObserver) return { observe: fn };
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { io.unobserve(e.target); fn(e.target); } });
    }, { root: root, rootMargin: margin });
    return io;
  }

  // ---------- one picture seen up close ----------
  // Opened from a list; the phone's "back" closes it, a swipe or the arrows change picture.
  var view, vList, vAt, vFill;
  function openView(list, at, fill, wall, from) {
    if (!view) {
      view = el('div', 'mz-view', document.body);
      view.setAttribute('role', 'dialog');
      view.setAttribute('aria-modal', 'true');
      view.tabIndex = -1;
      view.innerHTML = '<div class="mz-stage"></div>';
      [['mz-x', '×', ['Close', 'Fermer', 'إغلاق']], ['mz-p', '‹', ['Previous', 'Précédent', 'السابق']], ['mz-n', '›', ['Next', 'Suivant', 'التالي']]].forEach(function (b) {
        var n = el('button', b[0], view);
        n.type = 'button';
        n.textContent = b[1];
        n.setAttribute('translate', 'no');
        n.setAttribute('aria-label', b[2][['en', 'fr', 'ar'].indexOf(lang())]);
      });
      view.addEventListener('click', function (e) {
        if (e.target.closest('.mz-p')) go(-side());
        else if (e.target.closest('.mz-n')) go(side());
        else if (e.target.closest('.mz-x') || e.target === view || e.target.classList.contains('mz-stage')) history.back();
      });
      var x0 = null, y0 = 0;
      view.addEventListener('touchstart', function (e) { x0 = e.touches.length === 1 ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, { passive: true });
      view.addEventListener('touchend', function (e) {
        if (x0 === null || (window.visualViewport && visualViewport.scale > 1.05)) return;
        var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
        if (Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) go(dx < 0 ? side() : -side());
        x0 = null;
      });
      document.addEventListener('keydown', function (e) {
        if (!view.classList.contains('open')) return;
        if (e.key === 'Escape') history.back();
        if (e.key === 'ArrowLeft') go(-side());
        if (e.key === 'ArrowRight') go(side());
        if (e.key === 'Tab') {      // the focus stays in the open picture
          var f = view.querySelectorAll('a[href], button'), a = document.activeElement, last = f[f.length - 1];
          if (e.shiftKey && (a === f[0] || a === view)) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && a === last) { e.preventDefault(); f[0].focus(); }
        }
      });
      window.addEventListener('popstate', function () {
        if (!view.classList.contains('open')) return;
        view.classList.remove('open');
        document.documentElement.style.overflow = '';
        if (view._from) view._from.focus({ preventScroll: true });
      });
    }
    vList = list; vAt = at; vFill = fill;
    view._from = from;
    view.dir = lang() === 'ar' ? 'rtl' : 'ltr';
    view.className = 'mz-view open' + (PRESS ? ' press' : '');
    view.style.setProperty('--wall', wall || '');
    view.classList.toggle('pale', pale(wall));
    document.documentElement.style.overflow = 'hidden';
    history.pushState({ mz: 1 }, '');
    go(0);
    view.focus();
  }
  function side() { return view.dir === 'rtl' ? -1 : 1; }     // in Arabic the next picture is on the left
  function go(d) {
    vAt = (vAt + d + vList.length) % vList.length;
    var st = view.firstChild;
    st.innerHTML = '';
    st.scrollTop = view.scrollTop = 0;
    vFill(st, vList[vAt]);
    [].forEach.call(st.querySelectorAll('img'), load);
  }
  function pale(c) {
    if (!c) return false;
    var n = parseInt(c.slice(1), 16);
    return (n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11 > 165;
  }
  function picture(parent, it, w, frame) {
    var f = el('span', 'mz-frame ' + frame, parent), m = el('span', 'mz-mat', f), im = el('img', 'wait', m);
    im.alt = it.alt || '';
    im.decoding = 'async';
    im.setAttribute('data-src', sized(it.src, w));
    return f;
  }

  // ---------- the museum ----------
  function museum(g, c, info, labels, notes) {
    var rooms = [], seen = {}, total = 0;
    c.arts.forEach(function (x) {
      var items = ((g[x.slug] || {}).items || []).map(function (it, i) { seen[fileKey(it.src)] = 1; return { it: it, i: i }; });
      rooms.push({ slug: x.slug, name: x.name, intro: x.intro, items: items });
    });
    // A piece of the old general list that is in no collection: with the revisited classics
    var home = rooms.filter(function (r) { return r.slug === 'classics'; })[0] || rooms[rooms.length - 1];
    ((g.arts || {}).items || []).forEach(function (it) {
      if (home && !seen[fileKey(it.src)]) home.items.push({ it: it, i: home.items.length });
    });
    rooms = rooms.filter(function (r) { return r.items.length; });
    rooms.forEach(function (r, i) {
      var o = (info.rooms || {})[r.slug] || {}, h = hash(r.slug);
      r.wall = o.wall || WALLS[h % WALLS.length];
      r.frame = o.frame || FRAMES[h % FRAMES.length];
      r.style = o.style; r.theme = o.theme;
      r.items.sort(byDate);
      r.last = stamp(r.items[0].it.src);
      r.i = i;
      total += r.items.length;
    });
    rooms.sort(function (a, b) { return a.last === b.last ? a.i - b.i : a.last < b.last ? 1 : -1; });

    // Style and theme of a piece: [en, fr, ar], or a text typed by hand
    function label(r, it, k) {
      if (it[k]) return it[k];
      var words = info[k + 's'] || {}, auto = ((info.pieces || {})[it.src] || labels[it.src] || [])[k === 'style' ? 0 : 1];
      return words[auto] || words[r[k]] || (k === 'theme' ? r.name : ['Digital art', 'Art numérique', 'فن رقمي']);
    }
    function put(n, v) { return typeof v === 'string' ? txt(n, v) : tr(n, v); }
    function card(parent, r, it, full) {
      var k = el('span', 'mz-label', parent), t = title(it), y = stamp(it.src);
      var h = el(full ? 'h2' : 'b', 'mz-t', k);
      if (t) txt(h, t); else tr(h, untitled(it));
      tr(el('span', 'mz-by', k), full
        ? ['Karim Ben Khalifa, ideator. Image generated by AI.', 'Karim Ben Khalifa, idéateur. Image générée par IA.', 'كريم بن خليفة، صاحب الفكرة. صورة مولّدة بالذكاء الاصطناعي.']
        : ['Karim Ben Khalifa, ideator · AI', 'Karim Ben Khalifa, idéateur · IA', 'كريم بن خليفة، صاحب الفكرة · ذكاء اصطناعي']);
      var dl = el('span', 'mz-facts', k);
      function row(name, v) { var d = el('span', '', dl); tr(el('i', '', d), name); put(el('em', '', d), v); }
      row(['Style', 'Style', 'الأسلوب'], label(r, it, 'style'));
      row(['Year', 'Année', 'السنة'], y ? [y.slice(0, 4), y.slice(0, 4), y.slice(0, 4)] : ['Undated', 'Non datée', 'غير مؤرخ']);
      row(['Theme', 'Thème', 'الموضوع'], label(r, it, 'theme'));
      if (full && it.caption) txt(el('p', 'mz-cap', k), it.caption);
      var n = full ? it.note || notes[it.src] || '' : '';      // same note as in the galleries; "-" = none
      if (n && n !== '-') txt(el('p', 'mz-note', k), n);
      return k;
    }
    function closeUp(st, x) {
      picture(st, x.it, 1600, x.r.frame);
      var k = card(st, x.r, x.it, true), a = el('a', 'mz-link', k);
      a.href = '/arts/' + x.r.slug + '/';
      tr(a, ['See the whole collection', 'Voir toute la collection', 'شاهد المجموعة كاملة']);
    }

    // Façade: the latest piece can be seen through the door
    var latest = rooms[0] && rooms[0].items[0], gate = box.querySelector('.mz-door');
    if (latest) {
      picture(gate, latest.it, 700, rooms[0].frame);
      load(gate.querySelector('img'));
      gate.href = '#' + rooms[0].slug;
    }
    tr(box.querySelector('.mz-count'), [
      count(rooms.length, 'room', 'rooms') + ', ' + count(total, 'piece', 'pieces') + ' and a press room',
      count(rooms.length, 'salle', 'salles') + ', ' + count(total, 'œuvre', 'œuvres') + ' et une salle de presse',
      'القاعات: ' + rooms.length + '، الأعمال: ' + total + '، وقاعة للصحافة']);

    // Plan: the rooms follow one another through their doors, as on an architect's drawing
    var plan = box.querySelector('.mz-plan'), wide = matchMedia('(min-width: 760px)');
    function draw() {
      var cols = wide.matches ? 5 : 3, all = rooms.concat([{ press: 1 }]), n = all.length;
      plan.innerHTML = '';
      plan.style.gridTemplateColumns = 'repeat(' + cols + ', minmax(0, 1fr))';
      all.forEach(function (r, i) {
        var row = Math.floor(i / cols), at = i % cols, back = row % 2, last = i === n - 1;
        var a = el('a', 'mz-cell' + (r.press ? ' press' : pale(r.wall) ? ' pale' : ''), plan);
        var from = back ? cols - at : at + 1, span = last ? cols - at : 1;
        a.style.gridRow = row + 1;
        a.style.gridColumn = (back && last ? 1 : from) + ' / span ' + span;
        a.href = r.press ? '/arts/museum/press/' : '#' + r.slug;
        if (r.press) tr(el('span', 'mz-cn', a), ['Press room', 'Salle de presse', 'قاعة الصحافة']);
        else {
          a.style.setProperty('--wall', r.wall);
          el('b', '', a).textContent = i + 1;
          el('span', 'mz-cn', a).textContent = r.name;
        }
        if (!i) el('u', 'in', a);
        if (!last) el('u', at === cols - 1 ? 'down' : back ? 'start' : 'end', a);
      });
    }
    draw();
    if (wide.addEventListener) wide.addEventListener('change', draw);

    // Rooms
    var host = box.querySelector('.mz-rooms'), near = watcher(null, '500px 0px', function (sec) {
      var io = watcher(sec.querySelector('.mz-wall'), '0px 700px', load);
      [].forEach.call(sec.querySelectorAll('img'), function (im) { io.observe(im); });
    });
    host.innerHTML = '';
    rooms.forEach(function (r, n) {
      var s = el('section', 'mz-room' + (pale(r.wall) ? ' pale' : ''), host);
      s.id = r.slug;
      s.style.setProperty('--wall', r.wall);
      el('div', 'mz-cornice', s);
      var w = el('div', 'mz-wall', s);
      w.tabIndex = 0;
      var intro = el('div', 'mz-sign', w);
      tr(el('span', 'mz-no', intro), ['Room ' + (n + 1), 'Salle ' + (n + 1), 'القاعة ' + (n + 1)]);
      var h = el('h2', '', intro);
      h.id = 'mz-h-' + r.slug;
      h.textContent = r.name;
      s.setAttribute('aria-labelledby', h.id);
      txt(el('p', '', intro), r.intro || '');
      tr(el('span', 'mz-n1', intro), [count(r.items.length, 'piece', 'pieces'), count(r.items.length, 'œuvre', 'œuvres'), 'الأعمال: ' + r.items.length]);
      r.items.forEach(function (x, i) {
        x.r = r;
        var b = el('button', 'mz-hang', w);
        b.type = 'button';
        picture(b, x.it, 800, r.frame);
        card(b, r, x.it);
        b.addEventListener('click', function () { openView(r.items, i, closeUp, r.wall, b); });
      });
      var f = el('div', 'mz-floor', s);
      if (r.items.length > 1) {
        var bar = el('div', 'mz-walk', f);
        [[-1, '←', ['Walk back', 'Revenir', 'ارجع']], [1, '→', ['Walk on', 'Avancer', 'تقدّم']]].forEach(function (b) {
          var k = el('button', '', bar);
          k.type = 'button';
          k.innerHTML = '<span aria-hidden="true">' + b[1] + '</span>';
          k.setAttribute('aria-label', b[2][['en', 'fr', 'ar'].indexOf(lang())]);
          k.addEventListener('click', function () {      // the arrows point to the left and right of the wall, in any language
            w.scrollBy({ left: b[0] * w.clientWidth * .8, behavior: calm ? 'auto' : 'smooth' });
          });
        });
      }
      near.observe(s);
    });
    box.classList.add('ready');
    var want = decodeURIComponent(location.hash.slice(1));
    if (want && document.getElementById(want)) document.getElementById(want).scrollIntoView();
  }

  // ---------- the press room ----------
  function press(g, c, notes) {
    var all = [], themes = [];
    c.caricatures.forEach(function (t) {
      if (t.lock && !t.lock.open) return;            // a theme with a password stays in its page
      var items = (g[t.slug] || {}).items || [];
      if (!items.length) return;
      themes.push({ slug: t.slug, name: t.name, n: items.length, last: newest(items), i: themes.length });
      items.forEach(function (it) { all.push({ it: it, i: all.length, t: t }); });
    });
    all.sort(byDate);
    themes.sort(function (a, b) { return a.last === b.last ? a.i - b.i : a.last < b.last ? 1 : -1; });
    tr(box.querySelector('.mz-count'), [count(all.length, 'clipping', 'clippings') + ', newest first', count(all.length, 'coupure', 'coupures') + ', les plus récentes d’abord', 'القصاصات: ' + all.length + '، الأحدث أولًا']);

    function note(it) { var n = it.note || notes[it.src] || ''; return n === '-' ? '' : n; }
    // Headline: his title, otherwise his caption, otherwise the first sentence of the note
    function article(it) {
      var t = title(it), cap = (it.caption || '').trim(), n = note(it), first;
      if (t) return { h: t, deck: cap, body: n };
      if (cap) return { h: cap, deck: '', body: n };
      first = (/^.{12,90}?[.?!](?=\s)/.exec(n) || [''])[0];
      return { h: first.replace(/\.$/, ''), deck: '', body: n.slice(first.length).trim() };
    }
    // Cut with scissors: nearly straight, never quite. Same clipping, same cut, at every visit.
    function cut(seed) {
      var s = seed, p = [];
      function r(m) { s = (s * 1103515245 + 12345) & 0x7fffffff; return (s / 0x7fffffff * m).toFixed(1); }
      function side(f, n) { for (var i = 0; i < n; i++) p.push(f(Math.round(i / n * 100), r(6))); }
      side(function (a, d) { return a + '% ' + d + 'px'; }, 3);
      side(function (a, d) { return 'calc(100% - ' + d + 'px) ' + a + '%'; }, 4);
      side(function (a, d) { return (100 - a) + '% calc(100% - ' + d + 'px)'; }, 3);
      side(function (a, d) { return d + 'px ' + (100 - a) + '%'; }, 4);
      return 'polygon(' + p.join(',') + ')';
    }
    function sheet(parent, x, full) {
      var it = x.it, a = article(it), seed = hash(it.src);
      var p = el('span', 'cl-paper f' + seed % 3 + ' p' + (seed >> 3) % 3, parent);
      if (!full) p.style.clipPath = cut(seed);
      var top = el('span', 'cl-top', p);
      el('b', '', top).textContent = x.t.name;
      tr(el('time', '', top), when(it.src));
      if (a.h) txt(el(full ? 'h2' : 'strong', 'cl-h', p), a.h);
      if (a.deck) txt(el('span', 'cl-deck', p), a.deck);
      var im = el('img', 'wait', el('span', 'cl-pic', p));
      im.alt = it.alt || '';
      im.decoding = 'async';
      im.setAttribute('data-src', sized(it.src, full ? 1600 : 800));
      tr(el('span', 'cl-credit', p), ['Drawing by AI, idea by Karim Ben Khalifa', 'Dessin par IA, idée de Karim Ben Khalifa', 'رسم بالذكاء الاصطناعي، فكرة كريم بن خليفة']);
      if (a.body) txt(el('span', 'cl-body', p), a.body);
      return p;
    }
    function unfold(st, x) {
      var a = el('a', 'mz-link', sheet(st, x, true));
      a.href = '/caricatures/' + x.t.slug + '/#img=' + encodeURIComponent(fileKey(x.it.src));
      tr(a, ['Open it in Caricatures', 'L’ouvrir dans Caricatures', 'افتحه في الكاريكاتير']);
    }

    var bar = box.querySelector('.pr-index'), table = box.querySelector('.pr-table'), end = box.querySelector('.pr-end');
    var list = [], shown = 0, cols = [], io = watcher(null, '600px 0px', load), LOT = 12;
    function setCols() {
      var n = table.clientWidth > 1020 ? 3 : table.clientWidth > 640 ? 2 : 1;
      if (cols.length === n) return false;
      table.innerHTML = '';
      cols = [];
      for (var i = 0; i < n; i++) cols.push(el('div', '', table));
      return true;
    }
    function more(n) {
      list.slice(shown, shown + n).forEach(function (x, j) {
        var at = shown + j, seed = hash(x.it.src), b = el('button', 'cl', cols[at % cols.length]);
        b.type = 'button';
        b.style.setProperty('--r', ((seed >> 5) % 25 - 12) / 10 + 'deg');
        sheet(b, x);
        b.addEventListener('click', function () { openView(list, at, unfold, '', b); });
        io.observe(b.querySelector('img'));
      });
      shown = Math.min(list.length, shown + n);
      end.hidden = shown >= list.length;
    }
    function pick(slug) {
      list = slug ? all.filter(function (x) { return x.t.slug === slug; }) : all;
      [].forEach.call(bar.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-s') === slug ? 'true' : 'false'); });
      cols = []; shown = 0;
      setCols();
      more(LOT);
    }
    [{ slug: '', n: all.length }].concat(themes).forEach(function (t) {
      var b = el('button', '', bar), nm = el('span', '', b);
      b.type = 'button';
      b.setAttribute('data-s', t.slug);
      if (t.slug) nm.textContent = t.name; else tr(nm, ['Front page', 'À la une', 'الصفحة الأولى']);
      var k = el('small', '', b); k.textContent = t.n; k.setAttribute('translate', 'no');
      b.addEventListener('click', function () {
        history.replaceState(null, '', t.slug ? '#' + t.slug : location.pathname);
        pick(t.slug);
      });
    });
    window.addEventListener('resize', function () { var n = shown; if (setCols()) { shown = 0; more(n); } });
    var want = location.hash.slice(1);
    pick(themes.some(function (t) { return t.slug === want; }) ? want : '');
    if (window.IntersectionObserver) new IntersectionObserver(function (es) {
      if (es[0].isIntersecting) grow();
    }, { rootMargin: '900px 0px' }).observe(end);
    else more(1e4);
    function grow() {      // goes on until the end of the page is out of reach again
      if (shown >= list.length) return;
      more(LOT);
      requestAnimationFrame(function () { if (end.getBoundingClientRect().top < innerHeight + 900) grow(); });
    }
    box.classList.add('ready');
  }

  // Always in sight, in the corner: back to the plan (from the press room too)
  var home = el('a', 'mz-home', document.body), top = document.getElementById('mz-plan-top');
  home.href = top ? '#mz-plan-top' : '/arts/museum/#mz-plan-top';
  home.innerHTML = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 3h18v18H3zM3 11h7M14 11h7M12 3v4M12 15v6"/></svg>';
  home.setAttribute('aria-label', ['Museum plan', 'Plan du musée', 'مخطط المتحف'][['en', 'fr', 'ar'].indexOf(lang())]);
  tr(el('span', '', home), ['Plan', 'Plan', 'المخطط']);
  if (top) home.addEventListener('click', function (e) {
    e.preventDefault();
    history.replaceState(null, '', location.pathname);
    top.scrollIntoView({ behavior: calm ? 'auto' : 'smooth' });
    var a = top.querySelector('a');
    if (a) a.focus({ preventScroll: true });
  });

  Promise.all([get(D + 'galleries.json', 30000), get(D + 'categories.json', 30000),
    PRESS ? get(RAW + 'caricature-notes/notes.json', 4000) : get(D + 'museum.json', 8000),
    PRESS ? null : get(RAW + 'museum-labels/labels.json', 4000), get(RAW + 'museum-labels/titles.json', 4000),
    PRESS ? null : get(RAW + 'caricature-notes/notes.json', 4000)]).then(function (r) {
    TITLES = r[4] || {};
    if (!r[0] || !r[1]) {
      tr(box.querySelector('.mz-count'), ['The museum could not open. Check the connection and reload the page.', 'Le musée n’a pas pu ouvrir. Vérifie la connexion et recharge la page.', 'تعذّر فتح المتحف. تحقّق من الاتصال وأعد تحميل الصفحة.']);
      return;
    }
    if (PRESS) press(r[0], r[1], r[2] || {}); else museum(r[0], r[1], r[2] || {}, r[3] || {}, r[5] || {});
  });
})();
