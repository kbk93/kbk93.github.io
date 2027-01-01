// Stats page (/stats/, in Services). Everything is worked out in the visitor's
// browser, nothing is stored on GitHub and nothing needs Claude:
// - what is published: read from build/data/*.json (the files /manage/ keeps up to
//   date), dates taken from the image file names and the article / video dates;
// - views and visitors: Abacus counters filled by assets/hits.js on every page;
// - innovations: the repo's public history (GitHub API, no key), remembered in the
//   browser so that only new commits are read;
// - online now: the same count as the Random page (assets/online.js).
(function () {
  var app = document.getElementById('st-app');
  if (!app) return;

  // ---------- language (EN / FR / عربي picked in the header) ----------
  var TXT = {
    en: {
      today: 'Today', month: 'This month', year: 'This year', all: 'All time', auto: 'Auto',
      online: 'online now', viewsToday: 'views today', visitorsToday: 'visitors today', updated: 'Updated',
      published: "What's published", publishedSub: 'Each figure rolls from today to this month, this year and all time. Tap a period to hold it.',
      car: 'Caricatures', arts: 'Arts', articles: 'Articles', videos: 'My videos', deen: 'و الحمد لله', insp: 'Inspirations',
      everything: 'Everything', innov: 'Innovations',
      carSub: 'drawn from Karim\'s ideas', artsSub: 'pieces in the collections', articlesSub: 'texts in Articles',
      videosSub: 'YouTube videos', deenSub: 'articles in Arabic', inspSub: 'found online',
      everythingSub: 'images, articles and videos', innovSub: 'site improvements',
      audience: 'Audience', audienceSub: 'Views and visitors, counted on every page since the Stats page opened.',
      views: 'Page views', visitors: 'Visitors', visits: 'Visits', perVisit: 'pages per visit', perVisitor: 'visits per visitor',
      last7: 'Last 7 days', since: 'Counting since',
      mostViewed: 'Most viewed', mostViewedSub: 'All-time views of each page.', counting: 'Counting…', noViews: 'No views counted yet.',
      views_: 'views', view_: 'view',
      pct: 'Percentages', pctSub: 'How the site is made, and who reads it.',
      share: 'Share of creations', byTheme: 'Caricatures by theme', byColl: 'Arts by collection', byCat: 'Articles by category',
      devices: 'Devices', sources: 'How visitors arrive', langs: 'Browser language', regions: 'Where they are',
      growth: 'Growth', vsLast: 'vs last month', carMonth: 'Caricatures this month', viewsMonth: 'Views this month',
      aiMade: 'made with AI', mixTitle: 'What the site\'s updates are', mixPosts: 'new content', mixImpro: 'improvements',
      mobile: 'Phone', tablet: 'Tablet', desktop: 'Computer',
      direct: 'Direct', search: 'Search engines', social: 'Social media', ai: 'AI assistants', site: 'Other sites', other: 'Other',
      ar: 'Arabic', fr: 'French', en: 'English',
      tn: 'Tunisia', frc: 'France', eu: 'Rest of Europe', arab: 'Arab world', am: 'Americas',
      innovTitle: 'Innovations', innovSub2: 'New pages, features and fixes on the site, counted from its public history.',
      newPages: 'new pages & categories', updates: 'changes in all, posts included', daysLive: 'days online', perDay: 'caricatures a day on average',
      lastUpdate: 'last update', ago: 'ago', min: 'min', h: 'h', d: 'd', books: 'books in Literature', pages: 'pages on the site',
      note: 'Views are counted with Abacus, a free public counter: only numbers go up (the page seen, phone or computer, browser language, a region guessed from the time zone, where the visit came from). No name, no IP address, no cookie. Images, articles and videos are counted from the site itself, and innovations from its public history on GitHub. Private pages are left out.',
      loading: 'Loading…', unavailable: 'unavailable for now',
      duo: 'Karim & Claude', duoSub: 'Who does what on the site: Karim publishes and visits, Claude builds and fixes. Karim\'s visits are counted on the browsers where he opened his Manage page.', kPosts: 'Karim · posts', kPostsSub: 'images, articles, videos sent from Manage', kVisits: 'Karim · visits', kVisitsSub: 'pages Karim opened', kEdits: 'Karim · changes', kEditsSub: 'pages, categories, design, files', cWork: 'Claude · changes', cWorkSub: 'features built and fixes', shareWork: 'Share of all changes', shareViews: 'Karim\'s share of all views', favSec: 'Karim\'s favourite part', cTopics: 'What Claude worked on most', cLast: 'Claude\'s last change', kLast: 'Karim\'s last post', cDays: 'days Claude worked on the site', undone: 'changes undone', notOwner: 'This browser isn\'t marked as Karim\'s yet: open Manage once, or this page with #karim at the end of the address.', isOwner: 'This browser is counted as Karim\'s.', secs: { home: 'Home', arts: 'Arts', read: 'Read', learn: 'Learn', fun: 'Fun', services: 'Services', deen: 'و الحمد لله', other: 'Other pages' },
      gh: 'GitHub storage', ghSub: 'Space used by the site on GitHub, against the 1 GB that GitHub Pages allows a site.', ghUsed: 'used', ghOf: 'of', ghLeft: 'left', ghSite: 'Site files today', ghRepo: 'With all its history', ghFiles: 'files', ghImgs: 'images stored on GitHub', ghPerImg: 'per image on average', ghRoom: 'room for about', ghMore: 'more images still fit', ghParts: { img: 'Images', pages: 'Pages', data: 'Data', code: 'Code', other: 'Other' },
      flash: ['caricatures in all', 'views today', 'visitors this month', 'articles', 'online now', 'pieces of art', 'updates this month', 'videos', 'views in all']
    },
    fr: {
      today: "Aujourd'hui", month: 'Ce mois-ci', year: 'Cette année', all: 'Depuis le début', auto: 'Auto',
      online: 'en ligne', viewsToday: "vues aujourd'hui", visitorsToday: "visiteurs aujourd'hui", updated: 'Mis à jour',
      published: 'Ce qui est publié', publishedSub: "Chaque chiffre défile : aujourd'hui, ce mois-ci, cette année, depuis le début. Touchez une période pour la garder.",
      car: 'Caricatures', arts: 'Arts', articles: 'Articles', videos: 'Mes vidéos', deen: 'و الحمد لله', insp: 'Inspirations',
      everything: 'Tout', innov: 'Innovations',
      carSub: 'nées des idées de Karim', artsSub: 'œuvres dans les collections', articlesSub: 'textes dans Articles',
      videosSub: 'vidéos YouTube', deenSub: 'articles en arabe', inspSub: 'trouvées en ligne',
      everythingSub: 'images, articles et vidéos', innovSub: 'améliorations du site',
      audience: 'Audience', audienceSub: "Vues et visiteurs, comptés sur chaque page depuis l'ouverture de la page Stats.",
      views: 'Pages vues', visitors: 'Visiteurs', visits: 'Visites', perVisit: 'pages par visite', perVisitor: 'visites par visiteur',
      last7: '7 derniers jours', since: 'Comptage depuis le',
      mostViewed: 'Les plus vues', mostViewedSub: 'Vues de chaque page depuis le début.', counting: 'Comptage…', noViews: 'Aucune vue comptée pour le moment.',
      views_: 'vues', view_: 'vue',
      pct: 'Pourcentages', pctSub: 'De quoi le site est fait, et qui le lit.',
      share: 'Part des créations', byTheme: 'Caricatures par thème', byColl: 'Arts par collection', byCat: 'Articles par catégorie',
      devices: 'Appareils', sources: 'Comment on arrive', langs: 'Langue du navigateur', regions: 'Où sont les visiteurs',
      growth: 'Évolution', vsLast: 'par rapport au mois dernier', carMonth: 'Caricatures ce mois-ci', viewsMonth: 'Vues ce mois-ci',
      aiMade: 'faites avec une IA', mixTitle: 'Ce que sont les mises à jour', mixPosts: 'nouveau contenu', mixImpro: 'améliorations',
      mobile: 'Téléphone', tablet: 'Tablette', desktop: 'Ordinateur',
      direct: 'Accès direct', search: 'Moteurs de recherche', social: 'Réseaux sociaux', ai: 'Assistants IA', site: 'Autres sites', other: 'Autre',
      ar: 'Arabe', fr: 'Français', en: 'Anglais',
      tn: 'Tunisie', frc: 'France', eu: "Reste de l'Europe", arab: 'Monde arabe', am: 'Amériques',
      innovTitle: 'Innovations', innovSub2: 'Nouvelles pages, fonctions et corrections, comptées dans l\'historique public du site.',
      newPages: 'nouvelles pages et catégories', updates: 'changements en tout, publications comprises', daysLive: 'jours en ligne', perDay: 'caricatures par jour en moyenne',
      lastUpdate: 'dernière mise à jour', ago: 'il y a', min: 'min', h: 'h', d: 'j', books: 'livres dans Literature', pages: 'pages sur le site',
      note: "Les vues sont comptées avec Abacus, un compteur public gratuit : seuls des nombres augmentent (la page vue, téléphone ou ordinateur, langue du navigateur, une région devinée d'après le fuseau horaire, d'où vient la visite). Pas de nom, pas d'adresse IP, pas de cookie. Images, articles et vidéos sont comptés à partir du site lui-même, et les innovations dans son historique public sur GitHub. Les pages privées ne sont pas comptées.",
      loading: 'Chargement…', unavailable: 'indisponible pour le moment',
      duo: 'Karim & Claude', duoSub: 'Qui fait quoi sur le site : Karim publie et visite, Claude construit et répare. Les visites de Karim sont comptées sur les navigateurs où il a ouvert sa page Manage.', kPosts: 'Karim · publications', kPostsSub: 'images, articles, vidéos envoyés depuis Manage', kVisits: 'Karim · visites', kVisitsSub: 'pages ouvertes par Karim', kEdits: 'Karim · changements', kEditsSub: 'pages, catégories, design, fichiers', cWork: 'Claude · changements', cWorkSub: 'fonctions construites et corrections', shareWork: 'Part de tous les changements', shareViews: 'Part de Karim dans toutes les vues', favSec: 'La partie préférée de Karim', cTopics: 'Ce sur quoi Claude a le plus travaillé', cLast: 'Dernier changement de Claude', kLast: 'Dernière publication de Karim', cDays: 'jours où Claude a travaillé sur le site', undone: 'changements annulés', notOwner: 'Ce navigateur n\'est pas encore marqué comme celui de Karim : ouvrez Manage une fois, ou cette page avec #karim à la fin de l\'adresse.', isOwner: 'Ce navigateur est compté comme celui de Karim.', secs: { home: 'Accueil', arts: 'Arts', read: 'Lire', learn: 'Apprendre', fun: 'Détente', services: 'Services', deen: 'و الحمد لله', other: 'Autres pages' },
      gh: 'Stockage GitHub', ghSub: 'Place prise par le site sur GitHub, sur les 1 Go que GitHub Pages accorde à un site.', ghUsed: 'utilisés', ghOf: 'sur', ghLeft: 'libres', ghSite: 'Fichiers du site aujourd\'hui', ghRepo: 'Avec tout son historique', ghFiles: 'fichiers', ghImgs: 'images stockées sur GitHub', ghPerImg: 'par image en moyenne', ghRoom: 'de la place pour environ', ghMore: 'images peuvent encore entrer', ghParts: { img: 'Images', pages: 'Pages', data: 'Données', code: 'Code', other: 'Autres' },
      flash: ['caricatures en tout', "vues aujourd'hui", 'visiteurs ce mois-ci', 'articles', 'en ligne', "œuvres d'art", 'mises à jour ce mois-ci', 'vidéos', 'vues en tout']
    },
    ar: {
      today: 'اليوم', month: 'هذا الشهر', year: 'هذه السنة', all: 'منذ البداية', auto: 'تلقائي',
      online: 'متصل الآن', viewsToday: 'مشاهدة اليوم', visitorsToday: 'زائر اليوم', updated: 'آخر تحديث',
      published: 'ما يُنشر', publishedSub: 'كل رقم يمرّ: اليوم، هذا الشهر، هذه السنة، منذ البداية. المس فترة لتثبيتها.',
      car: 'كاريكاتير', arts: 'فنون', articles: 'مقالات', videos: 'فيديوهاتي', deen: 'و الحمد لله', insp: 'إلهام',
      everything: 'الكل', innov: 'ابتكارات',
      carSub: 'من أفكار كريم', artsSub: 'عمل في المجموعات', articlesSub: 'نص في المقالات',
      videosSub: 'فيديو على يوتيوب', deenSub: 'مقال بالعربية', inspSub: 'من الإنترنت',
      everythingSub: 'صور ومقالات وفيديوهات', innovSub: 'تحسين للموقع',
      audience: 'الجمهور', audienceSub: 'المشاهدات والزوار، تُحسب في كل صفحة منذ افتتاح صفحة الإحصائيات.',
      views: 'مشاهدات الصفحات', visitors: 'الزوار', visits: 'الزيارات', perVisit: 'صفحة لكل زيارة', perVisitor: 'زيارة لكل زائر',
      last7: 'آخر 7 أيام', since: 'العدّ منذ',
      mostViewed: 'الأكثر مشاهدة', mostViewedSub: 'مشاهدات كل صفحة منذ البداية.', counting: 'جارٍ العدّ…', noViews: 'لا مشاهدات بعد.',
      views_: 'مشاهدة', view_: 'مشاهدة',
      pct: 'نسب مئوية', pctSub: 'مما يتكوّن الموقع، ومن يقرؤه.',
      share: 'حصة كل قسم', byTheme: 'الكاريكاتير حسب الموضوع', byColl: 'الفنون حسب المجموعة', byCat: 'المقالات حسب الصنف',
      devices: 'الأجهزة', sources: 'كيف يصل الزوار', langs: 'لغة المتصفح', regions: 'أين هم',
      growth: 'التطور', vsLast: 'مقارنة بالشهر الماضي', carMonth: 'كاريكاتير هذا الشهر', viewsMonth: 'مشاهدات هذا الشهر',
      aiMade: 'مصنوعة بالذكاء الاصطناعي', mixTitle: 'ما هي تحديثات الموقع', mixPosts: 'محتوى جديد', mixImpro: 'تحسينات',
      mobile: 'هاتف', tablet: 'لوحي', desktop: 'حاسوب',
      direct: 'مباشرة', search: 'محركات البحث', social: 'الشبكات الاجتماعية', ai: 'مساعدات الذكاء الاصطناعي', site: 'مواقع أخرى', other: 'أخرى',
      ar: 'العربية', fr: 'الفرنسية', en: 'الإنجليزية',
      tn: 'تونس', frc: 'فرنسا', eu: 'بقية أوروبا', arab: 'العالم العربي', am: 'الأمريكتان',
      innovTitle: 'ابتكارات', innovSub2: 'صفحات ووظائف وإصلاحات جديدة، تُحسب من السجل العام للموقع.',
      newPages: 'صفحة وصنف جديد', updates: 'تغيير في المجموع، مع المنشورات', daysLive: 'يوم على الإنترنت', perDay: 'كاريكاتير في اليوم كمعدل',
      lastUpdate: 'آخر تحديث', ago: 'منذ', min: 'د', h: 'س', d: 'ي', books: 'كتاب في الأدب', pages: 'صفحة في الموقع',
      note: 'تُحسب المشاهدات بعدّاد عام مجاني (Abacus): تزيد أرقام فقط (الصفحة، هاتف أو حاسوب، لغة المتصفح، منطقة تقريبية حسب التوقيت، مصدر الزيارة). لا اسم ولا عنوان IP ولا كوكيز. الصور والمقالات والفيديوهات تُحسب من الموقع نفسه، والابتكارات من سجله العام على GitHub. الصفحات الخاصة غير محسوبة.',
      loading: 'جارٍ التحميل…', unavailable: 'غير متاح حاليًا',
      duo: 'كريم و Claude', duoSub: 'من يفعل ماذا في الموقع: كريم ينشر ويزور، و Claude يبني ويصلح. زيارات كريم تُحسب في المتصفحات التي فتح فيها صفحة Manage.', kPosts: 'كريم · منشورات', kPostsSub: 'صور ومقالات وفيديوهات من Manage', kVisits: 'كريم · زيارات', kVisitsSub: 'صفحات فتحها كريم', kEdits: 'كريم · تغييرات', kEditsSub: 'صفحات وأصناف وتصميم وملفات', cWork: 'Claude · تغييرات', cWorkSub: 'وظائف مبنية وإصلاحات', shareWork: 'حصة كل منهما من التغييرات', shareViews: 'حصة كريم من كل المشاهدات', favSec: 'القسم المفضل لكريم', cTopics: 'أكثر ما اشتغل عليه Claude', cLast: 'آخر تغيير من Claude', kLast: 'آخر منشور لكريم', cDays: 'يوم اشتغل فيه Claude على الموقع', undone: 'تغيير ملغى', notOwner: 'هذا المتصفح غير معلَّم كمتصفح كريم: افتح Manage مرة، أو هذه الصفحة مع ‎#karim في آخر العنوان.', isOwner: 'هذا المتصفح محسوب كمتصفح كريم.', secs: { home: 'الرئيسية', arts: 'فنون', read: 'اقرأ', learn: 'تعلّم', fun: 'ترفيه', services: 'خدمات', deen: 'و الحمد لله', other: 'صفحات أخرى' },
      gh: 'التخزين على GitHub', ghSub: 'المساحة التي يشغلها الموقع على GitHub، من أصل 1 جيغابايت يسمح بها GitHub Pages للموقع.', ghUsed: 'مستعمل', ghOf: 'من', ghLeft: 'متبقٍ', ghSite: 'ملفات الموقع اليوم', ghRepo: 'مع كل السجل', ghFiles: 'ملف', ghImgs: 'صورة مخزنة على GitHub', ghPerImg: 'لكل صورة كمعدل', ghRoom: 'مكان لحوالي', ghMore: 'صورة إضافية ما زالت ممكنة', ghParts: { img: 'صور', pages: 'صفحات', data: 'بيانات', code: 'برمجة', other: 'أخرى' },
      flash: ['كاريكاتير في المجموع', 'مشاهدة اليوم', 'زائر هذا الشهر', 'مقال', 'متصل الآن', 'عمل فني', 'تحديث هذا الشهر', 'فيديو', 'مشاهدة في المجموع']
    }
  };
  function getLang() {
    try { var v = localStorage.getItem('kbk-lang'); if (TXT[v]) return v; } catch (e) {}
    return 'en';
  }
  var lang = getLang(), L = TXT[lang];
  if (/^#karim$/i.test(location.hash)) { try { localStorage.setItem('kbk-owner', '1'); } catch (e) {} }
  if (/^#notkarim$/i.test(location.hash)) { try { localStorage.removeItem('kbk-owner'); } catch (e) {} }
  var OWNER = false;
  try { OWNER = localStorage.getItem('kbk-owner') === '1'; } catch (e) {}
  var START = '2026-12-18';
  var PERIODS = ['today', 'month', 'year', 'all'];

  function nf(n) {
    if (n == null || isNaN(n)) return '—';
    try { return new Intl.NumberFormat(lang === 'fr' ? 'fr-FR' : lang === 'ar' ? 'ar-TN' : 'en-US', { maximumFractionDigits: n < 10 && n % 1 ? 1 : 0 }).format(n); }
    catch (e) { return String(Math.round(n)); }
  }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // ---------- dates (Tunisia) ----------
  function tnParts(d) {
    var p = {};
    try {
      new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Tunis', year: 'numeric', month: '2-digit', day: '2-digit' })
        .formatToParts(d).forEach(function (x) { p[x.type] = x.value; });
    } catch (e) { p = { year: '' + d.getFullYear(), month: ('0' + (d.getMonth() + 1)).slice(-2), day: ('0' + d.getDate()).slice(-2) }; }
    return { y: p.year, m: p.year + p.month, d: p.year + p.month + p.day };
  }
  var NOW = tnParts(new Date());
  function prevMonth(m) { var y = +m.slice(0, 4), mo = +m.slice(4) - 1; if (!mo) { y--; mo = 12; } return y + ('0' + mo).slice(-2); }
  var PREV_M = prevMonth(NOW.m);
  function dayKeys(n) {
    var out = [], t = Date.now();
    for (var i = n - 1; i >= 0; i--) out.push(tnParts(new Date(t - i * 86400000)).d);
    return out;
  }
  var LAST7 = dayKeys(7);
  // Where a date sits: {d,m,y} or partial; for "all" anything counts
  function inPeriod(dt, p) {
    if (p === 'all') return true;
    if (!dt) return false;
    if (p === 'year') return dt.y === NOW.y;
    if (p === 'month') return dt.m === NOW.m;
    return dt.d === NOW.d;
  }
  function fromSrc(src) {
    var m = /-(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})/.exec(src || '');
    if (m) return { y: m[1], m: m[1] + m[2], d: m[1] + m[2] + m[3] };
    m = /\/(20\d\d)\/(\d\d)\//.exec(src || '');
    if (m) return { y: m[1], m: m[1] + m[2], d: null };
    return null;
  }
  function fromDay(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || '');
    return m ? { y: m[1], m: m[1] + m[2], d: m[1] + m[2] + m[3] } : null;
  }

  // ---------- Abacus (views) ----------
  var ABACUS = 'https://abacus.jasoncameron.dev/get/benkhalifa-tn/';
  function slot() {
    var now = Date.now(), ts;
    try { ts = JSON.parse(localStorage.getItem('kbk-abacus-ts') || '[]'); } catch (e) { ts = []; }
    ts = ts.filter(function (t) { return now - t < 10200; });
    if (ts.length < 24) { ts.push(now); try { localStorage.setItem('kbk-abacus-ts', JSON.stringify(ts)); } catch (e) {} return 0; }
    return ts[0] + 10300 - now;
  }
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
  var VCACHE = 'kbk-stats-views', VMIN = 8;
  var vc = lsGet(VCACHE) || { at: 0, v: {} };
  var V = vc.v || {};
  var fresh = Date.now() - (vc.at || 0) < VMIN * 60000;
  var abacusDown = false;
  function readCounters(keys, onEach) {
    // one at a time, under Abacus' limit (shared with assets/hits.js)
    var i = 0, fails = 0;
    return new Promise(function (done) {
      function next() {
        if (i >= keys.length) return done();
        if (abacusDown) return done();
        var d = slot();
        if (d > 0) return setTimeout(next, d);
        var k = keys[i];
        fetch(ABACUS + k, { credentials: 'omit' }).then(function (r) {
          if (r.status === 404) return { value: 0 };
          if (r.status === 429) throw { wait: 11000 };
          if (!r.ok) throw {};
          return r.json();
        }).then(function (j) {
          V[k] = +j.value || 0; i++; fails = 0; onEach && onEach(k);
          next();
        }).catch(function (e) {
          fails++;
          if (fails > 3) { abacusDown = true; return done(); }
          setTimeout(next, (e && e.wait) || 2500);
        });
      }
      next();
    });
  }
  function saveViews() { lsSet(VCACHE, { at: Date.now(), v: V }); }

  // ---------- data files ----------
  function getJson(u) {
    return fetch(u, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw 0; return r.json(); }).catch(function () { return null; });
  }

  // ---------- GitHub history (innovations) ----------
  var API = 'https://api.github.com/repos/kbk93/kbk93.github.io/commits?per_page=100&page=';
  function loadHistory() {
    var h = lsGet('kbk-stats-git2') || { head: null, list: [], at: 0 };
    if (h.list.length && Date.now() - h.at < 20 * 60000) return Promise.resolve(h);
    var got = [], page = 1;
    function entry(x) {
      var msg = (x.commit.message || '').split('\n')[0], who = /claude/i.test(x.commit.author.name || '') ? 'c' : 'k';
      var topic = msg.indexOf(':') > 0 && msg.indexOf(':') < 30 ? msg.slice(0, msg.indexOf(':')) : msg.split(/\s+/).slice(0, 2).join(' ');
      return [new Date(x.commit.author.date).getTime(), kind(msg), who, topic.replace(/\s+$/, '').slice(0, 26)];
    }
    function kind(msg) {
      if (/^Admin:/.test(msg)) return 'c';
      if (/^Merge /.test(msg) || /^Revert /.test(msg)) return 'x';
      if (/^Ajout\s*:/.test(msg)) return 'n';
      return 'u';
    }
    function step() {
      return fetch(API + page, { headers: { Accept: 'application/vnd.github+json' } }).then(function (r) {
        if (!r.ok) throw 0;
        return r.json();
      }).then(function (arr) {
        var stop = false;
        for (var i = 0; i < arr.length; i++) {
          if (arr[i].sha === h.head) { stop = true; break; }
          got.push(entry(arr[i]));
        }
        if (!stop && arr.length === 100 && page < 25) { page++; return step(); }
      });
    }
    var firstSha = null;
    if (h.list.length && !h.head) h = { head: null, list: [], at: 0 };
    return fetch(API + 1, { headers: { Accept: 'application/vnd.github+json' } }).then(function (r) {
      if (!r.ok) throw 0; return r.json();
    }).then(function (arr) {
      if (!arr.length) return h;
      firstSha = arr[0].sha;
      if (firstSha === h.head) { h.at = Date.now(); lsSet('kbk-stats-git2', h); return h; }
      // newer commits: read pages until the last one we knew
      var stop = false;
      for (var i = 0; i < arr.length; i++) {
        if (arr[i].sha === h.head) { stop = true; break; }
        got.push(entry(arr[i]));
      }
      var p = Promise.resolve();
      if (!stop && arr.length === 100) { page = 2; p = step(); }
      return p.then(function () {
        h = { head: firstSha, list: got.concat(h.head ? h.list : []), at: Date.now() };
        lsSet('kbk-stats-git2', h);
        return h;
      });
    }).catch(function () { return h.list.length ? h : null; });
  }
  // Pages and storage: one read of the repo's file tree, plus the repo's size with its
  // history. GitHub Pages allows a 1 GB site; the bar is drawn against that limit.
  var GH_LIMIT = 1024 * 1024 * 1024;
  function treeInfo() {
    var c = lsGet('kbk-stats-tree');
    if (c && Date.now() - c.at < 60 * 60000) return Promise.resolve(c);
    var H = { headers: { Accept: 'application/vnd.github+json' } };
    return Promise.all([
      fetch('https://api.github.com/repos/kbk93/kbk93.github.io/git/trees/HEAD?recursive=1', H).then(function (r) { if (!r.ok) throw 0; return r.json(); }),
      fetch('https://api.github.com/repos/kbk93/kbk93.github.io', H).then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; })
    ]).then(function (r) {
      var tree = r[0].tree || [], g = { img: 0, pages: 0, data: 0, code: 0, other: 0 }, bytes = 0, files = 0, imgs = 0;
      var n = tree.filter(function (f) {
        return /(^|\/)index\.html$/.test(f.path) && !/^(admin|manage|build|assets|uploads|compteur|kbk-affaires)\//.test(f.path);
      }).length;
      tree.forEach(function (f) {
        if (f.type !== 'blob') return;
        var z = f.size || 0; bytes += z; files++;
        if (/\.(jpe?g|png|webp|gif|avif|svg)$/i.test(f.path)) { g.img += z; imgs++; }
        else if (/\.html?$/i.test(f.path)) g.pages += z;
        else if (/^build\//.test(f.path) || /\.json$/i.test(f.path)) g.data += z;
        else if (/\.(js|css|py)$/i.test(f.path)) g.code += z;
        else g.other += z;
      });
      var out = { at: Date.now(), n: n, bytes: bytes, files: files, imgs: imgs, g: g, repo: (r[1].size || 0) * 1024 };
      lsSet('kbk-stats-tree', out);
      return out;
    }).catch(function () { return c || null; });
  }

  // ---------- state ----------
  var S = {
    content: null,   // { car: {today,month,year,all}, ... }
    breakdown: null, // { share:[], theme:[], coll:[], cat:[] }
    git: null, pages: null, books: null, online: null,
    candidates: [],  // [{key, title, href}]
    period: 0, hold: false
  };

  function countList(items, dateOf) {
    var r = { today: 0, month: 0, year: 0, all: 0 };
    items.forEach(function (it) {
      var dt = dateOf(it);
      PERIODS.forEach(function (p) { if (inPeriod(dt, p)) r[p]++; });
    });
    return r;
  }
  function sum(a, b) { var r = {}; PERIODS.forEach(function (p) { r[p] = (a[p] || 0) + (b[p] || 0); }); return r; }

  function buildContent(g, posts, videos, cats, lit) {
    g = g || {}; posts = posts || []; videos = videos || []; cats = cats || {};
    var locked = {};
    (cats.caricatures || []).forEach(function (c) { if (c.lock) locked[c.slug] = 1; });
    var themes = (cats.caricatures || []).filter(function (c) { return !c.lock; });
    var colls = cats.arts || [];
    var carItems = [], theme = [];
    themes.forEach(function (c) {
      var it = (g[c.slug] && g[c.slug].items) || [];
      carItems = carItems.concat(it);
      theme.push({ name: c.name, n: it.length, href: '/caricatures/' + c.slug + '/' });
    });
    var seen = {}, artItems = [], coll = [];
    colls.forEach(function (c) {
      var it = (g[c.slug] && g[c.slug].items) || [];
      coll.push({ name: c.name, n: it.length, href: '/arts/' + c.slug + '/' });
      it.forEach(function (x) { if (!seen[x.src]) { seen[x.src] = 1; artItems.push(x); } });
    });
    var inspItems = [];
    (cats.inspirations || []).forEach(function (c) { inspItems = inspItems.concat((g['insp-' + c.slug] && g['insp-' + c.slug].items) || []); });
    var blog = posts.filter(function (p) { return p.section !== 'deen'; });
    var deen = posts.filter(function (p) { return p.section === 'deen'; });
    var catN = {};
    blog.forEach(function (p) { catN[p.category || 'misc'] = (catN[p.category || 'misc'] || 0) + 1; });
    var cat = (cats.articles || []).map(function (c) { return { name: c.name || c.slug, n: catN[c.slug] || 0, href: '/articles/' + c.slug + '/' }; });

    var bySrc = function (x) { return fromSrc(x.src); }, byDay = function (x) { return fromDay(x.date); };
    var C = {
      car: countList(carItems, bySrc),
      arts: countList(artItems, bySrc),
      articles: countList(blog, byDay),
      videos: countList(videos, byDay),
      deen: countList(deen, byDay),
      insp: countList(inspItems, bySrc)
    };
    C.everything = [C.car, C.arts, C.articles, C.videos, C.deen, C.insp].reduce(sum);
    S.content = C;
    S.carItems = carItems;
    S.breakdown = {
      share: [
        { k: 'car', n: C.car.all }, { k: 'arts', n: C.arts.all }, { k: 'articles', n: C.articles.all },
        { k: 'insp', n: C.insp.all }, { k: 'videos', n: C.videos.all }, { k: 'deen', n: C.deen.all }
      ],
      theme: theme.sort(function (a, b) { return b.n - a.n; }),
      coll: coll.sort(function (a, b) { return b.n - a.n; }),
      cat: cat.sort(function (a, b) { return b.n - a.n; })
    };
    var posted = function (x) { return /-\d{8}-\d{6}/.test(x.src); };
    S.carPrevMonth = carItems.filter(function (x) { var d = fromSrc(x.src); return posted(x) && d && d.m === PREV_M; }).length;
    S.carThisMonth = carItems.filter(function (x) { var d = fromSrc(x.src); return posted(x) && d && d.m === NOW.m; }).length;
    S.books = lit && lit.shelves ? lit.shelves.reduce(function (a, s) { return a + (s.books || []).length; }, 0) : null;

    // pages that can be "most viewed"
    var cand = [{ href: '/', title: 'Home · Karim\'s corner' }];
    cand.push({ href: '/alhamdulillah/', title: 'و الحمد لله' }, { href: '/alhamdulillah/tafsir/', title: 'تفسير القرآن' },
      { href: '/alhamdulillah/quran-story/', title: 'القرآن حكاية' }, { href: '/alhamdulillah/duas/', title: 'دعاء' }, { href: '/alhamdulillah/maqalat/', title: 'مقالات' },
      { href: '/about/', title: 'About' }, { href: '/contact/', title: 'Contact' });
    S.cand0 = cand;
    blog.forEach(function (p) { cand.push({ href: '/articles/' + p.slug + '/', title: p.title }); });
    deen.forEach(function (p) { cand.push({ href: '/alhamdulillah/' + p.slug + '/', title: p.title }); });
    theme.forEach(function (t) { cand.push({ href: t.href, title: 'Caricatures · ' + t.name }); });
    coll.forEach(function (t) { cand.push({ href: t.href, title: 'Arts · ' + t.name }); });
    cat.forEach(function (t) { cand.push({ href: t.href, title: 'Articles · ' + t.name }); });
    (cats.videos || []).forEach(function (c) { cand.push({ href: '/videos/' + c.slug + '/', title: 'My videos · ' + c.name }); });
    S.candidates = cand;
  }

  // ---------- rendering ----------
  var CARD_KEYS = ['car', 'arts', 'articles', 'videos', 'deen', 'insp', 'everything', 'innov'];
  function periodLabel(p) { return L[p]; }

  function shell() {
    app.innerHTML =
      '<div class="st-live" id="st-live"></div>' +
      '<div class="st-marquee" aria-hidden="true"><div class="st-mq-track" id="st-mq"></div></div>' +
      '<section class="st-sec"><h2 id="st-h-pub"></h2><p class="st-sub" id="st-s-pub"></p>' +
      '<div class="st-periods" id="st-periods" role="tablist"></div>' +
      '<div class="st-grid" id="st-cards"></div></section>' +
      '<section class="st-sec"><h2 id="st-h-aud"></h2><p class="st-sub" id="st-s-aud"></p>' +
      '<div class="st-aud" id="st-aud"></div></section>' +
      '<section class="st-sec"><h2 id="st-h-top"></h2><p class="st-sub" id="st-s-top"></p>' +
      '<ol class="st-top" id="st-top"></ol></section>' +
      '<section class="st-sec"><h2 id="st-h-pct"></h2><p class="st-sub" id="st-s-pct"></p>' +
      '<div class="st-pct" id="st-pct"></div></section>' +
      '<section class="st-sec st-duo-sec"><h2 id="st-h-duo"></h2><p class="st-sub" id="st-s-duo"></p>' +
      '<div class="st-grid st-duo-grid" id="st-duo-cards"></div><div class="st-duo" id="st-duo"></div></section>' +
      '<section class="st-sec"><h2 id="st-h-inn"></h2><p class="st-sub" id="st-s-inn"></p>' +
      '<div class="st-inn" id="st-inn"></div></section>' +
      '<section class="st-sec"><h2 id="st-h-gh"></h2><p class="st-sub" id="st-s-gh"></p>' +
      '<div class="st-gh" id="st-gh"></div></section>' +
      '<p class="st-note" id="st-note"></p>';
  }
  function $(id) { return document.getElementById(id); }

  function heads() {
    app.setAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr');
    app.setAttribute('lang', lang);
    $('st-h-pub').textContent = L.published; $('st-s-pub').textContent = L.publishedSub;
    $('st-h-aud').textContent = L.audience; $('st-s-aud').textContent = L.audienceSub;
    $('st-h-top').textContent = L.mostViewed; $('st-s-top').textContent = L.mostViewedSub;
    $('st-h-pct').textContent = L.pct; $('st-s-pct').textContent = L.pctSub;
    $('st-h-duo').textContent = L.duo; $('st-s-duo').textContent = L.duoSub;
    $('st-h-inn').textContent = L.innovTitle; $('st-s-inn').textContent = L.innovSub2;
    $('st-note').textContent = L.note;
    $('st-h-gh').textContent = L.gh; $('st-s-gh').textContent = L.ghSub;
    var per = $('st-periods');
    per.innerHTML = ['auto'].concat(PERIODS).map(function (p, i) {
      var on = p === 'auto' ? !S.hold : (S.hold && PERIODS[S.period] === p);
      return '<button type="button" role="tab" data-p="' + p + '" aria-selected="' + on + '">' + (p === 'auto' ? '▶ ' : '') + esc(periodLabel(p)) + '</button>';
    }).join('');
  }

  function innovCounts() {
    if (!S.git) return null;
    var r = { today: 0, month: 0, year: 0, all: 0 }, n = { today: 0, month: 0, year: 0, all: 0 };
    S.git.list.forEach(function (c) {
      if (c[1] !== 'u' && c[1] !== 'n') return;
      var dt = tnParts(new Date(c[0]));
      PERIODS.forEach(function (p) { if (inPeriod(dt, p)) { r[p]++; if (c[1] === 'n') n[p]++; } });
    });
    return { imp: r, newp: n };
  }
  function gitCount(test) {
    if (!S.git) return null;
    var r = { today: 0, month: 0, year: 0, all: 0 };
    S.git.list.forEach(function (c) {
      if (!test(c)) return;
      var dt = tnParts(new Date(c[0]));
      PERIODS.forEach(function (p) { if (inPeriod(dt, p)) r[p]++; });
    });
    return r;
  }
  function cardData(k) {
    if (k === 'kPosts') return gitCount(function (c) { return c[1] === 'c'; });
    if (k === 'kEdits') return gitCount(function (c) { return c[2] === 'k' && c[1] !== 'c' && c[1] !== 'x'; });
    if (k === 'cWork') return gitCount(function (c) { return c[2] === 'c' && c[1] !== 'x'; });
    if (k === 'kVisits') return ('own.pv.all' in V) ? { today: V['own.pv.d.' + NOW.d] || 0, month: V['own.pv.m.' + NOW.m] || 0, year: V['own.pv.y.' + NOW.y] || 0, all: V['own.pv.all'] || 0 } : null;
    if (k === 'innov') { var ic = innovCounts(); return ic ? ic.imp : null; }
    return S.content ? S.content[k] : null;
  }
  function cards() {
    var box = $('st-cards');
    box.innerHTML = CARD_KEYS.map(function (k) {
      var d = cardData(k);
      var rows = PERIODS.map(function (p, i) {
        return '<li data-i="' + i + '"><span>' + esc(L[p]) + '</span><b>' + (d ? nf(d[p]) : '…') + '</b></li>';
      }).join('');
      return '<article class="st-card st-c-' + k + '" data-k="' + k + '">' +
        '<header><span class="st-dot"></span><h3>' + esc(L[k]) + '</h3></header>' +
        '<div class="st-roll"><div class="st-roll-in" data-v></div></div>' +
        '<p class="st-roll-l" data-l></p><p class="st-card-sub">' + esc(L[k + 'Sub']) + '</p>' +
        '<ul class="st-mini">' + rows + '</ul></article>';
    }).join('');
    roll(true);
  }
  // Rolling: every card shows the same period, then slides to the next one
  function roll(instant) {
    var p = PERIODS[S.period];
    Array.prototype.forEach.call(document.querySelectorAll('.st-card'), function (c) {
      var d = cardData(c.getAttribute('data-k'));
      var v = c.querySelector('[data-v]'), l = c.querySelector('[data-l]');
      var txt = d ? nf(d[p]) : '…';
      if (instant) { v.textContent = txt; v.className = 'st-roll-in'; }
      else {
        v.className = 'st-roll-in st-out';
        setTimeout(function () { v.textContent = txt; v.className = 'st-roll-in st-in'; }, 260);
      }
      l.textContent = L[p];
      Array.prototype.forEach.call(c.querySelectorAll('.st-mini li'), function (li) { li.classList.toggle('on', +li.getAttribute('data-i') === S.period); });
    });
    Array.prototype.forEach.call(document.querySelectorAll('.st-big-roll'), function (b) {
      var vals = JSON.parse(b.getAttribute('data-vals') || '[]');
      var v = b.querySelector('b'), lab = b.querySelector('small');
      var txt = vals[S.period] == null ? '…' : nf(vals[S.period]);
      if (instant) { v.textContent = txt; }
      else { v.classList.add('st-out'); setTimeout(function () { v.textContent = txt; v.classList.remove('st-out'); v.classList.add('st-in'); setTimeout(function () { v.classList.remove('st-in'); }, 450); }, 260); }
      lab.textContent = L[p];
    });
  }
  setInterval(function () {
    if (S.hold || document.hidden) return;
    S.period = (S.period + 1) % 4;
    roll(false);
  }, 3400);
  app.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('#st-periods button');
    var li = e.target.closest && e.target.closest('.st-mini li');
    if (b) {
      var p = b.getAttribute('data-p');
      if (p === 'auto') S.hold = false; else { S.hold = true; S.period = PERIODS.indexOf(p); }
    } else if (li) { S.hold = true; S.period = +li.getAttribute('data-i'); }
    else return;
    heads(); roll(false);
  });

  function v(k) { return V[k]; }
  function audience() {
    var box = $('st-aud');
    var views = [v('pv.d.' + NOW.d), v('pv.m.' + NOW.m), v('pv.y.' + NOW.y), v('pv.all')];
    var vis = [v('v.d.' + NOW.d), v('v.m.' + NOW.m), v('v.y.' + NOW.y), v('v.all')];
    var ppv = v('s.all') ? v('pv.all') / v('s.all') : null;
    var vpv = v('v.all') ? v('s.all') / v('v.all') : null;
    var days = LAST7.map(function (d) { return { d: d, n: v('pv.d.' + d) }; });
    var max = Math.max.apply(null, days.map(function (x) { return x.n || 0; }).concat([1]));
    var locale = lang === 'fr' ? 'fr-FR' : lang === 'ar' ? 'ar-TN' : 'en-GB';
    function dayName(d) {
      try { return new Date(+d.slice(0, 4), +d.slice(4, 6) - 1, +d.slice(6), 12).toLocaleDateString(locale, { weekday: 'short' }); } catch (e) { return d.slice(6); }
    }
    var start;
    try { start = new Date(2026, 11, 18, 12).toLocaleDateString(locale, { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { start = START; }
    box.innerHTML =
      '<div class="st-big st-big-roll" data-vals=\'' + JSON.stringify(views) + '\'><span>' + esc(L.views) + '</span><b>…</b><small></small></div>' +
      '<div class="st-big st-big-roll st-alt" data-vals=\'' + JSON.stringify(vis) + '\'><span>' + esc(L.visitors) + '</span><b>…</b><small></small></div>' +
      '<div class="st-big st-mid"><span>' + esc(L.visits) + '</span><b>' + nf(v('s.all')) + '</b><small>' + esc(L.all) + '</small></div>' +
      '<div class="st-big st-mid"><span>' + esc(L.perVisit) + '</span><b>' + (ppv ? nf(Math.round(ppv * 10) / 10) : '—') + '</b><small>' + (vpv ? nf(Math.round(vpv * 10) / 10) + ' ' + esc(L.perVisitor) : '&nbsp;') + '</small></div>' +
      '<div class="st-chart"><p class="st-chart-h">' + esc(L.last7) + '</p><div class="st-bars">' +
      days.map(function (x) {
        var h = x.n ? Math.max(4, Math.round(x.n / max * 100)) : 2;
        return '<div class="st-bar' + (x.d === NOW.d ? ' now' : '') + '"><i style="height:' + h + '%"><em>' + (x.n == null ? '' : nf(x.n)) + '</em></i><span>' + esc(dayName(x.d)) + '</span></div>';
      }).join('') + '</div><p class="st-since">' + esc(L.since) + ' ' + esc(start) + (abacusDown ? ' · ' + esc(L.unavailable) : '') + '</p></div>';
    roll(true);
  }

  function top() {
    var box = $('st-top');
    var list = S.candidates.map(function (c) { return { t: c.title, h: c.href, n: V[pageKey(c.href)] }; })
      .filter(function (x) { return x.n > 0; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 10);
    var known = S.candidates.filter(function (c) { return pageKey(c.href) in V; }).length;
    if (!list.length) {
      box.innerHTML = '<li class="st-empty">' + esc(known < S.candidates.length && !abacusDown ? L.counting + ' ' + known + ' / ' + S.candidates.length : L.noViews) + '</li>';
      return;
    }
    var max = list[0].n;
    box.innerHTML = list.map(function (x, i) {
      return '<li><span class="st-rank">' + (i + 1) + '</span><a href="' + esc(x.h) + '">' + esc(x.t) + '</a>' +
        '<span class="st-meter"><i style="width:' + Math.max(3, Math.round(x.n / max * 100)) + '%"></i></span>' +
        '<b>' + nf(x.n) + '</b></li>';
    }).join('') + (known < S.candidates.length ? '<li class="st-empty">' + esc(L.counting) + ' ' + known + ' / ' + S.candidates.length + '</li>' : '');
  }

  var COLORS = ['#2e7d4f', '#e3b23c', '#1d1d1b', '#7fb894', '#b9772f', '#9a9a92', '#1f5c39', '#cfc9b9'];
  function bars(title, rows, opts) {
    opts = opts || {};
    var total = rows.reduce(function (a, r) { return a + (r.n || 0); }, 0);
    var body;
    if (!total) body = '<p class="st-empty">' + esc(opts.loading ? L.counting : '—') + '</p>';
    else if (opts.stack) {
      body = '<div class="st-stack">' + rows.map(function (r, i) {
        return r.n ? '<i style="flex:' + r.n + ';background:' + COLORS[i % COLORS.length] + '" title="' + esc(r.name) + '"></i>' : '';
      }).join('') + '</div><ul class="st-legend">' + rows.map(function (r, i) {
        return r.n ? '<li><i style="background:' + COLORS[i % COLORS.length] + '"></i><bdi>' + esc(r.name) + '</bdi> <b>' + nf(Math.round(r.n / total * 1000) / 10) + ' %</b></li>' : '';
      }).join('') + '</ul>';
    } else {
      body = '<ul class="st-hbars">' + rows.filter(function (r) { return r.n; }).map(function (r) {
        var pc = r.n / total * 100;
        return '<li><span class="st-hb-l">' + (r.href ? '<a href="' + esc(r.href) + '">' + esc(r.name) + '</a>' : esc(r.name)) + '</span>' +
          '<span class="st-hb-m"><i style="width:' + Math.max(2, pc) + '%"></i></span><b>' + nf(Math.round(pc * 10) / 10) + ' %</b></li>';
      }).join('') + '</ul>';
    }
    return '<div class="st-box' + (opts.wide ? ' wide' : '') + '"><h3>' + esc(title) + '</h3>' + body + '</div>';
  }
  function growthTile(title, now, prev) {
    var txt = '—', cls = '';
    if (now != null && prev) { var g = (now - prev) / prev * 100; txt = (g >= 0 ? '+' : '−') + nf(Math.abs(Math.round(g))) + ' %'; cls = g >= 0 ? 'up' : 'down'; }
    else if (now && prev === 0) { txt = '+' + nf(now); cls = 'up'; }
    return '<div class="st-grow ' + cls + '"><span>' + esc(title) + '</span><b>' + txt + '</b><small>' + nf(now) + ' · ' + esc(L.vsLast) + '</small></div>';
  }
  function pct() {
    var box = $('st-pct'), B = S.breakdown, out = '';
    var counting = !fresh && !('dev.mobile' in V);
    out += '<div class="st-grows">' +
      growthTile(L.carMonth, S.content ? S.carThisMonth : null, S.carPrevMonth) +
      growthTile(L.viewsMonth, v('pv.m.' + NOW.m), v('pv.m.' + PREV_M)) +
      '<div class="st-grow ai"><span>' + esc(L.car + ' · ' + L.arts) + '</span><b>100 %</b><small>' + esc(L.aiMade) + '</small></div>';
    var ic = S.git ? S.git.list.reduce(function (a, c) { if (c[1] === 'c') a.c++; else if (c[1] !== 'x') a.u++; return a; }, { c: 0, u: 0 }) : null;
    if (ic && ic.c + ic.u) {
      out += '<div class="st-grow mix"><span>' + esc(L.mixTitle) + '</span><b>' + nf(Math.round(ic.c / (ic.c + ic.u) * 100)) + ' %</b><small>' +
        esc(L.mixPosts) + ' · ' + nf(Math.round(ic.u / (ic.c + ic.u) * 100)) + ' % ' + esc(L.mixImpro) + '</small></div>';
    }
    out += '</div><div class="st-boxes">';
    if (B) {
      out += bars(L.share, B.share.map(function (r) { return { name: L[r.k], n: r.n }; }), { stack: true, wide: true });
      out += bars(L.byTheme, B.theme);
      out += bars(L.byColl, B.coll);
      out += bars(L.byCat, B.cat);
    }
    out += bars(L.devices, ['mobile', 'desktop', 'tablet'].map(function (k) { return { name: L[k], n: V['dev.' + k] }; }), { stack: true, loading: counting });
    out += bars(L.sources, ['direct', 'search', 'social', 'ai', 'site', 'other'].map(function (k) { return { name: L[k], n: V['src.' + k] }; }), { loading: counting });
    out += bars(L.langs, ['ar', 'fr', 'en', 'other'].map(function (k) { return { name: L[k], n: V['lang.' + k] }; }), { loading: counting });
    out += bars(L.regions, [['tn', 'tn'], ['fr', 'frc'], ['eu', 'eu'], ['arab', 'arab'], ['am', 'am'], ['other', 'other']].map(function (k) { return { name: L[k[1]], n: V['geo.' + k[0]] }; }), { loading: counting });
    out += '</div>';
    box.innerHTML = out;
  }

  var DUO_KEYS = ['kPosts', 'kVisits', 'kEdits', 'cWork'];
  var SECS = ['home', 'arts', 'read', 'learn', 'fun', 'services', 'deen', 'other'];
  function duoCards() {
    var box = $('st-duo-cards');
    box.innerHTML = DUO_KEYS.map(function (k) {
      var d = cardData(k);
      var rows = PERIODS.map(function (p, i) {
        return '<li data-i="' + i + '"><span>' + esc(L[p]) + '</span><b>' + (d ? nf(d[p]) : '…') + '</b></li>';
      }).join('');
      return '<article class="st-card st-d-' + (k === 'cWork' ? 'claude' : 'karim') + '" data-k="' + k + '">' +
        '<header><span class="st-av">' + (k === 'cWork' ? '✳' : 'K') + '</span><h3>' + esc(L[k]) + '</h3></header>' +
        '<div class="st-roll"><div class="st-roll-in" data-v></div></div>' +
        '<p class="st-roll-l" data-l></p><p class="st-card-sub">' + esc(L[k + 'Sub']) + '</p>' +
        '<ul class="st-mini">' + rows + '</ul></article>';
    }).join('');
    roll(true);
  }
  function duo() {
    var box = $('st-duo'), out = '';
    var list = S.git ? S.git.list : [];
    var kc = 0, cc = 0, undone = 0, cDays = {}, topics = {}, cLast = 0, kLast = 0;
    list.forEach(function (c) {
      if (c[1] === 'x') { if (c[2] === 'c') undone++; return; }
      if (c[2] === 'c') {
        cc++; cDays[tnParts(new Date(c[0])).d] = 1; if (!cLast) cLast = c[0];
        var t = c[3] || '';
        if (t && !/^(Revert|Merge)/.test(t)) topics[t] = (topics[t] || 0) + 1;
      } else { kc++; if (c[1] === 'c' && !kLast) kLast = c[0]; }
    });
    if (kc + cc) {
      var kp = Math.round(kc / (kc + cc) * 100);
      out += '<div class="st-box wide st-vs"><h3>' + esc(L.shareWork) + '</h3>' +
        '<div class="st-vsbar"><i class="k" style="flex:' + kc + '"><b>Karim ' + nf(kp) + ' %</b></i><i class="c" style="flex:' + cc + '"><b>Claude ' + nf(100 - kp) + ' %</b></i></div>' +
        '<p class="st-small">' + nf(kc) + ' · ' + nf(cc) + '</p></div>';
    }
    var own = V['own.pv.all'], allv = V['pv.all'];
    var favN = 0, fav = null;
    SECS.forEach(function (k) { var n = V['own.sec.' + k] || 0; if (n > favN) { favN = n; fav = k; } });
    function fact(n, label, cls) { return '<div class="st-fact' + (cls ? ' ' + cls : '') + '"><b>' + n + '</b><span>' + esc(label) + '</span></div>'; }
    out += '<div class="st-inn st-duo-facts">' +
      fact(own != null && allv ? nf(Math.round(own / allv * 1000) / 10) + ' %' : '—', L.shareViews, 'k') +
      fact(fav ? esc(L.secs[fav]) : '—', L.favSec, 'k') +
      fact(kLast ? agoTxt(kLast) : '—', L.kLast, 'k') +
      fact(cLast ? agoTxt(cLast) : '—', L.cLast, 'c') +
      fact(nf(Object.keys(cDays).length), L.cDays, 'c') +
      fact(nf(undone), L.undone, 'c') + '</div>';
    var top = Object.keys(topics).map(function (t) { return { name: t, n: topics[t] }; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
    var boxes = '';
    if (top.length) boxes += bars(L.cTopics, top);
    var secRows = SECS.map(function (k) { return { name: L.secs[k], n: V['own.sec.' + k] }; }).sort(function (a, b) { return (b.n || 0) - (a.n || 0); });
    if (own) boxes += bars(L.favSec, secRows);
    if (boxes) out += '<div class="st-boxes">' + boxes + '</div>';
    out += '<p class="st-small st-owner">' + esc(OWNER ? L.isOwner : L.notOwner) + '</p>';
    box.innerHTML = out;
  }
  function size(b) {
    if (b == null) return '—';
    var u = lang === 'fr' ? ['o', 'Ko', 'Mo', 'Go'] : lang === 'ar' ? ['بايت', 'ك.ب', 'م.ب', 'ج.ب'] : ['B', 'KB', 'MB', 'GB'], i = 0;
    while (b >= 1024 && i < 3) { b /= 1024; i++; }
    return nf(b < 10 && i ? Math.round(b * 10) / 10 : Math.round(b)) + ' ' + u[i];
  }
  // Drawn again and again while it loads: the bar already there stays
  function waiting(box, id) {
    if (box.querySelector('.kb-load')) return;
    box.innerHTML = '';
    KBKProgress.on(box, id, 2500, { title: LOADING });
  }
  var LOADING = ['en', 'fr', 'ar'].map(function (l) { return TXT[l].loading; });
  var ghShown = false;
  function storage() {
    var box = $('st-gh');
    if (!box) return;
    var t = S.tree;
    if (!t) return waiting(box, 'stats-tree');
    var used = Math.max(t.repo || 0, t.bytes), pc = used / GH_LIMIT * 100;
    var pcTxt = nf(pc < 10 ? Math.round(pc * 10) / 10 : Math.round(pc)) + ' %';
    var avg = t.imgs ? t.g.img / t.imgs : 0;
    var room = avg ? Math.floor((GH_LIMIT - used) / avg) : null;
    var parts = ['img', 'pages', 'data', 'code', 'other'];
    var COL = { img: 'var(--green)', pages: 'var(--mustard)', data: '#3d6fb6', code: '#c96442', other: '#9a9a92' };
    box.innerHTML =
      '<div class="st-ghbox">' +
      '<div class="st-gh-top"><b class="st-gh-pc" data-to="' + pc + '">0 %</b><span>' + esc(size(used)) + ' ' + esc(L.ghUsed) + ' · ' + esc(L.ghOf) + ' 1 ' + (lang === 'fr' ? 'Go' : lang === 'ar' ? 'ج.ب' : 'GB') + '</span></div>' +
      '<div class="st-gh-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(pc) + '"><i style="width:0"></i></div>' +
      '<div class="st-gh-split">' + parts.map(function (k) {
        return t.g[k] ? '<i style="flex:' + t.g[k] + ';background:' + COL[k] + '"></i>' : '';
      }).join('') + '</div>' +
      '<ul class="st-legend">' + parts.map(function (k) {
        return t.g[k] ? '<li><i style="background:' + COL[k] + '"></i>' + esc(L.ghParts[k]) + ' <b>' + esc(size(t.g[k])) + '</b></li>' : '';
      }).join('') + '</ul>' +
      '<p class="st-small">' + esc(size(GH_LIMIT - used)) + ' ' + esc(L.ghLeft) + '</p></div>' +
      '<div class="st-inn">' +
      '<div class="st-fact g"><b>' + esc(size(t.bytes)) + '</b><span>' + esc(L.ghSite) + ' · ' + nf(t.files) + ' ' + esc(L.ghFiles) + '</span></div>' +
      '<div class="st-fact g"><b>' + esc(size(t.repo)) + '</b><span>' + esc(L.ghRepo) + '</span></div>' +
      '<div class="st-fact g"><b>' + nf(t.imgs) + '</b><span>' + esc(L.ghImgs) + ' · ' + esc(size(avg)) + ' ' + esc(L.ghPerImg) + '</span></div>' +
      (room != null ? '<div class="st-fact g"><b>≈ ' + nf(room) + '</b><span>' + esc(L.ghMore) + '</span></div>' : '') +
      '</div>';
    // fill like an installer: the bar and the percentage run up together
    var bar = box.querySelector('.st-gh-bar i'), num = box.querySelector('.st-gh-pc');
    var start = null, D = ghShown ? 0 : 1800;
    ghShown = true;
    function step(ts) {
      if (start == null) start = ts;
      var k = D ? Math.min(1, (ts - start) / D) : 1, e = 1 - Math.pow(1 - k, 3), v = pc * e;
      bar.style.width = Math.max(pc > 0 ? 1.2 : 0, v) + '%';
      num.textContent = nf(v < 10 ? Math.round(v * 10) / 10 : Math.round(v)) + ' %';
      if (k < 1) requestAnimationFrame(step); else num.textContent = pcTxt;
    }
    requestAnimationFrame(step);
  }
  function agoTxt(t) { return (lang !== 'en' ? esc(L.ago) + ' ' : '') + ago(t) + (lang === 'en' ? ' ' + L.ago : ''); }
  function ago(t) {
    var s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 3600) return Math.max(1, Math.round(s / 60)) + ' ' + L.min;
    if (s < 86400) return Math.round(s / 3600) + ' ' + L.h;
    return Math.round(s / 86400) + ' ' + L.d;
  }
  function innov() {
    var box = $('st-inn');
    var ic = innovCounts();
    if (!ic && S.git !== false) return waiting(box, 'stats-git');
    if (!ic) { box.innerHTML = '<p class="st-empty">' + esc(L.unavailable) + '</p>'; return; }
    var list = S.git.list, first = list.length ? list[list.length - 1][0] : Date.now(), last = list.length ? list[0][0] : null;
    var days = Math.max(1, Math.ceil((Date.now() - first) / 86400000));
    var perDay = S.content ? S.content.car.all / days : null;
    var updatesAll = list.filter(function (c) { return c[1] !== 'x'; }).length;
    function fact(n, label) { return '<div class="st-fact"><b>' + n + '</b><span>' + esc(label) + '</span></div>'; }
    box.innerHTML =
      fact(nf(ic.newp.all), L.newPages) + fact(nf(updatesAll), L.updates) + fact(nf(days), L.daysLive) +
      fact(perDay ? nf(Math.round(perDay * 10) / 10) : '—', L.perDay) +
      fact(S.pages ? nf(S.pages) : '—', L.pages) + fact(S.books ? nf(S.books) : '—', L.books) +
      (last ? fact((lang === 'fr' || lang === 'ar' ? esc(L.ago) + ' ' : '') + ago(last) + (lang === 'en' ? ' ' + L.ago : ''), L.lastUpdate) : '');
  }

  function live() {
    var box = $('st-live');
    var t;
    try { t = new Date().toLocaleTimeString(lang === 'fr' ? 'fr-FR' : lang === 'ar' ? 'ar-TN' : 'en-GB', { timeZone: 'Africa/Tunis', hour: '2-digit', minute: '2-digit' }); } catch (e) { t = ''; }
    box.innerHTML =
      '<span class="st-pill st-on"><i></i><b>' + (S.online == null ? '…' : nf(S.online)) + '</b> ' + esc(L.online) + '</span>' +
      '<span class="st-pill"><b>' + nf(v('pv.d.' + NOW.d)) + '</b> ' + esc(L.viewsToday) + '</span>' +
      '<span class="st-pill"><b>' + nf(v('v.d.' + NOW.d)) + '</b> ' + esc(L.visitorsToday) + '</span>' +
      '<span class="st-pill st-ghost">' + esc(L.updated) + ' ' + esc(t) + '</span>';
  }

  function marquee() {
    var C = S.content || {}, ic = innovCounts();
    var F = L.flash;
    var items = [
      [C.car && C.car.all, F[0]], [v('pv.d.' + NOW.d), F[1]], [v('v.m.' + NOW.m), F[2]], [C.articles && C.articles.all, F[3]],
      [S.online, F[4]], [C.arts && C.arts.all, F[5]], [ic && ic.imp.month, F[6]], [C.videos && C.videos.all, F[7]], [v('pv.all'), F[8]]
    ].filter(function (x) { return x[0] != null; });
    if (!items.length) return;
    var seq = items.map(function (x) { return '<span class="st-mq-i"><b>' + nf(x[0]) + '</b> ' + esc(x[1]) + '</span>'; }).join('');
    var track = $('st-mq');
    var html = '<span class="st-mq-seq">' + seq + '</span><span class="st-mq-seq">' + seq + '</span>';
    if (track.getAttribute('data-h') === html) return;
    track.setAttribute('data-h', html);
    track.innerHTML = html;
    var w = track.firstChild.offsetWidth || 1200;
    track.style.animationDuration = Math.round(w / 60) + 's';
    track.className = 'st-mq-track run';
  }

  function all() { heads(); cards(); duoCards(); storage(); audience(); top(); pct(); duo(); innov(); live(); marquee(); }
  var redrawT = null;
  function redraw() {
    if (redrawT) return;
    redrawT = setTimeout(function () { redrawT = null; audience(); top(); pct(); duo(); duoCards(); live(); marquee(); }, 400);
  }

  // language buttons in the header
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-gt-lang]') : null;
    if (!a) return;
    var l = a.getAttribute('data-gt-lang');
    if (TXT[l] && l !== lang) { lang = l; L = TXT[l]; setTimeout(all, 50); }
  }, true);

  // ---------- go ----------
  shell();
  all();

  Promise.all([
    getJson('/build/data/galleries.json'), getJson('/build/data/posts.json'), getJson('/build/data/videos.json'),
    getJson('/build/data/categories.json'), getJson('/build/data/literature.json')
  ]).then(function (r) {
    buildContent(r[0], r[1], r[2], r[3], r[4]);
    cards(); pct(); innov(); marquee(); top();

    var p1 = ['pv.d.' + NOW.d, 'v.d.' + NOW.d, 'pv.m.' + NOW.m, 'v.m.' + NOW.m, 'pv.y.' + NOW.y, 'pv.all', 'v.all', 's.all',
      'pv.m.' + PREV_M, 'v.y.' + NOW.y];
    var p2 = ['dev.mobile', 'dev.desktop', 'dev.tablet', 'src.direct', 'src.search', 'src.social', 'src.ai', 'src.site', 'src.other',
      'lang.ar', 'lang.fr', 'lang.en', 'lang.other', 'geo.tn', 'geo.fr', 'geo.eu', 'geo.arab', 'geo.am', 'geo.other'];
    var p3 = LAST7.slice(0, 6).map(function (d) { return 'pv.d.' + d; });
    var pOwn = ['own.pv.all', 'own.pv.y.' + NOW.y, 'own.pv.m.' + NOW.m, 'own.pv.d.' + NOW.d].concat(SECS.map(function (k) { return 'own.sec.' + k; }));
    var p4 = S.candidates.map(function (c) { return pageKey(c.href); });
    if (fresh) { redraw(); return; }
    var keys = p1.concat(pOwn, p2, p3, p4).length, read = 0;
    var bar = KBKProgress({ id: 'stats', real: true, title: ['Counting the visits…', 'Comptage des visites…', 'جارٍ عدّ الزيارات…'],
      why: ['The figures below fill in as they are counted.', 'Les chiffres ci-dessous se complètent au fur et à mesure.', 'تكتمل الأرقام أدناه تدريجيًا أثناء العدّ.'] });
    app.insertBefore(bar.node, app.firstChild);
    function one() { bar.set(++read / keys * 100); redraw(); }
    // wait a moment so this page's own visit (assets/hits.js) is counted first
    setTimeout(function () {
      readCounters(p1, one).then(function () { return readCounters(pOwn.concat(p2, p3), one); })
        .then(function () { saveViews(); return readCounters(p4, one); })
        .then(function () { saveViews(); redraw(); if (abacusDown) return bar.stop(); bar.done().then(function () { bar.stop(); }); });
    }, 1800);
  });

  loadHistory().then(function (h) { S.git = h || false; innov(); pct(); cards(); duoCards(); duo(); marquee(); });
  treeInfo().then(function (t) { S.tree = t; S.pages = t ? t.n : null; innov(); storage(); });

  (function waitOnline(tries) {
    if (window.KBKOnline) { window.KBKOnline.watch(function (n) { S.online = n; live(); marquee(); }); return; }
    if (tries < 40) setTimeout(function () { waitOnline(tries + 1); }, 250);
  })(0);
  setInterval(live, 30000);
})();
