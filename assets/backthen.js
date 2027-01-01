// Back then (/fun/back-then/): the whole site inside an old system, picked by
// the visitor: Windows 95, 98, XP, Vista, 8.1, 10, Linux, iOS 6, iOS 27 or iPadOS 27.
// - Sections come from build/data/structure.json and categories.json, so a page added,
//   moved or removed in /manage/ follows by itself. Nothing to update here.
// - The real pages open inside the windows (iframes of this same site), dressed in the
//   style of the time by a sheet added on the fly (SKIN): their files don't change.
// - Everything is drawn here (CSS, SVG): no image or sound in the repo, no server.
//   Only the last wallpaper picked is kept, in the visitor's browser.
// - Address: /fun/back-then/#xp opens a system directly.
(function () {
  // Opened inside its own window: the system in the parent page changes instead
  var up = null;
  try { if (parent !== window && parent.__backThen) up = parent.__backThen; } catch (e) {}

  var OS = {
    '95': ['Windows 95', 1995], '98': ['Windows 98', 1998], xp: ['Windows XP', 2001], vista: ['Windows Vista', 2007],
    '81': ['Windows 8.1', 2013], '10': ['Windows 10', 2015], lin: ['Linux', 2010], ios: ['iOS 6', 2012],
    ios27: ['iOS 27', 2026], ipad: ['iPadOS 27', 2026]
  };
  var T = {
    start: ['Start', 'Démarrer', 'ابدأ'], apps: ['Applications', 'Applications', 'التطبيقات'], computer: ['My computer', 'Poste de travail', 'جهازي'],
    site: ['The site', 'Le site', 'الموقع'], bin: ['Recycle bin', 'Corbeille', 'سلة المحذوفات'], term: ['Terminal', 'Terminal', 'الطرفية'],
    paper: ['Wallpaper', 'Fond d’écran', 'خلفية الشاشة'], other: ['Another system', 'Un autre système', 'نظام آخر'],
    off: ['Shut down', 'Arrêter', 'إيقاف التشغيل'], today: ['Back to 2026', 'Retour en 2026', 'العودة إلى 2026'],
    ask: ['What do you want to do?', 'Que veux-tu faire ?', 'ماذا تريد أن تفعل؟'], cancel: ['Cancel', 'Annuler', 'إلغاء'],
    empty: ['The bin is empty.', 'La corbeille est vide.', 'السلة فارغة.'], skip: ['Tap to skip', 'Touche pour passer', 'اضغط للتخطي'],
    loading: ['Opening the page…', 'Ouverture de la page…', 'جارٍ فتح الصفحة…'], done: ['Done', 'Terminé', 'تم'],
    safe: ['You can now switch off your computer.', 'Tu peux maintenant éteindre l’ordinateur.', 'يمكنك الآن إطفاء جهاز الكمبيوتر.'],
    tap: ['Tap to go back to today', 'Touche pour revenir à aujourd’hui', 'اضغط للعودة إلى اليوم'], unlock: ['slide to unlock', 'déverrouiller', 'اسحب لفتح القفل'],
    swipe: ['Swipe up to open', 'Balaie vers le haut pour ouvrir', 'اسحب لأعلى للفتح'], search: ['Search', 'Rechercher', 'بحث'], none: ['Nothing found', 'Aucun résultat', 'لا نتائج'],
    desk: ['Desktop', 'Bureau', 'سطح المكتب'], home: ['Home', 'Accueil', 'الرئيسية'], deen: ['و الحمد لله', 'و الحمد لله', 'و الحمد لله'],
    back: ['Back', 'Précédent', 'السابق'], fwd: ['Forward', 'Suivant', 'التالي'], again: ['Reload', 'Actualiser', 'تحديث'],
    min: ['Minimise', 'Réduire', 'تصغير'], max: ['Maximise', 'Agrandir', 'تكبير'], close: ['Close', 'Fermer', 'إغلاق'],
    museum: ['Museum', 'Museum', 'المتحف'], artworks: ['Artworks', 'Œuvres', 'أعمال فنية'], caricatures: ['Caricatures', 'Caricatures', 'كاريكاتير'], videos: ['My videos', 'Mes vidéos', 'فيديوهاتي'],
    inspirations: ['Inspirations', 'Inspirations', 'إلهام'], articles: ['Articles', 'Articles', 'مقالات'], literature: ['Literature', 'Littérature', 'أدب'],
    news: ['News', 'Actualités', 'أخبار'], random: ['Random', 'Au hasard', 'عشوائي'], play: ['Play!', 'Jouer !', 'العب!'],
    lisicafe: ['Lisicafé', 'Lisicafé', 'Lisicafé'], 'with-them': ['With them', 'Avec eux', 'معهم'], 'press-review': ['Press review', 'Revue de presse', 'جولة الصحافة'], teaching: ['Teaching', 'Cours', 'دروس'],
    'talk-now': ['Talk now', 'Discuter', 'تحدث الآن'], shopping: ['Shopping', 'Shopping', 'تسوق'], 'web-design': ['Websites', 'Sites web', 'مواقع'],
    'back-then': ['Back then', 'Back then', 'Back then'], decades: ['Decades', 'Décennies', 'عقود'],
    stats: ['Stats', 'Statistiques', 'إحصائيات'], 'page:links': ['Links', 'Liens', 'روابط']
  };
  var LANGS = ['en', 'fr', 'ar'], YEAR = new Date().getFullYear();
  T.today = ['Back to ' + YEAR, 'Retour en ' + YEAR, 'العودة إلى ' + YEAR];
  function lang() { try { var v = localStorage.getItem('kbk-lang'); if (LANGS.indexOf(v) > -1) return v; } catch (e) {} return 'en'; }
  function t(k) { return T[k] ? T[k][LANGS.indexOf(lang())] : k; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  // ---------- Icons: 32 × 32, A main colour, B second, W light, K dark ----------
  var R = function (x, y, w, h, f, r) { return '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" fill="' + f + '"' + (r ? ' rx="' + r + '"' : '') + '/>'; };
  var P = function (d, f, s) { return '<path d="' + d + '" fill="' + (f || 'none') + '"' + (s ? ' stroke="' + s + '" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"' : '') + '/>'; };
  var C = function (x, y, r, f) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + f + '"/>'; };
  var IC = {
    computer: ['#1d7fb8', '#b9b5a8', R(3, 4, 26, 19, 'B', 1) + R(6, 7, 20, 13, 'A') + R(12, 23, 8, 3, 'K') + R(7, 26, 18, 3, 'B')],
    site: ['#2a6fd0', '#5fc46a', C(16, 16, 13, 'A') + P('M7 8q6-4 9 0t-3 7-7 2zM18 17q8-2 9 2t-7 8z', 'B') + P('M3 16h26M16 3q-9 13 0 26M16 3q9 13 0 26', '', 'W')],
    home: ['#c8432b', '#f3dfa8', R(7, 14, 18, 14, 'B') + P('M2 16 16 4l14 12z', 'A') + R(13, 19, 6, 9, 'K')],
    folder: ['#f2c84b', '#d39f22', P('M3 7h10l3 3h13v17H3z', 'B') + R(3, 12, 26, 15, 'A')],
    bin: ['#8fa8b5', '#5f7885', P('M7 10h18l-2 19H9z', 'A') + R(5, 6, 22, 4, 'B') + R(13, 3, 6, 3, 'B') + P('M12 14l1 11M20 14l-1 11M16 14v11', '', 'W')],
    museum: ['#bfc0ba', '#1d3b2e', R(3, 26, 26, 3, 'W') + R(5, 12, 4, 13, 'W') + R(14, 12, 4, 13, 'W') + R(23, 12, 4, 13, 'W') + P('M16 2L29 10H3z', 'A')],
    artworks: ['#d7a56a', '#d23b3b', P('M16 4C6 4 2 12 4 19s9 10 13 8c3-2-1-5 2-7s10 2 10-5S24 4 16 4z', 'A') + C(10, 13, 2.6, 'B') + C(17, 9, 2.6, 'W') + C(23, 13, 2.6, 'K') + C(10, 20, 2.6, 'K')],
    caricatures: ['#f0b323', '#e58a7a', P('M22 3l7 7L12 27l-9 2 2-9z', 'A') + P('M22 3l7 7-3 3-7-7z', 'B') + P('M5 20l7 7-9 2z', 'W') + P('M3 29l1-4 3 3z', 'K')],
    videos: ['#c4302b', '#3a3a3a', R(3, 6, 26, 20, 'B', 2) + R(6, 9, 20, 14, 'A') + P('M13 11l8 5-8 5z', 'W')],
    inspirations: ['#ffd84a', '#8b8b8b', P('M16 3a9 9 0 0 0-5 16l1 4h8l1-4a9 9 0 0 0-5-16z', 'A') + R(12, 24, 8, 5, 'B') + P('M13 13l3 4 3-4', '', 'W')],
    articles: ['#ffffff', '#4a7fc0', P('M6 3h14l6 6v20H6z', 'A') + P('M20 3l6 6h-6z', 'B') + P('M10 14h12M10 19h12M10 24h8', '', 'B')],
    literature: ['#8a2d3b', '#e8d9b0', P('M5 4h20l3 2v23H7l-2-2z', 'A') + P('M7 25h21v3H7z', 'B') + R(10, 9, 12, 2.5, 'B') + R(10, 14, 8, 2.5, 'B')],
    news: ['#e9e7df', '#333333', R(3, 5, 26, 22, 'A') + R(6, 8, 20, 4, 'B') + R(6, 15, 9, 9, 'B') + P('M18 16h8M18 20h8M18 24h8', '', 'B')],
    random: ['#c93636', '#f3f3f3', R(5, 5, 22, 22, 'A', 4) + C(11, 11, 2.6, 'W') + C(21, 21, 2.6, 'W') + C(16, 16, 2.6, 'W') + C(21, 11, 2.6, 'W') + C(11, 21, 2.6, 'W')],
    play: ['#3a9b4b', '#c93636', R(4, 21, 24, 8, 'A', 2) + R(14, 9, 4, 13, 'K') + C(16, 8, 5, 'B') + C(23, 25, 2, 'W')],
    lisicafe: ['#7a4a2b', '#ddc7a6', P('M5 12h18v9q0 6-6 6h-6q-6 0-6-6z', 'A') + P('M23 14q6 0 6 4t-7 4', '', 'A') + P('M10 9q-2-2 0-5M17 9q-2-2 0-5', '', 'B')],
    'with-them': ['#4a79c9', '#f0b323', P('M3 5h17v11H11l-4 4v-4H3z', 'A') + P('M12 14h17v10h-3v4l-4-4H12z', 'B')],
    'press-review': ['#e3b23c', '#1d1d1b', R(3, 4, 26, 24, 'W') + R(5, 6, 22, 9, 'A') + R(5, 17, 10, 9, 'B') + R(17, 17, 10, 9, 'A')],
    'back-then': ['#0a7d72', '#d8d2c0', R(4, 3, 24, 19, 'B', 1) + R(7, 6, 18, 12, 'A') + R(9, 8, 8, 6, 'W') + R(9, 8, 8, 2, 'K') + R(2, 24, 28, 5, 'B') + R(20, 26, 7, 1.5, 'K')],
    decades: ['#b8431f', '#e3b23c', C(16, 16, 13, 'K') + C(16, 16, 9, 'B') + C(16, 16, 5, 'A') + C(16, 16, 1.6, 'W')],
    teaching: ['#2c5a46', '#b98a4f', R(3, 5, 26, 18, 'B') + R(5, 7, 22, 14, 'A') + P('M9 17l5-6 3 4 5-4', '', 'W') + P('M10 24l-3 5M22 24l3 5', '', 'B')],
    'talk-now': ['#8d5cc4', '#777777', R(11, 3, 10, 16, 'A', 5) + P('M7 14q0 9 9 9t9-9M16 23v5M11 29h10', '', 'B')],
    shopping: ['#d6602b', '#8f3b15', P('M5 10h22l2 19H3z', 'A') + P('M11 14V8q0-5 5-5t5 5v6', '', 'B')],
    'web-design': ['#2a8fa8', '#e8eef0', R(3, 5, 26, 22, 'B') + R(3, 5, 26, 5, 'A') + P('M12 14l-4 4 4 4M20 14l4 4-4 4', '', 'A')],
    stats: ['#2f8f55', '#e0a52c', R(4, 17, 6, 11, 'A') + R(13, 10, 6, 18, 'B') + R(22, 4, 6, 24, 'A')],
    'page:links': ['#5a7f9e', '#8fb0c8', P('M14 19l5-6M12 14l-5 5a4.5 4.5 0 0 0 6 6l4-4M20 18l5-5a4.5 4.5 0 0 0-6-6l-4 4', '', 'A')],
    deen: ['#1f7a5a', '#e0bd5a', P('M5 28V18q0-9 11-13 11 4 11 13v10z', 'A') + P('M12 28v-6q0-3 4-5 4 2 4 5v6z', 'W') + R(15, 1, 2, 5, 'B')],
    paper: ['#5aa6df', '#4f9a55', R(3, 4, 26, 24, 'K') + R(5, 6, 22, 20, 'A') + P('M5 26l8-10 5 6 3-3 6 7z', 'B') + C(21, 11, 2.6, 'W')],
    other: ['#4a79c9', '#58a75c', P('M6 13a11 11 0 0 1 20-2M26 5v7h-7', '', 'A') + P('M26 19a11 11 0 0 1-20 2M6 27v-7h7', '', 'B')],
    off: ['#c93636', '#ffffff', C(16, 16, 13, 'A') + P('M11 10a8 8 0 1 0 10 0M16 7v8', '', 'W')],
    term: ['#1b1b1b', '#9a9a9a', R(3, 5, 26, 22, 'B', 2) + R(5, 8, 22, 17, 'A') + P('M9 13l4 3-4 4M16 20h6', '', 'W')],
    today: ['#2e7d4f', '#ffffff', R(4, 6, 24, 22, 'A', 2) + R(4, 12, 24, 16, 'W') + P('M21 20H11M15 16l-4 4 4 4', '', 'A')]
  };
  var TILE = ['#0a7d72', '#b8431f', '#2b6cc4', '#7c3aa8', '#2f8a3c', '#a61f53', '#c27a10', '#37618a'];
  function hue(k) { for (var i = 0, n = 0; i < k.length; i++) n = (n * 31 + k.charCodeAt(i)) % 997; return TILE[n % TILE.length]; }
  function svg(k, flat) {
    var d = IC[k] || IC.articles, c = flat ? { A: '#fff', B: 'rgba(255,255,255,.6)', W: hue(k), K: 'rgba(255,255,255,.8)' } : { A: d[0], B: d[1], W: '#fff', K: '#2b2b2b' };
    return '<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" aria-hidden="true">' + (flat ? '' : '<g stroke="rgba(0,0,0,.35)" stroke-width=".6">') +
      d[2].replace(/"([ABWK])"/g, function (_, x) { return '"' + c[x] + '"'; }) + (flat ? '' : '</g>') + '</svg>';
  }
  // Windows 95 and 98: the same drawings, redrawn on 32 × 32 real pixels in the few colours of the time
  function pixel(k) {
    var cv = document.createElement('canvas'), im = new Image(), old = os === '95';
    cv.width = cv.height = 32;
    im.onload = function () {
      var x = cv.getContext('2d'); x.drawImage(im, 0, 0, 32, 32);
      var d = x.getImageData(0, 0, 32, 32), p = d.data, st = old ? 128 : 51, i, e = [];
      for (i = 0; i < p.length; i += 4) {
        p[i + 3] = p[i + 3] > 120 ? 255 : 0;
        for (var j = 0; j < 3; j++) p[i + j] = Math.min(255, Math.round(p[i + j] / st) * st);
      }
      // One-pixel dark outline
      for (i = 0; i < 1024; i++) if (!p[i * 4 + 3]) {
        var c = i % 32, on = function (n) { return n >= 0 && n < 1024 && p[n * 4 + 3]; };
        if ((c && on(i - 1)) || (c < 31 && on(i + 1)) || on(i - 32) || on(i + 32)) e.push(i);
      }
      e.forEach(function (n) { p[n * 4] = p[n * 4 + 1] = p[n * 4 + 2] = 0; p[n * 4 + 3] = 255; });
      x.putImageData(d, 0, 0);
    };
    im.src = 'data:image/svg+xml,' + encodeURIComponent(svg(k));
    return cv;
  }
  function icon(k) {
    if (os === '95' || os === '98') return pixel(k);
    var s = document.createElement('span'); s.innerHTML = svg(k); return s.firstChild;
  }

  // ---------- The site's sections ----------
  var HUBS = [], TITLES = {}, HREF = {}, IMAGES = [];
  function json(u) { return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function sections(st, cats) {
    TITLES = st.titles; HREF = st.hrefs;
    HREF.home = '/'; HREF.site = '/'; HREF.deen = '/alhamdulillah/';
    var pages = cats ? cats.pages || [] : null;
    HUBS = st.hubs.map(function (h) {
      T['hub:' + h.slug] = h.name;
      var s = h.secs.filter(function (k) { return !pages || k.indexOf('page:') || pages.some(function (p) { return 'page:' + p.slug === k; }); });
      (pages || []).forEach(function (p) {
        var k = 'page:' + p.slug;
        if (p.hub === h.slug && s.indexOf(k) < 0) { s.push(k); HREF[k] = '/' + p.hub + '/' + p.slug + '/'; TITLES[k] = p.title; }
      });
      return { slug: h.slug, secs: s };
    }).filter(function (h) { return h.secs.length; });
    HUBS.forEach(function (h) { h.secs.forEach(function (k) { if (!T[k]) T[k] = [TITLES[k], TITLES[k], TITLES[k]]; }); });
  }
  function load() {
    return Promise.all([json('/build/data/structure.json'), json('/build/data/categories.json').catch(function () { return null; })])
      .then(function (r) { sections(r[0], r[1]); CATS = r[1]; });
  }
  // Wallpapers and picture tiles: latest images, same choice as the home page strip (no Junk, no private theme, no Inspirations)
  var CATS = null, imgAsk = null;
  function images() {
    if (imgAsk) return imgAsk;
    return (imgAsk = json('/build/data/galleries.json').then(function (g) {
      var all = [];
      ((CATS && CATS.caricatures) || []).concat((CATS && CATS.arts) || []).forEach(function (c) {
        if (c.slug === 'junk' || c.lock || !g[c.slug]) return;
        g[c.slug].items.forEach(function (i) {
          var m = /-(\d{8})-(\d{6})/.exec(i.src);
          if (m && /^\/uploads\//.test(i.src)) all.push([m[1] + m[2], i.src]);
        });
      });
      IMAGES = all.sort().reverse().slice(0, 11).map(function (x) { return x[1]; });
      return IMAGES;
    }).catch(function () { imgAsk = null; return []; }));
  }

  // ---------- The style of the time, added to the pages inside the windows ----------
  var FLAT = '*:not(#arena *):not(#play-stage *):not(svg *){border-radius:0!important;box-shadow:none!important;text-shadow:none!important}.site-header{backdrop-filter:none!important}';
  function gen(f) { return f + (/Times/.test(f) ? ',serif' : ',sans-serif'); }
  function vars(g, gd, ink, mut, line, bg, card, font, head) {
    return ':root{--green:' + g + ';--green-dark:' + gd + ';--ink:' + ink + ';--muted:' + mut + ';--line:' + line + ';--bg:' + bg + ';--card:' + card + ';--sans:' + gen(font) + ';--serif:' + gen(head || font) + '}';
  }
  function header(bg, c, extra) {
    return '.site-header,.nav{background:' + bg + '!important}.brand,.nav a{color:' + c + '!important}.menu-toggle span,.menu-toggle span::before,.menu-toggle span::after{background:' + c + '!important}.menu-toggle{border-color:' + c + '!important}.nav a:hover,.nav a[aria-current=page]{background:rgba(255,255,255,.25)!important}' + (extra || '');
  }
  var BEV = 'border:2px solid;border-color:#fff #404040 #404040 #fff!important;background:#c0c0c0!important;color:#000!important;';
  var OLD = FLAT + 'h1,h2,h3{border:0!important;padding:0!important;font-weight:700}h1{border-bottom:3px double #000!important}' +
    'main p a,main li a,.card-title,h3 a{text-decoration:underline!important;color:#0000ee!important}main p a:visited,main li a:visited{color:#551a8b!important}' +
    '.btn,button.main,.lang-switch a,.menu-toggle,.nav a,.text-size button,.pl-pick{' + BEV + 'text-decoration:none!important}.btn:active{border-color:#404040 #fff #fff #404040!important}' +
    '.card,.rnd-card,.post-item,.talk-box,.you,.rnd-then{border:2px solid!important;border-color:#fff #808080 #808080 #fff!important}.site-header{border-bottom:2px groove #fff!important}' +
    '.ticker{background:#000080!important;border-bottom:0!important}.ticker-btn{background:#000080!important}.ticker-tag{background:#c00000!important}.ticker-tag::before{background:#ffff00}.eyebrow{letter-spacing:0;color:#800000}.menu-toggle span,.menu-toggle span::before,.menu-toggle span::after{background:#000}' +
    '.theme img{border:2px solid #0000ee}.site-footer{border-top:2px groove #fff;text-align:center}';
  var GLASS = vars('#0a6fe0', '#0850a8', '#111114', '#55555c', '#dcdce2', '#f2f2f7', '#fff', '-apple-system,BlinkMacSystemFont,"SF Pro Text",Inter,"Helvetica Neue",Arial') +
    header('rgba(255,255,255,.86)', '#111114', '.site-header{backdrop-filter:blur(20px) saturate(1.6)!important;border-bottom:0!important}.nav a[aria-current=page]{background:#e3e9f3!important;border-radius:99px}') +
    'h1,h2,h3{border:0!important;padding-inline:0!important;font-weight:700;letter-spacing:-.02em}.card,.rnd-card,.post-item,.talk-box,.you,.rnd-then{border-radius:24px!important;border:0!important;box-shadow:0 1px 3px rgba(0,0,0,.07)}' +
    '.btn{border-radius:99px;border:0;background:#0a6fe0;font-weight:600}.btn.outline{background:#e3e9f3;color:#0850a8}.ticker{background:#1c1c1e;border:0}';
  var SKIN = {
    '95': vars('#0000c0', '#000080', '#000', '#222', '#808080', '#c0c0c0', '#c0c0c0', '"Times New Roman",Tinos,Times', '') + OLD + '.site-header{background:#c0c0c0!important}.rnd-banner{background:#008080!important}',
    '98': vars('#0000c0', '#0a246a', '#000', '#333', '#808080', '#fff', '#f4f2ea', 'Verdana,"DejaVu Sans",Geneva', '"Comic Sans MS","Comic Neue",Verdana') + OLD + 'body{font-size:15px}.site-header{background:#d4d0c8!important}h1{color:#0a246a}h2{color:#800000}',
    xp: vars('#1c5fd0', '#0d3f97', '#16264a', '#465674', '#b4c8ee', '#eaf1fd', '#fff', 'Verdana,Tahoma,"DejaVu Sans"', '"Trebuchet MS",Verdana') + 'body{font-size:15px}' +
      header('linear-gradient(#3f8cf3,#1c56cf)', '#fff') + 'h1,h2,h3{border-width:1px;border-radius:6px 6px 0 0;border-color:#9db8ea;background:linear-gradient(#fff,#d6e3fb);color:#0d3f97}.card,.rnd-card{border-radius:8px 8px 0 0;border-color:#8fb0ea}.btn{border-radius:4px;border:1px solid #0d3f97;background:linear-gradient(#7fb0f7,#2c6bdc 50%,#1c5fd0)}.btn.outline{background:linear-gradient(#fff,#dfe8f8);color:#0d3f97}.eyebrow{color:#e0701a}',
    vista: vars('#1a7a8c', '#0f5a6c', '#12242c', '#4b626c', '#bcd3dc', '#eef5f8', '#fff', '"Segoe UI",Selawik,"Open Sans"') +
      header('linear-gradient(#4d6b79,#1a2e38 48%,#081318 50%,#1d3a46)', '#fff') + 'h1,h2,h3{border:0;padding-inline:0;font-weight:400;color:#1c5a7a}.card,.rnd-card{border-radius:6px;background:linear-gradient(#fff,#e8f2f6);box-shadow:0 2px 8px rgba(20,60,80,.2)}.btn{border-radius:5px;border:1px solid #0f4a5a;background:linear-gradient(#8fd0dd,#35919f 50%,#16707f 51%,#3aa0b0)}.btn.outline{background:linear-gradient(#fff,#dcebf0 50%,#c8dee6 51%);color:#0f4a5a}',
    '81': vars('#7a3fc0', '#5a2391', '#111', '#555', '#ddd', '#fff', '#f1ecf8', '"Segoe UI",Selawik,"Open Sans"', '"Segoe UI Light","Segoe UI",Selawik,"Open Sans"') + FLAT +
      header('#4b1d7c', '#fff') + 'h1,h2,h3{border:0!important;padding:0!important;font-weight:300}h1{font-size:clamp(2.4rem,8vw,4rem)}.cards .card{background:#7a3fc0;border:0}.cards .card:nth-child(3n+2){background:#0a7d72}.cards .card:nth-child(3n){background:#b8431f}.cards .card *{color:#fff!important}.cards .card .btn{background:rgba(0,0,0,.25);border-color:transparent}.ticker{border:0}',
    '10': vars('#0067b8', '#004e8c', '#111', '#555', '#e1e1e1', '#fff', '#f6f6f6', '"Segoe UI",Selawik,"Open Sans"') + FLAT +
      header('#fff', '#111', '.nav a[aria-current=page]{box-shadow:inset 0 -3px #0067b8!important}') + 'h1,h2,h3{border:0!important;padding:0!important;font-weight:600}.card,.rnd-card{border-color:#e1e1e1}.card:hover{border-color:#0067b8}.ticker{background:#1f1f1f}',
    lin: vars('#c34113', '#8f2f0d', '#333', '#5c5852', '#d3cdc2', '#f7f5f2', '#fff', 'Ubuntu,Cantarell,"DejaVu Sans"') +
      header('linear-gradient(#5a5750,#3a3833)', '#f1efe8') + 'h1,h2,h3{border:0;padding-inline:0;font-weight:500;color:#5b1e47}.card,.rnd-card{border-radius:5px}.btn{border-radius:5px;border:1px solid #8f2f0d;background:linear-gradient(#f0804f,#c34113)}.btn.outline{background:linear-gradient(#fff,#e9e5de);color:#5b1e47;border-color:#b7afa3}.ticker{background:#300a24}',
    ios: vars('#2f6fd0', '#1d4c96', '#1a1a1a', '#4d5663', '#a9b0ba', '#c9ced6', '#fff', '"Helvetica Neue",Helvetica,Arimo,Arial') + 'body{background:repeating-linear-gradient(90deg,#c5ccd4 0 5px,#cbd2d8 5px 7px)}' +
      header('linear-gradient(#b0bccd,#889bb3 50%,#7a8fa9 51%,#6d84a2)', '#fff') + 'h1,h2,h3{border:0;padding-inline:0;font-weight:700;color:#4c566c;text-shadow:0 1px #fff}.card,.rnd-card,.post-item{border-radius:10px;border:1px solid #a9abae;background:#fff}.btn{border-radius:8px;border:1px solid #1b3f80;background:linear-gradient(#8fb4ee,#3d78d8 50%,#2263cf 51%,#3f82e4);text-shadow:0 -1px rgba(0,0,0,.4)}.btn.outline{background:linear-gradient(#fff,#e3e6ea);color:#334;text-shadow:0 1px #fff;border-color:#8d939c}',
    ios27: GLASS + 'body{padding-bottom:96px}.text-size{bottom:88px!important}', ipad: GLASS
  };

  // ---------- The system ----------
  var os = '', root = null, desk, tasks, menu, clockT = null, wins = [], active = null, z = 10, gen = 0;
  function glass() { return os === 'ios27' || os === 'ipad'; }   // iOS and iPadOS 27
  function small() { return innerWidth < 720; }
  function el(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function lab(tag, k) { var n = el(tag, '', t(k)); n.setAttribute('data-k', k); return n; }
  function relabel() {
    if (!root) return;
    root.dir = lang() === 'ar' ? 'rtl' : 'ltr'; root.lang = lang();
    root.querySelectorAll('[data-k]').forEach(function (n) { n.textContent = t(n.getAttribute('data-k')); });
    root.querySelectorAll('[data-l]').forEach(function (n) { n.title = t(n.getAttribute('data-l')); n.setAttribute('aria-label', n.title); });
    tick();
  }
  function btn(cls, k, glyph, fn) {
    var b = el('button', cls, glyph); b.type = 'button'; b.setAttribute('data-l', k); b.title = t(k); b.setAttribute('aria-label', t(k)); b.onclick = fn; return b;
  }
  function run(k) {
    closeMenu();
    if (k === 'computer') return folder(k);
    if (!k.indexOf('hub:')) return folder(k);
    if (k === 'bin') return win(k, function (w) { var p = lab('p', 'empty'); p.style.cssText = 'padding:18px;margin:0;color:#444'; w.body.appendChild(p); });
    if (k === 'paper') return papers();
    if (k === 'term') return terminal();
    if (k === 'other') return leave();
    if (k === 'off' || k === 'today') return k === 'off' ? ask() : location.assign('/');
    if (k === 'desk') return wins.forEach(function (w) { w.el.hidden = true; }), focus(null);
    page(k);
  }
  function ico(k) {   // desktop, folder and iOS icon
    var b = el('button', 'ic'); b.type = 'button';
    if (os === 'ios' || glass()) { var a = el('i', 'app'); a.style.setProperty('--c', hue(k)); a.innerHTML = svg(k, true); b.appendChild(a); }
    else b.appendChild(icon(k.indexOf('hub:') ? k : 'folder'));
    b.appendChild(lab('span', k)); b.onclick = function () { run(k); }; return b;
  }
  function item(k) {
    var b = el('button', 'mi'); b.type = 'button'; b.appendChild(icon(k.indexOf('hub:') ? k : 'folder')); b.appendChild(lab('span', k)); b.onclick = function () { run(k); }; return b;
  }

  // Windows
  function focus(w) {
    active = w;
    if (w) { w.el.hidden = false; w.el.style.zIndex = ++z; }
    wins.forEach(function (x) { x.el.classList.toggle('on', x === w); if (x.task) x.task.classList.toggle('on', x === w); });
    if (glass()) root.classList.toggle('inapp', wins.some(function (x) { return !x.el.hidden && (os === 'ios27' || x.el.classList.contains('max')); }));
  }
  function top() { return wins.filter(function (w) { return !w.el.hidden; }).sort(function (a, b) { return b.el.style.zIndex - a.el.style.zIndex; })[0] || null; }
  function shut(w) { clearInterval(w.poll); w.el.remove(); if (w.task) w.task.remove(); wins.splice(wins.indexOf(w), 1); focus(top()); }
  function win(k, fill) {
    var had = wins.filter(function (w) { return w.key === k; })[0];
    if (had) { focus(had); return had; }
    var w = { key: k, el: el('section', 'win') }, bar = el('div', 'tt'), n = wins.length;
    w.el.setAttribute('role', 'dialog'); w.name = lab('b', k); w.body = el('div', 'body');
    bar.appendChild(icon(k.indexOf('hub:') ? k : 'folder')); bar.appendChild(w.name);
    function max() { w.el.classList.toggle('max'); focus(w); }
    if (os === 'ios') { var h = btn('', 'close', t('close'), function () { shut(w); }); h.setAttribute('data-k', 'close'); bar.appendChild(h); bar.appendChild(el('i')); }
    else if (os === 'ios27') {
      bar.appendChild(btn('x', 'close', '✕', function () { shut(w); })); bar.appendChild(el('i'));
      w.el.appendChild(btn('homebar', 'close', '', function () { shut(w); }));
    } else {
      bar.appendChild(btn('', 'min', '–', function () { w.el.hidden = true; focus(top()); }));
      bar.appendChild(btn('m2', 'max', '□', max));
      bar.appendChild(btn('x', 'close', '✕', function () { shut(w); }));
      bar.ondblclick = function (e) { if (!e.target.closest('button') && !small()) max(); };
      move(w, bar, false);
      var g = el('div', 'grip'); w.el.appendChild(g); move(w, g, true);
      w.task = el('button', 'task'); w.task.type = 'button'; w.task.appendChild(os === 'ipad' ? ico(k).firstChild : icon(k.indexOf('hub:') ? k : 'folder')); w.tname = lab('span', k); w.task.appendChild(w.tname);
      w.task.onclick = function () { closeMenu(); if (active === w && !w.el.hidden) { w.el.hidden = true; focus(top()); } else focus(w); };
      tasks.appendChild(w.task);
    }
    w.el.insertBefore(bar, w.el.firstChild); w.el.appendChild(w.body);
    var W = innerWidth, H = innerHeight - 42, ww = Math.min(1040, W * .74), hh = Math.min(740, H * .84);
    if (!w.big && !(w.big = k in HREF)) { ww = Math.min(560, W * .6); hh = Math.min(400, H * .7); }
    w.el.style.cssText = 'left:' + Math.round(Math.min(110 + n * 28, W - ww - 8)) + 'px;top:' + Math.round((os === 'lin' || os === 'ipad' ? 46 : 14) + (n % 6) * 26) + 'px;width:' + Math.round(ww) + 'px;height:' + Math.round(hh) + 'px';
    if (small()) w.el.classList.add('max');
    w.el.addEventListener('pointerdown', function () { closeMenu(); if (active !== w) focus(w); });
    wins.push(w); root.insertBefore(w.el, menu || null); fill(w); focus(w);
    return w;
  }
  function move(w, h, size) {
    h.addEventListener('pointerdown', function (e) {
      if (e.button || e.target.closest('button') || w.el.classList.contains('max')) return;
      var x = e.clientX, y = e.clientY, r = w.el.getBoundingClientRect();
      h.setPointerCapture(e.pointerId); root.classList.add('drag');
      function go(v) {
        if (size) { w.el.style.width = Math.max(280, r.width + v.clientX - x) + 'px'; w.el.style.height = Math.max(180, r.height + v.clientY - y) + 'px'; }
        else { w.el.style.left = Math.max(80 - r.width, Math.min(innerWidth - 80, r.left + v.clientX - x)) + 'px'; w.el.style.top = Math.max(0, Math.min(innerHeight - 90, r.top + v.clientY - y)) + 'px'; }
      }
      function end() { root.classList.remove('drag'); h.removeEventListener('pointermove', go); h.removeEventListener('pointerup', end); h.removeEventListener('pointercancel', end); }
      h.addEventListener('pointermove', go); h.addEventListener('pointerup', end); h.addEventListener('pointercancel', end);
    });
  }
  function folder(k) {
    win(k, function (w) {
      var keys = k === 'computer' ? HUBS.map(function (h) { return 'hub:' + h.slug; }).concat(['deen', 'paper', 'term']) : HUBS.filter(function (h) { return 'hub:' + h.slug === k; })[0].secs;
      var f = el('div', 'fold'); keys.forEach(function (x) { f.appendChild(ico(x)); }); w.body.appendChild(f);
    });
  }

  // The browser: one real page of the site
  function page(k) {
    var url = HREF[k]; if (!url) return;
    // Phones keep one page open at a time, computers up to five
    var open = wins.filter(function (w) { return w.frame && w.key !== k; });
    if (open.length >= (small() ? 1 : 5)) shut(open[0]);
    win(k, function (w) {
      w.hist = []; w.at = -1;
      var bar = el('div', 'tools'), f = w.frame = el('iframe');
      function go(i) { w.at = i; w.want = w.hist[i]; busy(w, true); f.contentWindow.location.replace(w.hist[i]); }
      w.bk = btn('', 'back', '◀\uFE0E', function () { if (w.at > 0) go(w.at - 1); });
      w.fw = btn('', 'fwd', '▶\uFE0E', function () { if (w.at < w.hist.length - 1) go(w.at + 1); });
      w.bk.disabled = w.fw.disabled = true;
      w.addr = el('div', 'addr');
      [w.bk, w.fw, btn('', 'again', '↻', function () { busy(w, true); f.contentWindow.location.reload(); }), btn('', 'home', '⌂', function () { busy(w, true); f.contentWindow.location.assign('/'); }), w.addr].forEach(function (x) { bar.appendChild(x); });
      w.el.insertBefore(bar, w.body);
      f.title = t(k); f.allow = 'autoplay; fullscreen; microphone; geolocation; clipboard-write; encrypted-media; picture-in-picture'; f.setAttribute('allowfullscreen', '');
      f.addEventListener('load', function () { dress(w); busy(w, false); });
      var st = el('div', 'stat'); w.st = lab('span', 'loading'); st.appendChild(w.st); st.appendChild(el('i')); w.el.appendChild(st);
      busy(w, true); f.src = url; w.body.appendChild(f);
    });
  }
  function busy(w, on) {
    w.el.classList.toggle('busy', on); w.st.setAttribute('data-k', on ? 'loading' : 'done'); w.st.textContent = t(on ? 'loading' : 'done');
    clearInterval(w.poll);
    if (w.wait) { w.wait.learn(); w.wait.stop(); w.wait = null; }
    if (on) { w.wait = KBKProgress({ id: 'backthen', est: 1500, small: true, delay: 250, title: t('loading') }); w.body.appendChild(w.wait.node); }
    // Dress the new page as soon as it starts to show, so its usual look never flashes
    if (on) { var n = 0; w.poll = setInterval(function () { if (dress(w) || ++n > 400) busy(w, false); }, 30); }
  }
  function dress(w) {
    var d, l;
    try { d = w.frame.contentDocument; l = w.frame.contentWindow.location; } catch (e) { return true; }
    if (!d || d === w.doc || l.href === 'about:blank' || !d.head || !d.body) return false;
    w.doc = d;
    var s = d.createElement('style'); s.textContent = SKIN[os]; (d.body || d.head).appendChild(s);
    var here = l.pathname + l.search + l.hash;
    if (w.want === here || w.hist[w.at] === here) w.hist[w.at] = here; else { w.hist = w.hist.slice(0, w.at + 1); w.hist.push(here); w.at++; }
    w.want = null; w.bk.disabled = w.at < 1; w.fw.disabled = w.at >= w.hist.length - 1;
    w.addr.textContent = (glass() ? '' : os === 'lin' || os === '10' ? 'https://' : 'http://www.') + 'benkhalifa.tn' + l.pathname;
    function name() {
      var h = d.querySelector('main h1'), x = l.pathname === '/' ? t('home') : (h ? h.textContent : d.title.split(' – ')[0]).trim();
      if (!x) return;
      [w.name, w.tname].forEach(function (n) { if (n) { n.removeAttribute('data-k'); n.textContent = x; } });
      if (HREF[w.key] !== l.pathname) w.key = 'at:' + l.pathname;
    }
    d.addEventListener('DOMContentLoaded', name); if (d.readyState !== 'loading') name();
    // Links to other sites open in a new tab: most refuse to show inside a window
    d.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href]');
      if (a && /^https?:$/.test(a.protocol) && a.origin !== location.origin) { a.target = '_blank'; a.rel = 'noopener'; }
    }, true);
    d.addEventListener('pointerdown', function () { closeMenu(); if (active !== w) focus(w); }, true);
    w.frame.contentWindow.addEventListener('pagehide', function () { if (root && wins.indexOf(w) > -1) busy(w, true); });
    return true;
  }

  // Wallpaper: the system's own, or one of the latest images of the site
  function setPaper(src) {
    root.classList.toggle('pic', !!src);
    root.style.backgroundImage = src ? 'url("' + encodeURI(src).replace(/"/g, '%22') + '")' : '';
    try { if (src) localStorage.setItem('kbk-bt-paper', src); else localStorage.removeItem('kbk-bt-paper'); } catch (e) {}
  }
  function papers() {
    win('paper', function (w) {
      var g = el('div', 'papers'); w.body.appendChild(g);
      function add(src) {
        var b = el('button'); b.type = 'button'; b.setAttribute('aria-label', t('paper') + ' ' + (g.children.length + 1));
        if (src) { var i = el('img'); i.loading = 'lazy'; i.alt = ''; i.src = src; b.appendChild(i); }
        if (src === now || (!src && !now)) b.className = 'on';
        b.onclick = function () { setPaper(src); g.querySelectorAll('.on').forEach(function (x) { x.className = ''; }); b.className = 'on'; };
        g.appendChild(b);
      }
      var now = saved(); add(''); images().then(function (l) { l.forEach(add); });
    });
  }
  function saved() { try { var s = localStorage.getItem('kbk-bt-paper') || ''; return /^\/uploads\//.test(s) ? s : ''; } catch (e) { return ''; } }

  // Terminal: ls, cd, open, date, ver, clear, exit
  function terminal() {
    win('term', function (w) {
      var box = el('div', 'term'), out = el('pre'), f = el('form'), ps = el('span'), inp = el('input'), dir = '', lin = os === 'lin';
      function prompt() { ps.textContent = lin ? 'karim@ab:~' + (dir ? '/' + dir : '') + '$' : 'C:\\AB' + (dir ? '\\' + dir.toUpperCase() : '') + '>'; }
      function say(s) { out.textContent += s + '\n'; box.scrollTop = box.scrollHeight; }
      function list() { var h = HUBS.filter(function (x) { return x.slug === dir; })[0]; return h ? h.secs.map(function (k) { return k.replace('page:', ''); }) : HUBS.map(function (x) { return x.slug; }).concat('alhamdulillah'); }
      var HELP = (lin ? 'ls' : 'dir') + '         list\ncd arts    go into a folder (cd .. to go back)\nopen news  open a page\ndate       date and time in Tunis\nver        version\n' + (lin ? 'clear' : 'cls') + '        clear the screen\nexit       close';
      inp.autocapitalize = 'off'; inp.autocomplete = 'off'; inp.spellcheck = false; inp.setAttribute('aria-label', 'Command');
      f.onsubmit = function (e) {
        e.preventDefault();
        var line = inp.value.trim(), a = line.toLowerCase().split(/\s+/), c = a[0], x = (a[1] || '').replace(/[\/\\]+$/, '');
        inp.value = ''; say(ps.textContent + ' ' + line);
        if (c === 'help' || c === '?') say(HELP);
        else if (c === 'ls' || c === 'dir') say(list().join(lin ? '  ' : '\n'));
        else if (c === 'cd') { if (!x || x === '..' || x === '~') dir = ''; else if (HUBS.some(function (h) { return h.slug === x; })) dir = x; else say(x + ': no such folder'); prompt(); }
        else if (c === 'open' || c === 'start') { var k = x === 'alhamdulillah' ? 'deen' : HREF['page:' + x] ? 'page:' + x : x; if (Object.prototype.hasOwnProperty.call(HREF, k)) page(k); else if (HUBS.some(function (h) { return h.slug === x; })) folder('hub:' + x); else say((x || '?') + ': page not found'); }
        else if (c === 'date' || c === 'time') say(new Date().toLocaleString('en-GB', { timeZone: 'Africa/Tunis', dateStyle: 'full', timeStyle: 'medium' }));
        else if (c === 'ver' || c === 'uname') say(OS[os][0] + ' (Back then, benkhalifa.tn)');
        else if (c === 'clear' || c === 'cls') out.textContent = '';
        else if (c === 'exit') return shut(w);
        else if (c) say(c + ': unknown command. Type help');
      };
      say(OS[os][0] + ' · Karim’s corner\nType help\n'); prompt();
      f.appendChild(ps); f.appendChild(inp); box.appendChild(out); box.appendChild(f); w.body.appendChild(box);
      box.onclick = function () { if (!String(getSelection())) inp.focus(); };
    });
  }

  // Leaving
  function ask() {
    var v = el('div', 'veil'), d = el('div', 'win dlg on'), tt = el('div', 'tt'), i = el('div', 'in');
    tt.appendChild(lab('b', 'off')); d.appendChild(tt); i.appendChild(lab('p', 'ask'));
    [['off', end], ['other', leave], ['cancel', function () { v.remove(); }]].forEach(function (x) {
      var b = lab('button', x[0]); b.type = 'button'; b.className = os === '95' || os === '98' ? 'bev' : ''; b.onclick = x[1]; i.appendChild(b);
    });
    d.appendChild(i); v.appendChild(d); v.onclick = function (e) { if (e.target === v) v.remove(); };
    d.setAttribute('role', 'dialog'); d.setAttribute('aria-modal', 'true'); root.appendChild(v); i.querySelector('button').focus();
  }
  function end() {
    var b = el('div', 'boot end'); b.appendChild(lab('p', 'safe')); b.appendChild(lab('small', 'tap'));
    b.tabIndex = 0; b.onclick = b.onkeydown = function () { location.assign('/'); };
    wins.slice().forEach(shut); root.appendChild(b); b.focus();
  }
  function leave() { if (location.hash) location.hash = ''; else stop(); }
  function stop() {
    gen++; clearInterval(clockT); wins.forEach(function (w) { clearInterval(w.poll); }); wins = []; active = null;
    if (root) root.remove(); root = menu = null; os = ''; document.body.classList.remove('bt-on');
  }

  // Start menu
  function closeMenu() { if (menu && !menu.hidden) { menu.hidden = true; var s = root.querySelector('.start'); if (s) { s.classList.remove('on'); s.setAttribute('aria-expanded', 'false'); } } }
  function tile(k, wide, pic) {
    var b = el('button', 'tile' + (wide ? ' w' : '')); b.type = 'button'; b.style.setProperty('--c', hue(k)); b.innerHTML = svg(k, true); b.appendChild(lab('span', k)); b.onclick = function () { run(k); };
    if (pic) images().then(function (l) { if (l[0]) { var i = el('img'); i.alt = ''; i.src = l[0]; b.insertBefore(i, b.firstChild); } });
    return b;
  }
  function buildMenu() {
    menu = el('nav', 'menu'); menu.hidden = true; menu.setAttribute('aria-label', t('start'));
    var h = el('div', 'mh'); h.appendChild(el('span', 'kay', 'K')); h.appendChild(os === '81' ? lab('span', 'start') : el('span', '', 'Karim\'s corner'));
    var l = el('div', 'ml'), f = el('div', 'mf'), tiles = os === '81' || os === '10';
    if (tiles) {
      var g = el('div', 'tiles'); g.appendChild(tile('site', true)); if (os === '81') g.appendChild(tile('desk')); g.appendChild(tile('deen')); l.appendChild(g);
      HUBS.forEach(function (x) {
        l.appendChild(lab('h2', 'hub:' + x.slug)); g = el('div', 'tiles');
        x.secs.forEach(function (k, i) { g.appendChild(tile(k, k === 'caricatures' || (i === 0 && x.slug !== 'arts'), k === 'caricatures')); }); l.appendChild(g);
      });
    } else {
      l.appendChild(item('site'));
      HUBS.forEach(function (x) {
        var d = el('details'), s = el('summary'); s.appendChild(icon('folder')); s.appendChild(lab('span', 'hub:' + x.slug)); d.appendChild(s);
        x.secs.forEach(function (k) { d.appendChild(item(k)); }); l.appendChild(d);
      });
      l.appendChild(item('deen'));
    }
    ['paper', 'term', 'other', 'off'].forEach(function (k) { f.appendChild(item(k)); });
    [h, l, f].forEach(function (x) { menu.appendChild(x); }); root.appendChild(menu);
  }
  IC.desk = IC.computer;

  function tick() {
    if (!root) return;
    var d = new Date(), o = { timeZone: 'Africa/Tunis', hour: '2-digit', minute: '2-digit', hour12: false }, loc = { en: 'en-GB', fr: 'fr-FR', ar: 'ar-TN' }[lang()];
    var h = d.toLocaleTimeString(loc, o), j = d.toLocaleDateString(loc, { timeZone: 'Africa/Tunis', weekday: 'long', day: 'numeric', month: 'long' });
    root.querySelectorAll('.clk,.ck').forEach(function (c) { c.textContent = h; c.title = j; });
    root.querySelectorAll('.cd').forEach(function (c) { c.textContent = j; });
  }

  // XP: a drawing of the Bay, white houses and blue doors
  function scene() {
    var s = '', x = [[40, 330, 150, 150], [175, 290, 120, 190], [285, 350, 170, 130], [30, 440, 210, 160], [230, 430, 190, 170], [410, 480, 150, 120]];
    x.forEach(function (b, i) {
      s += '<rect x="' + b[0] + '" y="' + b[1] + '" width="' + b[2] + '" height="' + (b[3] + 60) + '" fill="' + (i % 2 ? '#f3f1ea' : '#fff') + '"/><rect x="' + b[0] + '" y="' + b[1] + '" width="14" height="' + (b[3] + 60) + '" fill="#dfe4ea"/>';
      s += '<path d="M' + (b[0] + b[2] / 2 - 14) + ' ' + (b[1] + 88) + 'v-34a14 14 0 0 1 28 0v34z" fill="#1d63a8"/>';
    });
    s = '<path d="M0 470h800v130H0z" fill="#1f6fa3"/><path d="M430 470q110-60 220-22t150 22z" fill="#6f94a8"/>' + s;
    s += '<path d="M190 290a45 45 0 0 1 90 0z" fill="#fff"/><path d="M235 245a45 45 0 0 1 45 45h-22a40 40 0 0 0-23-45z" fill="#dfe4ea"/>';
    s += '<g fill="#fff" opacity=".85"><ellipse cx="560" cy="120" rx="90" ry="17"/><ellipse cx="610" cy="104" rx="55" ry="18"/><ellipse cx="350" cy="70" rx="60" ry="11"/></g><g fill="#c43d82"><circle cx="440" cy="488" r="17"/><circle cx="462" cy="476" r="14"/><circle cx="420" cy="474" r="13"/><circle cx="446" cy="462" r="12"/></g>';
    var d = el('div'); d.innerHTML = '<svg class="scene" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true">' + s + '</svg>'; return d.firstChild;
  }

  function build() {
    if (os === 'xp') root.appendChild(scene());
    desk = el('div', 'desk'); root.appendChild(desk);
    if (glass()) buildGlass();
    else if (os === 'ios') {
      var bar = el('div', 'ibar'); bar.appendChild(el('span', '', 'AB ▂▄▆')); bar.appendChild(el('span', 'ck')); bar.appendChild(el('span')); bar.appendChild(el('span', 'batt')); root.appendChild(bar);
      var dock = ['site', 'caricatures', 'articles', 'play'], keys = [];
      HUBS.forEach(function (h) { keys = keys.concat(h.secs); });
      dock = dock.filter(function (k) { return k === 'site' || keys.indexOf(k) > -1; });
      keys.filter(function (k) { return dock.indexOf(k) < 0; }).concat(['deen', 'paper', 'other', 'off']).forEach(function (k) { desk.appendChild(ico(k)); });
      var dk = el('div', 'dock'); dock.forEach(function (k) { dk.appendChild(ico(k)); }); root.insertBefore(dk, bar);
      menu = null;
    } else {
      ['computer', 'site'].concat(HUBS.map(function (h) { return 'hub:' + h.slug; }), ['deen', 'bin', 'today']).forEach(function (k) { desk.appendChild(ico(k)); });
      buildMenu();
      var b = el('div', 'bar'), s = el('button', 'start'); s.type = 'button'; s.appendChild(el('span', 'kay', 'K'));
      if (['95', '98', 'xp', 'lin'].indexOf(os) > -1) s.appendChild(lab('span', os === 'lin' ? 'apps' : 'start')); else { s.setAttribute('data-l', 'start'); s.setAttribute('aria-label', t('start')); }
      s.setAttribute('aria-expanded', 'false');
      s.onclick = function () { var o = menu.hidden; closeMenu(); if (o) { menu.hidden = false; s.classList.add('on'); s.setAttribute('aria-expanded', 'true'); } };
      tasks = el('div', 'tasks'); b.appendChild(s); b.appendChild(tasks); b.appendChild(el('div', 'clk')); root.appendChild(b);
      desk.addEventListener('pointerdown', closeMenu);
      if (os === '81') { menu.hidden = false; }
    }
    if (saved()) setPaper(saved());
    relabel(); clearInterval(clockT); clockT = setInterval(tick, 5000);
  }

  // iOS and iPadOS 27: glass dock, widgets, search; on iPad, open windows join the dock
  function sectionKeys() { return HUBS.reduce(function (a, h) { return a.concat(h.secs); }, []); }
  function buildGlass() {
    var bar = el('div', 'gbar'), pad = os === 'ipad', all = sectionKeys();
    bar.appendChild(el('span', 'ck')); if (pad) bar.appendChild(el('span', 'cd')); else bar.appendChild(el('i', 'isle'));
    var sig = el('span', 'sig'); bar.appendChild(sig);
    sig.innerHTML = '<svg viewBox="0 0 66 14" width="66" height="14" aria-hidden="true" fill="currentColor"><rect x="0" y="9" width="3" height="5" rx="1"/><rect x="4.5" y="6.5" width="3" height="7.5" rx="1"/><rect x="9" y="3.5" width="3" height="10.5" rx="1"/><rect x="13.5" y="0" width="3" height="14" rx="1"/><path d="M21 5q7-6.5 14 0l-1.7 1.9q-5.3-4.8-10.6 0zM24 8.3q4-3.5 8 0L28 13z"/><rect x="40.5" y="1" width="21" height="12" rx="3.8" fill="none" stroke="currentColor" opacity=".5"/><rect x="42.3" y="2.8" width="15" height="8.4" rx="2.2"/><path d="M63 5v4q1.800-.5 1.800-2T63 5z" opacity=".5"/></svg>';
    var wd = el('div', 'wid'), c = el('div', 'wg wc'), p = el('button', 'wg wp'), pk = all.indexOf('caricatures') > -1 ? 'caricatures' : 'site';
    c.appendChild(el('span', 'cd')); c.appendChild(el('b', 'ck')); c.appendChild(el('small', '', 'Tunis'));
    p.type = 'button'; p.appendChild(lab('span', pk)); p.onclick = function () { run(pk); };
    images().then(function (l) { if (l[0]) { var i = el('img'); i.alt = ''; i.src = l[0]; p.insertBefore(i, p.firstChild); } });
    wd.appendChild(c); wd.appendChild(p); desk.appendChild(wd);
    var dock = (pad ? ['site', 'caricatures', 'articles', 'museum', 'play', 'news'] : ['site', 'caricatures', 'articles', 'play']).filter(function (k) { return k === 'site' || all.indexOf(k) > -1; });
    all.filter(function (k) { return dock.indexOf(k) < 0; }).concat(['deen', 'paper', 'other', 'off']).forEach(function (k) { desk.appendChild(ico(k)); });
    var dk = el('div', 'dock'), f = lab('button', 'search'); f.type = 'button'; f.className = 'find'; f.onclick = finder; root.appendChild(f);
    dock.forEach(function (k) { dk.appendChild(ico(k)); });
    tasks = el('div', 'tasks'); if (pad) dk.appendChild(tasks);
    root.appendChild(dk); root.appendChild(bar); menu = null;
  }
  function finder() {
    var v = el('div', 'veil spot'), b = el('div', 'sp'), q = el('input'), l = el('div', 'sl'), all = ['site'].concat(sectionKeys(), ['deen', 'paper', 'other', 'off']);
    q.type = 'search'; q.placeholder = t('search'); q.setAttribute('aria-label', t('search')); q.autocomplete = 'off';
    function plain(x) { return String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
    function show() {
      var x = plain(q.value.trim()); l.textContent = '';
      all.filter(function (k) { return (T[k] || [k]).some(function (n) { return plain(n).indexOf(x) > -1; }); }).slice(0, x ? 12 : 8).forEach(function (k) {
        var i = ico(k); i.onclick = function () { v.remove(); run(k); }; l.appendChild(i);
      });
      if (!l.firstChild) l.appendChild(lab('p', 'none'));
    }
    q.oninput = show; q.onkeydown = function (e) { if (e.key === 'Enter') { var i = l.querySelector('.ic'); if (i) i.click(); } };
    v.onclick = function (e) { if (e.target === v) v.remove(); };
    b.appendChild(q); b.appendChild(l); v.appendChild(b); root.appendChild(v); show(); q.focus();
  }
  function glassLock() {
    var l = el('div', 'glock'), c = el('div', 'gl'), b = lab('button', 'swipe'), y0 = null, d = 0;
    c.appendChild(el('span', 'cd')); c.appendChild(el('b', 'ck')); b.type = 'button'; l.appendChild(c); l.appendChild(b); root.appendChild(l);
    if (root.style.backgroundImage) l.style.backgroundImage = root.style.backgroundImage;
    function open() { if (l.classList.contains('up')) return; l.style.transform = ''; l.classList.add('up'); setTimeout(function () { l.remove(); }, 420); }
    b.onclick = open;
    l.onpointerdown = function (e) { if (e.target === b) return; y0 = e.clientY; d = 0; l.setPointerCapture(e.pointerId); };
    l.onpointermove = function (e) { if (y0 === null) return; d = Math.min(0, e.clientY - y0); l.style.transform = 'translateY(' + d + 'px)'; };
    l.onpointerup = l.onpointercancel = function () { if (y0 === null) return; y0 = null; if (d < -90) open(); else l.style.transform = ''; };
    relabel(); b.focus({ preventScroll: true });
  }

  function bootScreen(done) {
    var b = el('div', 'boot'), my = gen, over = false;
    function go() { if (over) return; over = true; clearTimeout(tm); b.remove(); if (my === gen) done(); }
    if (os === 'lin') {
      b.className += ' log';
      ['Starting Linux', 'Mounting /arts', 'Mounting /read', 'Mounting /learn', 'Mounting /fun', 'Mounting /services', 'Setting the clock: Africa/Tunis', 'Loading caricatures', 'Loading articles', 'Starting desktop'].forEach(function (s, i) {
        setTimeout(function () { var p = el('div'); p.innerHTML = '[ <em>OK</em> ] ' + s; b.appendChild(p); }, i * 190);
      });
    } else {
      b.appendChild(el('span', 'kay', 'K')); if (os !== 'ios' && !glass()) b.appendChild(el('b', '', OS[os][0]));
      if (os === '81' || os === '10') { var s = el('div', 'spin'); for (var i = 0; i < 5; i++) { var x = el('s'); x.style.animationDelay = i * .12 + 's'; s.appendChild(x); } b.appendChild(s); }
      else if (os !== 'ios' && !glass()) b.appendChild(el('div', 'pb'));
    }
    b.appendChild(lab('small', 'skip')); b.onclick = go; root.appendChild(b);
    var tm = setTimeout(go, matchMedia('(prefers-reduced-motion: reduce)').matches ? 300 : 2100);
  }
  function lockScreen() {
    var l = el('div', 'lock'), a = el('div', 'lt'), c = el('div', 'lb2'), s = el('div', 'slide'), k = btn('', 'unlock', '➔', null), x0 = null, dx = 0;
    a.appendChild(el('b', 'ck')); a.appendChild(el('span', 'cd')); s.appendChild(lab('span', 'unlock')); s.appendChild(k); c.appendChild(s); l.appendChild(a); l.appendChild(c); root.appendChild(l);
    if (root.style.backgroundImage) l.style.backgroundImage = root.style.backgroundImage;
    k.onpointerdown = function (e) { x0 = e.clientX; dx = 0; k.setPointerCapture(e.pointerId); };
    k.onpointermove = function (e) { if (x0 === null) return; var m = s.clientWidth - 76; dx = Math.max(0, Math.min(m, e.clientX - x0)); k.style.transform = 'translateX(' + dx + 'px)'; s.firstChild.style.opacity = 1 - dx / m; if (dx > m * .92) l.remove(); };
    k.onpointerup = k.onpointercancel = function () { x0 = null; k.style.transform = ''; s.firstChild.style.opacity = 1; };
    k.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowRight') { e.preventDefault(); l.remove(); } };
    relabel();
  }

  function boot(id) {
    if (!OS[id]) return stop();
    if (os === id && root) return;
    stop(); os = id;
    try { sessionStorage.setItem('kbk-intro', '1'); } catch (e) {}   // no home opening inside a window
    root = el('div', 'notranslate os-' + id + (glass() ? ' glass' : '')); root.id = 'bt'; root.setAttribute('translate', 'no');
    document.body.appendChild(root); document.body.classList.add('bt-on'); relabel();
    var my = gen, ready = load();
    bootScreen(function () {
      ready.catch(load).then(function () { if (my !== gen) return; build(); if (os === 'ios') lockScreen(); else if (glass()) glassLock(); })
        .catch(function () { if (my === gen) leave(); });
    });
  }
  function route() { var h = location.hash.slice(1); if (OS[h]) boot(h); else stop(); }

  document.querySelectorAll('.bt-pick').forEach(function (b) {
    b.addEventListener('click', function () { var id = b.getAttribute('data-os'); if (up) up(id); else location.hash = id; });
  });
  if (up) return;
  window.__backThen = function (id) { location.hash = id; };
  addEventListener('hashchange', route);
  addEventListener('storage', function (e) { if (e.key === 'kbk-lang') relabel(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape' && root) { var v = root.querySelector('.veil'); if (v) v.remove(); else closeMenu(); } });
  route();
})();
