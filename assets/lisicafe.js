// Lisicafé: the videos of the public Telegram channel t.me/lisicafe, played on the page.
// The channel's public preview (t.me/s/lisicafe) is read in the visitor's browser
// through a free relay (same ones as News), the videos are listed newest first and
// play in a player here: no Telegram account, no app. Nothing is stored in the repo,
// no GitHub Action: a new video posted on the channel shows up here by itself.
// Older videos are loaded when the visitor reaches the end of the list.
(function () {
  var CHANNEL = 'lisicafe';
  var root = document.getElementById('lisi');
  if (!root) return;

  // Several free relays are asked at the same time; the first one that brings back
  // the channel wins. Some come and go, so the more there are, the better.
  var TIMEOUT = 15000;
  function enc(u) { return encodeURIComponent(u); }
  function timed(p) {
    return Promise.race([p, new Promise(function (_, rej) { setTimeout(rej, TIMEOUT); })]);
  }
  function getText(u, opt) {
    return timed(fetch(u, opt).then(function (r) { if (!r.ok) throw 0; return r.text(); }));
  }
  function json(field) { return function (t) { var j = JSON.parse(t); return j[field] || j.contents || j.html || ''; }; }
  var HTML_SOURCES = [
    function (u) { return getText('https://api.allorigins.win/raw?url=' + enc(u)); },
    function (u) { return getText('https://api.allorigins.win/get?url=' + enc(u)).then(json('contents')); },
    function (u) { return getText('https://api.codetabs.com/v1/proxy/?quest=' + enc(u)); },
    function (u) { return getText('https://everyorigin.jwvbremen.nl/api/get?url=' + enc(u)).then(json('html')); },
    function (u) { return getText('https://r.jina.ai/' + u, { headers: { 'X-Return-Format': 'html' } }); },
    function (u) { return getText('https://api.cors.lol/?url=' + enc(u)); },
    function (u) { return getText('https://corsproxy.io/?url=' + enc(u)); }
  ];
  // RSSHub reads the same channel and serves it with open access (latest posts only)
  var RSS_SOURCES = [
    'https://rsshub.app/telegram/channel/',
    'https://rsshub.rssforever.com/telegram/channel/'
  ];
  var CACHE = 'lisi-cache';
  // The list read by GitHub every 30 minutes (.github/workflows/lisicafe-feed.yml):
  // always reachable, even when the free relays above are all down.
  var FEED = 'https://raw.githubusercontent.com/kbk93/kbk93.github.io/lisicafe-feed/feed.json';
  function fromFeed() {
    return getText(FEED + '?t=' + Math.floor(Date.now() / 60000)).then(function (txt) {
      var f = JSON.parse(txt);
      if (!f.items || !f.items.length) throw 0;
      return { items: f.items, before: f.before > 1 ? f.before : null };
    });
  }

  // Fixed words in the three languages; site.js switches them when EN / FR / عربي is touched.
  var T = {
    loading: ['Loading the videos…', 'Chargement des vidéos…', 'جارٍ تحميل الفيديوهات…'],
    failed: ['The channel did not answer. Try again in a moment.', 'La chaîne ne répond pas. Réessayez dans un instant.', 'القناة لا تستجيب. أعد المحاولة بعد قليل.'],
    retry: ['Try again', 'Réessayer', 'أعد المحاولة'],
    none: ['No videos on the channel yet.', 'Pas encore de vidéo sur la chaîne.', 'لا توجد فيديوهات في القناة بعد.'],
    prev: ['Previous video', 'Vidéo précédente', 'الفيديو السابق'],
    next: ['Next video', 'Vidéo suivante', 'الفيديو التالي'],
    big: ['This video is too heavy to be played outside Telegram.', 'Cette vidéo est trop lourde pour être lue hors de Telegram.', 'هذا الفيديو أثقل من أن يُشغَّل خارج تيليغرام.'],
    open: ['Watch it on Telegram ↗', 'La voir sur Telegram ↗', 'شاهده على تيليغرام ↗'],
    more: ['Loading older videos…', 'Chargement des vidéos plus anciennes…', 'جارٍ تحميل فيديوهات أقدم…'],
    auto: ['Play the next one automatically', 'Enchaîner automatiquement', 'تشغيل التالي تلقائيًا']
  };
  function lang() {
    try { var v = localStorage.getItem('kbk-lang'); if (v === 'fr') return 1; if (v === 'ar') return 2; } catch (e) {}
    return 0;
  }
  function t(key) {
    var w = T[key], s = document.createElement('span');
    s.setAttribute('translate', 'no');
    s.setAttribute('data-t-en', w[0]); s.setAttribute('data-t-fr', w[1]); s.setAttribute('data-t-ar', w[2]);
    s.setAttribute('data-t-dir', '1');
    var l = lang();
    s.textContent = w[l];
    s.setAttribute('lang', ['en', 'fr', 'ar'][l]);
    s.setAttribute('dir', l === 2 ? 'rtl' : 'ltr');
    return s;
  }
  function word(key) { return T[key][lang()]; }

  var videos = [];      // newest first
  var before = null;    // id to ask for older posts, null when there are none left
  var loadingMore = false;
  var cur = 0;
  var autoNext = true;
  try { autoNext = localStorage.getItem('lisi-auto') !== '0'; } catch (e) {}

  // ---- Reading the channel ----
  // First promise that succeeds (Promise.any for older phones)
  function firstOk(ps) {
    return new Promise(function (res, rej) {
      var failed = 0;
      ps.forEach(function (p) {
        p.then(res, function () { if (++failed === ps.length) rej(); });
      });
    });
  }

  function fromHtml(get, url) {
    return get(url).then(function (txt) {
      if (!txt || txt.indexOf('tgme_widget_message') < 0) throw 0;
      return parse(txt);
    });
  }

  function fromRss(base) {
    return getText(base + CHANNEL).then(function (txt) {
      var doc = new DOMParser().parseFromString(txt, 'text/xml');
      var items = doc.getElementsByTagName('item');
      if (!items.length) throw 0;
      var out = [];
      Array.prototype.forEach.call(items, function (it) {
        function g(tag) { var x = it.getElementsByTagName(tag)[0]; return x ? x.textContent : ''; }
        var link = g('link'), m = /t\.me\/(?:s\/)?([^\/]+)\/(\d+)/.exec(link);
        if (!m) return;
        var body = new DOMParser().parseFromString(g('description'), 'text/html');
        var vids = body.querySelectorAll('video');
        vids.forEach(function (v, k) {
          var src = v.getAttribute('src') || (v.querySelector('source') || { getAttribute: function () { return ''; } }).getAttribute('src');
          if (!src) return;
          out.push({
            id: +m[2], k: k, post: CHANNEL + '/' + m[2], src: src,
            thumb: v.getAttribute('poster') || '', ratio: 0, duration: '',
            caption: '', date: g('pubDate') ? new Date(g('pubDate')).toISOString() : '',
            link: 'https://t.me/' + CHANNEL + '/' + m[2]
          });
        });
        if (vids.length) {
          body.querySelectorAll('video, img, a[href*="t.me"]').forEach(function (n) { n.remove(); });
          var cap = body.body.textContent.replace(/\s+/g, ' ').trim() || g('title');
          out.forEach(function (o) { if (o.id === +m[2]) o.caption = cap; });
        }
      });
      out.sort(function (a, b) { return (b.id - a.id) || (a.k - b.k); });
      var lowest = out.length ? out[out.length - 1].id : 0;
      return { items: out, before: lowest > 1 ? lowest : null };
    });
  }

  function parse(txt) {
    var doc = new DOMParser().parseFromString(txt, 'text/html');
    var out = [];
    doc.querySelectorAll('.tgme_widget_message[data-post]').forEach(function (m) {
      var post = m.getAttribute('data-post');
      var id = +post.split('/')[1];
      var textEl = m.querySelector('.tgme_widget_message_text');
      var caption = textEl ? textEl.textContent.trim() : '';
      var timeEl = m.querySelector('.tgme_widget_message_date time');
      var date = timeEl ? timeEl.getAttribute('datetime') : '';
      var players = m.querySelectorAll('.tgme_widget_message_video_player');
      players.forEach(function (p, k) {
        var v = p.querySelector('video');
        var thumbEl = p.querySelector('.tgme_widget_message_video_thumb');
        var thumb = '';
        if (thumbEl) {
          var mm = /url\(['"]?([^'")]+)['"]?\)/.exec(thumbEl.getAttribute('style') || '');
          if (mm) thumb = mm[1];
        }
        var wrap = p.querySelector('.tgme_widget_message_video_wrap');
        var ratio = 0;
        if (wrap) {
          var pm = /padding-top:\s*([\d.]+)%/.exec(wrap.getAttribute('style') || '');
          if (pm) ratio = +pm[1] / 100; // height / width
        }
        // Too heavy for Telegram to serve outside its app: left out of the series
        if (!v || !v.getAttribute('src')) return;
        var dur = p.querySelector('.message_video_duration');
        out.push({
          id: id, k: k, post: post,
          src: v ? v.getAttribute('src') : '',
          thumb: thumb, ratio: ratio,
          duration: dur ? dur.textContent.trim() : '',
          caption: caption, date: date,
          link: 'https://t.me/' + post
        });
      });
    });
    var more = doc.querySelector('[data-before]');
    var b = more ? +more.getAttribute('data-before') : 0;
    // Newest first
    out.sort(function (a, b2) { return (b2.id - a.id) || (a.k - b2.k); });
    return { items: out, before: b > 1 ? b : null };
  }

  // first: also try RSSHub (no older pages there, but it may answer when relays don't)
  function load(url, first) {
    var tries = HTML_SOURCES.map(function (get) { return fromHtml(get, url); });
    if (first) tries = tries.concat(RSS_SOURCES.map(fromRss), [fromFeed()]);
    return firstOk(tries);
  }

  // Nothing is kept between visits: an old list has no playable link anymore.
  try { localStorage.removeItem(CACHE); } catch (e) {}

  // ---- Page ----
  var stage, info, counter, strip, prevBtn, nextBtn;

  // ---- Loading screen: green bar + percentage while the player is being set up ----
  // Steps: asking the channel (bar advances by itself, up to 60 %), list received (70 %),
  // first videos checked one by one (70 → 100 %), then the player appears.
  var ld = null;
  function showLoading() {
    root.innerHTML = '';
    var box = document.createElement('div');
    box.className = 'lisi-load';
    box.setAttribute('role', 'progressbar');
    box.setAttribute('aria-valuemin', '0'); box.setAttribute('aria-valuemax', '100');
    box.innerHTML = '<span class="lisi-load-pct" translate="no"><b>0</b><i>%</i></span>' +
      '<span class="lisi-load-track"><span class="lisi-load-fill"></span></span>';
    box.appendChild(t('loading')).className = 'lisi-load-label';
    root.appendChild(box);
    ld = { box: box, shown: 0, target: 0, floor: 0, t0: performance.now(), raf: 0, done: null };
    (function frame() {
      if (!ld || ld.box !== box) return;
      var sec = (performance.now() - ld.t0) / 1000;
      // While nothing is known: slower and slower, never past 60 %
      var auto = 60 * (1 - Math.exp(-sec / 3));
      ld.target = Math.max(ld.target, ld.floor, auto);
      ld.shown += (ld.target - ld.shown) * 0.12;
      if (ld.target >= 100 && ld.shown > 99.4) ld.shown = 100;
      var n = Math.min(100, Math.floor(ld.shown));
      box.querySelector('b').textContent = n;
      box.querySelector('.lisi-load-fill').style.width = ld.shown.toFixed(2) + '%';
      box.setAttribute('aria-valuenow', n);
      if (ld.shown >= 100 && ld.done) { var d = ld.done; ld = null; setTimeout(d, 250); return; }
      ld.raf = requestAnimationFrame(frame);
    })();
  }
  function progress(p) { if (ld) { ld.floor = Math.max(ld.floor, p); ld.target = Math.max(ld.target, p); } }
  function finishLoading(then) {
    if (!ld) return then();
    ld.target = 100; ld.floor = 100; ld.done = then;
  }

  // A video is kept only if its file really opens here (first image and length read).
  // Those that don't are dropped from the series: no Telegram box, no "Post not found".
  var CHECK_TIMEOUT = 9000;
  function check(v) {
    return new Promise(function (res) {
      if (!v.src) return res(false);
      var el = document.createElement('video');
      var over = false;
      function end(ok) {
        if (over) return; over = true;
        clearTimeout(tm);
        el.removeAttribute('src'); try { el.load(); } catch (e) {}
        res(ok);
      }
      var tm = setTimeout(function () { end(true); }, CHECK_TIMEOUT); // slow but not broken: keep
      el.muted = true; el.preload = 'metadata';
      el.addEventListener('loadedmetadata', function () { end(true); });
      el.addEventListener('error', function () { end(false); });
      el.src = v.src;
    });
  }
  // Checks the list from the start until one good video is found, moving the bar.
  function firstGood(list, from, to) {
    var i = 0;
    function next() {
      if (i >= list.length) return Promise.resolve(list);
      var span = (to - from) / Math.min(list.length, 4);
      return check(list[i]).then(function (ok) {
        if (ok) { progress(to); return list; }
        list.splice(i, 1);
        progress(Math.min(to - 1, from + span * (++i)));
        return next();
      });
    }
    return next();
  }

  function setStatus(key, withRetry) {
    root.innerHTML = '';
    var p = document.createElement('p');
    p.className = 'lisi-status';
    p.appendChild(t(key));
    root.appendChild(p);
    if (withRetry) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'btn';
      b.appendChild(t('retry'));
      b.onclick = start;
      root.appendChild(b);
    }
  }

  function build() {
    root.innerHTML = '';
    var player = document.createElement('div');
    player.className = 'lisi-player';

    prevBtn = document.createElement('button');
    prevBtn.type = 'button'; prevBtn.className = 'lisi-arrow lisi-prev';
    prevBtn.setAttribute('aria-label', word('prev'));
    prevBtn.innerHTML = '<span aria-hidden="true">‹</span>';
    prevBtn.onclick = function () { go(cur - 1, true); };

    nextBtn = document.createElement('button');
    nextBtn.type = 'button'; nextBtn.className = 'lisi-arrow lisi-next';
    nextBtn.setAttribute('aria-label', word('next'));
    nextBtn.innerHTML = '<span aria-hidden="true">›</span>';
    nextBtn.onclick = function () { go(cur + 1, true); };

    stage = document.createElement('div');
    stage.className = 'lisi-stage';

    player.appendChild(prevBtn);
    player.appendChild(stage);
    player.appendChild(nextBtn);
    root.appendChild(player);

    var bar = document.createElement('div');
    bar.className = 'lisi-bar';
    counter = document.createElement('span');
    counter.className = 'lisi-count';
    var autoLabel = document.createElement('label');
    autoLabel.className = 'lisi-auto';
    var cb = document.createElement('input');
    cb.type = 'checkbox'; cb.checked = autoNext;
    cb.onchange = function () {
      autoNext = cb.checked;
      try { localStorage.setItem('lisi-auto', autoNext ? '1' : '0'); } catch (e) {}
    };
    autoLabel.appendChild(cb);
    autoLabel.appendChild(t('auto'));
    bar.appendChild(counter);
    bar.appendChild(autoLabel);
    root.appendChild(bar);

    info = document.createElement('div');
    info.className = 'lisi-info';
    root.appendChild(info);

    strip = document.createElement('div');
    strip.className = 'lisi-strip';
    root.appendChild(strip);

    // Swipe left / right on the player
    var x0 = null, y0 = null;
    stage.addEventListener('touchstart', function (e) {
      x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0;
      x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        var rtl = document.documentElement.dir === 'rtl';
        go(cur + ((dx < 0) !== rtl ? 1 : -1), true);
      }
    }, { passive: true });

    // Keyboard arrows
    document.addEventListener('keydown', function (e) {
      if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      if (e.key === 'ArrowRight') { go(cur + 1, true); e.preventDefault(); }
      if (e.key === 'ArrowLeft') { go(cur - 1, true); e.preventDefault(); }
    });

    fillStrip();
  }

  function fmtDate(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d)) return '';
    try {
      return d.toLocaleDateString(['en-GB', 'fr-FR', 'ar-TN'][lang()], { day: 'numeric', month: 'long', year: 'numeric' });
    } catch (e) { return d.toDateString(); }
  }

  function fillStrip() {
    strip.innerHTML = '';
    videos.forEach(function (v, i) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'lisi-thumb' + (i === cur ? ' on' : '');
      b.setAttribute('aria-label', v.caption || ('Video ' + (i + 1)));
      if (v.thumb) b.style.backgroundImage = 'url("' + v.thumb.replace(/"/g, '') + '")';
      if (v.duration) {
        var d = document.createElement('small');
        d.textContent = v.duration;
        b.appendChild(d);
      }
      b.onclick = function () { go(i, true); };
      strip.appendChild(b);
    });
    if (before) {
      var s = document.createElement('span');
      s.className = 'lisi-thumb lisi-more';
      s.textContent = '…';
      strip.appendChild(s);
    }
  }

  function show(play) {
    var v = videos[cur];
    stage.innerHTML = '';
    var portrait = v.ratio > 1.05;
    stage.className = 'lisi-stage' + (portrait ? ' portrait' : '');
    if (v.src) {
      var el = document.createElement('video');
      el.src = v.src;
      el.controls = true;
      el.playsInline = true;
      el.setAttribute('playsinline', '');
      el.preload = 'metadata';
      if (v.thumb) el.poster = v.thumb;
      el.addEventListener('ended', function () {
        if (autoNext && cur < videos.length - 1) go(cur + 1, true);
      });
      // If the file can't be read here, the video leaves the series silently
      el.addEventListener('error', function () { drop(v, play); });
      stage.appendChild(el);
      if (play) { var p = el.play(); if (p && p.catch) p.catch(function () {}); }
    }

    counter.textContent = (cur + 1) + ' / ' + videos.length + (before ? '+' : '');
    info.innerHTML = '';
    if (v.caption) {
      var h = document.createElement('h2');
      h.className = 'lisi-caption';
      h.setAttribute('dir', 'auto');
      h.setAttribute('translate', 'no');
      h.textContent = v.caption;
      info.appendChild(h);
    }
    var meta = document.createElement('p');
    meta.className = 'lisi-meta';
    meta.textContent = [fmtDate(v.date), v.duration].filter(Boolean).join(' · ');
    info.appendChild(meta);

    prevBtn.disabled = cur === 0;
    nextBtn.disabled = cur === videos.length - 1 && !before;

    Array.prototype.forEach.call(strip.children, function (c, i) {
      c.classList.toggle('on', i === cur);
    });
    var on = strip.children[cur];
    if (on) {
      var sl = strip.scrollLeft, w = strip.clientWidth, l = on.offsetLeft;
      if (l < sl || l + on.offsetWidth > sl + w) strip.scrollTo({ left: l - w / 2 + on.offsetWidth / 2, behavior: 'smooth' });
    }

    // Close to the end of the list: fetch older videos in the background
    if (cur >= videos.length - 3) loadMore();
  }

  function drop(v, play) {
    var i = videos.indexOf(v);
    if (i < 0) return;
    videos.splice(i, 1);
    fillStrip();
    if (!videos.length) {
      if (before) return loadMore(function () { if (videos.length) { cur = 0; show(play); } else setStatus('none'); });
      return setStatus('none');
    }
    if (cur >= videos.length) cur = videos.length - 1;
    show(play);
  }

  function go(i, play) {
    if (i < 0) return;
    if (i >= videos.length) {
      if (before) loadMore(function () { if (i < videos.length) go(i, play); });
      return;
    }
    var old = stage.querySelector('video');
    if (old) old.pause();
    cur = i;
    show(play);
  }

  function loadMore(then) {
    if (!before || loadingMore) return;
    loadingMore = true;
    var wait = KBKProgress({ id: 'lisicafe-more', est: 2500, small: true, delay: 300, title: T.more });
    if (strip) strip.after(wait.node);
    load('https://t.me/s/' + CHANNEL + '?before=' + before).then(function (res) {
      loadingMore = false;
      wait.learn(); wait.stop();
      var seen = {};
      videos.forEach(function (v) { seen[v.post + ':' + v.k] = 1; });
      res.items.forEach(function (v) { if (v.src && !seen[v.post + ':' + v.k]) videos.push(v); });
      before = res.before && res.before < before ? res.before : null;
      fillStrip();
      Array.prototype.forEach.call(strip.children, function (c, i) { c.classList.toggle('on', i === cur); });
      counter.textContent = (cur + 1) + ' / ' + videos.length + (before ? '+' : '');
      nextBtn.disabled = cur === videos.length - 1 && !before;
      if (then) then();
      // A page with no video at all: keep going back until there is one
      else if (!res.items.length && before) loadMore();
    }).catch(function () { loadingMore = false; wait.stop(); });
  }

  function begin(list, b) {
    videos = list; before = b; cur = 0;
    build(); show(false);
  }

  var retried = false;
  function start() {
    showLoading();
    load('https://t.me/s/' + CHANNEL, true).then(function (res) {
      progress(70);
      res.items = res.items.filter(function (v) { return v.src; });
      if (!res.items.length && res.before) {
        // The latest posts have no playable video: look further back once
        return load('https://t.me/s/' + CHANNEL + '?before=' + res.before).then(function (r2) {
          return { items: r2.items.filter(function (v) { return v.src; }), before: r2.before };
        });
      }
      return res;
    }).then(function (res) {
      progress(72);
      return firstGood(res.items, 72, 100).then(function (list) { return { items: list, before: res.before }; });
    }).then(function (res) {
      finishLoading(function () {
        if (!res.items.length) return setStatus('none');
        begin(res.items, res.before);
      });
    }).catch(function () {
      // One more quiet try before saying anything
      if (!retried) { retried = true; ld = null; return setTimeout(start, 1500); }
      retried = false;
      ld = null;
      setStatus('failed', true);
    });
  }

  // Loading bar with percentage over each video while it loads (assets/vload.js)
  var vl = document.createElement('script');
  vl.src = '/assets/vload.js?v=20261214';
  vl.defer = true;
  document.body.appendChild(vl);

  start();
})();
