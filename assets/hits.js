// Visit counter, loaded on every page by assets/site.js (the Stats page reads it).
// Counts go to Abacus (abacus.jasoncameron.dev), a free public counter with no
// account and no key: nothing is stored on GitHub, nothing about the visitor is
// kept. Only numbers go up: views of this page, views of the day / month / year,
// and, once per visit, broad facts (phone or computer, language of the browser,
// region guessed from the time zone, where the visit came from).
// Dates follow Tunisia's time. Private pages (/manage/, /admin/) are not counted.
(function () {
  if (window.__kbkHits) return;
  window.__kbkHits = 1;
  if (/^\/(manage|admin)\//.test(location.pathname)) return;
  var OWNER = false;
  try { OWNER = localStorage.getItem('kbk-owner') === '1'; } catch (e) {}
  if (navigator.webdriver || !window.fetch) return;
  if (/bot|crawl|spider|slurp|preview|lighthouse/i.test(navigator.userAgent)) return;

  var BASE = 'https://abacus.jasoncameron.dev/hit/benkhalifa-tn/';

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  // Abacus accepts 30 calls per 10 s from one address: stay under 24, shared with
  // the Stats page and the other tabs (same list of times in the browser).
  function wait() {
    var now = Date.now(), ts;
    try { ts = JSON.parse(lsGet('kbk-abacus-ts') || '[]'); } catch (e) { ts = []; }
    ts = ts.filter(function (t) { return now - t < 10200; });
    if (ts.length < 24) { ts.push(now); lsSet('kbk-abacus-ts', JSON.stringify(ts)); return 0; }
    return ts[0] + 10300 - now;
  }
  var queue = [], busy = false;
  function pump() {
    if (busy || !queue.length) return;
    var d = wait();
    if (d > 0) { busy = true; setTimeout(function () { busy = false; pump(); }, d); return; }
    var key = queue.shift();
    fetch(BASE + key, { keepalive: true, mode: 'cors', credentials: 'omit' }).catch(function () {});
    pump();
  }
  function hit(key) { queue.push(key); pump(); }

  function tn() {
    var p = {};
    try {
      new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Tunis', year: 'numeric', month: '2-digit', day: '2-digit' })
        .formatToParts(new Date()).forEach(function (x) { p[x.type] = x.value; });
    } catch (e) {
      var d = new Date(); p = { year: '' + d.getFullYear(), month: ('0' + (d.getMonth() + 1)).slice(-2), day: ('0' + d.getDate()).slice(-2) };
    }
    return { y: p.year, m: p.year + p.month, d: p.year + p.month + p.day };
  }

  // Same rule as assets/stats.js: /articles/the-age-of-wow/ -> p.articles.the-age-of-wow
  function pageKey(path) {
    var s = path;
    try { s = decodeURIComponent(path); } catch (e) {}
    s = s.replace(/index\.html?$/, '').toLowerCase().replace(/[^a-z0-9]+/g, '.').replace(/^\.+|\.+$/g, '');
    if (!s) s = 'home';
    var k = 'p.' + s;
    if (k.length > 64) {
      var h = 0;
      for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
      k = k.slice(0, 55) + '.' + h.toString(36).slice(0, 8);
    }
    return k;
  }

  function device() {
    var ua = navigator.userAgent;
    if (/iPad|Tablet|PlayBook|Silk/i.test(ua) || (/Android/i.test(ua) && !/Mobile/i.test(ua)) ||
        (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'tablet';
    if (/Mobi|iPhone|iPod|Android|Opera Mini|IEMobile/i.test(ua)) return 'mobile';
    return 'desktop';
  }
  function source() {
    var r = document.referrer, h = '';
    if (!r) return 'direct';
    try { h = new URL(r).hostname.replace(/^www\./, ''); } catch (e) { return 'other'; }
    if (h === location.hostname.replace(/^www\./, '')) return 'direct';
    if (/(^|\.)(google|bing|yahoo|duckduckgo|yandex|ecosia|qwant|baidu|brave|startpage)\./.test(h)) return 'search';
    if (/(^|\.)(facebook|fb|instagram|t\.co|twitter|x|linkedin|whatsapp|wa\.me|telegram|t\.me|youtube|youtu\.be|tiktok|reddit|pinterest|tumblr|threads|snapchat)\b/.test(h) ||
        /^(t\.co|x\.com|t\.me|wa\.me|lm\.facebook\.com|l\.facebook\.com)$/.test(h)) return 'social';
    if (/(chatgpt|openai|claude|perplexity|gemini|copilot)\./.test(h)) return 'ai';
    return 'site';
  }
  function language() {
    var l = ((navigator.languages && navigator.languages[0]) || navigator.language || '').slice(0, 2).toLowerCase();
    return ['ar', 'fr', 'en'].indexOf(l) > -1 ? l : 'other';
  }
  function region() {
    var z = '';
    try { z = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    if (z === 'Africa/Tunis') return 'tn';
    if (z === 'Europe/Paris') return 'fr';
    if (/^Europe\//.test(z)) return 'eu';
    if (/^Asia\/(Riyadh|Dubai|Qatar|Kuwait|Bahrain|Muscat|Baghdad|Amman|Beirut|Damascus|Gaza|Hebron|Aden)$|^Africa\/(Algiers|Casablanca|El_Aaiun|Cairo|Tripoli|Khartoum|Nouakchott|Djibouti|Mogadishu)$/.test(z)) return 'arab';
    if (/^America\//.test(z)) return 'am';
    return 'other';
  }

  function go() {
    var t = tn();
    // this page
    hit(pageKey(location.pathname));
    hit('pv.all'); hit('pv.y.' + t.y); hit('pv.m.' + t.m); hit('pv.d.' + t.d);
    // Karim's own visits (his browsers are marked when he opens /manage/ or /stats/#karim)
    if (OWNER) {
      var sec = location.pathname.split('/')[1] || 'home';
      var HUB = { arts: 'arts', caricatures: 'arts', videos: 'arts', read: 'read', articles: 'read', literature: 'read', news: 'read', learn: 'learn', teaching: 'learn',
        fun: 'fun', random: 'fun', play: 'fun', lisicafe: 'fun', 'with-them': 'fun', services: 'services', 'talk-now': 'services',
        shopping: 'services', 'web-design': 'services', stats: 'services', alhamdulillah: 'deen', home: 'home' };
      hit('own.pv.all'); hit('own.pv.y.' + t.y); hit('own.pv.m.' + t.m); hit('own.pv.d.' + t.d); hit('own.sec.' + (HUB[sec] || 'other'));
    }
    // once per visit (tab session)
    var inSession = false;
    try { inSession = !!sessionStorage.getItem('kbk-hit-s'); sessionStorage.setItem('kbk-hit-s', '1'); } catch (e) {}
    if (!inSession) {
      hit('s.all'); hit('s.m.' + t.m);
      hit('dev.' + device()); hit('src.' + source()); hit('lang.' + language()); hit('geo.' + region());
    }
    // once per visitor: ever, this month, today
    var v;
    try { v = JSON.parse(lsGet('kbk-hit-v') || 'null'); } catch (e) { v = null; }
    if (!v) { v = {}; hit('v.all'); }
    if (v.y !== t.y) hit('v.y.' + t.y);
    if (v.m !== t.m) hit('v.m.' + t.m);
    if (v.d !== t.d) hit('v.d.' + t.d);
    lsSet('kbk-hit-v', JSON.stringify({ y: t.y, m: t.m, d: t.d }));
  }
  if (document.readyState === 'complete') setTimeout(go, 300);
  else window.addEventListener('load', function () { setTimeout(go, 300); });
})();
