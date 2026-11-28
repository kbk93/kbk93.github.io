// Al Mayadeen headlines on the home page.
// Everything happens in the visitor's browser: nothing is stored in the repo,
// nothing runs on GitHub, and Claude is not involved.
(function () {
  var box = document.querySelector('.news-feed .news-list');
  if (!box) return;

  // Google News feed of almayadeen.net stories, in Arabic (up to 100 items)
  var FEED = 'https://news.google.com/rss/search?q=site:almayadeen.net&hl=ar&gl=LB&ceid=LB:ar';
  // Free relays that let the browser read the feed; tried in this order
  var RELAYS = [
    'https://api.allorigins.win/raw?url=',
    'https://corsproxy.io/?url='
  ];
  // Last resort: rss2json gives only the 10 newest items
  var JSON_API = 'https://api.rss2json.com/v1/api.json?rss_url=';
  var CACHE_KEY = 'almayadeen-news', CACHE_MIN = 15;

  function clean(t) { return (t || '').replace(/\s+-\s+[^-]+$/, '').trim(); }

  function show(items) {
    box.innerHTML = '';
    items.forEach(function (it) {
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = it.link; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = it.title;
      li.appendChild(a);
      var d = new Date(it.date);
      if (!isNaN(d)) {
        var t = document.createElement('time');
        t.dateTime = d.toISOString();
        t.textContent = d.toLocaleString('ar', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
        li.appendChild(t);
      }
      box.appendChild(li);
    });
    var count = document.createElement('li');
    count.className = 'news-count';
    count.textContent = items.length + ' خبر';
    box.appendChild(count);
  }

  function fail() {
    box.innerHTML = '<li><a href="https://www.almayadeen.net" target="_blank" rel="noopener">الأخبار غير متاحة حالياً، زوروا موقع الميادين</a></li>';
  }

  function fromXml(text) {
    var doc = new DOMParser().parseFromString(text, 'text/xml');
    var out = [];
    doc.querySelectorAll('item').forEach(function (n) {
      var g = function (tag) { var x = n.querySelector(tag); return x ? x.textContent : ''; };
      var title = clean(g('title'));
      if (title) out.push({ title: title, link: g('link'), date: g('pubDate') });
    });
    return out;
  }

  // Short cache (15 min) so moving around the site doesn't reload the feed each time
  try {
    var c = JSON.parse(sessionStorage.getItem(CACHE_KEY) || 'null');
    if (c && Date.now() - c.at < CACHE_MIN * 60000 && c.items.length) { show(c.items); return; }
  } catch (e) {}

  function done(items) {
    items.sort(function (a, b) { return new Date(b.date) - new Date(a.date); });
    show(items);
    try { sessionStorage.setItem(CACHE_KEY, JSON.stringify({ at: Date.now(), items: items })); } catch (e) {}
  }

  function tryRelay(i) {
    if (i >= RELAYS.length) return tryJson();
    fetch(RELAYS[i] + encodeURIComponent(FEED))
      .then(function (r) { if (!r.ok) throw 0; return r.text(); })
      .then(function (t) { var items = fromXml(t); if (!items.length) throw 0; done(items); })
      .catch(function () { tryRelay(i + 1); });
  }

  function tryJson() {
    fetch(JSON_API + encodeURIComponent(FEED))
      .then(function (r) { return r.json(); })
      .then(function (d) {
        if (d.status !== 'ok' || !d.items.length) throw 0;
        done(d.items.map(function (it) {
          return { title: clean(it.title), link: it.link, date: (it.pubDate || '').replace(' ', 'T') + 'Z' };
        }));
      })
      .catch(fail);
  }

  tryRelay(0);
})();
