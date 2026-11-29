// Random page (/random/): a new draw every 5 minutes, in the visitor's browser.
// The draw number comes from the clock (one number per 5-minute slot), so every
// visitor gets the same picks during a slot, and nobody has to update anything:
// nothing is stored in the repo, nothing runs on GitHub, Claude is not involved.
// Live parts: YouTube channel feeds and news feeds (read through free relays,
// like the News pages) and Wikipedia's public API.
// To change the games or the YouTube channels, edit the lists below.
(function () {
  var root = document.getElementById('random');
  if (!root) return;

  var SLOT = 5 * 60 * 1000;

  // Games: all hosted on GitHub Pages, which lets other sites show them in a frame,
  // so they play right on this page. c = how to play.
  var GAMES = [
    { n: 'T-Rex Runner', d: 'The little dinosaur from Chrome\'s "no internet" page. Jump over the cacti, duck under the birds.', c: 'Tap the game or press Space to jump.', u: 'https://wayou.github.io/t-rex-runner/', h: 300 },
    { n: 'PAC-MAN', d: 'A faithful remake of the 1980 arcade game, ghosts and all.', c: 'Arrow keys, or swipe on a phone.', u: 'https://masonicgit.github.io/pacman/', h: 620 },
    { n: '2048', d: 'Slide the tiles, merge equal numbers, try to reach 2048.', c: 'Arrow keys, or swipe on the board.', u: 'https://gabrielecirulli.github.io/2048/', h: 640 },
    { n: 'Tetris', d: 'The falling blocks, on a little retro console.', c: 'Arrow keys, or the buttons under the screen.', u: 'https://chvin.github.io/react-tetris/', h: 620 },
    { n: 'Hextris', d: 'Tetris on a spinning hexagon. Harder than it looks.', c: 'Left and right arrows, or tap the sides of the screen.', u: 'https://hextris.io/', h: 600 },
    { n: 'Clumsy Bird', d: 'A Flappy Bird clone. Fly between the pipes without touching them.', c: 'Tap, click or press Space to flap.', u: 'https://ellisonleao.github.io/clumsy-bird/', h: 560 },
    { n: 'A Dark Room', d: 'A text adventure that starts with a cold room and a fire to light, and slowly turns into something much bigger.', c: 'Tap the buttons. Your game is saved in your browser.', u: 'https://doublespeakgames.github.io/adarkroom/', h: 620 },
    { n: 'Astray', d: 'A 3D maze: roll the ball to the exit, level after level.', c: 'Arrow keys (best on a computer).', u: 'https://wwwtyro.github.io/Astray/', h: 520 }
  ];

  // YouTube channels (id = channel id). If a channel can't be read, the next one is tried.
  var FUNNY = [
    { n: 'Mr Bean', id: 'UCkAGrHCLFmlK3H2kd6isipg' },
    { n: 'Dude Perfect', id: 'UCRijo3ddMTht_IHyNSNXpNQ' },
    { n: 'Smosh', id: 'UCY30JRSgfhYXA6i6xX1erWg' }
  ];
  var LEARN = [
    { n: 'Kurzgesagt', id: 'UCsXVk37bltHxD1rDPwtNM8Q' },
    { n: 'Veritasium', id: 'UCHnyfMqiRRG1u-2MsSQLbXA' },
    { n: 'TED-Ed', id: 'UCsooa4yRKGN_zEE8iknghZA' },
    { n: 'Vsauce', id: 'UC6nSFpj9HTCZ5t-N3Rm3-HA' },
    { n: '3Blue1Brown', id: 'UCYO_jab_esuFRV4b17AJtAw' },
    { n: 'Mark Rober', id: 'UCY1kMZp36IQSyNx_9h4mpCg' },
    { n: 'SmarterEveryDay', id: 'UC6107grRI4m0o2-emgoDnAA' },
    { n: 'Marques Brownlee (tech)', id: 'UCBJycsmduvYEL83R_U4JriQ' },
    { n: 'Linus Tech Tips (tech)', id: 'UCXuqSBlHAE6Xw-yeJA0Tunw' },
    { n: 'Fireship (tech)', id: 'UCsBjURrPoezykLs9EqgamOA' },
    { n: 'Computerphile (tech)', id: 'UC9-y-6csu5WGm29I7JiwpnA' }
  ];
  // News feeds: same list as the News pages (written into the page by build.py)
  var FEEDS = [];
  try { FEEDS = JSON.parse(root.getAttribute('data-feeds') || '[]'); } catch (e) {}

  var RELAYS = ['https://api.allorigins.win/raw?url=', 'https://corsproxy.io/?url='];
  var JSON_API = 'https://api.rss2json.com/v1/api.json?rss_url=';

  var slot = Math.floor(Date.now() / SLOT);

  // Small seeded random generator: same slot + same salt = same numbers for everyone
  function rng(salt) {
    var a = (slot * 2654435761 + salt * 40503) >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(list, r) { return list[Math.floor(r() * list.length)]; }
  // List in a seeded order (first = pick, the rest = fallbacks)
  function order(list, r) {
    var a = list.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // What a visitor already resolved in this slot is kept, so a reload shows the same picks
  var KEY = 'random:' + slot;
  var saved = {};
  try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) {}
  function keep(k, v) {
    saved[k] = v;
    try {
      for (var i = localStorage.length - 1; i >= 0; i--) {
        var key = localStorage.key(i);
        if (key && key.indexOf('random:') === 0 && key !== KEY) localStorage.removeItem(key);
      }
      localStorage.setItem(KEY, JSON.stringify(saved));
    } catch (e) {}
  }

  function el(tag, cls, text) {
    var x = document.createElement(tag);
    if (cls) x.className = cls;
    if (text) x.textContent = text;
    return x;
  }
  function link(href, text, cls) {
    var a = el('a', cls, text);
    a.href = href; a.target = '_blank'; a.rel = 'noopener';
    return a;
  }
  function body(id) {
    var b = document.querySelector('#' + id + ' .rnd-body');
    b.innerHTML = '';
    return b;
  }
  function strip(t) { return (t || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim(); }

  // Reads a feed through the relays, then rss2json; gives the raw XML text or JSON items
  function getFeed(url) {
    return new Promise(function (ok, ko) {
      function relay(i) {
        if (i >= RELAYS.length) return json();
        fetch(RELAYS[i] + encodeURIComponent(url))
          .then(function (r) { if (!r.ok) throw 0; return r.text(); })
          .then(function (t) { if (t.indexOf('<') < 0) throw 0; ok({ xml: t }); })
          .catch(function () { relay(i + 1); });
      }
      function json() {
        fetch(JSON_API + encodeURIComponent(url))
          .then(function (r) { return r.json(); })
          .then(function (d) { if (d.status !== 'ok' || !d.items.length) throw 0; ok({ items: d.items }); })
          .catch(ko);
      }
      relay(0);
    });
  }

  // ---------- 1. Play (in a frame, on this page) ----------
  var busy = false; // true once a game or a video is running: the page then won't redraw on its own
  function play() {
    var g = pick(GAMES, rng(1));
    var b = body('rnd-play');
    var h = el('h3', null, g.n);
    b.appendChild(h);
    b.appendChild(el('p', null, g.d));
    var stage = el('div', 'rnd-stage');
    stage.style.height = Math.min(g.h, 680) + 'px';
    var start = el('button', 'rnd-start');
    start.type = 'button';
    start.appendChild(el('span', 'rnd-start-icon'));
    start.appendChild(el('span', null, 'Play ' + g.n + ' here'));
    stage.appendChild(start);
    b.appendChild(stage);
    b.appendChild(el('p', 'rnd-note', g.c));
    var btns = el('div', 'btns');
    var full = el('button', 'btn outline', 'Full screen');
    full.type = 'button';
    btns.appendChild(full);
    btns.appendChild(link(g.u, 'Original site ↗', 'btn outline'));
    b.appendChild(btns);
    var frame = null;
    function load() {
      if (frame) return frame;
      frame = document.createElement('iframe');
      frame.src = g.u;
      frame.title = g.n;
      frame.allow = 'fullscreen; autoplay; gamepad';
      frame.setAttribute('allowfullscreen', '');
      stage.innerHTML = '';
      stage.appendChild(frame);
      busy = true;
      setTimeout(function () { try { frame.focus(); } catch (e) {} }, 300);
      return frame;
    }
    start.addEventListener('click', load);
    full.addEventListener('click', function () {
      var f = load();
      var req = stage.requestFullscreen || stage.webkitRequestFullscreen;
      if (req) req.call(stage);
      f.focus();
    });
  }

  // ---------- 2 & 3. Videos ----------
  function videoIds(res) {
    var out = [];
    if (res.xml) {
      var doc = new DOMParser().parseFromString(res.xml, 'text/xml');
      var entries = doc.getElementsByTagName('entry');
      for (var i = 0; i < entries.length; i++) {
        var en = entries[i];
        var linkEl = en.getElementsByTagName('link')[0];
        var href = linkEl ? linkEl.getAttribute('href') || '' : '';
        var m = href.match(/(?:v=|shorts\/)([\w-]{11})/);
        var t = en.getElementsByTagName('title')[0];
        if (m) out.push({ id: m[1], title: t ? t.textContent : '', short: href.indexOf('/shorts/') > -1 });
      }
    } else {
      res.items.forEach(function (it) {
        var m = (it.link || '').match(/(?:v=|shorts\/)([\w-]{11})/);
        if (m) out.push({ id: m[1], title: it.title, short: (it.link || '').indexOf('/shorts/') > -1 });
      });
    }
    return out;
  }

  function showVideo(id, v) {
    var b = body(id);
    var box = el('div', 'video' + (v.short ? ' short' : ''));
    var btn = el('button', 'vplay');
    btn.type = 'button';
    btn.setAttribute('aria-label', 'Play: ' + v.title);
    var img = el('img');
    img.src = 'https://i.ytimg.com/vi/' + v.id + '/hqdefault.jpg';
    img.alt = ''; img.loading = 'lazy';
    btn.appendChild(img);
    var ic = el('span', 'play'); ic.setAttribute('aria-hidden', 'true');
    btn.appendChild(ic);
    btn.addEventListener('click', function () {
      var f = document.createElement('iframe');
      f.src = 'https://www.youtube-nocookie.com/embed/' + encodeURIComponent(v.id) + '?autoplay=1&playsinline=1&rel=0';
      f.title = v.title;
      f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
      f.setAttribute('allowfullscreen', '');
      btn.replaceWith(f);
      busy = true;
    });
    box.appendChild(btn);
    var h = el('h3'); h.dir = 'auto';
    h.appendChild(link('https://www.youtube.com/watch?v=' + v.id, v.title, 'card-title'));
    box.appendChild(h);
    box.appendChild(el('small', null, 'From ' + v.channel + ' on YouTube'));
    b.appendChild(box);
  }

  function videoFail(id, query) {
    var b = body(id);
    b.appendChild(el('p', null, 'YouTube didn\'t answer this time.'));
    var btns = el('div', 'btns');
    btns.appendChild(link('https://www.youtube.com/results?search_query=' + encodeURIComponent(query), 'Search YouTube ↗', 'btn outline'));
    b.appendChild(btns);
  }

  function video(id, channels, salt, query) {
    if (saved[id]) return showVideo(id, saved[id]);
    var r = rng(salt);
    var list = order(channels, r);
    var k = r();
    (function next(i) {
      if (i >= list.length) return videoFail(id, query);
      var ch = list[i];
      getFeed('https://www.youtube.com/feeds/videos.xml?channel_id=' + ch.id)
        .then(function (res) {
          var vids = videoIds(res);
          if (!vids.length) throw 0;
          var v = vids[Math.floor(k * vids.length)];
          v.channel = ch.n.replace(/ \(tech\)$/, '');
          keep(id, v);
          showVideo(id, v);
        })
        .catch(function () { next(i + 1); });
    })(0);
  }

  // ---------- 4. Catch up (one headline) ----------
  function showNews(n) {
    var b = body('rnd-news');
    var h = el('h3'); h.dir = 'auto';
    if (n.lang) h.lang = n.lang;
    h.appendChild(link(n.link, n.title, 'card-title'));
    b.appendChild(h);
    var meta = n.source;
    var d = new Date(n.date);
    if (!isNaN(d)) meta += ' · ' + d.toLocaleString('en-GB', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
    b.appendChild(el('small', 'rnd-meta', meta));
    if (n.text) { var t = el('p', 'rnd-summary', n.text); t.dir = 'auto'; b.appendChild(t); }
    var btns = el('div', 'btns');
    btns.appendChild(link(n.link, 'Full story on ' + n.source + ' ↗', 'btn outline'));
    var more = el('a', 'btn outline', 'More news'); more.href = '/news/';
    btns.appendChild(more);
    b.appendChild(btns);
  }

  function news() {
    if (saved.news) return showNews(saved.news);
    var r = rng(4);
    var list = order(FEEDS, r);
    var k = r();
    (function next(i) {
      if (i >= list.length) {
        var b = body('rnd-news');
        b.appendChild(el('p', null, 'The news sites didn\'t answer this time.'));
        var btns = el('div', 'btns'); var a = el('a', 'btn outline', 'Go to News'); a.href = '/news/';
        btns.appendChild(a); b.appendChild(btns);
        return;
      }
      var f = list[i];
      getFeed(f.url).then(function (res) {
        var items = [];
        if (res.xml) {
          var doc = new DOMParser().parseFromString(res.xml, 'text/xml');
          var nodes = doc.querySelectorAll('item');
          if (!nodes.length) nodes = doc.getElementsByTagName('entry');
          Array.prototype.forEach.call(nodes, function (n) {
            function g(tag) { var x = n.getElementsByTagName(tag)[0]; return x ? x.textContent : ''; }
            var href = '';
            var links = n.getElementsByTagName('link');
            for (var j = 0; j < links.length; j++) {
              var rel = links[j].getAttribute('rel');
              if (!rel || rel === 'alternate') { href = links[j].getAttribute('href') || links[j].textContent; break; }
            }
            items.push({ title: strip(g('title')), link: (href || '').trim(), date: g('pubDate') || g('published') || g('updated'), text: strip(g('description') || g('summary') || g('content')) });
          });
        } else {
          items = res.items.map(function (it) { return { title: strip(it.title), link: it.link, date: (it.pubDate || '').replace(' ', 'T') + 'Z', text: strip(it.description) }; });
        }
        items = items.filter(function (it) { return it.title && it.link; });
        if (!items.length) throw 0;
        function ms(it) { var t = new Date(it.date).getTime(); return isNaN(t) ? 0 : t; }
        items.sort(function (a, b) { return ms(b) - ms(a); });
        items = items.slice(0, 10);
        var it = items[Math.floor(k * items.length)];
        if (f.gn) it.title = it.title.replace(/\s+-\s+[^-]+$/, '').trim();
        var text = f.gn ? '' : (it.text || '');
        if (text.length > 360) text = text.slice(0, 340).replace(/\s+\S*$/, '') + '…';
        var n = { title: it.title, link: it.link, date: it.date, source: f.name, lang: f.lang, text: text };
        keep('news', n);
        showNews(n);
      }).catch(function () { next(i + 1); });
    })(0);
  }

  // ---------- 5. Read (Wikipedia, the whole article on this page) ----------
  var WIKI = 'https://en.wikipedia.org';
  var DROP_SECTIONS = /^(references|notes|citations|sources|external links|further reading|see also|bibliography|footnotes|works cited)$/i;

  // Wikipedia's article HTML, cleaned: no scripts, no styles, links open on Wikipedia
  function cleanArticle(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var root = doc.body;
    root.querySelectorAll('script, style, link, meta, iframe, object, embed, form, input, button, noscript, ' +
      '.mw-editsection, sup.reference, .reference, .reflist, .references, .mw-references-wrap, .navbox, .navbox-styles, ' +
      '.metadata, .ambox, .mbox-small, .sistersitebox, .portalbox, .noprint, .mw-empty-elt, .shortdescription')
      .forEach(function (x) { x.remove(); });
    root.querySelectorAll('section').forEach(function (sec) {
      var hd = sec.querySelector('h2');
      if (hd && DROP_SECTIONS.test(hd.textContent.trim())) sec.remove();
    });
    root.querySelectorAll('*').forEach(function (x) {
      Array.prototype.slice.call(x.attributes).forEach(function (a) {
        var n = a.name.toLowerCase();
        if (n.indexOf('on') === 0 || n === 'style' || n === 'srcset' || n === 'id' || n === 'about' || n === 'typeof' || n.indexOf('data-') === 0) x.removeAttribute(a.name);
      });
    });
    root.querySelectorAll('a').forEach(function (a) {
      var h = a.getAttribute('href') || '';
      if (/^\.\//.test(h)) h = WIKI + '/wiki/' + h.slice(2);
      else if (/^\/\//.test(h)) h = 'https:' + h;
      else if (/^\//.test(h)) h = WIKI + h;
      if (!/^https?:/i.test(h)) { a.replaceWith(doc.createTextNode(a.textContent)); return; }
      a.setAttribute('href', h); a.setAttribute('target', '_blank'); a.setAttribute('rel', 'noopener');
    });
    root.querySelectorAll('img').forEach(function (im) {
      var src = im.getAttribute('src') || '';
      if (/^\/\//.test(src)) src = 'https:' + src;
      if (!/^https:/i.test(src)) { im.remove(); return; }
      im.setAttribute('src', src); im.setAttribute('loading', 'lazy'); im.setAttribute('alt', im.getAttribute('alt') || '');
    });
    return root.innerHTML;
  }

  function showWiki(w) {
    var b = body('rnd-read');
    var h = el('h3', null, w.title);
    b.appendChild(h);
    b.appendChild(el('small', 'rnd-meta', w.why));
    var art = el('div', 'rnd-article');
    art.lang = 'en';
    art.appendChild(el('p', 'rnd-wait', 'Loading the article…'));
    b.appendChild(art);
    var btns = el('div', 'btns');
    btns.appendChild(link(w.url, 'Original page on Wikipedia ↗', 'btn outline'));
    b.appendChild(btns);
    fetch(WIKI + '/api/rest_v1/page/html/' + encodeURIComponent(w.key))
      .then(function (r) { if (!r.ok) throw 0; return r.text(); })
      .then(function (html) { art.innerHTML = cleanArticle(html); })
      .catch(function () {
        art.innerHTML = '';
        if (w.img) { var im = el('img'); im.src = w.img; im.alt = ''; art.appendChild(im); }
        art.appendChild(el('p', null, w.text || 'The full article didn\'t load. Open it on Wikipedia.'));
      });
  }

  function wikiFail() {
    var b = body('rnd-read');
    b.appendChild(el('p', null, 'Wikipedia didn\'t answer this time. You can still open a random article there.'));
    var btns = el('div', 'btns');
    btns.appendChild(link('https://en.wikipedia.org/wiki/Special:Random', 'Random article ↗', 'btn outline'));
    b.appendChild(btns);
  }

  function wiki() {
    if (saved.read && saved.read.key) return showWiki(saved.read);
    // Yesterday (UTC) as seen from the start of the slot: its "most read" list is always complete
    var d = new Date(slot * SLOT - 86400000);
    var ymd = d.getUTCFullYear() + '/' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '/' + ('0' + d.getUTCDate()).slice(-2);
    fetch('https://en.wikipedia.org/api/rest_v1/feed/featured/' + ymd)
      .then(function (r) { if (!r.ok) throw 0; return r.json(); })
      .then(function (data) {
        var pool = [];
        if (data.tfa) pool.push({ p: data.tfa, why: 'Featured article of the day on Wikipedia' });
        ((data.mostread && data.mostread.articles) || []).forEach(function (p) {
          if (p.extract && p.namespace && p.namespace.id === 0 && !/^Main_Page$/.test(p.title))
            pool.push({ p: p, why: 'One of the most read Wikipedia articles of ' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', timeZone: 'UTC' }) });
        });
        if (!pool.length) throw 0;
        var c = pick(pool, rng(5));
        var p = c.p;
        var text = p.extract || '';
        if (text.length > 420) text = text.slice(0, 400).replace(/\s+\S*$/, '') + '…';
        var w = {
          key: (p.titles && p.titles.canonical) || p.title,
          title: (p.titles && p.titles.normalized) || p.normalizedtitle || p.title.replace(/_/g, ' '),
          url: (p.content_urls && p.content_urls.desktop && p.content_urls.desktop.page) || 'https://en.wikipedia.org/wiki/' + encodeURIComponent(p.title),
          img: p.thumbnail ? p.thumbnail.source : '',
          text: text, why: c.why
        };
        keep('read', w);
        showWiki(w);
      })
      .catch(wikiFail);
  }

  // ---------- Countdown ----------
  var drawEl = document.getElementById('rnd-draw');
  var leftEl = document.getElementById('rnd-left');
  var atEl = document.getElementById('rnd-at');
  var readyEl = document.getElementById('rnd-ready');
  if (readyEl) readyEl.addEventListener('click', function () { location.reload(); });
  var nextAt = (slot + 1) * SLOT;
  if (drawEl) drawEl.textContent = '#' + slot;
  if (atEl) atEl.textContent = new Date(nextAt).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  function tick() {
    var s = Math.max(0, Math.round((nextAt - Date.now()) / 1000));
    if (s === 0) {
      if (!busy) { location.reload(); return; }
      if (readyEl) readyEl.hidden = false;
      if (leftEl) leftEl.textContent = 'now';
      return;
    }
    var h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), sec = s % 60;
    if (leftEl) leftEl.textContent = (h ? h + ' h ' : '') + m + ' min ' + ('0' + sec).slice(-2) + ' s';
  }
  tick();
  setInterval(tick, 1000);

  play();
  video('rnd-laugh', FUNNY, 2, 'funny videos');
  video('rnd-learn', LEARN, 3, 'science explained');
  news();
  wiki();
})();
