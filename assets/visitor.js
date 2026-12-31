// "You, right now" on the Random page: a map of where the visitor is, and what
// their browser tells any website (time, browser, language, device, IP address,
// place, how they came here), plus the number of visitors on the site right now.
// Everything is worked out in the visitor's own browser and shown only to them:
// nothing is stored or sent to this site.
(function () {
  var box = document.getElementById('you');
  if (!box) return;
  var list = document.getElementById('you-list');
  var mapEl = document.getElementById('you-map');
  var accEl = document.getElementById('you-acc');
  var btn = document.getElementById('you-precise');
  var onlineEl = document.getElementById('you-online');
  var ua = navigator.userAgent || '';
  var rows = {};
  var ORDER = ['time', 'country', 'region', 'city', 'address', 'coords', 'ip', 'isp', 'came',
    'device', 'system', 'browser', 'lang', 'screen', 'net', 'mac'];

  function set(key, label, value, note) {
    var r = rows[key];
    if (!r) {
      r = rows[key] = document.createElement('div');
      r.className = 'you-row';
      r.innerHTML = '<dt></dt><dd translate="no"></dd>';
      r.setAttribute('data-k', key);
      var at = ORDER.indexOf(key), next = null;
      Array.prototype.some.call(list.children, function (x) {
        if (ORDER.indexOf(x.getAttribute('data-k')) > at) { next = x; return true; }
      });
      list.insertBefore(r, next);
    }
    r.querySelector('dt').textContent = label;
    var dd = r.querySelector('dd');
    dd.textContent = value == null || value === '' ? '—' : value;
    if (note) { var s = document.createElement('small'); s.textContent = note; dd.appendChild(s); }
  }

  // ---------- time ----------
  var tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
  var clockFmt = null;
  try {
    clockFmt = new Intl.DateTimeFormat('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
      hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false });
  } catch (e) {}
  function utcOffset() {
    var m = -new Date().getTimezoneOffset(), s = m >= 0 ? '+' : '−';
    m = Math.abs(m);
    return 'UTC' + s + String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
  }
  function tickTime() {
    var now = new Date();
    set('time', 'Your time', clockFmt ? clockFmt.format(now) : now.toString(),
      (tz ? tz.replace(/_/g, ' ') + ' · ' : '') + utcOffset());
  }

  // ---------- browser, device, system ----------
  function browserName() {
    var m;
    if ((m = ua.match(/Edg(?:e|A|iOS)?\/([\d.]+)/))) return 'Microsoft Edge ' + m[1].split('.')[0];
    if ((m = ua.match(/OPR\/([\d.]+)/)) || (m = ua.match(/Opera\/([\d.]+)/))) return 'Opera ' + m[1].split('.')[0];
    if ((m = ua.match(/SamsungBrowser\/([\d.]+)/))) return 'Samsung Internet ' + m[1].split('.')[0];
    if ((m = ua.match(/YaBrowser\/([\d.]+)/))) return 'Yandex Browser ' + m[1].split('.')[0];
    if ((m = ua.match(/UCBrowser\/([\d.]+)/))) return 'UC Browser ' + m[1].split('.')[0];
    if ((m = ua.match(/FBAN|FBAV|FB_IAB/))) return 'Facebook in-app browser';
    if ((m = ua.match(/Instagram/))) return 'Instagram in-app browser';
    if (/; wv\)/.test(ua)) return 'In-app browser (Android WebView)';
    if ((m = ua.match(/(?:Firefox|FxiOS)\/([\d.]+)/))) return 'Firefox ' + m[1].split('.')[0];
    if ((m = ua.match(/CriOS\/([\d.]+)/))) return 'Chrome ' + m[1].split('.')[0] + ' (iOS)';
    if (navigator.brave) return 'Brave';
    if ((m = ua.match(/Chrome\/([\d.]+)/))) return 'Chrome ' + m[1].split('.')[0];
    if ((m = ua.match(/Version\/([\d.]+).*Safari/))) return 'Safari ' + m[1].split('.').slice(0, 2).join('.');
    return 'Unknown browser';
  }

  var isIPad = /iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  function system() {
    var m;
    if (/iPhone/.test(ua)) { m = ua.match(/OS (\d+)_(\d+)/); return 'iOS' + (m ? ' ' + m[1] + '.' + m[2] : ''); }
    if (isIPad) { m = ua.match(/OS (\d+)_(\d+)/); return 'iPadOS' + (m ? ' ' + m[1] + '.' + m[2] : ''); }
    if ((m = ua.match(/Android ([\d.]+)/))) return 'Android ' + m[1];
    if (/Windows NT 10/.test(ua)) return 'Windows 10 or 11';
    if ((m = ua.match(/Windows NT ([\d.]+)/))) return 'Windows (NT ' + m[1] + ')';
    if (/Mac OS X/.test(ua)) return 'macOS';
    if (/CrOS/.test(ua)) return 'ChromeOS';
    if (/Linux/.test(ua)) return 'Linux';
    return 'Unknown';
  }
  function device(model) {
    if (/iPhone/.test(ua)) return ['📱', 'Mobile', 'Apple iPhone'];
    if (isIPad) return ['📱', 'Tablet', 'Apple iPad'];
    if (/Android/.test(ua)) {
      var mob = /Mobile/.test(ua);
      var name = model || ((ua.match(/Android [\d.]+; (?:[a-z]{2}[-_][a-z]{2}; )?([^;)]+?)(?: Build|\))/i) || [])[1] || '');
      if (name === 'K') name = ''; // Chrome hides the model unless it tells it separately
      return [mob ? '📱' : '📱', mob ? 'Mobile' : 'Tablet', name ? 'Android · ' + name : 'Android device'];
    }
    if (/Macintosh/.test(ua)) return ['💻', 'Computer', 'Apple Mac (iMac, MacBook or Mac mini: browsers don\'t say which)'];
    if (/Windows/.test(ua)) return ['💻', 'Computer', 'Windows PC'];
    if (/CrOS/.test(ua)) return ['💻', 'Computer', 'Chromebook'];
    if (/SMART-TV|SmartTV|Tizen|Web0S|BRAVIA/i.test(ua)) return ['📺', 'TV', 'Smart TV'];
    return ['💻', 'Computer', /Linux/.test(ua) ? 'Linux PC' : 'Desktop'];
  }
  function showDevice(model) {
    var d = device(model);
    set('device', 'Device', d[0] + ' ' + d[1] + ' · ' + d[2]);
  }

  function languages() {
    var names = null;
    try { names = new Intl.DisplayNames(['en'], { type: 'language' }); } catch (e) {}
    var ls = (navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language]).filter(Boolean);
    var first = ls[0] || '';
    var nice = function (l) { try { return names ? names.of(l) : l; } catch (e) { return l; } };
    return [nice(first) + (first ? ' · ' + first : ''), ls.length > 1 ? 'Also: ' + ls.slice(1).map(nice).join(', ') : ''];
  }

  // ---------- how they came here ----------
  function arrival() {
    var p = new URLSearchParams(location.search), src = p.get('utm_source');
    var ref = document.referrer, host = '';
    try { host = ref ? new URL(ref).hostname.replace(/^www\./, '') : ''; } catch (e) {}
    var mine = /(^|\.)benkhalifa\.tn$|kbk93\.github\.io$/.test(host);
    var nav = '';
    try { var en = performance.getEntriesByType('navigation')[0]; nav = en && en.type; } catch (e) {}
    if (nav === 'reload') return ['Reloaded this page', ''];
    if (nav === 'back_forward') return ['Back / forward button', ''];
    if (src) return ['Link marked "' + src + '"' + (p.get('utm_medium') ? ' (' + p.get('utm_medium') + ')' : ''), ''];
    if (p.get('fbclid')) return ['Link shared on Facebook', ''];
    if (p.get('gclid')) return ['Google ad', ''];
    if (!host) return ['Typed the address, a bookmark, or a link from an app', 'Apps like WhatsApp or Telegram don\'t say they sent you'];
    if (mine) {
      var path = ''; try { path = new URL(ref).pathname; } catch (e) {}
      return ['From another page of this site', path || '/'];
    }
    var engines = { google: 'Google', bing: 'Bing', duckduckgo: 'DuckDuckGo', yahoo: 'Yahoo', yandex: 'Yandex', qwant: 'Qwant', ecosia: 'Ecosia', baidu: 'Baidu' };
    for (var k in engines) if (host.indexOf(k + '.') !== -1) return ['Search on ' + engines[k], host];
    var social = { 'facebook.com': 'Facebook', 'fb.com': 'Facebook', 'instagram.com': 'Instagram', 't.co': 'X (Twitter)', 'x.com': 'X (Twitter)',
      'linkedin.com': 'LinkedIn', 't.me': 'Telegram', 'web.telegram.org': 'Telegram', 'web.whatsapp.com': 'WhatsApp', 'youtube.com': 'YouTube',
      'reddit.com': 'Reddit', 'tiktok.com': 'TikTok', 'chatgpt.com': 'ChatGPT', 'claude.ai': 'Claude', 'perplexity.ai': 'Perplexity' };
    for (var s in social) if (host === s || host.slice(-s.length - 1) === '.' + s) return ['Link on ' + social[s], host];
    return ['Link on another website', host];
  }

  // ---------- network & place ----------
  function flag(cc) {
    if (!cc || cc.length !== 2) return '';
    return String.fromCodePoint.apply(null, cc.toUpperCase().split('').map(function (c) { return 127397 + c.charCodeAt(0); })) + ' ';
  }
  function getJSON(url, ms) {
    var ctl = window.AbortController ? new AbortController() : null;
    var t = setTimeout(function () { ctl && ctl.abort(); }, ms || 7000);
    return fetch(url, ctl ? { signal: ctl.signal } : {}).then(function (r) {
      clearTimeout(t); if (!r.ok) throw new Error(r.status); return r.json();
    });
  }
  // Three free services, no account; the first that answers wins.
  function ipPlace() {
    return getJSON('https://get.geojs.io/v1/ip/geo.json').then(function (j) {
      if (!j.ip) throw 0;
      return { ip: j.ip, city: j.city, region: j.region, country: j.country, cc: j.country_code,
        lat: +j.latitude, lon: +j.longitude, isp: j.organization_name };
    }).catch(function () {
      return getJSON('https://ipwho.is/').then(function (j) {
        if (!j.success) throw 0;
        return { ip: j.ip, city: j.city, region: j.region, country: j.country, cc: j.country_code,
          lat: j.latitude, lon: j.longitude, isp: j.connection && (j.connection.isp || j.connection.org) };
      });
    }).catch(function () {
      return getJSON('https://ipapi.co/json/').then(function (j) {
        if (!j.ip) throw 0;
        return { ip: j.ip, city: j.city, region: j.region, country: j.country_name, cc: j.country_code,
          lat: j.latitude, lon: j.longitude, isp: j.org };
      });
    });
  }
  function regionLabel(cc) {
    return { TN: 'Governorate', DZ: 'Wilaya', MA: 'Region', US: 'State', CA: 'Province', FR: 'Region', DE: 'State',
      AU: 'State', IN: 'State', BR: 'State', MX: 'State', IT: 'Region', ES: 'Region', EG: 'Governorate', SA: 'Province',
      LY: 'District', GB: 'Nation / region', BE: 'Region', CH: 'Canton', NL: 'Province', TR: 'Province' }[cc] || 'Region / state';
  }
  function showPlace(p, precise) {
    set('country', 'Country', flag(p.cc) + (p.country || '—'));
    set('region', regionLabel(p.cc), p.region || '—');
    set('city', 'City / area', p.city || '—', precise && p.detail ? p.detail : '');
  }

  // ---------- map (Leaflet + OpenStreetMap data, loaded only here) ----------
  var map = null, marker = null, circle = null;
  function loadLeaflet() {
    if (window.L) return Promise.resolve();
    return new Promise(function (ok, ko) {
      var css = document.createElement('link');
      css.rel = 'stylesheet'; css.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css';
      document.head.appendChild(css);
      var s = document.createElement('script');
      s.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js';
      s.onload = ok; s.onerror = ko;
      document.head.appendChild(s);
    });
  }
  function showOnMap(lat, lon, radius, zoom, label) {
    if (!mapEl) { marker = true; return Promise.resolve(); }
    return loadLeaflet().then(function () {
      if (!map) {
        mapEl.innerHTML = '';
        map = L.map(mapEl, { scrollWheelZoom: false, attributionControl: true });
        L.tileLayer('https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}{r}.png', {
          maxZoom: 19, subdomains: 'abcd',
          attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · © <a href="https://carto.com/attributions">CARTO</a>'
        }).addTo(map);
      }
      var icon = L.divIcon({ className: 'you-pin', html: '<span></span>', iconSize: [22, 22], iconAnchor: [11, 11] });
      if (marker) marker.remove();
      if (circle) circle.remove();
      circle = L.circle([lat, lon], { radius: radius, color: '#2e7d4f', weight: 1.5, fillColor: '#2e7d4f', fillOpacity: .12 }).addTo(map);
      marker = L.marker([lat, lon], { icon: icon, title: label }).addTo(map).bindPopup(label);
      map.setView([lat, lon], zoom);
      setTimeout(function () { map.invalidateSize(); }, 200);
    }).catch(function () {
      mapEl.innerHTML = '<p class="rnd-wait">The map didn\'t load. <a href="https://www.openstreetmap.org/?mlat=' + lat + '&mlon=' + lon +
        '#map=' + zoom + '/' + lat + '/' + lon + '" target="_blank" rel="noopener">See the spot on OpenStreetMap ↗</a></p>';
    });
  }

  function precise() {
    if (!navigator.geolocation) { accEl.textContent = 'Your browser can\'t give an exact position.'; return; }
    btn.disabled = true;
    btn.textContent = 'Locating…';
    var gps = KBKProgress({ id: 'gps', est: 5000, small: true, title: ['Finding your exact spot…', 'Recherche de votre position exacte…', 'جارٍ تحديد موقعك بدقة…'] });
    btn.after(gps.node);
    navigator.geolocation.getCurrentPosition(function (pos) {
      gps.learn(); gps.stop();
      var lat = pos.coords.latitude, lon = pos.coords.longitude, acc = Math.round(pos.coords.accuracy);
      btn.hidden = true;
      accEl.textContent = 'Exact position, from your device (within about ' + (acc >= 1000 ? (acc / 1000).toFixed(1) + ' km' : acc + ' m') + ').';
      set('coords', 'Coordinates', lat.toFixed(5) + ', ' + lon.toFixed(5), '± ' + acc + ' m');
      showOnMap(lat, lon, Math.max(acc, 15), acc < 200 ? 17 : acc < 2000 ? 14 : 12, 'You are here');
      // Address of that spot, from OpenStreetMap's free search service
      getJSON('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&accept-language=en&lat=' + lat + '&lon=' + lon, 9000)
        .then(function (j) {
          var a = j.address || {};
          showPlace({
            cc: (a.country_code || '').toUpperCase(), country: a.country,
            region: a.state || a.province || a.region || a.county,
            city: a.city || a.town || a.village || a.municipality || a.suburb || a.county,
            detail: [a.road, a.suburb || a.neighbourhood, a.postcode].filter(Boolean).join(', ')
          }, true);
          if (j.display_name) set('address', 'Nearest address', j.display_name);
        }).catch(function () {});
    }, function (err) {
      gps.stop();
      btn.disabled = false;
      btn.textContent = '📍 Show my exact spot';
      accEl.textContent = err.code === 1
        ? 'You said no to sharing your position, so your place stays approximate. You can change that in your browser\'s site settings.'
        : 'Your device couldn\'t find its position. Try again outside or with location turned on.';
    }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
  }
  btn.addEventListener('click', precise);

  // ---------- fill in ----------
  tickTime();
  setInterval(tickTime, 1000);
  set('browser', 'Browser', browserName());
  var lg = languages();
  set('lang', 'Browser language', lg[0], lg[1]);
  showDevice('');
  set('system', 'System', system());
  set('screen', 'Screen', screen.width + ' × ' + screen.height + ' px' + (window.devicePixelRatio > 1 ? ' (×' + (Math.round(devicePixelRatio * 100) / 100) + ')' : ''),
    'Window: ' + window.innerWidth + ' × ' + window.innerHeight);
  var c = navigator.connection;
  if (c && c.effectiveType) {
    set('net', 'Connection', ({ 'slow-2g': 'Very slow', '2g': 'Slow (2G-like)', '3g': 'Medium (3G-like)', '4g': 'Fast (4G or better)' })[c.effectiveType] || c.effectiveType,
      c.downlink ? 'About ' + c.downlink + ' Mb/s' : '');
  }
  set('ip', 'IP address', 'Looking up…');
  set('isp', 'Internet provider', 'Looking up…');
  set('country', 'Country', 'Looking up…');
  set('region', 'Region / state', 'Looking up…');
  set('city', 'City / area', 'Looking up…');
  var look = KBKProgress({ id: 'visitor', est: 1500, small: true, delay: 300, title: ['Looking up your connection…', 'Lecture de votre connexion…', 'جارٍ قراءة اتصالك…'] });
  rows.ip.parentNode.parentNode.insertBefore(look.node, rows.ip.parentNode);
  var arr = arrival();
  set('came', 'How you came here', arr[0], arr[1]);
  set('mac', 'MAC address', 'Not visible', 'No browser ever gives it to a website: it never leaves your local network.');

  // Chrome / Edge on Android can tell the phone model and exact versions
  if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) {
    navigator.userAgentData.getHighEntropyValues(['model', 'platformVersion']).then(function (h) {
      if (h.model) showDevice(h.model);
      if (h.platform === 'Windows' && h.platformVersion) {
        set('system', 'System', parseInt(h.platformVersion, 10) >= 13 ? 'Windows 11' : 'Windows 10');
      } else if (h.platform === 'macOS' && h.platformVersion) {
        set('system', 'System', 'macOS ' + h.platformVersion.split('.').slice(0, 2).join('.'));
      }
    }).catch(function () {});
  }

  ipPlace().then(function (p) {
    look.learn(); look.stop();
    set('ip', 'IP address', p.ip, p.ip.indexOf(':') !== -1 ? 'IPv6' : 'IPv4');
    set('isp', 'Internet provider', p.isp || '—');
    if (!rows.address) showPlace(p, false);
    if (!marker && isFinite(p.lat) && isFinite(p.lon)) {
      accEl.textContent = 'Approximate position, from your internet address (usually the right city, sometimes your provider\'s).';
      showOnMap(p.lat, p.lon, 6000, 11, (p.city || p.region || p.country || 'Around here'));
    }
  }).catch(function () {
    look.stop();
    set('ip', 'IP address', 'Couldn\'t be read', 'An ad blocker or a VPN can hide it');
    ['isp', 'country', 'region', 'city'].forEach(function (k) { rows[k] && (rows[k].querySelector('dd').textContent = '—'); });
    if (!marker) {
      accEl.textContent = 'Your place couldn\'t be found from your internet address. Tap “Show my exact spot”.';
    }
  });

  // visitors right now (assets/online.js)
  (function wait(n) {
    if (window.KBKOnline) {
      window.KBKOnline.watch(function (count, live) {
        onlineEl.textContent = live ? String(count) : '…';
        onlineEl.parentNode.classList.toggle('live', live);
        var w = onlineEl.parentNode.querySelector('.you-online-txt');
        if (w) w.textContent = live ? (count === 1 ? 'visitor on the site right now: you' : 'visitors on the site right now, you included') : 'counting visitors…';
      });
    } else if (n < 40) setTimeout(function () { wait(n + 1); }, 250);
  })(0);
})();
