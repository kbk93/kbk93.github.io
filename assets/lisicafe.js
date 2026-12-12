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

  var RELAYS = [
    function (u) { return 'https://api.allorigins.win/raw?url=' + encodeURIComponent(u); },
    function (u) { return 'https://corsproxy.io/?url=' + encodeURIComponent(u); },
    function (u) { return 'https://api.codetabs.com/v1/proxy?quest=' + encodeURIComponent(u); }
  ];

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
  function fetchPage(url) {
    return new Promise(function (resolve, reject) {
      (function tryRelay(i) {
        if (i >= RELAYS.length) return reject();
        fetch(RELAYS[i](url))
          .then(function (r) { if (!r.ok) throw 0; return r.text(); })
          .then(function (txt) {
            if (txt.indexOf('tgme_widget_message') < 0) throw 0;
            resolve(txt);
          })
          .catch(function () { tryRelay(i + 1); });
      })(0);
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

  function load(url) {
    return fetchPage(url).then(parse);
  }

  // ---- Page ----
  var stage, info, counter, strip, prevBtn, nextBtn;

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
      // If the file can't be read here, fall back to Telegram's own embed of the post
      el.addEventListener('error', function () { embed(v); });
      stage.appendChild(el);
      if (play) { var p = el.play(); if (p && p.catch) p.catch(function () {}); }
    } else {
      var box = document.createElement('div');
      box.className = 'lisi-big';
      if (v.thumb) box.style.backgroundImage = 'url("' + v.thumb.replace(/"/g, '') + '")';
      var msg = document.createElement('p');
      msg.appendChild(t('big'));
      var a = document.createElement('a');
      a.className = 'btn'; a.href = v.link; a.target = '_blank'; a.rel = 'noopener';
      a.appendChild(t('open'));
      box.appendChild(msg); box.appendChild(a);
      stage.appendChild(box);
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

  function embed(v) {
    stage.innerHTML = '';
    var f = document.createElement('iframe');
    f.src = 'https://t.me/' + v.post + '?embed=1&mode=tme';
    f.title = v.caption || 'Video';
    f.setAttribute('loading', 'lazy');
    f.className = 'lisi-embed';
    stage.appendChild(f);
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
    load('https://t.me/s/' + CHANNEL + '?before=' + before).then(function (res) {
      loadingMore = false;
      var seen = {};
      videos.forEach(function (v) { seen[v.post + ':' + v.k] = 1; });
      res.items.forEach(function (v) { if (!seen[v.post + ':' + v.k]) videos.push(v); });
      before = res.before && res.before < before ? res.before : null;
      fillStrip();
      Array.prototype.forEach.call(strip.children, function (c, i) { c.classList.toggle('on', i === cur); });
      counter.textContent = (cur + 1) + ' / ' + videos.length + (before ? '+' : '');
      nextBtn.disabled = cur === videos.length - 1 && !before;
      if (then) then();
      // A page with no video at all: keep going back until there is one
      else if (!res.items.length && before) loadMore();
    }).catch(function () { loadingMore = false; });
  }

  function start() {
    setStatus('loading');
    load('https://t.me/s/' + CHANNEL).then(function (res) {
      videos = res.items;
      before = res.before;
      if (!videos.length) {
        if (before) {
          // The latest posts have no video: look further back once
          return load('https://t.me/s/' + CHANNEL + '?before=' + before).then(function (r2) {
            videos = r2.items; before = r2.before;
            if (!videos.length) return setStatus('none');
            build(); show(false);
          });
        }
        return setStatus('none');
      }
      build();
      show(false);
    }).catch(function () { setStatus('failed', true); });
  }

  start();
})();
