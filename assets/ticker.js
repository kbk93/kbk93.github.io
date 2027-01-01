// News-channel style ticker under the header, on every page.
// It scrolls, in a loop: the date and time in Tunisia, the latest things added
// to the site, then fresh headlines, with the time coming back between them.
// Everything is worked out in the visitor's browser from the site's own data
// files (build/data/*.json, kept up to date by /admin/), the repo's public
// history on GitHub (to spot new pages, collections, themes and categories) and
// the same news feeds as the News page. Nothing is stored in the repo and
// Claude is not involved.
(function () {
  var header = document.querySelector('.site-header');
  if (!header || document.querySelector('.ticker')) return;

  var SPEED = 55;          // pixels per second: readable, like a news channel
  var NEW_DAYS = 21;       // "new" means added in the last 3 weeks
  var MAX_NEW = 12, PER_FEED = 3, CHUNK = 3;
  var CACHE_MIN = 15;

  // Where each gallery lives, and its name
  var GALLERIES = {
    palestine: ['Arts · Palestine', '/arts/palestine/'],
    orient: ['Arts · Orient & miniatures', '/arts/orient/'],
    patterns: ['Arts · Patterns & tiles', '/arts/patterns/'],
    mediterranean: ['Arts · Mediterranean', '/arts/mediterranean/'],
    cubism: ['Arts · Cubism', '/arts/cubism/'],
    dada: ['Arts · Dada & pop', '/arts/dada/'],
    posters: ['Arts · Retro posters', '/arts/posters/'],
    classics: ['Arts · Classics revisited', '/arts/classics/'],
    abstract: ['Arts · Abstract', '/arts/abstract/'],
    sketches: ['Arts · Sketches', '/arts/sketches/'],
    miscarts: ['Arts · Miscellaneous', '/arts/miscarts/'],
    arts: ['Arts', '/arts/'],
    architecture: ['Caricatures · Architecture', '/caricatures/architecture/'],
    politics: ['Caricatures · Politics', '/caricatures/politics/'],
    funny: ['Caricatures · Funny', '/caricatures/funny/'],
    misc: ['Caricatures · Misc', '/caricatures/misc/'],
    social: ['Caricatures · Social', '/caricatures/social/'],
    it: ['Caricatures · IT', '/caricatures/it/'],
    work: ['Caricatures · Work', '/caricatures/work/'],
    huh: ['Caricatures · Huh!', '/caricatures/huh/'],
    junk: ['Caricatures · Junk', '/caricatures/junk/']
  };
  // Headlines: same feeds as the News page (English ones, so they read left to right)
  var FEEDS = [
    { name: 'Al Jazeera', url: 'https://www.aljazeera.com/xml/rss/all.xml' },
    { name: 'BBC', url: 'https://feeds.bbci.co.uk/news/world/rss.xml' },
    { name: 'The Verge', url: 'https://www.theverge.com/rss/index.xml' }
  ];
  var RELAYS = ['https://api.allorigins.win/raw?url=', 'https://corsproxy.io/?url='];
  var JSON_API = 'https://api.rss2json.com/v1/api.json?rss_url=';

  // ---------- Language ----------
  // The fixed words and the clock are written here in the visitor's language
  // (the one picked with EN / FR / عربي, remembered as "kbk-lang" by site.js) and
  // kept away from the translator. In Arabic the bar reads and scrolls right to left.
  var TXT = {
    en: { live: 'LIVE', city: 'Tunis', fresh: 'New on the site', news: 'News', pause: 'Pause', play: 'Play', locale: 'en-GB',
          welcome: "Welcome to Karim's corner: arts, caricatures, videos and articles." },
    fr: { live: 'DIRECT', city: 'Tunis', fresh: 'Nouveau sur le site', news: 'Actualités', pause: 'Pause', play: 'Lecture', locale: 'fr-FR',
          welcome: 'Bienvenue dans le coin de Karim : arts, caricatures, vidéos et articles.' },
    ar: { live: 'مباشر', city: 'تونس', fresh: 'جديد الموقع', news: 'أخبار', pause: 'إيقاف', play: 'تشغيل', locale: 'ar-TN-u-nu-latn',
          welcome: 'مرحبا بكم في ركن كريم: فنون، كاريكاتير، فيديوهات ومقالات.' }
  };
  function getLang() {
    try { var v = localStorage.getItem('kbk-lang'); if (TXT[v]) return v; } catch (e) {}
    return 'en';
  }
  var lang = getLang(), L = TXT[lang];

  // ---------- The bar ----------
  var bar = document.createElement('div');
  bar.className = 'ticker';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Latest');
  bar.innerHTML =
    '<span class="ticker-tag notranslate"></span>' +
    '<div class="ticker-view"><div class="ticker-track"></div></div>' +
    '<button class="ticker-btn" type="button" aria-label="Pause" aria-pressed="false">' +
    '<span class="i-pause">&#10073;&#10073;</span><span class="i-play">&#9654;</span></button>';
  header.parentNode.insertBefore(bar, header.nextSibling);
  var view = bar.querySelector('.ticker-view');
  var track = bar.querySelector('.ticker-track');
  var btn = bar.querySelector('.ticker-btn');

  var paused = false;
  try { paused = localStorage.getItem('kbk-ticker') === 'paused'; } catch (e) {}
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) paused = true;
  function setPaused(p) {
    paused = p;
    bar.classList.toggle('paused', p);
    btn.setAttribute('aria-pressed', p ? 'true' : 'false');
    btn.setAttribute('aria-label', p ? L.play : L.pause);
    try { localStorage.setItem('kbk-ticker', p ? 'paused' : 'on'); } catch (e) {}
  }
  function applyLang() {
    L = TXT[lang];
    bar.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    bar.setAttribute('lang', lang);
    bar.querySelector('.ticker-tag').textContent = L.live;
    btn.setAttribute('aria-label', paused ? L.play : L.pause);
  }
  applyLang();
  setPaused(paused);
  btn.addEventListener('click', function () { setPaused(!paused); });

  // ---------- Date and time in Tunisia ----------
  function tunisNow() {
    var d = new Date();
    var date = d.toLocaleDateString(L.locale, { timeZone: 'Africa/Tunis', weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    var time = d.toLocaleTimeString(L.locale, { timeZone: 'Africa/Tunis', hour: '2-digit', minute: '2-digit', hour12: false });
    return L.city + ' · ' + date + ' · ' + time;
  }
  function refreshClocks() {
    var t = tunisNow();
    track.querySelectorAll('.tk-clock-txt').forEach(function (s) { if (s.textContent !== t) s.textContent = t; });
  }
  setInterval(refreshClocks, 10000);

  // ---------- What's new on the site ----------
  function cached(key, maxMin) {
    try {
      var c = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (c && Date.now() - c.at < maxMin * 60000) return c.items;
    } catch (e) {}
    return null;
  }
  function keep(key, items) {
    try { sessionStorage.setItem(key, JSON.stringify({ at: Date.now(), items: items })); } catch (e) {}
  }
  function getJson(u) {
    return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { return null; });
  }
  // Images added from /admin/ carry their date in the file name: name-YYYYMMDD-HHMMSS
  function dateFromSrc(src) {
    var m = /-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})/.exec(src || '');
    return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime() : 0;
  }
  function day(s) { var t = new Date((s || '') + 'T12:00:00').getTime(); return isNaN(t) ? 0 : t; }

  // ---------- New pages, collections, themes, categories ----------
  // Read from the repo's public history (GitHub API, no key): every page added in
  // the last weeks, with the day it first appeared. Each commit is looked at once
  // per visitor and remembered in their browser, so the API is barely used.
  var API = 'https://api.github.com/repos/kbk93/kbk93.github.io';
  var MAX_DETAILS = 12, REPO_MIN = 30;
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function api(u) {
    return fetch(API + u, { headers: { Accept: 'application/vnd.github+json' } })
      .then(function (r) { if (!r.ok) throw 0; return r.json(); });
  }
  function kindOf(dirs) {
    if (dirs.length === 1) return 'New page';
    return ({
      arts: 'Arts · new collection',
      caricatures: 'Caricatures · new theme',
      articles: 'Articles · new category',
      videos: 'My videos · new theme',
      alhamdulillah: 'و الحمد لله · new section'
    })[dirs[0]] || 'New page';
  }
  function pageInfo(path) {
    // The page itself gives its name; gone or redirecting pages are left out
    return fetch('/' + path, { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) return null;
      return r.text().then(function (h) {
        var d = new DOMParser().parseFromString(h, 'text/html');
        if (d.querySelector('meta[http-equiv="refresh" i]')) return null;
        var h1 = d.querySelector('h1');
        var t = h1 ? (h1.getAttribute('data-t-' + lang) || h1.textContent) : (d.title || '').split(' – ')[0];
        t = (t || '').replace(/\s+/g, ' ').trim();
        return t || null;
      });
    }).catch(function () { return null; });
  }
  function loadRepo() {
    var c = lsGet('ticker:repo');
    if (c && c.lang === lang && Date.now() - c.at < REPO_MIN * 60000) return Promise.resolve(c.items);
    var since = new Date(Date.now() - NEW_DAYS * 86400000).toISOString();
    return api('/commits?per_page=100&since=' + since).then(function (list) {
      var known = lsGet('ticker:commits') || {};
      // Images and articles sent from /admin/ are already read from the data files
      var todo = list.filter(function (x) { return !/^Admin:/.test(x.commit.message) && !(x.sha in known); }).slice(0, MAX_DETAILS);
      return Promise.all(todo.map(function (x) {
        return api('/commits/' + x.sha).then(function (d) {
          known[x.sha] = (d.files || []).filter(function (f) {
            return f.status === 'added' && /\/index\.html$/.test(f.filename) && !/^(admin|manage|build|assets|uploads)\//.test(f.filename);
          }).map(function (f) { return f.filename; });
        }).catch(function () {});
      })).then(function () {
        var kept = {}, first = {};
        list.forEach(function (x) {
          if (!known[x.sha]) return;
          kept[x.sha] = known[x.sha];
          // Newest first: the last one seen is the day the page appeared
          known[x.sha].forEach(function (p) { first[p] = new Date(x.commit.author.date).getTime(); });
        });
        lsSet('ticker:commits', kept);
        var paths = Object.keys(first).sort(function (a, b) { return first[b] - first[a]; }).slice(0, MAX_NEW * 2);
        return Promise.all(paths.map(function (p) {
          return pageInfo(p).then(function (title) {
            if (!title) return null;
            var dirs = p.split('/').slice(0, -1);
            return { t: first[p], kind: kindOf(dirs), title: title, link: '/' + dirs.join('/') + '/' };
          });
        }));
      });
    }).then(function (items) {
      items = items.filter(Boolean);
      lsSet('ticker:repo', { at: Date.now(), lang: lang, items: items });
      return items;
    }).catch(function () { return (c && c.items) || []; });
  }

  function loadNew() {
    var c = cached('ticker:new3', CACHE_MIN);
    if (c) return Promise.resolve(c);
    return Promise.all([
      getJson('/build/data/posts.json'),
      getJson('/build/data/videos.json'),
      getJson('/build/data/galleries.json'),
      loadRepo(),
      getJson('/build/data/categories.json'),
      // short titles written by the free robot for the images posted without one (build/museum_labels.py)
      Promise.race([getJson('https://raw.githubusercontent.com/kbk93/kbk93.github.io/museum-labels/titles.json'), new Promise(function (ok) { setTimeout(ok, 4000); })]).catch(function () {})
    ]).then(function (r) {
      var named = r[5] || {}, out = [], cats = r[4] || {}, hidden = {};
      // private themes (password): never announced, neither their page nor their images
      (cats.caricatures || []).forEach(function (x) { if (x.lock) { hidden['/caricatures/' + x.slug + '/'] = 1; delete GALLERIES[x.slug]; } });
      // themes and collections added later from /admin/
      (cats.caricatures || []).forEach(function (x) { if (!x.lock && !GALLERIES[x.slug]) GALLERIES[x.slug] = ['Caricatures · ' + x.name, '/caricatures/' + x.slug + '/']; });
      (cats.arts || []).forEach(function (x) { if (!GALLERIES[x.slug]) GALLERIES[x.slug] = ['Arts · ' + x.name, '/arts/' + x.slug + '/']; });
      (r[0] || []).forEach(function (p) {
        var deen = p.section === 'deen';
        out.push({
          t: day(p.date),
          kind: deen ? 'و الحمد لله' : 'Article',
          title: p.title,
          link: (deen ? '/alhamdulillah/' : '/articles/') + p.slug + '/'
        });
      });
      var vcats = (cats.videos || []).map(function (x) { return x.slug; });
      (r[1] || []).forEach(function (v) {
        out.push({ t: day(v.date), kind: 'Video', title: v.title, link: '/videos/' + (vcats.indexOf(v.category) >= 0 ? v.category + '/' : '') });
      });
      var g = r[2] || {};
      Object.keys(g).forEach(function (k) {
        var where = GALLERIES[k];
        if (!where || !g[k] || !g[k].items) return;
        g[k].items.slice(0, 10).forEach(function (it) {
          var t = dateFromSrc(it.src);
          if (t) out.push({ t: t, kind: where[0], title: strip(it.caption) || it.title || named[it.src] || 'New image', link: where[1] });
        });
      });
      // New pages: articles already listed above keep their own label
      var seen = {};
      out.forEach(function (x) { seen[x.link] = 1; });
      (r[3] || []).forEach(function (x) { if (!seen[x.link]) { seen[x.link] = 1; out.push(x); } });
      var since = Date.now() - NEW_DAYS * 86400000;
      out = out.filter(function (x) { return x.t >= since && x.title && x.link.indexOf('/arts/inspirations/') !== 0 && !hidden[x.link]; });  // Inspirations is private
      out.sort(function (a, b) { return b.t - a.t; });
      out = out.slice(0, MAX_NEW);
      keep('ticker:new3', out);
      return out;
    });
  }

  // ---------- Headlines ----------
  function strip(t) { return (t || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }
  function fromXml(text) {
    var doc = new DOMParser().parseFromString(text, 'text/xml');
    var nodes = doc.querySelectorAll('item');
    if (!nodes.length) nodes = doc.getElementsByTagName('entry');
    var out = [];
    Array.prototype.forEach.call(nodes, function (n) {
      var x = n.getElementsByTagName('title')[0];
      var title = strip(x ? x.textContent : '');
      var link = '', links = n.getElementsByTagName('link');
      for (var i = 0; i < links.length; i++) {
        var rel = links[i].getAttribute('rel');
        if (!rel || rel === 'alternate') { link = links[i].getAttribute('href') || links[i].textContent; break; }
      }
      if (title && link) out.push({ title: title, link: link.trim() });
    });
    return out;
  }
  function loadFeed(f) {
    // Shares the News page's cache, so moving around the site doesn't reload feeds
    var c = cached('news:' + f.url, CACHE_MIN);
    if (c && c.length) return Promise.resolve(c);
    function relay(i) {
      if (i >= RELAYS.length) {
        return fetch(JSON_API + encodeURIComponent(f.url)).then(function (r) { return r.json(); }).then(function (d) {
          if (d.status !== 'ok') throw 0;
          return d.items.map(function (it) { return { title: strip(it.title), link: it.link }; });
        });
      }
      return fetch(RELAYS[i] + encodeURIComponent(f.url))
        .then(function (r) { if (!r.ok) throw 0; return r.text(); })
        .then(function (t) { var it = fromXml(t); if (!it.length) throw 0; return it; })
        .catch(function () { return relay(i + 1); });
    }
    return relay(0).then(function (items) { return items; }).catch(function () { return []; });
  }
  function loadNews() {
    var c = cached('ticker:news', CACHE_MIN);
    if (c) return Promise.resolve(c);
    return Promise.all(FEEDS.map(loadFeed)).then(function (lists) {
      // Interleave the feeds: one headline from each in turn
      var out = [];
      for (var i = 0; i < PER_FEED; i++) {
        lists.forEach(function (l, j) {
          if (l[i]) out.push({ kind: FEEDS[j].name, title: l[i].title, link: l[i].link, ext: true });
        });
      }
      if (out.length) keep('ticker:news', out);
      return out;
    });
  }

  // ---------- Building the loop ----------
  var data = { fresh: [], news: [] };
  var pending = null, builtAt = 0;

  function el(tag, cls, txt) {
    var x = document.createElement(tag);
    if (cls) x.className = cls;
    if (txt) x.textContent = txt;
    return x;
  }
  function clock() {
    var s = el('span', 'tk-item tk-clock');
    s.appendChild(el('span', 'tk-ico', '🕒'));
    s.appendChild(el('span', 'tk-clock-txt notranslate', tunisNow()));
    return s;
  }
  function label(txt, cls) { return el('span', 'tk-label notranslate ' + cls, txt); }
  function item(x) {
    var a = el('a', 'tk-item');
    a.href = x.link;
    if (x.ext) { a.target = '_blank'; a.rel = 'noopener'; }
    a.appendChild(el('span', 'tk-kind', x.kind));
    var t = el('span', 'tk-title', x.title);
    if (/[؀-ۿ]/.test(x.title)) t.setAttribute('dir', 'auto');
    a.appendChild(t);
    return a;
  }
  function chunks(list) {
    var out = [];
    for (var i = 0; i < list.length; i += CHUNK) out.push(list.slice(i, i + CHUNK));
    return out;
  }
  // Time, then 3 new things, time, 3 headlines, time, 3 new things...
  function sequence() {
    var seq = el('div', 'tk-seq');
    var A = chunks(data.fresh), B = chunks(data.news);
    var n = Math.max(A.length, B.length);
    function add(group, lab, cls) {
      seq.appendChild(clock());
      seq.appendChild(label(lab, cls));
      group.forEach(function (x) { seq.appendChild(item(x)); });
    }
    for (var i = 0; i < n; i++) {
      if (A[i]) add(A[i], L.fresh, 'tk-new');
      if (B[i]) add(B[i], L.news, 'tk-news');
    }
    if (!n) {
      seq.appendChild(clock());
      seq.appendChild(el('span', 'tk-item notranslate', L.welcome));
    }
    return seq;
  }
  function build() {
    pending = null; builtAt = Date.now();
    track.innerHTML = '';
    var one = sequence();
    track.appendChild(one);
    // Repeat the sequence until it is wider than the screen, then double it for a seamless loop
    var reps = 1;
    while (one.offsetWidth * reps < view.offsetWidth && reps < 6) { track.appendChild(sequence()); reps++; }
    var half = track.innerHTML;
    track.innerHTML = half + half;
    Array.prototype.slice.call(track.children, reps).forEach(function (c) { c.setAttribute('aria-hidden', 'true'); });
    var w = track.scrollWidth / 2;
    track.style.animationDuration = Math.max(20, w / SPEED) + 's';
    track.classList.remove('run'); void track.offsetWidth; track.classList.add('run');
  }
  // New data arriving waits for the end of the current loop, so the text never jumps
  track.addEventListener('animationiteration', function () { if (pending) build(); });
  function update(key, list) {
    data[key] = list || [];
    // Right after a (re)build the text has barely moved: rebuild at once
    if (!track.firstChild || Date.now() - builtAt < 5000) return build();
    pending = true;
  }

  build();
  loadNew().then(function (l) { update('fresh', l); }).catch(function () {});
  loadNews().then(function (l) { update('news', l); }).catch(function () {});
  // Fresh headlines every 15 minutes for visitors who stay
  setInterval(function () {
    try { sessionStorage.removeItem('ticker:news'); } catch (e) {}
    loadNews().then(function (l) { update('news', l); });
  }, CACHE_MIN * 60000);
  // Language picked with EN / FR / عربي: redo the bar in that language
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-gt-lang]') : null;
    if (!a) return;
    setTimeout(function () {
      var l = getLang();
      if (l !== lang) { lang = l; applyLang(); build(); }
    }, 50);
  });
  var lastW = window.innerWidth;
  window.addEventListener('resize', function () { if (Math.abs(window.innerWidth - lastW) > 80) { lastW = window.innerWidth; build(); } });
})();
