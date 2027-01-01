// Press review (/read/press-review/): the day's articles, each with its own press picture, on tech, AI, financial
// rigour, Islam, world news, Palestine, graphic arts and architecture, then a newspaper's 5 latest cartoons. Nothing is generated, nothing is stored on GitHub, nobody has to update it: the
// visitor's browser reads the news sites' public feeds and shows their pictures, with the source and a link.
// Fast: all the sources are asked at once, straight from the site when it allows it, through a free relay when it
// is slow or refuses; pictures come resized by wsrv.nl (free), or straight from the news site if that fails.
// To add a source: a line in TOPICS. wp = address of a WordPress site; rss = a feed with pictures.
// cats = one category of that site, with its sub-categories; not = subjects left out; cartoon = whole drawing, uncropped.
(function () {
  'use strict';
  var root = document.getElementById('press-review');
  if (!root) return;
  var PER = 3, SPARE = 5, KEY = 'press-review-v2', KEEP = 20 * 60000, OPENED = Date.now();
  var PAL = /palestin|gaza|west bank|jerusalem|aqsa|rafah|khan younis|jenin|nablus|hebron|ramallah|settler|settlement/i;
  var SKIP = /\b(deals?|black friday|pricing|podcast|quiz|horoscope|sponsored|webinar|the download|basket|football|handball|ligue [12]|supercoupe|droits tv|mots crois)/i;

  var NUDE = /\bnud(e|es|ity)\b|erotic|naked|\bsex|lingerie|tattoo/i;
  var TUN = /tunis|\bTRE\b|تونس/i;
  var MONEY = /animal spirits|talk your book|ask the compound|crypto|bitcoin|\bbet(s|ting)?\b|casino|meilleure? |comparatif|code promo|parrainage/i;

  var TOPICS = [
    { name: ['Tech', 'Tech', 'تقنية'], from: [
      { n: 'SiliconANGLE', wp: 'https://siliconangle.com' }, { n: '9to5Google', wp: 'https://9to5google.com' }, { n: 'MIT Technology Review', wp: 'https://www.technologyreview.com' }] },
    { name: ['AI', 'AI', 'الذكاء الاصطناعي'], from: [
      { n: 'The Decoder', wp: 'https://the-decoder.com' }, { n: 'AI News', wp: 'https://www.artificialintelligence-news.com' }] },
    { name: ['Financial rigour', 'Rigueur financière', 'الانضباط المالي'], from: [
      { n: 'A Wealth of Common Sense', wp: 'https://awealthofcommonsense.com', not: MONEY }, { n: 'Avenue des investisseurs', wp: 'https://avenuedesinvestisseurs.fr', l: 'fr', not: MONEY }, { n: 'Of Dollars And Data', wp: 'https://ofdollarsanddata.com', not: MONEY }] },
    { name: ['Islam', 'Islam', 'الإسلام'], from: [
      { n: 'MuslimMatters', wp: 'https://muslimmatters.org' }, { n: 'Islam21c', wp: 'https://www.islam21c.com' }, { n: '5Pillars', wp: 'https://5pillarsuk.com' }] },
    { name: ['News', 'Actualités', 'أخبار العالم'], from: [
      { n: 'القدس العربي', wp: 'https://www.alquds.co.uk', cats: 38704, l: 'ar', not: TUN }, { n: 'Le Courrier de l’Atlas', wp: 'https://www.lecourrierdelatlas.com', cats: 107, l: 'fr', not: TUN }, { n: 'Global Voices', wp: 'https://globalvoices.org', not: TUN }] },
    { name: ['Palestine', 'Palestine', 'فلسطين'], from: [
      { n: 'The Palestine Chronicle', wp: 'https://www.palestinechronicle.com' }, { n: 'Middle East Monitor', wp: 'https://www.middleeastmonitor.com', only: PAL }, { n: 'Mondoweiss', wp: 'https://mondoweiss.net', only: PAL }] },
    { name: ['Graphic arts', 'Arts graphiques', 'فنون الغرافيك'], from: [
      { n: 'PRINT', wp: 'https://www.printmag.com', not: NUDE }, { n: 'Design You Trust', wp: 'https://designyoutrust.com', not: NUDE }, { n: 'Colossal', wp: 'https://www.thisiscolossal.com', not: NUDE }] },
    { name: ['Architecture', 'Architecture', 'عمارة'], from: [
      { n: 'ArchDaily', rss: 'https://feeds.feedburner.com/Archdaily' }, { n: 'Dezeen', wp: 'https://www.dezeen.com' }, { n: 'designboom', wp: 'https://www.designboom.com', path: /\/architecture\// }] },
    { name: ['5 press cartoons', '5 caricatures de presse', '5 رسوم كاريكاتير من الصحافة'], count: 5, cartoon: true, from: [
      { n: 'القدس العربي', wp: 'https://www.alquds.co.uk', cats: 38722, l: 'ar', cartoon: true }] }
  ];
  var T = {
    wait: ['Give me a few seconds. I am going round the newspapers for today’s news: tech, AI, financial rigour, Islam, world news, Palestine, graphic arts and architecture, then 5 cartoons. The pictures come from the news sites themselves. Touch a title to read the full article there.',
      'Quelques secondes. Je fais le tour des journaux pour les nouvelles du jour : la tech, l’AI, la rigueur financière, l’islam, l’actualité, la Palestine, les arts graphiques et l’architecture, puis 5 caricatures. Les images viennent des sites de presse. Touche un titre pour lire l’article en entier chez eux.',
      'بضع ثوانٍ فقط. أجول بين الصحف بحثًا عن أخبار اليوم: التقنية والذكاء الاصطناعي والانضباط المالي والإسلام وأخبار العالم وفلسطين وفنون الغرافيك والعمارة، ثم 5 رسوم كاريكاتير. الصور من المواقع الإخبارية نفسها. المس عنوانًا لتقرأ المقال كاملًا هناك.'],
    ready: ['It’s ready. # articles to read.', 'C’est prêt. # articles à lire.', 'جاهز. عدد المقالات: #.'],
    fail: ['The news sites can’t be reached right now. Reload the page in a moment.', 'Les sites de presse ne répondent pas pour l’instant. Recharge la page dans un moment.', 'المواقع الإخبارية لا تستجيب الآن. أعد تحميل الصفحة بعد قليل.'],
    none: ['No article could be reached for this section right now.', 'Aucun article n’a pu être chargé pour cette rubrique.', 'تعذر تحميل مقالات هذا القسم الآن.'],
    all: ['Whole page', 'Toute la page', 'الصفحة كاملة'], one: ['Article', 'Article', 'مقال']
  };
  var LOC = ['en-GB', 'fr-FR', 'ar-TN-u-nu-latn'];
  function lang() { var l; try { l = localStorage.getItem('kbk-lang'); } catch (e) {} return Math.max(0, ['en', 'fr', 'ar'].indexOf(l)); }
  function el(tag, cls, text) { var n = document.createElement(tag); if (cls) n.className = cls; if (text) n.textContent = text; return n; }
  // Words written here in the three languages: the translator leaves them alone
  var spoken = [];
  function say(n, words, num) {
    n.setAttribute('translate', 'no');
    spoken.push(put); put();
    function put() { var L = lang(); n.textContent = (typeof words === 'function' ? words(L) : words[L]).replace('#', num); n.lang = ['en', 'fr', 'ar'][L]; n.dir = L === 2 ? 'rtl' : 'ltr'; }
    return n;
  }

  // ---------- Text that types itself ----------
  var typeBox = el('p', 'pr-type'), typed = el('span'), typeT = 0, now = null, after = null;
  typeBox.setAttribute('translate', 'no');
  typeBox.setAttribute('role', 'status');
  typeBox.appendChild(typed); typeBox.appendChild(el('i'));
  var typing = false;
  function type(words, num) {
    typing = words === T.wait;
    now = [words, num];
    clearInterval(typeT);
    var L = lang(), t = words[L].replace('#', num), i = 0;
    typeBox.lang = ['en', 'fr', 'ar'][L]; typeBox.dir = L === 2 ? 'rtl' : 'ltr';
    typeBox.setAttribute('aria-label', t);
    typeBox.classList.remove('done');
    // room kept for the whole text, so nothing moves while it is typed
    typeBox.style.minHeight = '';
    typed.textContent = t;
    if (typing) typeBox.style.minHeight = typeBox.offsetHeight + 'px';
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) i = t.length;
    function step() { typed.textContent = t.slice(0, i++); if (i > t.length) { clearInterval(typeT); if (words !== T.wait) typeBox.classList.add('done'); else { typing = false; if (after) { var f = after; after = null; setTimeout(f, 900); } } } }
    step();
    typeT = setInterval(step, 24);
  }

  // ---------- Progress bars ----------
  function bar(cls, label) {
    var b = el('div', 'pr-bar' + (cls ? ' ' + cls : '')), s = el('span'), f = el('b'), p = el('em', '', '0%'), v = 0;
    b.setAttribute('role', 'progressbar'); b.setAttribute('aria-label', label[lang()]); b.setAttribute('translate', 'no');
    b.setAttribute('aria-valuemin', 0); b.setAttribute('aria-valuemax', 100);
    s.appendChild(f); b.appendChild(s); b.appendChild(p);
    return { box: b, get: function () { return v; }, set: function (x) {
      v = Math.max(v, Math.min(100, x));
      f.style.width = v + '%'; p.textContent = Math.floor(v) + '%'; b.setAttribute('aria-valuenow', Math.floor(v));
    } };
  }
  var all = bar('pr-all', T.all), slots = [], finished = false;
  function move(s, v) {
    s.v = Math.max(s.v, v);
    s.bar.set(s.v);
    all.set(slots.reduce(function (a, x) { return a + x.v; }, 0) / slots.length);
    if (!finished && slots.every(function (x) { return x.v >= 100; })) {
      finished = true;
      var n = slots.filter(function (x) { return x.item; }).length;
      // the explanation is typed to its end first; the articles are already on screen
      if (n && typing) after = function () { type(T.ready, n); }; else type(n ? T.ready : T.fail, n);
      setTimeout(function () { all.box.remove(); }, 900);
    }
  }

  // ---------- Reading the sources ----------
  function plain(t) { return (new DOMParser().parseFromString(String(t || ''), 'text/html').body.textContent || '').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(); }
  function cut(t, n) { if (t.length <= n) return t; t = t.slice(0, n); return t.slice(0, Math.max(t.lastIndexOf(' '), n - 25)).replace(/[\s,;:.…]+$/, '') + '…'; }
  function get(url, ms) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms);
    return fetch(url, { signal: c.signal }).then(function (r) { if (!r.ok) throw new Error('http'); return r.text(); }).finally(function () { clearTimeout(t); });
  }
  // First good answer wins; the next way starts after `gap` ms, or at once when the one before fails
  function race(ways, gap) {
    return new Promise(function (ok, ko) {
      var i = 0, left = ways.length, over = false;
      function next() {
        if (over || i >= ways.length) return;
        var started = false, go = function () { if (!started) { started = true; next(); } };
        var t = setTimeout(go, gap);
        ways[i++]().then(function (v) { clearTimeout(t); if (!over) { over = true; ok(v); } }, function () { clearTimeout(t); if (!--left) ko(new Error('all')); else go(); });
      }
      next();
    });
  }
  function firstImg(h) { var m = /<img[^>]+src=["'](https:[^"']+)["']/i.exec(h || ''); return m ? m[1].replace(/&amp;/g, '&') : ''; }
  function fromWp(t) {
    return JSON.parse(t).map(function (p) {
      var y = p.yoast_head_json && p.yoast_head_json.og_image, m = p._embedded && p._embedded['wp:featuredmedia'];
      var w = (p._embedded && p._embedded['wp:term'] || []).reduce(function (a, l) { return a.concat(l); }, []).filter(function (x) { return x && x.taxonomy === 'category' && !/كاريكاتير/.test(x.name); })[0];
      return { by: w ? plain(w.name) : '', t: plain(p.title && p.title.rendered), s: plain(p.excerpt && p.excerpt.rendered), u: p.link, d: Date.parse(p.date_gmt + 'Z'),
        i: p.jetpack_featured_media_url || (m && m[0] && m[0].source_url) || (y && y[0] && y[0].url) || firstImg(p.content && p.content.rendered) };
    });
  }
  function fromRss(t) {
    var doc = new DOMParser().parseFromString(t, 'text/xml');
    return [].map.call(doc.getElementsByTagName('item'), function (n) {
      function g(k) { var x = n.getElementsByTagName(k)[0]; return x ? x.textContent : ''; }
      function a(k) { var x = n.getElementsByTagName(k)[0]; return x ? x.getAttribute('url') : ''; }
      return { t: plain(g('title')), s: plain(g('description')), u: g('link').trim(), d: Date.parse(g('pubDate')), i: a('enclosure') || a('media:content') || a('media:thumbnail') || firstImg(g('description')) };
    });
  }
  function read(f) {
    var url = f.rss || f.wp + '/wp-json/wp/v2/posts?per_page=12' + (f.cats ? '&categories[terms]=' + f.cats + '&categories[include_children]=true' : '') + '&_embed=wp:featuredmedia' + (f.cartoon ? ',wp:term' : '') + '&_fields=date_gmt,title,link,excerpt,jetpack_featured_media_url,yoast_head_json.og_image,_links,_embedded';
    var u = encodeURIComponent(url), fresh = Date.now() - 21 * 864e5;
    function ok(t) {
      var list = (f.rss ? fromRss : fromWp)(t).filter(function (x) {
        return x.t && /^https?:\/\//.test(x.u) && /^https?:\/\//.test(x.i) && !(x.d < fresh) && !SKIP.test(x.t) && !(f.not && f.not.test(x.t)) && (!f.only || f.only.test(x.t + ' ' + x.s)) && (!f.path || f.path.test(x.u));
      }).map(function (x) { x.s = f.cartoon ? '' : cut(x.s, 170); if (f.cartoon) { x.c = 1; x.n = (x.by ? x.by + ' · ' : '') + f.n; } else x.n = f.n; delete x.by; x.l = f.l || 'en'; return x; });
      if (!list.length) throw new Error('empty');
      return list.sort(function (a, b) { return (b.d || 0) - (a.d || 0); });
    }
    return race([
      function () { return get(url, 9000).then(ok); },
      function () { return get('https://api.allorigins.win/raw?url=' + u, 10000).then(ok); },
      function () { return get('https://api.codetabs.com/v1/proxy/?quest=' + u, 10000).then(ok); },
      function () { return get('https://corsproxy.io/?url=' + u, 10000).then(ok); }
    ], 1500);
  }
  // A topic goes on screen as soon as one source has answered, plus a short moment for the others
  function gather(topic) {
    return new Promise(function (done) {
      var got = topic.from.map(function () { return []; }), left = topic.from.length, over = false, t = 0;
      function end() {
        if (over) return;
        over = true; clearTimeout(t);
        var out = [], seen = {}, k = 0, more = true;
        while (more && out.length < (topic.count || PER) + SPARE) {   // one of each source in turn
          more = false;
          got.forEach(function (l) { var x = l[k]; if (!x) return; more = true; if (!seen[x.t]) { seen[x.t] = 1; out.push(x); } });
          k++;
        }
        done(out);
      }
      topic.from.forEach(function (f, i) {
        read(f).then(function (l) { got[i] = l; if (!t) t = setTimeout(end, 900); }, function () {}).then(function () { if (!--left) end(); });
      });
    });
  }

  // ---------- Pictures, with their real percentage ----------
  function picture(src, tell, whole) {
    var small = 'https://wsrv.nl/?' + (whole ? 'w=1100&we' : 'w=900&h=600&fit=cover&a=attention') + '&output=webp&q=72&url=' + encodeURIComponent(src);
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 9000);
    return fetch(small, { signal: c.signal }).then(function (r) {
      if (!r.ok) throw new Error('http');
      var size = +r.headers.get('content-length') || 60000, n = 0, parts = [], rd = r.body.getReader();
      return (function more() {
        return rd.read().then(function (x) {
          if (x.done) return new Blob(parts, { type: r.headers.get('content-type') || 'image/webp' });
          parts.push(x.value); n += x.value.length; tell(Math.min(.97, n / size));
          return more();
        });
      })();
    }).finally(function () { clearTimeout(t); }).then(function (b) { return show(URL.createObjectURL(b)); }).catch(function () { return show(src); });
  }
  function show(src) {
    return new Promise(function (ok, ko) {
      var i = new Image(), t = setTimeout(function () { ko(new Error('slow')); }, 10000);
      i.alt = ''; i.referrerPolicy = 'no-referrer';
      i.onload = function () { clearTimeout(t); i.naturalWidth > 80 ? ok(i) : ko(new Error('small')); };
      i.onerror = function () { clearTimeout(t); ko(new Error('image')); };
      i.src = src;
    });
  }

  // ---------- The page ----------
  function ago(d) {
    return function (L) {
      if (!d) return '';
      var f = new Intl.RelativeTimeFormat(LOC[L], { numeric: 'auto' }), h = Math.min(0, (d - Date.now()) / 36e5);
      return ' · ' + (h > -1 ? f.format(Math.round(h * 60), 'minute') : h > -24 ? f.format(Math.round(h), 'hour') : f.format(Math.round(h / 24), 'day'));
    };
  }
  function fill(s, spare) {
    var x = spare.shift();
    if (!x) { s.item = null; s.card.remove(); move(s, 100); return; }
    s.item = x;
    s.txt.textContent = '';
    var a = el('a', 'pr-title', x.t), src = el('p', 'pr-from'), name = el('b', '', x.n);
    a.href = s.pic.href = x.u; a.lang = x.l; a.dir = 'auto';
    name.setAttribute('translate', 'no');
    src.appendChild(name); src.appendChild(say(el('span'), ago(x.d)));
    s.txt.appendChild(a);
    if (x.s) { var p = el('p', 'pr-sum', x.s); p.lang = x.l; p.dir = 'auto'; s.txt.appendChild(p); }
    s.txt.appendChild(src);
    move(s, 30);
    picture(x.i, function (part) { move(s, 30 + 70 * part); }, x.c).then(function (img) {
      s.pic.textContent = ''; s.pic.appendChild(img); move(s, 100);
    }, function () { fill(s, spare); });          // no picture: the next article takes its place
  }
  function build(topic) {
    var sec = el('section', 'pr-topic' + (topic.cartoon ? ' pr-toons' : '')), h = el('h2'), grid = el('div', 'pr-grid'), mine = [], n = topic.count || PER;
    h.appendChild(say(el('span'), topic.name));
    sec.appendChild(h); sec.appendChild(grid); root.appendChild(sec);
    for (var i = 0; i < n; i++) {
      var s = { v: 0, item: null, card: el('article', 'pr-card'), pic: el('a', 'pr-pic'), txt: el('div', 'pr-txt'), bar: bar('', T.one) };
      s.pic.target = '_blank'; s.pic.rel = 'noopener'; s.pic.tabIndex = -1;
      s.pic.appendChild(s.bar.box); s.card.appendChild(s.pic); s.card.appendChild(s.txt); grid.appendChild(s.card);
      slots.push(s); mine.push(s);
    }
    return function (items) {
      if (!items.length) sec.appendChild(say(el('p', 'pr-none'), T.none));
      var spare = items.slice(n);
      mine.forEach(function (s, k) { fill(s, items[k] ? { shift: function () { var y = items[k]; if (y) { items[k] = null; return y; } return spare.shift(); } } : spare); });
    };
  }

  root.appendChild(typeBox); root.appendChild(all.box);
  type(T.wait);
  var old = null;
  try { old = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  if (!old || !(Date.now() - old.at < KEEP) || old.lists.length !== TOPICS.length) old = null;
  var places = TOPICS.map(build);
  slots.forEach(function (s) { move(s, 5); });
  Promise.all(TOPICS.map(function (t, i) {
    return (old ? Promise.resolve(old.lists[i]) : gather(t)).then(function (l) { places[i](l.slice()); return l; });
  })).then(function (lists) {
    if (!old && lists.every(function (l) { return l.length; })) try { localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), lists: lists })); } catch (e) {}
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-gt-lang]')) setTimeout(function () { spoken.forEach(function (f) { f(); }); type(now[0], now[1]); }, 40);
  });
  // Links to an article open in a new tab
  root.addEventListener('click', function (e) { var a = e.target.closest('.pr-title'); if (a) { a.target = '_blank'; a.rel = 'noopener'; } });

  // Never an old version nor yesterday's news: checked when the page opens and when one comes back to it
  try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('draw-it') === 0 || k === 'press-review-v1') localStorage.removeItem(k); }); } catch (e) {}
  var mine = (document.querySelector('script[src*="/press-review.js"]') || { src: '' }).src.split('v=')[1];
  function check() {
    if (Date.now() - OPENED > 60 * 60000) return location.reload();
    fetch(location.pathname, { cache: 'no-store' }).then(function (r) { return r.ok ? r.text() : ''; }).then(function (t) {
      var m = /press-review\.js\?v=(\w+)/.exec(t);
      if (!m || !mine || m[1] === mine || sessionStorage.getItem('press-go') === m[1]) return;
      sessionStorage.setItem('press-go', m[1]);
      location.reload();
    }).catch(function () {});
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) check(); });
  check();
})();
