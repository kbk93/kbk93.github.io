// Time map (/learn/time-map/, in Learn): the world's borders and civilisations, year by year.
// Nothing is stored in the repo: the maps are read live from the open project
// historical-basemaps (one fixed version, so they cannot change or break the page), the
// articles from Wikipedia in the chosen language. Words and corrections: timemap-data.js.
// No key, no server, no GitHub Action, nothing to update.
(function () {
  var root = document.getElementById('tm'), D = window.TIMEMAP;
  if (!root || !D) return;
  var SHA = '2bc211ee968eef5706857a171e68c199ae47c80f', REPO = 'aourednik/historical-basemaps';
  var SOURCES = ['https://raw.githubusercontent.com/' + REPO + '/' + SHA + '/geojson/', 'https://cdn.jsdelivr.net/gh/' + REPO + '@' + SHA + '/geojson/'];
  var LANGS = ['en', 'fr', 'ar'];
  function lang() { try { var v = localStorage.getItem('kbk-lang'); if (LANGS.indexOf(v) > -1) return v; } catch (e) {} return 'en'; }
  function li() { return LANGS.indexOf(lang()); }
  var T = {
    prev: ['Previous map', 'Carte précédente', 'الخريطة السابقة'], next: ['Next map', 'Carte suivante', 'الخريطة التالية'],
    play: ['Play', 'Lecture', 'تشغيل'], pause: ['Pause', 'Pause', 'إيقاف'], go: ['Go', 'Aller', 'اذهب'],
    year: ['A year', 'Une année', 'سنة'], ad: ['AD', 'apr. J.-C.', 'م'], bc: ['BC', 'av. J.-C.', 'ق.م'],
    line: ['Timeline', 'Frise du temps', 'الخط الزمني'], zin: ['Zoom in', 'Agrandir', 'تكبير'], zout: ['Zoom out', 'Réduire', 'تصغير'],
    full: ['Full screen', 'Plein écran', 'ملء الشاشة'], load: ['Loading the map…', 'Chargement de la carte…', 'جارٍ تحميل الخريطة…'],
    fail: ['The map did not load. Check the connection and try again.', 'La carte n’a pas pu se charger. Vérifie la connexion et réessaie.', 'لم تُحمَّل الخريطة. تحقق من الاتصال وحاول مجددًا.'],
    again: ['Try again', 'Réessayer', 'حاول مجددًا'],
    hint: ['Touch a territory to read its history. The point stays in place when you change the year: you see who came before and after.', 'Touche un territoire pour lire son histoire. Le point reste en place quand tu changes d’année : tu vois qui était là avant, et après.', 'المس منطقة لقراءة تاريخها. تبقى النقطة في مكانها عندما تغيّر السنة، فترى من كان هناك قبلُ ومن جاء بعدُ.'],
    here: ['At this point', 'À cet endroit', 'في هذا المكان'],
    none: ['No state recorded here', 'Aucun État recensé ici', 'لا دولة مسجلة هنا'],
    noneT: ['The source map gives no name for this place at this date. People may well have lived here.', 'La carte source ne donne pas de nom à cet endroit pour cette date. Des peuples y vivaient peut-être.', 'لا تعطي الخريطة المصدر اسمًا لهذا المكان في هذا التاريخ. ربما عاشت فيه شعوب.'],
    sea: ['Open sea', 'En pleine mer', 'عرض البحر'], under: ['Under: ', 'Sous l’autorité de : ', 'تحت سلطة: '],
    read: ['Looking for the article…', 'Recherche de l’article…', 'جارٍ البحث عن المقال…'],
    noart: ['No sure article for this name.', 'Pas d’article sûr pour ce nom.', 'لا مقال مؤكد لهذا الاسم.'],
    more: ['Read on Wikipedia', 'Lire sur Wikipédia', 'اقرأ على ويكيبيديا'], find: ['Search Wikipedia', 'Chercher sur Wikipédia', 'ابحث في ويكيبيديا'],
    inEn: ['', 'Article disponible en anglais seulement.', 'المقال متوفر بالإنجليزية فقط.'],
    off: ['Wikipedia does not answer right now.', 'Wikipédia ne répond pas pour l’instant.', 'ويكيبيديا لا تستجيب الآن.'],
    world: ['The world', 'Le monde', 'العالم'], on: ['On this map', 'Sur cette carte', 'على هذه الخريطة'],
    all: ['Show all', 'Tout afficher', 'عرض الكل'], less: ['Show less', 'Réduire la liste', 'عرض أقل'],
    near: ['Closest map to ', 'Carte la plus proche de ', 'أقرب خريطة إلى '],
    canvas: ['Map of the world. The list below gives the same territories as buttons.', 'Carte du monde. La liste plus bas donne les mêmes territoires en boutons.', 'خريطة العالم. القائمة أدناه تعرض المناطق نفسها كأزرار.']
  };
  function t(k) { return T[k][li()]; }
  var ERAS = [[-10000, 'Prehistory', 'Préhistoire', 'ما قبل التاريخ'], [-3000, 'First cities', 'Premières cités', 'المدن الأولى'], [-700, 'Antiquity', 'Antiquité', 'العصور القديمة'],
    [500, 'Middle Ages', 'Moyen Âge', 'العصور الوسطى'], [1500, 'Empires and voyages', 'Empires et voyages', 'الإمبراطوريات والرحلات'], [1800, '19th century', 'XIXe siècle', 'القرن التاسع عشر'], [1914, '20th century', 'XXe siècle', 'القرن العشرون'], [1994, 'Today', 'Aujourd’hui', 'اليوم']];
  var VIEWS = [['World', 'Monde', 'العالم', -150, -50, 170, 74], ['Mediterranean', 'Méditerranée', 'المتوسط', -11, 25, 42, 49], ['Europe', 'Europe', 'أوروبا', -12, 35, 42, 65],
    ['Middle East', 'Moyen-Orient', 'الشرق الأوسط', 25, 11, 72, 43], ['Africa', 'Afrique', 'إفريقيا', -20, -35, 53, 37], ['Asia', 'Asie', 'آسيا', 58, -10, 146, 56],
    ['Americas', 'Amériques', 'الأمريكتان', -135, -54, -36, 62], ['Oceania', 'Océanie', 'أوقيانوسيا', 108, -47, 179, 4]];
  // Soft tints that sit with the site's green, mustard and cream
  var TINTS = ['#a9c7a4', '#e6cc86', '#d9a48a', '#9dbdc2', '#c7b2ce', '#c3c98a', '#e3b9a8', '#8fb39b', '#d8bd98', '#a9b4d1', '#cf9f9f', '#b9d3c6', '#dcc3cf', '#b6a98a'];

  // ---- Words
  var YEARS = D.years.trim().split('\n').map(function (l) { var p = l.split('|'); return { y: +p[0], t: p.slice(1) }; });
  var NAMES = {}, UNDER = {};
  D.iso.split(/,(?! )/).forEach(function (x) { var n = x.slice(0, -3); NAMES[n] = { iso: x.slice(-2), en: n, wiki: n === 'Georgia' ? 'Georgia (country)' : n }; });
  D.names.trim().split('\n').forEach(function (l) {
    var i = l.indexOf('='), p = l.slice(i + 1).split('|'), o = { en: p[0], n: p.slice(0, 3), wiki: p[3] || p[0] };
    l.slice(0, i).split(';').forEach(function (k) { NAMES[k] = o; });
  });
  D.under.trim().split('\n').forEach(function (l) {
    var p = l.split('|'); p[0].split(',').forEach(function (y) { p[2].split(';').forEach(function (n) { UNDER[y + '|' + n] = p[1]; }); });
  });
  var SUBJ = { 'Spanish Habsburg': 'Spain', Neterlands: 'Netherlands', 'Savoy-Piedmont': 'Kingdom of Sardinia', UK: 'United Kingdom', 'Great Britain': 'United Kingdom', USA: 'United States', Russia: 'Russian Empire', 'German Empire': 'Germany' };
  var REGION = {};
  function regions(l) { if (!(l in REGION)) { try { REGION[l] = new Intl.DisplayNames([l], { type: 'region' }); } catch (e) { REGION[l] = null; } } return REGION[l]; }
  function label(name) {
    var o = NAMES[name], l = lang();
    if (!o) return name;
    if (o.n) return o.n[li()];
    if (o.iso === 'PS') return name;
    if (l === 'en' && !/, /.test(name)) return name;
    var r = regions(l); try { return (r && r.of(o.iso)) || name; } catch (e) { return name; }
  }
  function keyOf(name) { return NAMES[name] ? NAMES[name].en : name; }
  function yearText(y) { return Math.abs(y) + (y < 0 ? ' ' + t('bc') : ''); }

  // ---- Equal Earth projection: every territory keeps its true relative size
  var A1 = 1.340264, A2 = -0.081106, A3 = 0.000893, A4 = 0.003796, M = Math.sqrt(3) / 2, RAD = Math.PI / 180;
  function proj(lon, lat) {
    var th = Math.asin(M * Math.sin(Math.max(-90, Math.min(90, lat)) * RAD)), a = th * th, b = a * a * a;
    return [lon * RAD * Math.cos(th) / (M * (A1 + 3 * A2 * a + b * (7 * A3 + 9 * A4 * a))) * 1000, -th * (A1 + A2 * a + b * (A3 + A4 * a)) * 1000];
  }

  // ---- Page
  function el(tag, cls, txt) { var x = document.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; }
  function btn(cls, txt, fn) { var b = el('button', cls, txt); b.type = 'button'; b.onclick = fn; return b; }
  var IC = { prev: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', play: 'M8 5v14l11-7z', pause: 'M8 5v14M16 5v14', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5' };
  function ic(b, k) { b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + IC[k] + '"' + (k === 'play' ? ' fill="currentColor"' : '') + '/></svg>'; }
  root.className = 'tm notranslate'; root.setAttribute('translate', 'no'); root.textContent = '';
  var eras = el('div', 'tm-chips'), stage = el('div', 'tm-stage'), bar = el('div', 'tm-bar'), yearBox = el('div', 'tm-year'), yB = el('b'), yS = el('small');
  yearBox.setAttribute('aria-live', 'polite'); yearBox.appendChild(yB); yearBox.appendChild(yS);
  var bPrev = btn('tm-ic', '', function () { stop(); go(cur - 1); }), bNext = btn('tm-ic', '', function () { stop(); go(cur + 1); }), bPlay = btn('tm-ic tm-play', '', function () { playing ? stop() : start(); });
  ic(bPrev, 'prev'); ic(bNext, 'next'); ic(bPlay, 'play');
  var form = el('form', 'tm-go'), inp = el('input'), sel = el('select'), bGo = el('button', 'btn');
  inp.type = 'number'; inp.min = 1; inp.max = 12000; inp.inputMode = 'numeric'; bGo.type = 'submit';
  [['ad', 1], ['bc', -1]].forEach(function (o) { var x = el('option'); x.value = o[1]; x.setAttribute('data-k', o[0]); sel.appendChild(x); });
  [inp, sel, bGo].forEach(function (x) { form.appendChild(x); });
  [bPrev, yearBox, bNext, bPlay, form].forEach(function (x) { bar.appendChild(x); });
  var range = el('input', 'tm-range'); range.type = 'range'; range.min = 0; range.max = YEARS.length - 1; range.step = 1;
  var map = el('div', 'tm-map'), cv = el('canvas'), msg = el('div', 'tm-msg'), tools = el('div', 'tm-tools');
  cv.setAttribute('role', 'img');
  var bIn = btn('tm-ic', '', function () { zoomAt(1.6, W / 2, H / 2); }), bOut = btn('tm-ic', '', function () { zoomAt(1 / 1.6, W / 2, H / 2); }), bFull = btn('tm-ic', '', full);
  ic(bIn, 'plus'); ic(bOut, 'minus'); ic(bFull, 'full');
  [bIn, bOut, bFull].forEach(function (x) { tools.appendChild(x); });
  [cv, tools, msg].forEach(function (x) { map.appendChild(x); });
  [bar, range, map].forEach(function (x) { stage.appendChild(x); });
  var views = el('div', 'tm-chips tm-views'), cols = el('div', 'tm-cols'), info = el('section', 'tm-box tm-info'), story = el('section', 'tm-box'), list = el('section', 'tm-list');
  info.setAttribute('aria-live', 'polite');
  cols.appendChild(info); cols.appendChild(story);
  [eras, stage, views, cols, list].forEach(function (x) { root.appendChild(x); });
  ERAS.forEach(function (e) { eras.appendChild(btn('tm-chip', '', function () { stop(); go(near(e[0])); })); });
  VIEWS.forEach(function (v) { views.appendChild(btn('tm-chip', '', function () { fit(v); })); });

  // ---- Maps
  var cur = -1, shown = -1, asked = null, maps = {}, feats = [], groups = {}, order = [], pin = null, picked = null, allNames = false, token = 0;
  function near(y) { var b = 0; YEARS.forEach(function (o, i) { if (Math.abs(o.y - y) < Math.abs(YEARS[b].y - y)) b = i; }); return b; }
  function getJson(url) {
    var c = window.AbortController ? new AbortController() : null, k = setTimeout(function () { if (c) c.abort(); }, 45000);
    return fetch(url, c ? { signal: c.signal } : {}).then(function (r) { if (!r.ok) throw new Error(r.status); return r; }).then(function (r) { return r.text(); })
      .then(function (s) { clearTimeout(k); return s; }, function (e) { clearTimeout(k); throw e; });
  }
  // A map already seen is kept by the visitor's browser: it opens at once, even offline
  var STORE = 'kbk-timemap-1';
  function source(y) {
    var f = 'world_' + (y < 0 ? 'bc' + -y : y) + '.geojson', key = SOURCES[0] + f;
    var box = window.caches ? caches.open(STORE).catch(function () { return null; }) : Promise.resolve(null);
    return box.then(function (c) {
      return (c ? c.match(key) : Promise.resolve(null)).catch(function () { return null; }).then(function (hit) {
        if (hit) return hit.text();
        return getJson(key).catch(function () { return getJson(SOURCES[1] + f); }).then(function (s) {
          JSON.parse(s).features.length; // a wrong answer is never kept
          if (c) c.put(key, new Response(s)).catch(function () {});
          return s;
        });
      });
    }).then(function (s) { return JSON.parse(s); });
  }
  // Cut a ring to a box (Sutherland-Hodgman)
  function cut(ring, b) {
    [[0, b[0], 1], [0, b[2], -1], [1, b[1], 1], [1, b[3], -1]].forEach(function (s) {
      var a = s[0], v = s[1], sg = s[2], out = [];
      for (var i = 0; i < ring.length; i++) {
        var p = ring[i], q = ring[(i + 1) % ring.length], pi = (p[a] - v) * sg >= 0, qi = (q[a] - v) * sg >= 0;
        if (pi) out.push(p);
        if (pi !== qi) { var k = (v - p[a]) / (q[a] - p[a]); out.push(a ? [p[0] + (q[0] - p[0]) * k, v] : [v, p[1] + (q[1] - p[1]) * k]); }
      }
      ring = out;
    });
    return ring;
  }
  function shape(name, subject, polys, rough) {
    var o = { name: name, sub: subject, path: new Path2D(), x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9, area: 0, big: null, rough: rough }, best = 0;
    polys.forEach(function (poly) {
      poly.forEach(function (ring, r) {
        var pts = [], lx = 1e9, ly = 1e9, a = 0, i;
        for (i = 0; i < ring.length; i++) {
          var c = ring[i];
          if (i && i < ring.length - 1 && Math.abs(c[0] - lx) + Math.abs(c[1] - ly) < .03) continue;
          lx = c[0]; ly = c[1]; pts.push(proj(lx, ly));
        }
        if (pts.length < 3) return;
        for (i = 0; i < pts.length; i++) {
          var p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1];
          if (i) o.path.lineTo(p[0], p[1]); else o.path.moveTo(p[0], p[1]);
          if (!r) { o.x0 = Math.min(o.x0, p[0]); o.x1 = Math.max(o.x1, p[0]); o.y0 = Math.min(o.y0, p[1]); o.y1 = Math.max(o.y1, p[1]); }
        }
        o.path.closePath(); a = Math.abs(a / 2);
        if (!r) { o.area += a; if (a > best) { best = a; o.big = pts; } }
      });
    });
    return o;
  }
  // Where the name goes: the widest stretch inside the largest piece
  function spot(pts) {
    var y0 = 1e9, y1 = -1e9, b = null;
    pts.forEach(function (p) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    for (var k = 1; k < 12; k++) {
      var y = y0 + (y1 - y0) * k / 12, xs = [];
      for (var i = 0; i < pts.length; i++) { var p = pts[i], q = pts[(i + 1) % pts.length]; if ((p[1] > y) !== (q[1] > y)) xs.push(p[0] + (y - p[1]) / (q[1] - p[1]) * (q[0] - p[0])); }
      xs.sort(function (m, n) { return m - n; });
      for (i = 0; i + 1 < xs.length; i += 2) { var w = xs[i + 1] - xs[i], s = w * (1 - Math.abs(k - 6) / 14); if (!b || s > b.s) b = { s: s, x: (xs[i] + xs[i + 1]) / 2, y: y, w: w, h: y1 - y0 }; }
    }
    return b;
  }
  function build(y, j) {
    var out = [], over = [];
    j.features.forEach(function (f) {
      var g = f.geometry; if (!g || !g.coordinates) return;
      var p = f.properties || {}, name = (p.NAME || '').trim(), polys = g.type === 'Polygon' ? [g.coordinates] : g.type === 'MultiPolygon' ? g.coordinates : [], drop = false, was = name;
      if (name === '?') name = '';
      if (y >= 1300 && name === '' && polys.length && polys[0][0].every(function (c) { return c[1] < -60; })) return;
      for (var i = 0; i < D.fixes.length && name; i++) {
        var x = D.fixes[i]; if (x[0] !== y || x[1] !== was) continue;
        if (x[3]) {
          var cutP = polys.map(function (q) { return [cut(q[0], x[3])]; }).filter(function (q) { return q[0].length > 2; });
          if (cutP.length) over.push(shape(x[2], UNDER[y + '|' + x[2]] || '', cutP, p.BORDERPRECISION === 1));
        } else { if (!x[2]) drop = true; name = x[2]; break; }
      }
      if (drop) return;
      var s = UNDER[y + '|' + name] || (name === was ? (p.SUBJECTO || '').trim() : ''); s = SUBJ[s] || s;
      if (y >= 1914 && y < 1938 && s === 'Russian Empire' && y > 1918) s = 'USSR';
      if (!NAMES[s] || keyOf(s) === keyOf(name) || (NAMES[s].iso && NAMES[name] && NAMES[name].iso === NAMES[s].iso)) s = '';
      out.push(shape(name, name ? s : '', polys, p.BORDERPRECISION === 1));
    });
    out = out.concat(over);
    if (y >= 1960) {
      out.push(shape(y === 1960 ? 'West Bank' : 'Palestinian territories', y === 1960 ? 'Jordan' : '', [[D.adds.bank]]));
      out.push(shape(y === 1960 ? 'Gaza Strip' : 'Palestinian territories', y === 1960 ? 'Egypt' : '', [[D.adds.gaza]]));
    }
    // One group per name: colour, label, place in the list
    var G = {}, ord;
    out.forEach(function (f) {
      if (!f.name || !f.big) return;
      var k = f.key = keyOf(f.name), g = G[k] || (G[k] = { key: k, name: f.name, area: 0, top: 0, f: [], x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 });
      g.f.push(f); g.area += f.area; if (f.area > g.top) { g.top = f.area; g.main = f; }
      g.x0 = Math.min(g.x0, f.x0); g.x1 = Math.max(g.x1, f.x1); g.y0 = Math.min(g.y0, f.y0); g.y1 = Math.max(g.y1, f.y1);
    });
    ord = Object.keys(G).map(function (k) { return G[k]; }).sort(function (a, b) { return b.area - a.area; });
    // Rulers first, so that what they hold takes their colour
    ord.filter(function (g) { return !g.main.sub; }).concat(ord.filter(function (g) { return g.main.sub; })).forEach(function (g) {
      var base = g.main.sub ? keyOf(g.main.sub) : g.key, h = 7, c, n;
      for (c = 0; c < base.length; c++) h = (h * 31 + base.charCodeAt(c)) >>> 0;
      h %= TINTS.length; var used = {};
      if (g.main.sub && G[base] && G[base].tint) { g.tint = G[base].tint; }
      else {
        for (n = 0; n < ord.length; n++) { if (!ord[n].tint) continue; var o = ord[n].main, m = g.main; if (o.x0 < m.x1 + 8 && o.x1 > m.x0 - 8 && o.y0 < m.y1 + 8 && o.y1 > m.y0 - 8) used[ord[n].tint] = 1; }
        for (c = 0; c < TINTS.length && used[TINTS[(h + c) % TINTS.length]]; c++);
        g.tint = TINTS[(h + c % TINTS.length) % TINTS.length];
      }
      g.spot = spot(g.main.big);
    });
    return { f: out, g: G, o: ord };
  }

  // ---- Drawing
  var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, k = 1, ox = 0, oy = 0, view = null, dirty = false, SEA = null;
  function sea() {
    var p = new Path2D(), i, a;
    for (i = -90; i <= 90; i += 3) { a = proj(-180, i); if (i > -90) p.lineTo(a[0], a[1]); else p.moveTo(a[0], a[1]); }
    for (i = 90; i >= -90; i -= 3) { a = proj(180, i); p.lineTo(a[0], a[1]); }
    p.closePath(); var g = new Path2D(), j;
    for (i = -150; i <= 150; i += 30) for (j = -90; j <= 90; j += 5) { a = proj(i, j); if (j > -90) g.lineTo(a[0], a[1]); else g.moveTo(a[0], a[1]); }
    for (j = -60; j <= 60; j += 30) { a = proj(-180, j); g.moveTo(a[0], a[1]); a = proj(180, j); g.lineTo(a[0], a[1]); }
    return { p: p, g: g };
  }
  function redraw() { if (!dirty) { dirty = true; requestAnimationFrame(paint); } }
  function paint() {
    dirty = false; if (!W) return;
    if (!SEA) SEA = sea();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#fbfaf7'; ctx.fillRect(0, 0, W, H);
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
    ctx.fillStyle = '#e7eeea'; ctx.fill(SEA.p); ctx.lineWidth = .7 / k; ctx.strokeStyle = '#d5dfd9'; ctx.stroke(SEA.g); ctx.lineJoin = 'round';
    var vx0 = -ox / k, vy0 = -oy / k, vx1 = (W - ox) / k, vy1 = (H - oy) / k;
    function out(f) { return f.x1 < vx0 || f.x0 > vx1 || f.y1 < vy0 || f.y0 > vy1; }
    feats.forEach(function (f) {
      if (out(f)) return;
      ctx.fillStyle = f.key ? groups[f.key].tint : '#f3eee1'; ctx.fill(f.path);
      ctx.lineWidth = (f.key ? .8 : .6) / k; ctx.strokeStyle = f.key ? (f.rough ? 'rgba(70,62,45,.38)' : 'rgba(50,46,36,.62)') : 'rgba(90,82,62,.2)'; ctx.stroke(f.path);
    });
    if (picked && groups[picked]) groups[picked].f.forEach(function (f) { ctx.lineWidth = 2.4 / k; ctx.strokeStyle = '#1f5c39'; ctx.stroke(f.path); });
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); names();
    if (pin) {
      var x = pin[0] * k + ox, y = pin[1] * k + oy;
      ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#1d1d1b'; ctx.stroke();
      ctx.beginPath(); ctx.arc(x, y, 3.2, 0, 7); ctx.fillStyle = '#2e7d4f'; ctx.fill();
    }
  }
  function names() {
    var ar = lang() === 'ar', done = [], count = 0;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round'; ctx.direction = ar ? 'rtl' : 'ltr';
    order.forEach(function (g) {
      var s = g.spot; if (!s || count > 90) return;
      var x = s.x * k + ox, y = s.y * k + oy, w = s.w * k, h = s.h * k;
      if (x < 0 || x > W || y < 0 || y > H || w < 24) return;
      var txt = label(g.name).replace(/ \(.*\)$/, ''), size = Math.max(11, Math.min(23, Math.sqrt(g.top) * k / 11)), lines = [txt], f, tw;
      function measure() { ctx.font = (f = '600 ' + size + 'px ' + (ar ? 'Amiri, serif' : 'Labrada, Georgia, serif')); tw = Math.max.apply(0, lines.map(function (l) { return ctx.measureText(l).width; })); }
      measure();
      if (tw > w && txt.indexOf(' ') > 0) {
        var ws = txt.split(' '), best = 1e9, i;
        for (i = 1; i < ws.length; i++) { var a = ws.slice(0, i).join(' '), b = ws.slice(i).join(' '), d = Math.max(a.length, b.length); if (d < best) { best = d; lines = [a, b]; } }
        measure();
      }
      while (tw > w * 1.12 && size > 11) { size -= 1; measure(); }
      var th = size * 1.12 * lines.length;
      if (tw > w * 1.12 || th > h * 1.1) return;
      var box = [x - tw / 2 - 3, y - th / 2 - 1, x + tw / 2 + 3, y + th / 2 + 1];
      if (done.some(function (o) { return o[0] < box[2] && o[2] > box[0] && o[1] < box[3] && o[3] > box[1]; })) return;
      done.push(box); count++;
      lines.forEach(function (l, i) {
        var yy = y + (i - (lines.length - 1) / 2) * size * 1.12;
        ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(255,253,247,.72)'; ctx.strokeText(l, x, yy); ctx.fillStyle = '#2a2822'; ctx.fillText(l, x, yy);
      });
    });
  }
  function clamp() {
    var min = Math.min(W / 5400, H / 2640) * 1; k = Math.max(min, Math.min(k, min * 90));
    ox = Math.min(W / 2 + 2700 * k, Math.max(W / 2 - 2700 * k, ox)); oy = Math.min(H / 2 + 1320 * k, Math.max(H / 2 - 1320 * k, oy));
  }
  function box(x0, y0, x1, y1, pad) { k = Math.min(W / (x1 - x0), H / (y1 - y0)) * (pad || 1); ox = W / 2 - (x0 + x1) / 2 * k; oy = H / 2 - (y0 + y1) / 2 * k; clamp(); redraw(); }
  function fit(v) {
    view = v; var x0 = 1e9, x1 = -1e9, a = proj(0, v[4])[1], b = proj(0, v[6])[1];
    [v[4], (v[4] + v[6]) / 2, v[6], 0].forEach(function (la) { if (la < Math.min(v[4], v[6]) || la > Math.max(v[4], v[6])) return; x0 = Math.min(x0, proj(v[3], la)[0]); x1 = Math.max(x1, proj(v[5], la)[0]); });
    box(x0, b, x1, a); marks();
  }
  function zoomAt(z, x, y) { var o = k; k *= z; clamp(); z = k / o; ox = x - (x - ox) * z; oy = y - (y - oy) * z; clamp(); view = null; marks(); redraw(); }
  function size() {
    var w = map.clientWidth, h = map.clientHeight; if (!w || !h || (w === W && h === H)) return;
    var cx = W ? (W / 2 - ox) / k : 0, cy = W ? (H / 2 - oy) / k : 0, first = !W;
    dpr = Math.min(2.5, window.devicePixelRatio || 1); W = w; H = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    if (first || view) fit(view || VIEWS[w < 620 ? 1 : 0]); else { ox = W / 2 - cx * k; oy = H / 2 - cy * k; clamp(); }
    redraw();
  }
  function full() {
    if (document.fullscreenElement) return document.exitFullscreen();
    if (stage.requestFullscreen) stage.requestFullscreen().catch(function () { stage.classList.toggle('tm-over'); }); else stage.classList.toggle('tm-over');
    setTimeout(size, 60);
  }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && stage.classList.contains('tm-over')) { stage.classList.remove('tm-over'); size(); } });

  // ---- Fingers and mouse
  var pts = {}, moved = 0, last = null;
  function at(e) { var r = cv.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * H / r.height]; }
  function pose() { var a = Object.keys(pts).map(function (i) { return pts[i]; }); if (!a.length) return null; if (a.length === 1) return { x: a[0][0], y: a[0][1], d: 0 }; return { x: (a[0][0] + a[1][0]) / 2, y: (a[0][1] + a[1][1]) / 2, d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) }; }
  cv.addEventListener('pointerdown', function (e) { if (!Object.keys(pts).length) moved = 0; else moved = 99; pts[e.pointerId] = at(e); try { cv.setPointerCapture(e.pointerId); } catch (x) {} last = pose(); });
  cv.addEventListener('pointermove', function (e) {
    if (!pts[e.pointerId]) return;
    pts[e.pointerId] = at(e); var p = pose(); moved += Math.hypot(p.x - last.x, p.y - last.y);
    if (moved > 7) { ox += p.x - last.x; oy += p.y - last.y; if (view) { view = null; marks(); } if (p.d && last.d) zoomAt(p.d / last.d, p.x, p.y); clamp(); redraw(); }
    last = p;
  });
  function up(e) { if (!pts[e.pointerId]) return; var p = pts[e.pointerId]; delete pts[e.pointerId]; last = pose(); if (e.type === 'pointerup' && moved <= 7) { pin = [(p[0] - ox) / k, (p[1] - oy) / k]; look(true); } }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  // The wheel zooms with Ctrl (or in full screen), so the page still scrolls over the map
  cv.addEventListener('wheel', function (e) { if (!e.ctrlKey && !e.metaKey && !document.fullscreenElement && !stage.classList.contains('tm-over')) return; e.preventDefault(); var p = at(e); zoomAt(Math.exp(-e.deltaY * (e.deltaMode ? .05 : .002)), p[0], p[1]); }, { passive: false });
  cv.addEventListener('dblclick', function (e) { var p = at(e); zoomAt(1.8, p[0], p[1]); });

  // ---- The territory under the point
  var found = null;
  function look(user) {
    found = null; picked = null;
    if (pin) {
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      for (var i = feats.length - 1; i >= 0 && !found; i--) { var f = feats[i]; if (pin[0] >= f.x0 && pin[0] <= f.x1 && pin[1] >= f.y0 && pin[1] <= f.y1 && ctx.isPointInPath(f.path, pin[0], pin[1], 'evenodd')) found = f; }
      if (found && found.key) picked = found.key;
    }
    redraw(); chips(); card();
    if (user && window.innerWidth < 860 && !document.fullscreenElement) { var r = info.getBoundingClientRect(); if (r.top > window.innerHeight - 90) window.scrollBy({ top: r.top - window.innerHeight + Math.min(260, r.height + 20), behavior: 'smooth' }); }
  }
  var wait = 0, req = 0;
  function card() {
    clearTimeout(wait); var my = ++req; info.textContent = ''; info.dir = lang() === 'ar' ? 'rtl' : 'ltr';
    if (!pin) { info.appendChild(el('p', 'tm-hint', t('hint'))); return; }
    if (shown < 0) return;
    info.appendChild(el('p', 'eyebrow', t('here') + ' · ' + yearText(YEARS[shown].y)));
    if (!found || !found.name) { info.appendChild(el('h2', '', t(found ? 'none' : 'sea'))); if (found) info.appendChild(el('p', '', t('noneT'))); return; }
    info.appendChild(el('h2', '', label(found.name)));
    if (found.sub) info.appendChild(el('p', 'tm-under', t('under') + label(found.sub)));
    var p = el('p', 'tm-wait', t('read')), f = found; info.appendChild(p); KBKProgress.on(p, 'timemap-read', 1500, { delay: 300, lang: lang() });
    wait = setTimeout(function () {
      article(f.name, lang()).then(function (a) {
        if (my !== req) return;
        p.className = ''; p.textContent = a.x; if (a.l !== lang()) { p.lang = a.l; p.dir = 'ltr'; info.appendChild(el('p', 'tm-small', t('inEn'))); }
        info.appendChild(link(a.u, t('more')));
      }).catch(function (e) {
        if (my !== req) return;
        p.className = 'tm-small'; p.textContent = t(e && e.none ? 'noart' : 'off');
        info.appendChild(link('https://' + lang() + '.wikipedia.org/w/index.php?search=' + encodeURIComponent(label(f.name)), t('find')));
      });
    }, playing ? 900 : 150);
  }
  function link(u, s) { var a = el('a', 'btn outline', s); a.href = u; a.target = '_blank'; a.rel = 'noopener'; return a; }

  // ---- Wikipedia
  var arts = {};
  function wiki(l, titles, extra) {
    return getJson('https://' + l + '.wikipedia.org/w/api.php?action=query&format=json&formatversion=2&origin=*&redirects=1&prop=extracts|pageprops' + (extra ? '|langlinks&lllimit=max&lllang=' + extra : '') +
      '&ppprop=disambiguation&exintro=1&explaintext=1&exlimit=max&titles=' + encodeURIComponent(titles.join('|'))).then(function (s) { return JSON.parse(s).query; });
  }
  function good(p) { return p && !p.missing && !p.invalid && p.extract && !(p.pageprops && 'disambiguation' in p.pageprops); }
  function short(s) {
    s = s.replace(/\s*\((?:[^()]|\([^()]*\))*\)/g, '').replace(/\s+([,.;])/g, '$1').replace(/[ \t]+/g, ' ').trim();
    var ps = s.split(/\n+/), o = ps[0]; for (var i = 1; i < ps.length && o.length < 420; i++) o += ' ' + ps[i];
    if (o.length <= 760) return o;
    var c = o.slice(0, 760), e = Math.max(c.lastIndexOf('. '), c.lastIndexOf('؛ ')); return e > 260 ? c.slice(0, e + 1) : c.replace(/\s+\S*$/, '') + '…';
  }
  // Names without a checked article: accepted only when the text speaks of a people or a state
  var SURE = /\b(people|peoples|tribe|tribes|culture|kingdom|empire|dynasty|state|sultanate|khanate|duchy|principality|republic|colony|confederacy|ethnic|indigenous|aboriginal|city|island|nation|civili[sz]ation|archaeolog\w+|country|territory|province)\b/i;
  function article(name, l) {
    var id = l + '|' + keyOf(name); if (arts[id]) return arts[id];
    var o = NAMES[name], bare = name.replace(/\s*\(.*\)/, '').split('/')[0].trim(), titles = o ? [o.wiki] : [bare + ' people', bare + ' culture', bare];
    var job = wiki('en', titles, l === 'en' ? '' : l).then(function (q) {
      function pick(title) {
        var x = title; (q.normalized || []).concat(q.redirects || []).forEach(function (r) { if (r.from === x) x = r.to; });
        return (q.pages || []).filter(function (p) { return p.title === x; })[0];
      }
      var pg = null; titles.forEach(function (x) { var p = pick(x); if (!pg && good(p) && (o || SURE.test(p.extract.slice(0, 400)))) pg = p; });
      if (!pg) throw { none: 1 };
      var en = { x: short(pg.extract), l: 'en', u: 'https://en.wikipedia.org/wiki/' + encodeURIComponent(pg.title.replace(/ /g, '_')) }, ll = pg.langlinks && pg.langlinks[0];
      if (l === 'en' || !ll) return en;
      return wiki(l, [ll.title]).then(function (r) { var p = (r.pages || [])[0]; return good(p) ? { x: short(p.extract), l: l, u: 'https://' + l + '.wikipedia.org/wiki/' + encodeURIComponent(p.title.replace(/ /g, '_')) } : en; }, function () { return en; });
    });
    arts[id] = job; job.catch(function (e) { if (!e || !e.none) delete arts[id]; });
    return job;
  }

  // ---- Texts around the map
  function marks() {
    var y = YEARS[cur] ? YEARS[cur].y : null, e = 0; ERAS.forEach(function (x, i) { if (y !== null && y >= x[0]) e = i; });
    [].forEach.call(eras.children, function (b, i) { b.setAttribute('aria-pressed', y !== null && i === e); });
    [].forEach.call(views.children, function (b, i) { b.setAttribute('aria-pressed', view === VIEWS[i]); });
  }
  function chips() {
    list.textContent = ''; if (shown < 0) return;
    list.dir = lang() === 'ar' ? 'rtl' : 'ltr'; list.appendChild(el('h2', '', t('on')));
    var d = el('div', 'tm-chips tm-wrap'), few = 18;
    order.slice(0, allNames ? order.length : few).forEach(function (g) {
      var b = btn('tm-chip', label(g.name), function () { pin = [g.spot.x, g.spot.y]; var m = g.main, w = m.x1 - m.x0, h = m.y1 - m.y0; view = null; box(m.x0 - w * .25 - 25, m.y0 - h * .25 - 25, m.x1 + w * .25 + 25, m.y1 + h * .25 + 25); marks(); look(); map.scrollIntoView({ block: 'center', behavior: 'smooth' }); });
      b.style.setProperty('--c', g.tint); b.classList.add('tm-dot'); b.setAttribute('aria-pressed', picked === g.key); d.appendChild(b);
    });
    if (order.length > few) d.appendChild(btn('tm-chip tm-all', allNames ? t('less') : t('all') + ' (' + order.length + ')', function () { allNames = !allNames; chips(); }));
    list.appendChild(d);
  }
  function words() {
    var i = li(), ar = i === 2; root.lang = lang(); root.dir = range.dir = ar ? 'rtl' : 'ltr';
    [].forEach.call(eras.children, function (b, n) { b.textContent = ERAS[n][i + 1]; });
    [].forEach.call(views.children, function (b, n) { b.textContent = VIEWS[n][i]; });
    [[bPrev, 'prev'], [bNext, 'next'], [bIn, 'zin'], [bOut, 'zout'], [bFull, 'full'], [bPlay, playing ? 'pause' : 'play']].forEach(function (x) { x[0].title = t(x[1]); x[0].setAttribute('aria-label', t(x[1])); });
    inp.placeholder = t('year'); inp.setAttribute('aria-label', t('year')); bGo.textContent = t('go'); range.setAttribute('aria-label', t('line')); cv.setAttribute('aria-label', t('canvas'));
    [].forEach.call(sel.children, function (o) { o.textContent = t(o.getAttribute('data-k')); }); sel.setAttribute('aria-label', t('ad') + ' / ' + t('bc'));
    head(); chips(); card(); redraw();
  }
  function head() {
    if (cur < 0) return; var o = YEARS[cur];
    yB.textContent = Math.abs(o.y); yS.textContent = o.y < 0 ? t('bc') : t('ad');
    if (asked !== null && asked !== o.y) yS.textContent = (o.y < 0 ? t('bc') + ' · ' : '') + t('near') + yearText(asked);
    range.value = cur; range.setAttribute('aria-valuetext', yearText(o.y)); bPrev.disabled = !cur; bNext.disabled = cur === YEARS.length - 1;
    story.textContent = ''; story.dir = lang() === 'ar' ? 'rtl' : 'ltr';
    story.appendChild(el('p', 'eyebrow', t('world'))); story.appendChild(el('h2', '', yearText(o.y))); story.appendChild(el('p', '', o.t[li()])); marks();
  }
  function say(s, retry) { msg.textContent = ''; msg.hidden = !s; if (s) { msg.appendChild(el('span', '', s)); if (retry) msg.appendChild(btn('btn', t('again'), retry)); } }

  // ---- Travelling through time
  var playing = false, timer = 0, slow = 0;
  function load(i) { if (!maps[i]) { maps[i] = source(YEARS[i].y).then(function (j) { return build(YEARS[i].y, j); }); maps[i].catch(function () { delete maps[i]; }); } return maps[i]; }
  function go(i, keep) {
    i = Math.max(0, Math.min(YEARS.length - 1, i)); if (!keep) asked = null; cur = i; head();
    try { history.replaceState(null, '', '#' + YEARS[i].y); } catch (e) {}
    var my = ++token; clearTimeout(slow); slow = setTimeout(function () { if (my === token) { say(t('load')); KBKProgress.on(msg, 'timemap', 3000, { lang: lang() }); } }, 250);
    return load(i).then(function (m) {
      if (my !== token) return; clearTimeout(slow); say('');
      feats = m.f; groups = m.g; order = m.o; shown = i; allNames = false; look();
      Object.keys(maps).forEach(function (n) { if (Math.abs(n - i) > 3) delete maps[n]; }); // light on a phone's memory
      if (playing) { if (i >= YEARS.length - 1) return stop(); load(i + 1).catch(function () {}); timer = setTimeout(function () { go(i + 1); }, 2600); }
    }).catch(function () { if (my !== token) return; clearTimeout(slow); stop(); say(t('fail'), function () { go(i, true); }); });
  }
  function start() { playing = true; ic(bPlay, 'pause'); bPlay.title = t('pause'); bPlay.setAttribute('aria-label', t('pause')); go(cur >= YEARS.length - 1 ? 0 : cur + 1); }
  function stop() { playing = false; clearTimeout(timer); ic(bPlay, 'play'); bPlay.title = t('play'); bPlay.setAttribute('aria-label', t('play')); }
  var slide = 0;
  range.addEventListener('input', function () { stop(); clearTimeout(slide); cur = +range.value; asked = null; head(); slide = setTimeout(function () { go(cur); }, 180); });
  form.addEventListener('submit', function (e) { e.preventDefault(); var v = parseInt(inp.value, 10); if (!v) return; stop(); asked = Math.abs(v) * +sel.value; go(near(asked), true); inp.blur(); });
  function fromHash() { var m = /^#(-?\d{1,6})$/.exec(location.hash); return m && +m[1] ? +m[1] : null; }
  addEventListener('hashchange', function () { var y = fromHash(); if (y !== null && y !== YEARS[cur].y) { stop(); asked = y; go(near(y), true); } });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-gt-lang]')) setTimeout(words, 40); });
  document.addEventListener('visibilitychange', function () { if (document.hidden) stop(); });
  if (window.ResizeObserver) new ResizeObserver(size).observe(map); addEventListener('resize', size);
  if (document.fonts && document.fonts.load) Promise.all(['600 16px Labrada', '16px Amiri'].map(function (f) { return document.fonts.load(f); })).then(redraw, function () {});

  words(); size(); say('');
  var y0 = fromHash(); if (y0 !== null) asked = y0; go(near(y0 === null ? 800 : y0), true);
})();
