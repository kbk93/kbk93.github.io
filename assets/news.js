// Live headlines on the News pages (/news/<domain>/).
// Each <section class="news-feed" data-feed="..."> is filled from its RSS or
// Atom feed. Everything happens in the visitor's browser: nothing is stored in
// the repo, nothing runs on GitHub, and Claude is not involved.
(function () {
  var blocks = document.querySelectorAll('.news-feed[data-feed]');
  if (!blocks.length) return;

  // Free relays that let the browser read a feed from another site; tried in this order
  var RELAYS = [
    'https://api.allorigins.win/raw?url=',
    'https://corsproxy.io/?url='
  ];
  // Last resort: rss2json gives only the 10 newest items
  var JSON_API = 'https://api.rss2json.com/v1/api.json?rss_url=';
  var CACHE_MIN = 15, MAX_ITEMS = 60;

  var TEXT = {
    ar: { count: ' خبر', fail: 'الأخبار غير متاحة حالياً، زوروا موقع ', locale: 'ar' },
    en: { count: ' headlines', fail: 'Headlines unavailable right now. Visit ', locale: 'en-GB' }
  };

  function strip(t) {
    return (t || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
  }

  function load(block) {
    var box = block.querySelector('.news-list');
    var feed = block.getAttribute('data-feed');
    var lang = block.getAttribute('data-lang') === 'ar' ? 'ar' : 'en';
    var gn = block.hasAttribute('data-gn');
    var home = block.getAttribute('data-home');
    var name = block.getAttribute('data-name');
    var L = TEXT[lang];
    var cacheKey = 'news:' + feed;

    // Google News titles end with " - Source": drop it
    function clean(t) {
      t = strip(t);
      return gn ? t.replace(/\s+-\s+[^-]+$/, '').trim() : t;
    }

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
          t.textContent = d.toLocaleString(L.locale, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
          li.appendChild(t);
        }
        box.appendChild(li);
      });
      var count = document.createElement('li');
      count.className = 'news-count';
      count.textContent = items.length + L.count;
      box.appendChild(count);
    }

    function fail() {
      box.innerHTML = '';
      var li = document.createElement('li');
      var a = document.createElement('a');
      a.href = home; a.target = '_blank'; a.rel = 'noopener';
      a.textContent = L.fail + name;
      li.appendChild(a);
      box.appendChild(li);
    }

    // Reads RSS (<item>) and Atom (<entry>) feeds
    function fromXml(text) {
      var doc = new DOMParser().parseFromString(text, 'text/xml');
      var nodes = doc.querySelectorAll('item');
      if (!nodes.length) nodes = doc.getElementsByTagName('entry');
      var out = [];
      Array.prototype.forEach.call(nodes, function (n) {
        function g(tag) { var x = n.getElementsByTagName(tag)[0]; return x ? x.textContent : ''; }
        var link = '';
        var links = n.getElementsByTagName('link');
        for (var i = 0; i < links.length; i++) {
          var rel = links[i].getAttribute('rel');
          if (!rel || rel === 'alternate') { link = links[i].getAttribute('href') || links[i].textContent; break; }
        }
        var title = clean(g('title'));
        if (title && link) out.push({ title: title, link: link.trim(), date: g('pubDate') || g('published') || g('updated') || g('dc:date') });
      });
      return out;
    }

    function done(items) {
      function ms(it) { var t = new Date(it.date).getTime(); return isNaN(t) ? 0 : t; }
      items.sort(function (a, b) { return ms(b) - ms(a); });
      items = items.slice(0, MAX_ITEMS);
      show(items);
      try { sessionStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), items: items })); } catch (e) {}
    }

    function tryRelay(i) {
      if (i >= RELAYS.length) return tryJson();
      fetch(RELAYS[i] + encodeURIComponent(feed))
        .then(function (r) { if (!r.ok) throw 0; return r.text(); })
        .then(function (t) { var items = fromXml(t); if (!items.length) throw 0; done(items); })
        .catch(function () { tryRelay(i + 1); });
    }

    function tryJson() {
      fetch(JSON_API + encodeURIComponent(feed))
        .then(function (r) { return r.json(); })
        .then(function (d) {
          if (d.status !== 'ok' || !d.items.length) throw 0;
          done(d.items.map(function (it) {
            return { title: clean(it.title), link: it.link, date: (it.pubDate || '').replace(' ', 'T') + 'Z' };
          }));
        })
        .catch(fail);
    }

    // Short cache (15 min) so moving around the site doesn't reload each feed
    try {
      var c = JSON.parse(sessionStorage.getItem(cacheKey) || 'null');
      if (c && Date.now() - c.at < CACHE_MIN * 60000 && c.items.length) { show(c.items); return; }
    } catch (e) {}

    tryRelay(0);
  }

  Array.prototype.forEach.call(blocks, load);
})();
