// Home page: the picture under the watch takes turns with two other scenes, in the same frame
// and at the same ratio:
//   1. the framed print (the image itself), 7 s
//   2. trees under the weather of this very moment where the visitor is, in front of the
//      sky of the hour (sun, dusk, moon, stars, clouds, rain, fog, storm), 7 s. The only text is the temperature and
//      the name of the town, small, in the sky. The trees are those of the region (landscape()),
//      and the leaves follow the season.
//   3. the Earth seen from space, which turns, then a fall down to the visitor's place, 16 s (Earth()).
//      If the satellite pictures have not all arrived, or the device cannot draw it, it is skipped.
// Everything is drawn by the visitor's browser: no video, nothing stored on GitHub.
// The place is the visitor's real one, given by their device (GPS, Wi-Fi), and their browser asks
// them first: no website can know it otherwise. Asked once, 5 s after the page opens; its name then
// comes from OpenStreetMap (or BigDataCloud). Without their yes, the internet address only serves to
// pick the weather, and NO town is written: that address often gives the provider's town (Kairouan
// for someone in Bizerte). A small button then offers the exact place.
// Nothing is kept except in the visitor's own browser.
// The weather comes from Open-Meteo, or from MET Norway when Open-Meteo refuses (its free limit
// is counted per internet address, often shared on mobile networks). Both are free, no key, and
// asked at most every 15 minutes. If neither answers, the print stays alone rather than showing invented weather. The position of the sun
// and the moon is calculated here. Claude is not involved.
(function () {
  var fig = document.querySelector('.home-side .page-cover');
  var print = fig && fig.querySelector('img');
  if (!print || !window.requestAnimationFrame) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var HOME = { lat: 37.23, lon: 9.86, city: 'Menzel Abderrahmen' }, HOLD = { print: 7, sky: 7, earth: 16 }, SLIDE = 1.1;
  var FRESH = 15 * 60e3, OLD = 90 * 60e3, KEY = 'kbk-sky5', SAID = 'kbk-where';

  function layer() {
    var c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;visibility:hidden';
    return c;
  }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function size(c) {
    var d = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(2, Math.round(fig.clientWidth * d)), h = Math.max(2, Math.round(fig.clientHeight * d));
    if (c.width === w && c.height === h) return false;
    c.width = w; c.height = h;
    return true;
  }

  // ==================== Scene 2: the trees and the real sky ====================
  var now = null;                         // the last weather received: { t, lat, lon, city, exact, high, temp, code, cloud, rain, wind, gust, dir }
  try {
    now = JSON.parse(localStorage.getItem(KEY) || 'null');
    ['kbk-sky', 'kbk-sky2', 'kbk-sky3', 'kbk-sky4'].forEach(function (k) { localStorage.removeItem(k); });
  } catch (e) {}
  var asked = 0;
  function askWeather() {
    if (now && Date.now() - now.t < FRESH || Date.now() - asked < 60e3) return;
    asked = Date.now();
    if (said() === 'yes') exactPlace().then(weatherAt).catch(roughly);
    else roughly();
  }
  function roughly() { whereAmI().then(weatherAt).catch(function () {}); }
  function weatherAt(at) {
    return openMeteo(at).catch(function () { return metNorway(at); }).then(function (w) {
      if (!at.exact && now && now.exact && haveWeather()) return;   // never replace the real place by a guess
      w.t = Date.now(); w.lat = at.lat; w.lon = at.lon; w.city = at.city; w.exact = !!at.exact; w.spot = at.spot; now = w;
      if (cur === 'sky' && sky) sky.prepare();
      try { localStorage.setItem(KEY, JSON.stringify(w)); } catch (e) {}
    });
  }
  // What the visitor answered: 'yes', 'asked' (no, or no answer), or nothing yet
  function said(v) {
    try { if (v) localStorage.setItem(SAID, v); return localStorage.getItem(SAID); } catch (e) { return v || 'asked'; }
  }
  function lang() {
    try { var l = localStorage.getItem('kbk-lang'); if (l === 'fr' || l === 'ar') return l; } catch (e) {}
    return 'en';
  }
  function exactPlace() {
    return new Promise(function (ok, no) {
      if (!navigator.geolocation) return no({ code: 2 });
      navigator.geolocation.getCurrentPosition(ok, no, { enableHighAccuracy: true, timeout: 20000, maximumAge: 10 * 60e3 });
    }).then(function (pos) {
      said('yes');
      var c = pos.coords;
      if (c.accuracy > 5000) throw { code: 2 };   // some computers only know the region: not a place
      return placeName(c.latitude, c.longitude).catch(function () { return ''; }).then(function (name) {
        return { lat: Math.round(c.latitude * 100) / 100, lon: Math.round(c.longitude * 100) / 100, city: name, exact: true,
          spot: [+c.latitude.toFixed(5), +c.longitude.toFixed(5), Math.round(c.accuracy)] };   // the real spot, for the fall from space
      });
    }, function (e) { if (e && e.code === 1) said('asked'); throw e; });
  }
  // The village or town itself; in a big city, the district. Never the governorate or the capital
  function placeName(a, o) {
    var l = lang(), at = '&lat=' + a.toFixed(4) + '&lon=' + o.toFixed(4);
    return json('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&accept-language=' +
      { en: 'en,fr', fr: 'fr,en', ar: 'ar,fr' }[l] + at).then(function (j) {
      var d = j.address || {};
      var n = d.village || d.town || d.hamlet || d.suburb || d.city_district || d.neighbourhood || d.city || d.municipality;
      if (!n) throw 0;
      return String(n);
    }).catch(function () {
      return json('https://api.bigdatacloud.net/data/reverse-geocode-client?localityLanguage=' + l +
        '&latitude=' + a.toFixed(4) + '&longitude=' + o.toFixed(4)).then(function (j) {
        return String(j.locality || j.city || '');
      });
    });
  }
  function json(u) {
    var late = new Promise(function (ok, no) { setTimeout(no, 6000); });
    return Promise.race([late, fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); })]);
  }
  // Without the visitor's yes: roughly where their internet address is, for the weather only, no name
  function whereAmI() {
    function ask(u) {
      return json(u).then(function (j) {
        var a = parseFloat(j.latitude), o = parseFloat(j.longitude);
        if (!isFinite(a) || !isFinite(o)) throw 0;
        return { lat: Math.round(a * 100) / 100, lon: Math.round(o * 100) / 100, city: '' };
      });
    }
    return ask('https://get.geojs.io/v1/ip/geo.json')
      .catch(function () { return ask('https://ipwho.is/'); })
      .catch(function () { return ask('https://ipapi.co/json/'); })
      .catch(function () { return HOME; });
  }
  function openMeteo(at) {
    return json('https://api.open-meteo.com/v1/forecast?latitude=' + at.lat + '&longitude=' + at.lon +
      '&current=temperature_2m,weather_code,cloud_cover,precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m').then(function (j) {
      var c = j.current;
      if (!c || typeof c.weather_code !== 'number') throw 0;
      return { high: +j.elevation || 0, temp: c.temperature_2m, code: c.weather_code, cloud: +c.cloud_cover || 0, rain: +c.precipitation || 0,
        wind: +c.wind_speed_10m || 0, gust: +c.wind_gusts_10m || 0, dir: +c.wind_direction_10m || 0 };
    });
  }
  // Second source: the hour we are in, its symbol turned into the same codes
  function metNorway(at) {
    return json('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=' + at.lat + '&lon=' + at.lon).then(function (j) {
      var e = null, i, l = j.properties.timeseries;
      for (i = 0; i < l.length && (!e || Date.parse(l[i].time) <= Date.now()); i++) e = l[i];
      if (Math.abs(Date.parse(e.time) - Date.now()) > 3 * 36e5) throw 0;
      var d = e.data.instant.details, n = e.data.next_1_hours || e.data.next_6_hours || {}, y = (n.summary || {}).symbol_code || '';
      var level = /^light/.test(y) ? 0 : /^heavy/.test(y) ? 2 : 1, code = 0;
      if (/thunder/.test(y)) code = 95;
      else if (/snow|sleet/.test(y)) code = [71, 73, 75][level];
      else if (/rain/.test(y)) code = [61, 63, 65][level];
      else if (/fog/.test(y)) code = 45;
      return { high: +((j.geometry || {}).coordinates || [])[2] || 0, temp: d.air_temperature, code: code, cloud: +d.cloud_area_fraction || 0, rain: 0, wind: (+d.wind_speed || 0) * 3.6,
        gust: (+d.wind_speed || 0) * 3.6 * 1.5, dir: +d.wind_from_direction || 0 };
    });
  }
  function haveWeather() { return !!now && Date.now() - now.t < OLD; }

  // Height and direction of the sun and the moon, in radians (azimuth from the south, west positive)
  function astro(ms, LAT, LON) {
    var r = Math.PI / 180, d = ms / 864e5 - 10957.5, e = r * 23.4397;
    function place(l, b) {
      var ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
      var de = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
      var h = r * (280.16 + 360.9856235 * d) + r * LON - ra, f = r * LAT;
      return { de: de, alt: Math.asin(Math.sin(f) * Math.sin(de) + Math.cos(f) * Math.cos(de) * Math.cos(h)),
        az: Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(f) - Math.tan(de) * Math.cos(f)) };
    }
    var M = r * (357.5291 + .98560028 * d);
    var ls = M + r * (1.9148 * Math.sin(M) + .02 * Math.sin(2 * M)) + r * 102.9372 + Math.PI;
    var mm = r * (134.963 + 13.064993 * d);
    var lm = r * (218.316 + 13.176396 * d) + r * 6.289 * Math.sin(mm), bm = r * 5.128 * Math.sin(r * (93.272 + 13.22935 * d));
    var phase = ((lm - ls) / (2 * Math.PI) % 1 + 1) % 1;       // 0 new, .5 full
    var sun = place(ls, 0);
    return { sun: sun, moon: place(lm, bm), phase: phase, north: r * LAT < sun.de };   // north: the midday sun is in the north
  }

  // Which landscape grows there: from the position and the altitude (metres). Broad strokes on
  // purpose: a dozen landscapes for the whole world, the first line that fits wins.
  function landscape(lat, lon, high) {
    var a = Math.abs(lat);
    function box(s, n, w, e) { return lat >= s && lat <= n && lon >= w && lon <= e; }
    var cold = a > 23.5 ? a + high / 110 : a;                       // going up is like going towards the pole
    if (box(-39.5, -10, 112, 154.5)) return a < 20 ? 'tropicsOz' : 'eucalyptus';
    if (cold >= 58) return 'taiga';
    if (a < 23.5 && high > 1700) return 'highland';
    if (box(33.8, 37.6, -10, 12) || box(35, 43, -10, 4.5) || box(43, 44.2, 3, 7.6) || box(36, 44.6, 7.6, 20) ||
      box(34.5, 41.3, 20, 30) || box(31, 37.6, 30, 36.8) || box(32.4, 33.8, 10, 24) ||
      box(32, 39.5, -124.5, -117) || box(-38, -30, -74, -70) || box(-35, -32, 17, 20.5)) return lat > 39.5 ? 'medNorth' : 'med';
    if (box(15.5, 35, -18, 60) || box(24, 34, 60, 72) || box(28, 37, -117, -103) || box(-29, -17, 11, 22) || box(-28, -5, -82, -70)) return 'desert';
    if (box(-5, 7.5, 8, 30) || box(4, 8, -13, 8)) return 'tropics';
    if (box(-26, 15.5, -18, 52)) return 'savanna';
    if (a < 23.5 || box(23, 27.5, -83, -77)) return 'tropics';
    if (a < 35) return 'subtropics';
    return cold > 50.5 || (cold > 44 && (lon > 12 || lon < -60)) ? 'temperateCool' : 'temperate';
  }
  // Leaves of the trees that lose them: how many (0 to 1), and their colours
  function season(lat, ms) {
    var m = new Date(ms), k = (m.getUTCMonth() + (m.getUTCDate() - 1) / 30.5 + (lat < 0 ? 6 : 0)) % 12;     // 0 = 1 January in the north
    if (k < 2.8 || k > 11) return { n: 0, c: ['#5a4630', '#9a7a4c'] };
    if (k < 4.6) return { n: clamp((k - 2.8) / 1.6, .12, 1), c: ['#3f6a2c', '#b4d07a'] };
    if (k < 8.9) return { n: 1, c: ['#1f4424', '#86b05a'] };
    if (k < 10) return { n: 1, c: ['#6d5a22', '#d9a441'] };
    return { n: clamp((11 - k) * .8, .08, .8), c: ['#6e3a1c', '#d98a3a'] };
  }

  function rgb(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function css(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a === undefined ? 1 : a) + ')'; }
  // Sky by height of the sun (degrees): top, middle, horizon, light received by the trees
  var SKY = [
    [-18, '#060c1f', '#0d1a38', '#1a2b4f', '#3a4c6e'], [-10, '#0f1d42', '#2b3a66', '#5d5878', '#435070'],
    [-4, '#24407a', '#7d7397', '#e39a72', '#5b586c'], [0, '#3f70ab', '#c3a79d', '#f8b46c', '#a08070'],
    [6, '#4688c6', '#a3c6dc', '#f8dcae', '#dfc099'], [18, '#3c86cc', '#83b9e2', '#d8eaf0', '#f8efdc'],
    [60, '#2b7ac8', '#6fb0e4', '#cbe5f3', '#ffffff']
  ].map(function (r) { return [r[0]].concat(r.slice(1).map(rgb)); });
  function skyAt(alt) {
    for (var i = 1; i < SKY.length - 1 && alt > SKY[i][0]; i++);
    var a = SKY[i - 1], b = SKY[i], k = clamp((alt - a[0]) / (b[0] - a[0]), 0, 1);
    return [1, 2, 3, 4].map(function (j) { return mix(a[j], b[j], k); });
  }

  function Sky(canvas) {
    var g = canvas.getContext('2d');
    if (!g) return null;
    var seed, trees, W, H, sc, bg, clouds, drops, stars, flash;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function off(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; }

    // ---------- The trees, in units of the height of the frame ----------
    // o: trunk length, len: how branches shorten [least, spread], open: angle between branches
    // [first ones, others], jit: irregularity, keep: how much a branch keeps the lean of its parent,
    // flat: vertical squash, deep: levels, n: leaves on [end twigs, others], size: leaf length
    // [least, spread], wide: leaf width, hang: 1 = leaves hang down, amount: share of leaves kept,
    // thick: thickness of the wood, leaf and bark: colours from shade to light
    var OLIVE = { trunk: .17, len: [.66, .24], open: [.86, .80], jit: .62, keep: .94, flat: .92, deep: 6, n: [16, 8], size: [.018, .019],
      wide: .19, hang: 0, amount: 1, thick: 1, leaf: ['#1f3a26', '#a3b98a'], bark: ['#30281f', '#8b7a64'] };
    function like(o) { var q = {}, k; for (k in OLIVE) q[k] = OLIVE[k]; for (k in o) q[k] = o[k]; return q; }
    function tree(x, y, s, o) {
      o = like(o);
      function twig(len, ang, d) {
        var b = { l: len, a: ang, d: d, p: rnd() * 6.3, k: [], f: [] }, i, end = d === o.deep;
        if (!end) {
          var n = d === 0 ? 3 : rnd() < .25 ? 3 : 2;
          for (i = 0; i < n; i++) b.k.push(twig(len * (d ? 1 : (o.first || 1)) * (o.len[0] + rnd() * o.len[1]), (i - (n - 1) / 2) * (d < 2 ? o.open[0] : o.open[1]) + (rnd() - .5) * o.jit, d + 1));
        }
        if (d > (o.bare || 1)) for (i = 0; i < (end ? o.n[0] : d === 2 ? Math.round(o.n[1] * .6) : o.n[1]); i++) {
          var f = [rnd(), (rnd() - .5) * 4.4, o.size[0] + rnd() * o.size[1], rnd(), rnd() * 6.3];
          if (o.amount >= 1 || rnd() <= o.amount) b.f.push(f);
        }
        return b;
      }
      return { kind: 'tree', x: x, y: y, s: s, o: o, root: twig(o.trunk, .05, 0) };
    }
    // A fir: branches in tiers, drooping
    function fir(x, y, h, w) {
      var f = [], i;
      for (i = 0; i < 1500; i++) {
        var v = Math.pow(rnd(), 1.15) * .93 + .07, tier = (v * 11) % 1, u = rnd() * 2 - 1, r = w * 1.12 * Math.pow(1 - v, 1.08) * (1 - .42 * tier) + .002;
        f.push([u * r, v - Math.abs(u) * .035, (.012 + rnd() * .022) * (.45 + .75 * (1 - v)), (u < 0 ? -1 : 1) * (1.25 + rnd() * .75) * Math.min(1, Math.abs(u) * 2 + .25) * (v > .93 ? .3 : 1), rnd(), rnd() * 6.3]);
      }
      return { kind: 'cypress', x: x, y: y, h: h, w: w, f: f, stem: .12, leaf: ['#0f2a22', '#4a7560'] };
    }
    function cypress(x, y, h, w) {
      var f = [], i;
      for (i = 0; i < 1300; i++) {
        var v = Math.pow(rnd(), .85), r = w * 1.35 * Math.pow(1 - v, .72) * Math.min(1, .45 + v * 3.2), u = (rnd() * 2 - 1);
        f.push([u * r, v, .016 + rnd() * .024, u * .30 + (rnd() - .5) * .5, rnd(), rnd() * 6.3]);
      }
      return { kind: 'cypress', x: x, y: y, h: h, w: w, f: f, leaf: ['#12301f', '#4f7d4c'] };
    }
    function palm(x, y, h, k, lean) {
      var f = [], i;
      for (i = 0; i < 27; i++) f.push([-Math.PI * .5 + (i / 26 - .5) * 4.2 + (rnd() - .5) * .16, (.25 + rnd() * .07) * (k || 1), rnd() * 6.3, rnd()]);
      f.sort(function (a, b) { return a[3] - b[3]; });
      return { kind: 'palm', x: x, y: y, h: h, f: f, k: k || 1, lean: lean || .05 };
    }

    // The trees of each landscape, always in the same places: a large one on the left, slim ones in
    // the middle, a tall one on the right
    function plant(A, land, se) {
      var big = A > 1.7 ? 1 : .78, L = A * .225, M = A * .47, N = A * .535, R = A * .79;
      var olive = {};
      var oak = { trunk: .19, len: [.68, .18], open: [.80, .66], jit: .40, keep: .80, flat: 1, n: [15, 9], size: [.016, .014], wide: .34, amount: se.n, leaf: se.c, bark: ['#2c2722', '#7d7266'] };
      var evergreen = { trunk: .18, len: [.68, .18], open: [.86, .70], jit: .40, keep: .84, flat: .95, n: [17, 11], size: [.019, .018], wide: .34, leaf: ['#123420', '#5f9a4c'], bark: ['#2c241c', '#7c6b58'] };
      var birch = { trunk: .30, first: .60, len: [.68, .16], open: [.50, .56], jit: .36, keep: .72, flat: 1.1, deep: 5, n: [13, 6], size: [.012, .012], wide: .36, thick: .50, amount: se.n, leaf: se.c, bark: ['#8d8a84', '#eeebe4'] };
      var acacia = { trunk: .24, first: .74, len: [.70, .16], open: [.74, .62], jit: .40, keep: .92, flat: .66, n: [15, 5], bare: 3, size: [.010, .010], wide: .30, thick: .72, leaf: ['#2f4420', '#9bab5c'], bark: ['#33291f', '#8a745a'] };
      var gum = { trunk: .30, first: .66, len: [.70, .18], open: [.66, .62], jit: .46, keep: .78, flat: 1.05, n: [11, 5], bare: 3, size: [.022, .018], wide: .15, hang: 1, thick: .72, leaf: ['#2c4a3c', '#9db892'], bark: ['#8a7f74', '#e2d8c8'] };
      var pine = { trunk: .42, first: .36, len: [.72, .16], open: [.84, .62], jit: .42, keep: .90, flat: .66, deep: 6, n: [22, 16], bare: 2, size: [.013, .012], wide: .20, thick: .74, leaf: ['#14341f', '#62904c'], bark: ['#3b2a20', '#96705a'] };
      function T(x, s, o) { return tree(x, .985, s * big, o); }
      switch (land) {
        case 'medNorth': return [cypress(M, .985, .52, .050), cypress(N, .99, .40, .042), T(L, .90, olive), T(A * .77, 1.0, pine)];
        case 'desert': return [palm(M, .99, .34, .62), palm(N + .03, 1, .25, .55), T(L, .82, acacia), palm(R, 1, .60)];
        case 'savanna': return [T(A * .53, .46, acacia), T(L, .95, acacia), T(R, 1.12, acacia)];
        case 'tropics': return [palm(A * .47, .99, .44, .74), T(L, .92, evergreen), palm(A * .60, 1, .33, .66), palm(R + .04, 1, .62, 1.05, .12)];
        case 'tropicsOz': return [palm(A * .50, .99, .42, .72), T(L, .95, gum), palm(R + .04, 1, .62, 1.05, .12)];
        case 'subtropics': return [T(A * .52, .72, pine), T(L, .92, evergreen), palm(R, 1, .56, .92)];
        case 'highland': return [cypress(M, .985, .54, .056), cypress(N, .99, .42, .046), T(L, .88, evergreen), T(A * .77, .96, pine)];
        case 'eucalyptus': return [T(A * .52, .62, gum), T(L, .92, gum), T(R, 1.08, gum)];
        case 'taiga': return [fir(A * .10, .985, .50, .105), T(A * .46, .86, birch), fir(A * .25, .99, .70, .14), T(A * .585, .66, birch), fir(A * .72, .985, .52, .11), fir(A * .85, .99, .74, .15)];
        case 'temperateCool': return [fir(M, .985, .56, .115), fir(N + .05, .99, .42, .09), T(L, .98, oak), T(R, 1.0, birch)];
        case 'temperate': return [T(A * .50, .78, birch), T(L, .98, oak), T(R, .92, oak)];
        default: return [cypress(M, .985, .52, .050), cypress(N, .99, .40, .042), T(L, .90, olive), palm(R, 1.0, .60)];
      }
    }

    // ---------- What does not change during one passage ----------
    function prepare() {
      size(canvas);
      W = canvas.width; H = canvas.height;
      var A = W / H, a = astro(Date.now(), now.lat, now.lon), alt = a.sun.alt * 180 / Math.PI, i, c;
      seed = 4217;
      var land = landscape(now.lat, now.lon, now.high || 0);
      trees = plant(A, land, season(now.lat, Date.now()));
      var code = now.code, wet = 0, snow = 0;
      if (code >= 51 && code <= 57) wet = .12 + .1 * (code - 51) / 4;
      if (code >= 61 && code <= 67) wet = code >= 65 && code !== 66 ? 1 : code >= 63 && code !== 66 ? .65 : .35;
      if (code >= 80 && code <= 82) wet = [.4, .7, 1][code - 80];
      if (code >= 95) wet = .9;
      if (code >= 71 && code <= 77 || code === 85 || code === 86) snow = code === 75 || code === 86 ? 1 : .55;
      if (!snow && now.rain > .1) wet = Math.max(wet, clamp(.25 + now.rain / 5, 0, 1));
      var cover = clamp(now.cloud / 100, 0, 1);
      if (wet || snow) cover = Math.max(cover, .8);
      var fog = code === 45 || code === 48 ? 1 : 0, grey = clamp((cover - .55) / .45, 0, 1) * (wet > .5 ? 1 : .82);
      if (fog) grey = Math.max(grey, .8);
      // Seen facing the midday sun. Towards the south, the east is on the left, so a wind from
      // the west pushes to the left; south of the tropics it is the other way round.
      var push = Math.sin(now.dir * Math.PI / 180) * (a.north ? -1 : 1);
      push = (push < 0 ? -1 : 1) * Math.max(.45, Math.abs(push));
      // Shown with a square root: a light breeze must be visible, a storm must not break the trees
      sc = { land: land, alt: alt, wet: wet, snow: snow, cover: cover, fog: fog, grey: grey, storm: code >= 95, side: push,
        wind: Math.sqrt(clamp(now.wind / 75, 0, 1)), gust: Math.sqrt(clamp(Math.max(now.gust, now.wind) / 95, 0, 1)) };
      var s = skyAt(alt), day = clamp((alt + 8) / 16, 0, 1);
      var dull = mix([36, 45, 62], wet > .5 ? [128, 140, 150] : [176, 186, 194], day);
      s = s.map(function (x, j) { return mix(x, mix(dull, [255, 255, 255], (j === 2 ? .20 : j === 1 ? .08 : 0) * day), grey * (j === 3 ? .55 : .88)); });
      sc.sky = s; sc.day = day; sc.light = s[3];

      // Sky, stars, sun or moon: painted once
      bg = off(W, H); c = bg.getContext('2d');
      var gr = c.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, css(s[0])); gr.addColorStop(.55, css(s[1])); gr.addColorStop(1, css(s[2]));
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
      function spot(o) {
        // Azimuth on the width; what is behind us is brought to the nearest edge
        var z = a.north ? o.az + (o.az > 0 ? -Math.PI : Math.PI) : o.az;
        return [clamp(.5 + z / 3.6, .06, .94) * W, (.86 - clamp(o.alt / 1.25, -.1, 1) * .74) * H];
      }
      function glow(p, r, col, al) {
        var q = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
        q.addColorStop(0, css(col, al)); q.addColorStop(.35, css(col, al * .35)); q.addColorStop(1, css(col, 0));
        c.fillStyle = q; c.fillRect(0, 0, W, H);
      }
      var clear = 1 - clamp(grey * 1.05, 0, 1), p;
      if (alt > -7) {
        p = spot(a.sun); sc.sunX = p[0] / W;
        var warm = mix([255, 176, 96], [255, 248, 224], clamp(alt / 16, 0, 1));
        glow(p, H * 1.25, warm, .55 * (.22 + .78 * clear) * clamp((alt + 7) / 7, 0, 1));
        if (alt > -1 && clear > .05) {
          glow(p, H * .26, [255, 250, 232], .9 * clear);
          c.fillStyle = css([255, 253, 244], clear); c.beginPath(); c.arc(p[0], p[1], H * .042, 0, 7); c.fill();
        }
      } else sc.sunX = .5;
      stars = [];
      if (alt < -5) for (i = 0; i < 130; i++) stars.push([rnd() * W, Math.pow(rnd(), 1.3) * H * .8, (.4 + rnd() * rnd() * 1.3) * H / 420, rnd() * 6.3, clamp((-alt - 5) / 9, 0, 1) * (1 - cover * .92)]);
      if (alt < 2 && a.moon.alt > .03 && a.phase > .03 && a.phase < .97) {
        p = spot(a.moon); sc.sunX = alt < -7 ? p[0] / W : sc.sunX;
        var lit = (1 - Math.cos(a.phase * 2 * Math.PI)) / 2, R = H * .05, k = clear * .85 + .15 * (1 - fog);
        glow(p, H * (.35 + .35 * lit), [200, 215, 245], (.12 + .33 * lit) * k);
        c.save(); c.translate(p[0], p[1]); c.rotate(a.phase < .5 ? .5 : -.5);
        if (a.phase > .5) c.scale(-1, 1);
        c.fillStyle = css([246, 243, 228], k); c.beginPath(); c.arc(0, 0, R, -Math.PI / 2, Math.PI / 2);
        c.ellipse(0, 0, R * Math.abs(1 - 2 * lit), R, 0, Math.PI / 2, -Math.PI / 2, lit < .5); c.fill(); c.restore();
        sc.light = mix(sc.light, [120, 138, 175], .35 * lit * clear);
      }

      // Clouds: soft puffs, lit from above, drifting with the wind
      clouds = [];
      var n = cover < .06 ? 0 : Math.round(2 + cover * 11);
      for (i = 0; i < n; i++) {
        var cw = H * (.5 + rnd() * .55) * (.8 + cover * .5), ch = cw * .42, k2 = off(cw, ch), cc = k2.getContext('2d'), j;
        var hi = mix(mix(s[1], [255, 255, 255], .82 * day + .05), sc.light, alt < 8 && alt > -6 ? .45 : .1), lo = mix(s[1], [90, 100, 116], .30 + .25 * grey);
        if (day < .3) { hi = mix(s[1], [120, 134, 165], .35); lo = mix(s[0], s[1], .6); }
        for (j = 0; j < 46; j++) {
          var u = rnd() * 2 - 1, r2 = ch * (.13 + .22 * rnd()) * (1 - .45 * Math.abs(u)), cx = cw * (.5 + u * .36);
          var cy = ch * (.68 - rnd() * .40 * (1 - u * u)), t = clamp(1 - cy / ch * 1.05, 0, 1), col = mix(lo, hi, clamp(t * 1.7, 0, 1));
          var q = cc.createRadialGradient(cx, cy, 0, cx, cy, r2);
          q.addColorStop(0, css(col, .55)); q.addColorStop(.6, css(col, .28)); q.addColorStop(1, css(col, 0));
          cc.fillStyle = q; cc.fillRect(cx - r2, cy - r2, r2 * 2, r2 * 2);
        }
        clouds.push([k2, rnd() * (W + cw * 2) - cw, H * (-.10 + rnd() * (.34 + .16 * cover)), .5 + rnd() * .7, cw]);
      }
      drops = [];
      n = wet ? 60 + wet * 260 : snow ? 90 + snow * 130 : 0;
      for (i = 0; i < n; i++) drops.push([rnd(), rnd(), .45 + rnd() * .55, rnd() * 6.3]);
      flash = sc.storm ? [1.9 + rnd(), 5.6 + rnd()] : [];
    }

    // The colours of a foliage, from shade to light, under the light of the moment
    function shades(dark, bright, far) {
      var out = [], i, l = sc.light;
      for (i = 0; i < 5; i++) {
        var c = mix(rgb(dark), rgb(bright), i / 4);
        c = [c[0] * l[0] / 255, c[1] * l[1] / 255, c[2] * l[2] / 255];
        c = mix(c, sc.sky[2], (far || 0) + sc.fog * .45 + sc.wet * .08);
        out.push(css(c));
      }
      return out;
    }

    function draw(t) {
      var T = t + 20, i, j, b;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(bg, 0, 0);
      stars.forEach(function (s) {
        g.globalAlpha = s[4] * (.55 + .45 * Math.sin(T * 1.6 + s[3]));
        g.fillStyle = '#f3f5ff'; g.beginPath(); g.arc(s[0], s[1], s[2], 0, 7); g.fill();
      });
      g.globalAlpha = 1;
      clouds.forEach(function (c) {
        var span = W + c[4] * 2, x = c[1] + sc.side * T * H * (.006 + .055 * sc.wind) * c[3];
        g.drawImage(c[0], ((x + c[4]) % span + span) % span - c[4], c[2]);
      });

      // Wind: gusts come and go irregularly and cross the picture; between two gusts the trees
      // come back slowly. Everything is in proportion to the real wind, a calm day is calm.
      var W2 = sc.wind * sc.wind, G2 = sc.gust * sc.gust, lulls = {};
      function drift(v) {                                   // smooth random curve, from 0 to 1
        function at(n) { var q = Math.sin(n * 127.1 + 11.7) * 43758.5453; return q - Math.floor(q); }
        var n = Math.floor(v), f = v - n; f = f * f * f * (f * (f * 6 - 15) + 10);
        return at(n) + (at(n + 1) - at(n)) * f;
      }
      function breath(x) {
        var k = Math.round(x * 40);
        if (lulls[k] === undefined) { var v = T * .42 - x * .8 * sc.side; lulls[k] = .72 * drift(v) + .28 * drift(v * 2.7 + 40); }
        return lulls[k];
      }
      function wind(x, p) {
        var b = breath(x), sway = Math.sin(T * 1.55 + p + .8 * Math.sin(T * .31 + p)) * .7 + Math.sin(T * 2.63 + p * 1.7) * .3;
        return sc.side * (.05 * sc.wind + .16 * W2 + .34 * G2 * b * b) + (.017 + .058 * sc.gust * (.35 + .65 * b)) * sway;
      }

      // Far line of trees, then the ground
      function ridge(base, amp, col, k) {
        g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
        for (var x = 0; x <= W + 6; x += Math.max(3, W / 160)) {
          var v = x / H;
          g.lineTo(x, H * (base - amp * (.5 + .28 * Math.sin(v * 3.1 * k + k) + .16 * Math.sin(v * 11 * k) + .09 * Math.sin(v * 29 * k + 2) + .05 * Math.sin(v * 61 * k))));
        }
        g.lineTo(W, H); g.fill();
      }
      var soil = sc.snow ? ['#cfd8de', '#dbe3e8', '#e8eef1'] : { desert: ['#b79a74', '#b8935f', '#a98049'], savanna: ['#8a8a5c', '#968a4c', '#8d7a3c'] }[sc.land] || ['#547260', '#3f6046', '#294932'];
      ridge(.93, .10, shades(soil[0], soil[0], .55)[2], 1);
      ridge(.965, .07, shades(soil[1], soil[1], .30)[2], 1.7);

      g.save(); g.scale(H, H); g.lineCap = 'round'; g.lineJoin = 'round';
      trees.forEach(function (tr) {
        if (tr.kind === 'cypress') {
          if (tr.stem) {
            g.strokeStyle = shades('#2a211b', '#6b5848', .06)[2]; g.lineWidth = .018; g.beginPath(); g.moveTo(tr.x, tr.y); g.lineTo(tr.x, tr.y - tr.h * .5); g.stroke();
          }
          var sh = shades(tr.leaf[0], tr.leaf[1], .10); b = [[], [], [], [], []];
          tr.f.forEach(function (f) {
            var h = f[1] * tr.h, w = wind(tr.x, f[5] * .12 - f[1] * .9), bend = w * tr.h * .62 * f[1] * f[1];
            var x = tr.x + f[0] + bend, y = tr.y - h, an = f[3] + w * 1.1 * f[1] + .10 * sc.gust * Math.sin(T * 4.3 + f[5] * 2);
            var side = f[0] / tr.w * (sc.sunX * 2 - 1 > 0 ? 1 : -1);
            b[clamp(Math.floor(1.6 + side * 1.6 + f[4] * 1.8), 0, 4)].push(x, y, x + Math.sin(an) * f[2], y - Math.cos(an) * f[2]);
          });
          g.lineWidth = .0052;
          b.forEach(function (l, n) {
            g.strokeStyle = sh[n]; g.beginPath();
            for (i = 0; i < l.length; i += 4) { g.moveTo(l[i], l[i + 1]); g.lineTo(l[i + 2], l[i + 3]); }
            g.stroke();
          });
        } else if (tr.kind === 'tree') {
          var o = tr.o, ts = tr.s * o.thick, leaf = shades(o.leaf[0], o.leaf[1], 0), bark = shades(o.bark[0], o.bark[1], 0); b = [[], [], [], [], []];
          var wood = [[], [], [], [], [], [], []];
          (function walk(q, x, y, ang) {
            var w = wind(x, q.p), an = ang + q.a + w * (.05 + .13 * q.d);
            var nx = x + Math.sin(an) * q.l * tr.s, ny = y - Math.cos(an) * q.l * tr.s * (q.d ? o.flat : .9);
            wood[q.d].push(x, y, nx, ny);
            q.f.forEach(function (f) {
              var fx = x + (nx - x) * f[0], fy = y + (ny - y) * f[0], fa = (o.hang ? Math.PI + f[1] * .28 - w * 1.5 : an + f[1] + w * 1.3) + .22 * Math.sin(T * 4.7 + f[4] + Math.sin(T * .9 + f[4])) * (.12 + sc.gust * (.4 + breath(x)));
              var lit = (tr.y - .30 - fy) * 3.2 + (fx - tr.x) * (sc.sunX * 2 - 1) * .9 + f[3] * 2.0;
              b[clamp(Math.floor(1.0 + lit * 1.15), 0, 4)].push(fx, fy, fx + Math.sin(fa) * f[2], fy - Math.cos(fa) * f[2]);
            });
            q.k.forEach(function (k) { walk(k, nx, ny, an * o.keep); });
          })(tr.root, tr.x, tr.y, 0);
          g.fillStyle = bark[2]; i = wood[0];                 // trunk, wider at the foot
          g.beginPath(); g.moveTo(i[0] - .055 * ts, i[1] + .02); g.quadraticCurveTo(i[0] - .018 * ts, i[1] - .04, i[2] - .021 * ts, i[3]);
          g.lineTo(i[2] + .021 * ts, i[3]); g.quadraticCurveTo(i[0] + .030 * ts, i[1] - .05, i[0] + .060 * ts, i[1] + .02); g.fill();
          wood.forEach(function (l, d) {
            if (!d) return;
            g.strokeStyle = bark[d < 3 ? 2 : 1]; g.lineWidth = [.050, .031, .019, .011, .006, .0036, .0022][d] * ts; g.beginPath();
            for (i = 0; i < l.length; i += 4) { g.moveTo(l[i], l[i + 1]); g.lineTo(l[i + 2], l[i + 3]); }
            g.stroke();
          });
          b.forEach(function (l, n) {
            g.fillStyle = leaf[n]; g.beginPath();
            for (i = 0; i < l.length; i += 4) {
              var dx = (l[i + 2] - l[i]) * o.wide, dy = (l[i + 3] - l[i + 1]) * o.wide, mx = (l[i] + l[i + 2]) / 2, my = (l[i + 1] + l[i + 3]) / 2;
              g.moveTo(l[i], l[i + 1]); g.quadraticCurveTo(mx - dy, my + dx, l[i + 2], l[i + 3]); g.quadraticCurveTo(mx + dy, my - dx, l[i], l[i + 1]);
            }
            g.fill();
          });
        } else {
          var fr = shades('#17351f', '#7fa65a', 0), tk = shades('#33281d', '#8d745a', 0), w0 = wind(tr.x, 1), px = tr.x, py = tr.y, N = 26;
          for (i = 1; i <= N; i++) {                              // trunk, ring by ring
            var v = i / N, x2 = tr.x - tr.lean * Math.sin(v * 2.2) + w0 * .26 * v * v, y2 = tr.y - tr.h * v;
            g.strokeStyle = tk[i % 2 ? 1 : 2]; g.lineWidth = (.034 - .012 * v) * (tr.k < 1 ? tr.k : 1); g.lineCap = 'butt';
            g.beginPath(); g.moveTo(px, py + .002); g.lineTo(x2, y2); g.stroke();
            px = x2; py = y2;
          }
          g.lineCap = 'round';
          tr.f.forEach(function (f) {
            var w = wind(tr.x, f[2]), len = f[1], a0 = f[0], x = px, y = py, S = 15, an = a0, pts = [];
            var up = Math.abs(Math.cos(a0)), dir = up < .3 ? (f[3] > .5 ? 1 : -1) : Math.cos(a0) >= 0 ? 1 : -1, blow = sc.side * dir;      // fronds facing the wind fold back
            for (j = 1; j <= S; j++) {
              an += dir * (.035 + .065 * up + .035 * j / S);
              var pull = clamp(Math.abs(w) * 1.5, 0, .85) * j / S;
              var ux = Math.cos(an) * (1 - pull) + sc.side * pull, uy = Math.sin(an) * (1 - pull) + (blow > 0 ? -.05 : .1) * pull + .05 * Math.sin(T * 2.3 + f[2] - j * .28) * (.15 + sc.gust * (.6 + breath(tr.x))) * j / S;
              var m = Math.sqrt(ux * ux + uy * uy) || 1;
              x += ux / m * len / S; y += uy / m * len / S;
              pts.push([x, y, ux / m, uy / m]);
            }
            g.strokeStyle = fr[clamp(Math.floor(f[3] * 3.2 + (Math.sin(a0) < -.4 ? 1.2 : 0)), 0, 4)];
            g.lineWidth = .0052; g.beginPath(); g.moveTo(px, py); pts.forEach(function (q) { g.lineTo(q[0], q[1]); }); g.stroke();
            g.lineWidth = .0036; g.beginPath();
            pts.forEach(function (q, n) {
              var o = pts[n - 1] || [px, py];
              for (var h = 0; h < 2; h++) {
                var bx = o[0] + (q[0] - o[0]) * h / 2, by = o[1] + (q[1] - o[1]) * h / 2, l = .068 * tr.k * Math.sin(Math.PI * clamp((n + h / 2 + 1.6) / (S + 1.5), 0, 1));
                for (var e = -1; e <= 1; e += 2) {
                  g.moveTo(bx, by);
                  g.lineTo(bx + (q[2] * .72 - q[3] * e * .62) * l + w * .03, by + (q[3] * .72 + q[2] * e * .62) * l + .012);
                }
              }
            });
            g.stroke();
          });
        }
      });
      g.restore();
      ridge(1.005, .045, shades(soil[2], soil[2], 0)[2], .8);

      // Fog, rain, snow, lightning
      if (sc.fog || sc.wet > .5) {
        var fgc = mix(sc.sky[2], [255, 255, 255], .25 * sc.day), al = sc.fog ? .72 : .22, q = g.createLinearGradient(0, H * .1, 0, H);
        q.addColorStop(0, css(fgc, al * .25)); q.addColorStop(.7, css(fgc, al)); q.addColorStop(1, css(fgc, al * .8));
        g.fillStyle = q; g.fillRect(0, 0, W, H);
      }
      if (drops.length) {
        var lean = sc.side * (.05 + .75 * sc.wind * sc.wind + .12 * sc.wind);
        if (sc.wet) {
          g.strokeStyle = css(mix([170, 185, 205], [240, 246, 250], sc.day), .28 + .22 * sc.wet); g.lineWidth = Math.max(1, H / 380); g.beginPath();
          drops.forEach(function (d) {
            var y = (d[1] + T * (1.5 + d[2]) ) % 1.15 - .1, x = (((d[0] * 1.3 + lean * y * H / W + 5) % 1.3) - .15) * W, l = H * (.035 + .045 * sc.wet) * d[2];
            g.moveTo(x, y * H); g.lineTo(x + lean * l, y * H + l);
          });
          g.stroke();
        } else {
          g.fillStyle = css(mix([190, 200, 220], [255, 255, 255], sc.day), .9); g.beginPath();
          drops.forEach(function (d) {
            var y = (d[1] + T * .13 * (.6 + d[2])) % 1.1 - .05, x = ((d[0] + lean * y + .02 * Math.sin(T * 1.3 + d[3]) + 5) % 1) * W, r = H * .0075 * d[2];
            g.moveTo(x + r, y * H); g.arc(x, y * H, r, 0, 7);
          });
          g.fill();
        }
      }
      flash.forEach(function (f) {
        var d = t - f, a = d < 0 || d > .5 ? 0 : (d < .08 ? 1 : d < .14 ? .2 : d < .2 ? .7 : (.5 - d) / .3 * .5);
        if (a) { g.fillStyle = css([232, 236, 255], a * .38); g.fillRect(0, 0, W, H); }
      });
      // The temperature and the town, small and light, in the free corner of the sky
      if (typeof now.temp === 'number') {
        var u = Math.max(H * .098, 17 * W / fig.clientWidth);
        g.save();
        g.font = '300 ' + u.toFixed(1) + 'px Inter, system-ui, sans-serif';
        g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.direction = 'ltr';
        g.shadowColor = 'rgba(10,30,45,.45)'; g.shadowBlur = u * .5;
        g.fillStyle = 'rgba(255,255,255,.96)';
        g.fillText(Math.round(now.temp) + '°', u * .95, u * 1.65);
        var v = Math.max(H * .056, 12 * W / fig.clientWidth), name = now.city || '';
        g.font = '400 ' + v.toFixed(1) + 'px Inter, system-ui, sans-serif';
        if (g.measureText(name).width > W * .5) {
          while (name.length > 3 && g.measureText(name + '…').width > W * .5) name = name.slice(0, -1);
          name = name.trim() + '…';
        }
        g.fillText(name, u * .98, u * 1.65 + v * 1.45);
        g.restore();
      }
    }
    return { prepare: prepare, draw: function (t) { if (size(canvas)) prepare(); draw(t); } };
  }

  // ==================== Scene 3: from space down to the visitor ====================
  // A globe of satellite pictures, drawn by the graphics chip (WebGL): it turns until the visitor's
  // side faces us, then the camera falls, one zoom level of pictures after the other, down to the
  // real place. The pictures come from Esri World Imagery (free, no key, credited in the corner), at most
  // once per visit and per place, and are loaded during the weather scene. Without the exact
  // place, the fall stops high above the region, with no marker: an internet address is only a guess.
  function Earth(box) {
    var cv = document.createElement('canvas'), dot = document.createElement('i'), name = document.createElement('b'), by = document.createElement('small');
    var ink = 'color:#fff;font-family:Inter,system-ui,sans-serif;text-shadow:0 0 6px rgba(0,15,30,.75),0 0 2px rgba(0,15,30,.6);';
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    dot.style.cssText = 'position:absolute;left:50%;top:50%;width:0;height:0;opacity:0';
    dot.innerHTML = '<i style="position:absolute;left:-22px;top:-22px;width:44px;height:44px;box-sizing:border-box;border:2px solid #fff;border-radius:50%"></i>' +
      '<i style="position:absolute;left:-7px;top:-7px;width:14px;height:14px;box-sizing:border-box;border:2.5px solid #fff;border-radius:50%;background:#0f8a5f;box-shadow:0 1px 6px rgba(0,0,0,.5)"></i>';
    name.style.cssText = ink + 'position:absolute;left:8%;right:8%;top:calc(50% + 22px);text-align:center;font-weight:500;line-height:1.25;opacity:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis';
    by.style.cssText = ink + 'position:absolute;right:8px;bottom:5px;font-size:9px;line-height:1.2;opacity:.75;direction:ltr';
    by.textContent = 'Powered by Esri · Vantor, Earthstar Geographics';
    [cv, dot, name, by].forEach(function (x) { box.appendChild(x); });
    var gl = cv.getContext('webgl', { alpha: false, antialias: false, depth: false });
    if (!gl) return null;

    var R = Math.PI / 180, TAN = Math.tan(20 * R), LAND = 12, dead = false, set = null, run = null, world = {};
    cv.addEventListener('webglcontextlost', function () { dead = true; });

    function program(vs, fs) {
      var p = gl.createProgram();
      [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]].forEach(function (s) {
        var o = gl.createShader(s[0]); gl.shaderSource(o, s[1]); gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o);
        gl.attachShader(p, o);
      });
      gl.bindAttribLocation(p, 0, 'a'); gl.bindAttribLocation(p, 1, 'b');
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw gl.getProgramInfoLog(p);
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS), i, f;
      for (i = 0; i < n; i++) { f = gl.getActiveUniform(p, i).name; u[f] = gl.getUniformLocation(p, f); }
      return { p: p, u: u };
    }
    // Ground. Positions are counted from the visitor's place, not from the centre of the Earth:
    // otherwise the last metres would tremble. a = position, b = place in the tile
    var ground = program(
      'attribute vec3 a;attribute vec2 b;uniform vec3 eye,rt,up,fw,at;uniform vec2 k;varying vec2 v;varying vec3 n,e;' +
      'void main(){vec3 q=a-eye;v=b;n=a+at;e=q;gl_Position=vec4(dot(q,rt)*k.x,dot(q,up)*k.y,0.,dot(q,fw));}',
      'precision highp float;varying vec2 v;varying vec3 n,e;uniform sampler2D t;uniform vec3 sun;uniform vec4 f;uniform float o,far;' +
      'void main(){vec3 m=normalize(n);float c=dot(m,-normalize(e));float s=mix(1.,smoothstep(-.02,.13,c),far);if(s<=0.)discard;' +
      'float d=length(v*f.w+f.xy);float w=f.z>0.?1.-smoothstep(.5,.9,d):1.;' +
      'vec3 p=texture2D(t,v).rgb;float l=smoothstep(-.18,.3,dot(m,sun));' +
      'p*=mix(1.,.13+.98*l,far);p=mix(p,vec3(.42,.66,1.)*(.12+.88*l),far*.75*pow(1.-clamp(c,0.,1.),2.6));' +
      'gl_FragColor=vec4(p,w*o*s);}');
    // The blue rim of the air, on a rectangle that covers the picture
    var air = program('attribute vec3 a;varying vec2 v;void main(){v=a.xy;gl_Position=vec4(a.xy,0.,1.);}',
      'precision highp float;varying vec2 v;uniform vec3 eye,rt,up,fw,sun;uniform vec2 k;uniform float far;' +
      'void main(){vec3 r=normalize(fw+rt*v.x/k.x+up*v.y/k.y);float s=-dot(eye,r);vec3 q=eye+r*s;float b=length(q);' +
      'float h=exp(-max(b-1.,0.)*17.)*.8*smoothstep(.93,1.,b);float l=.1+.9*smoothstep(-.35,.45,dot(q/b,sun));' +
      'gl_FragColor=vec4(vec3(.36,.62,1.)*h*l*far,1.);}');
    var star = program('attribute vec3 a;uniform vec3 rt,up,fw;uniform vec2 k;uniform float s;varying float l;' +
      'void main(){float m=fract(length(a)*97.);vec3 d=normalize(a);l=.25+.75*m*m;gl_PointSize=s*(.9+1.5*m*m*m);gl_Position=vec4(dot(d,rt)*k.x,dot(d,up)*k.y,0.,dot(d,fw));}',
      'precision mediump float;varying float l;uniform float far;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vec3(.93,.95,1.)*l*far*(1.-smoothstep(.2,.5,d)),1.);}');

    function buffer(data, kind) {
      var b = gl.createBuffer(); gl.bindBuffer(kind || gl.ARRAY_BUFFER, b); gl.bufferData(kind || gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b;
    }
    var quad = buffer(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0])), i, j, l = [], seed = 77;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (i = 0; i < 900; i++) {
      var z0 = rnd() * 2 - 1, a0 = rnd() * 6.2832, r0 = Math.sqrt(1 - z0 * z0), m0 = 1 + rnd() * .5;
      l.push(r0 * Math.cos(a0) * m0, r0 * Math.sin(a0) * m0, z0 * m0);
    }
    var sky3 = buffer(new Float32Array(l)), meshes = {};
    function grid(n) {                                       // the triangles of a tile cut in n × n
      if (meshes[n]) return meshes[n];
      var l = [], x, y, w = n + 1;
      for (y = 0; y < n; y++) for (x = 0; x < n; x++) { var p = y * w + x; l.push(p, p + w, p + 1, p + 1, p + w, p + w + 1); }
      return (meshes[n] = { b: buffer(new Uint16Array(l), gl.ELEMENT_ARRAY_BUFFER), n: l.length });
    }
    function on(lat, lon) { var c = Math.cos(lat * R); return [c * Math.cos(lon * R), c * Math.sin(lon * R), Math.sin(lat * R)]; }
    function merc(lat, lon) {                                // place on the flat map, 0 to 1
      var s = Math.sin(clamp(lat, -85, 85) * R);
      return [(lon + 180) / 360, .5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)];
    }

    function picture(z, x, y, done) {
      var key = z + '/' + y + '/' + x;
      if (world[key]) return done(world[key]);
      var im = new Image();
      im.crossOrigin = 'anonymous';
      im.onload = function () {
        if (dead) return done(null);
        var t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        try { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); } catch (e) { return done(null); }
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        if (z < 3) world[key] = t;                           // the whole globe serves every place
        done(t);
      };
      im.onerror = function () { done(null); };
      im.src = 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/' + key + '?blankTile=false';
    }

    // The pictures needed for one place: the whole globe, then at each level those around the place
    function want(w) {
      var p = w.exact && w.spot || [w.lat, w.lon, 1e4], exact = !!(w.exact && w.spot);
      var key = p[0].toFixed(3) + ',' + p[1].toFixed(3) + exact;
      if (dead || set && (set.key === key || set.wait > 0)) return;
      var deep = !exact ? 6 : p[2] < 200 ? 17 : p[2] < 800 ? 15 : 13;
      var old = set, s = { key: key, lat: p[0], lon: p[1], exact: exact, city: exact ? w.city : '', deep: deep, tiles: [], wait: 0, lost: 0, mid: {} }, T = on(p[0], p[1]), m = merc(p[0], p[1]);
      s.T = T; s.old = old && old !== run ? old : null; set = s;
      for (var z = 2; z <= deep; z++) {
        var n = 1 << z, cx = m[0] * n, cy = m[1] * n, x, y;
        for (y = z < 3 ? 0 : Math.floor(cy) - 1; y <= (z < 3 ? n - 1 : Math.floor(cy) + 1); y++)
          for (x = z < 3 ? 0 : Math.floor(cx) - 1; x <= (z < 3 ? n - 1 : Math.floor(cx) + 1); x++) {
            if (y < 0 || y >= n) continue;
            var dx = Math.max(x - cx, 0, cx - x - 1), dy = Math.max(y - cy, 0, cy - y - 1);
            if (z > 2 && dx * dx + dy * dy > .81) continue;
            add(s, z, x, y, n, cx, cy, T);
          }
      }
      if (s.old) drop(s.old);
      s.old = null;
    }
    function add(s, z, x, y, n, cx, cy, T) {
      s.wait++;
      picture(z, (x % n + n) % n, y, function (t) {
        s.wait--;
        if (!t) { s.lost++; return; }
        var N = z < 3 ? 32 : z < 6 ? 12 : 6, l = [], i, j;
        for (j = 0; j <= N; j++) for (i = 0; i <= N; i++) {
          var my = (y + j / N) / n, la = Math.atan(Math.sinh(Math.PI * (1 - 2 * my))) / R;
          if (my <= 0) la = 90; if (my >= 1) la = -90;       // the flat map stops before the poles
          var q = on(la, (x + i / N) / n * 360 - 180);
          l.push(q[0] - T[0], q[1] - T[1], q[2] - T[2], i / N, j / N);
        }
        s.tiles.push({ z: z, t: t, b: buffer(new Float32Array(l)), g: grid(N), ox: x - cx, oy: y - cy });
        if (x === Math.floor(cx) && y === Math.floor(cy)) s.mid[z] = 1;
        s.tiles.sort(function (a, b) { return a.z - b.z; });
      });
    }
    function drop(s) { s.tiles.forEach(function (q) { gl.deleteBuffer(q.b); if (q.z > 2) gl.deleteTexture(q.t); }); s.tiles = []; }

    // Everything must have arrived: no fall towards a blurred ground
    function ready() {
      if (dead || !set || set.wait) return false;
      var n = 0, z;
      set.tiles.forEach(function (q) { if (q.z === 2) n++; });
      for (z = 2; z < set.deep && (z < 3 || set.mid[z + 1]); z++);
      set.top = z;
      if (n < 16 || z < 5) { if (!set.again) { set.again = Date.now() + 60e3; } else if (Date.now() > set.again) { drop(set); set = null; } return false; }
      return true;
    }

    function fit() {
      var d = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(2, Math.round(box.clientWidth * d)), h = Math.max(2, Math.round(box.clientHeight * d));
      if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
    }
    function prepare() {
      fit();
      if (run && run !== set) drop(run);
      run = set;
      var n = new Date(), a = astro(n.getTime(), 0, 0);
      run.sun = on(a.sun.de / R, (12 - n.getUTCHours() - n.getUTCMinutes() / 60) * 15);
      // Seen from space the visitor's side must not be a black disc at night: the light comes a little round
      var T = run.T, k = T[0] * run.sun[0] + T[1] * run.sun[1] + T[2] * run.sun[2], g = Math.max(0, .25 - k), s = run.sun.map(function (v, i) { return v + T[i] * g; });
      k = Math.sqrt(s[0] * s[0] + s[1] * s[1] + s[2] * s[2]); run.sun = s.map(function (v) { return v / k; });
      name.textContent = run.city || '';
      name.style.fontSize = Math.max(box.clientHeight * .062, 14) + 'px';
      dot.style.opacity = name.style.opacity = 0;
    }

    function draw(t) {
      if (dead || !run) return;
      fit();
      var W = cv.width, H = cv.height, T = run.T, cl = Math.cos(run.lat * R);
      // Height of the camera (1 = radius of the Earth): from far away down to the last level
      var end = H * 2 * Math.PI * cl / (2 * TAN * 256 * Math.pow(2, run.top - (run.exact ? .15 : .4)));
      var u = clamp(t / LAND, 0, 1), s = u * u * (3 - 2 * u), h = Math.exp(Math.log(6.5) + (Math.log(end) - Math.log(6.5)) * s);
      var c = 1 - clamp(t / 6, 0, 1), turn = c * c * c * c;
      var C = turn ? on(run.lat + (12 - run.lat) * turn, run.lon - 160 * turn) : T;
      var lo = (turn ? run.lon - 160 * turn : run.lon) * R, la = Math.asin(C[2]), hd = -.5 * (1 - s);
      var E = [-Math.sin(lo), Math.cos(lo), 0], N = [-Math.sin(la) * Math.cos(lo), -Math.sin(la) * Math.sin(lo), Math.cos(la)];
      var ch = Math.cos(hd), sh = Math.sin(hd);
      var rt = E.map(function (v, i) { return v * ch + N[i] * sh; }), up = N.map(function (v, i) { return v * ch - E[i] * sh; }), fw = C.map(function (v) { return -v; });
      var eye = C.map(function (v, i) { return v - T[i] + v * h; }), full = C.map(function (v) { return v * (1 + h); });
      var k = [H / W / TAN, 1 / TAN], far = clamp((Math.log(h) + 3.6) / 2.6, 0, 1);
      // Level of detail that the eye sees now
      var see = Math.log(H * 2 * Math.PI * cl / (2 * TAN * h * 256)) / Math.LN2;

      function use(p) {
        gl.useProgram(p.p);
        gl.uniform3fv(p.u.rt, rt); gl.uniform3fv(p.u.up, up); gl.uniform3fv(p.u.fw, fw); gl.uniform2fv(p.u.k, k);
        gl.uniform1f(p.u.far, far);
      }
      gl.viewport(0, 0, W, H);
      gl.clearColor(.008, .016, .04, 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.enable(gl.BLEND); gl.enableVertexAttribArray(0);
      if (far > 0) {
        gl.disableVertexAttribArray(1);
        gl.blendFunc(gl.ONE, gl.ONE);
        use(star); gl.uniform1f(star.u.s, Math.max(1.6, H / 230));
        gl.bindBuffer(gl.ARRAY_BUFFER, sky3); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.POINTS, 0, 900);
        use(air); gl.uniform3fv(air.u.eye, full); gl.uniform3fv(air.u.sun, run.sun);
        gl.bindBuffer(gl.ARRAY_BUFFER, quad); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      use(ground); gl.enableVertexAttribArray(1); gl.activeTexture(gl.TEXTURE0);
      gl.uniform1i(ground.u.t, 0); gl.uniform3fv(ground.u.eye, eye); gl.uniform3fv(ground.u.at, T); gl.uniform3fv(ground.u.sun, run.sun);
      run.tiles.forEach(function (q) {
        var o = q.z < 3 ? 1 : clamp((see - q.z + 1.5) / .8, 0, 1);
        if (!o || q.z < see - 7 && q.z > 2) return;
        gl.uniform1f(ground.u.o, o); gl.uniform4f(ground.u.f, q.ox, q.oy, q.z < 3 ? 0 : 1, 1);
        gl.bindTexture(gl.TEXTURE_2D, q.t);
        gl.bindBuffer(gl.ARRAY_BUFFER, q.b);
        gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.g.b); gl.drawElements(gl.TRIANGLES, q.g.n, gl.UNSIGNED_SHORT, 0);
      });
      // Landed: the marker, its wave, and the name of the town
      if (run.exact) {
        var d = t - LAND + .5, a = clamp(d / .5, 0, 1), v = d > 0 ? d / 1.9 % 1 : 0;
        dot.style.opacity = a; dot.style.transform = 'translateY(' + (-26 * Math.pow(1 - a, 2)).toFixed(1) + 'px)';
        dot.firstChild.style.transform = 'scale(' + (.3 + .9 * v).toFixed(3) + ')'; dot.firstChild.style.opacity = (1 - v).toFixed(3);
        name.style.opacity = clamp((d - .4) / .6, 0, 1);
      }
    }
    return { want: want, ready: ready, prepare: prepare, draw: draw };
  }

  // ==================== The button for the exact place ====================
  var WORDS = {
    en: ['My exact place', 'Locating…', 'Allow location in your browser', 'Place not found, try again'],
    fr: ['Ma position exacte', 'Localisation…', 'Autorisez la position dans le navigateur', 'Position introuvable, réessayez'],
    ar: ['موقعي بالضبط', 'جارٍ تحديد الموقع…', 'اسمح بالموقع في المتصفح', 'تعذّر تحديد الموقع، أعد المحاولة']
  };
  var pin = document.createElement('button'), word = 0, finding = false, shown = null;
  pin.type = 'button'; pin.hidden = true;
  pin.setAttribute('translate', 'no');
  pin.style.cssText = 'position:absolute;z-index:2;margin:0;padding:6px 11px;border:1px solid rgba(255,255,255,.6);border-radius:99px;' +
    'background:rgba(10,40,35,.42);color:#fff;font:400 13px/1.2 Inter,system-ui,sans-serif;cursor:pointer;max-width:80%';
  function showPin() {
    var on = cur !== 'print' && !nxt && !!now && !now.exact && !!navigator.geolocation, key = on + lang() + word + cur;
    if (key === shown) return;
    shown = key;
    pin.hidden = !on;
    pin.textContent = WORDS[lang()][word];
    var h = fig.clientHeight, u = Math.max(h * .098, 17), v = Math.max(h * .056, 12);
    pin.style.left = u * .85 + 'px';
    pin.style.top = u * 1.65 + v * (now && now.city ? 2 : .8) * (cur === 'sky') - (cur === 'earth' ? u : 0) + 'px';
  }
  function find(byItself) {
    if (finding) return;
    finding = true; word = 1;
    if (!said()) said('asked');
    exactPlace().then(weatherAt).then(function () { word = 0; }, function (e) { word = byItself === true ? 0 : e && e.code === 1 ? 2 : 3; })
      .then(function () { finding = false; });
  }
  pin.addEventListener('click', find);
  // Asked once by itself, after the opening of the site
  var later = 0;
  function askOnce() {
    if (later || said()) return;
    later = setTimeout(function () { later = 0; if (!document.hidden && !said()) find(true); }, 5000);
  }

  // ==================== The loop ====================
  var cSky = layer(), sky = null;
  fig.style.position = 'relative';
  fig.appendChild(cSky);
  fig.appendChild(pin);
  try { sky = Sky(cSky); } catch (e) { sky = null; }
  var cEarth = document.createElement('div'), earth = null;
  cEarth.setAttribute('aria-hidden', 'true'); cEarth.setAttribute('translate', 'no');
  cEarth.style.cssText = 'position:absolute;inset:0;overflow:hidden;background:#02040a;visibility:hidden';
  fig.insertBefore(cEarth, pin);
  try { if (!(navigator.connection && navigator.connection.saveData)) earth = Earth(cEarth); } catch (e) { earth = null; }
  var EL = { print: print, sky: cSky, earth: cEarth };
  var cur = 'print', nxt = null, tCur = 0, tNxt = 0, last = 0, raf = 0, seen = true;

  function ready(k) { return k === 'print' || (k === 'sky' ? !!sky && haveWeather() : !!earth && earth.ready()); }
  function after(k) {
    if (k === 'print') return ready('sky') ? 'sky' : null;
    return k === 'sky' && ready('earth') ? 'earth' : 'print';
  }
  function place(k, y) { EL[k].style.transform = y ? 'translate3d(0,' + (y * 100).toFixed(3) + '%,0)' : ''; EL[k].style.visibility = 'visible'; }
  function paint(k, t) { if (k === 'sky') sky.draw(t); else if (k === 'earth') earth.draw(t); }

  function frame(ms) {
    raf = requestAnimationFrame(frame);
    var dt = last ? Math.min((ms - last) / 1000, .1) : 0;
    last = ms; tCur += dt;
    showPin();
    if (cur === 'sky' && earth && now) earth.want(now);      // the pictures of the next scene arrive meanwhile
    if (!nxt && tCur >= HOLD[cur] + (cur === 'print' ? 0 : SLIDE)) {
      nxt = after(cur);
      if (!nxt) { askWeather(); return; }      // the weather is still on its way
      tNxt = 0;
      if (nxt === 'sky') sky.prepare();
      if (nxt === 'earth') earth.prepare();
    } else if (nxt) tNxt += dt;
    if (nxt) {
      var k = clamp(tNxt / SLIDE, 0, 1), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      place(cur, -e); place(nxt, 1 - e); paint(nxt, tNxt);
      if (k >= 1) {
        EL[cur].style.visibility = 'hidden'; EL[cur].style.transform = '';
        cur = nxt; nxt = null; tCur = cur === 'print' ? 0 : tNxt;
        if (cur === 'print') askWeather();
        return;
      }
    }
    paint(cur, tCur);
  }
  function wake() {
    var go = seen && !document.hidden;
    if (go && !raf) { last = 0; askWeather(); askOnce(); raf = requestAnimationFrame(frame); }
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  // Nothing runs while the frame is off the screen
  if (window.IntersectionObserver) {
    seen = false;
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; wake(); }).observe(fig);
  }
  document.addEventListener('visibilitychange', wake);
  wake();
})();
