// Your psychology (/learn/your-psychology/): questionnaires of 10 questions, a result after each, and a
// flower that draws itself, one petal per questionnaire. Words: psychology-data.js. Nothing is sent to
// the site: answers stay in the visitor's browser, under his Play! account when there is one (assets/arena.js),
// and in his own Google Drive if he connects Google (assets/google-account.js).
(function () {
  var root = document.getElementById('psy'), T = window.KBK_PSY; if (!root || !T) return;
  var LANGS = ['en', 'fr', 'ar'], G = window.KBKGoogle || { on: false }, FILE = 'kbk-psychology.json', ARENA = 'kbk-arena-v1';
  var W = {
    scale: [['Not me at all', 'Pas du tout moi', 'لا يشبهني إطلاقًا'], ['Not really me', 'Pas vraiment moi', 'لا يشبهني كثيرًا'], ['In between', 'Entre les deux', 'بين بين'], ['Rather me', 'Plutôt moi', 'يشبهني إلى حد ما'], ['Exactly me', 'Tout à fait moi', 'يشبهني تمامًا']],
    start: ['Start', 'Commencer', 'ابدأ'], go: ['Continue', 'Continuer', 'تابع'], see: ['See my result', 'Voir mon résultat', 'شاهد نتيجتي'],
    q10: ['10 questions', '10 questions', '10 أسئلة'], back: ['Previous', 'Précédente', 'السابق'], quit: ['Close', 'Fermer', 'إغلاق'],
    of: ['Question {a} of {b}', 'Question {a} sur {b}', 'السؤال {a} من {b}'], next: ['Next: {n}', 'Suivant : {n}', 'التالي: {n}'], portrait: ['My portrait', 'Mon portrait', 'صورتي'],
    again: ['Take it again', 'Recommencer', 'أعد الاختبار'], tip: ['To try', 'À essayer', 'جرّب'], all: ['The questionnaires', 'Les questionnaires', 'الاستبيانات'],
    none: ['Your portrait is empty for now. Each questionnaire opens one petal.', 'Ton portrait est vide pour l’instant. Chaque questionnaire ouvre un pétale.', 'صورتك فارغة الآن. كل استبيان يفتح بتلة.'],
    some: ['{a} of {b} petals are open. A long petal leans to the right of its line, a short one to the left.', '{a} pétales ouverts sur {b}. Un long pétale penche vers la droite de sa ligne, un petit vers la gauche.', 'تفتّحت {a} من {b} بتلات. البتلة الطويلة تميل إلى الطرف الثاني من خطها، والقصيرة إلى الأول.'],
    full: ['All your petals are open. What stands out most in you:', 'Tous tes pétales sont ouverts. Ce qui ressort le plus chez toi :', 'تفتّحت كل بتلاتك. أبرز ما فيك:'],
    flower: ['Your portrait as a flower', 'Ton portrait en forme de fleur', 'صورتك على شكل زهرة'],
    hi: ['Hello {n}', 'Bonjour {n}', 'مرحبًا {n}'], asPlay: ['Same account as Play!', 'Même compte que Play!', 'نفس حساب Play!'],
    guest: ['No account yet', 'Pas encore de compte', 'لا حساب بعد'], here: ['Your answers stay on this phone or computer.', 'Tes réponses restent sur cet appareil.', 'إجاباتك تبقى على هذا الجهاز.'],
    mk: ['Create my Play! account', 'Créer mon compte Play!', 'أنشئ حسابي في Play!'],
    g: ['Continue with Google', 'Continuer avec Google', 'المتابعة باستخدام Google'], gs: ['Sync with Google', 'Synchroniser avec Google', 'المزامنة مع Google'], gok: ['Saved in {n}', 'Sauvegardé dans {n}', 'محفوظ في {n}'],
    gwhy: ['Connect Google to find them on your other devices, with your Play! account. They go into your own Google Drive, not to this site.', 'Connecte Google pour les retrouver sur tes autres appareils, avec ton compte Play!. Elles vont dans ton propre Google Drive, pas sur ce site.', 'اربط Google لتجدها على أجهزتك الأخرى مع حسابك في Play!. تُحفظ في Google Drive الخاص بك لا في هذا الموقع.'],
    gbad: ['Google could not be connected. Nothing is lost: try again.', 'La connexion à Google n’a pas abouti. Rien n’est perdu : réessaie.', 'تعذّر الاتصال بـ Google. لم يضع شيء: حاول مجددًا.'], gwait: ['Connecting to Google…', 'Connexion à Google…', 'جارٍ الاتصال بـ Google…'],
    erase: ['Erase my answers', 'Effacer mes réponses', 'امسح إجاباتي'], sure: ['Erase all your answers and your portrait?', 'Effacer toutes tes réponses et ton portrait ?', 'هل تريد مسح كل إجاباتك وصورتك؟']
  };
  function li() { try { var i = LANGS.indexOf(localStorage.getItem('kbk-lang')); return i < 0 ? 0 : i; } catch (e) { return 0; } }
  function x(a) { return a[li()]; }
  function t(k, o) { return x(W[k]).replace(/\{(\w)\}/g, function (m, n) { return o[n]; }); }
  function el(tag, cls, txt, kids) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; (kids || []).forEach(function (k) { if (k) n.appendChild(k); }); return n; }
  function btn(cls, txt, fn) { var b = el('button', cls, txt); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function svg(tag, at, kids) { var n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (var k in at) n.setAttribute(k, at[k]); (kids || []).forEach(function (c) { n.appendChild(c); }); return n; }
  function icon(q) { var s = el('span', 'psy-ic'); s.setAttribute('aria-hidden', 'true'); s.appendChild(svg('svg', { viewBox: '0 0 24 24' }, [svg('path', { d: q.i })])); return s; }
  function read(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }

  // ---- Answers: { a: { id: [10 × 0–5] }, t: { id: time of the last answer }, reset: time of the last erasing }
  function account() { var a = read(ARENA); return a && a.k && a.n ? a : null; }
  function key() { var a = account(); return 'kbk-psy-v1' + (a ? ':' + a.k : ''); }
  function clean(o) {
    var r = { a: {}, t: {}, reset: o && +o.reset || 0 };
    if (o && o.a) T.forEach(function (q) {
      var v = o.a[q.id], at = o.t && +o.t[q.id] || 0;
      if (Array.isArray(v) && v.length === 10 && at > r.reset) { r.a[q.id] = v.map(function (n) { return n >= 1 && n <= 5 ? Math.round(n) : 0; }); r.t[q.id] = at; }
    });
    return r;
  }
  function merge(a, b) { // the latest answers win, questionnaire by questionnaire
    var r = { a: {}, t: {}, reset: Math.max(a.reset, b.reset) };
    [a, b].forEach(function (s) { for (var k in s.a) if (s.t[k] > (r.t[k] || r.reset)) { r.a[k] = s.a[k]; r.t[k] = s.t[k]; } });
    return r;
  }
  var me;
  function open() { // answers given before the account was made join it
    me = clean(read(key()));
    var g = read('kbk-psy-v1'); if (account() && g) { me = merge(me, clean(g)); write(key(), me); try { localStorage.removeItem('kbk-psy-v1'); } catch (e) {} }
  }
  function keep() { write(key(), me); }
  function count(q) { return (me.a[q.id] || []).filter(Boolean).length; }
  function done(q) { return count(q) === 10; }
  function score(q) { var s = 0; q.q.forEach(function (p, i) { s += p[0] * (me.a[q.id][i] - 3); }); return Math.round(50 + s * 2.5); } // 0 = first pole, 100 = second
  function band(q) { var s = score(q); return q.r[s < 40 ? 0 : s > 60 ? 2 : 1]; }

  // ---- Google
  var mail = read('kbk-psy-google') || '', gState = '', saving = Promise.resolve();
  function bundle() { return { v: 1, psy: me, arena: account() }; }
  function push() { if (G.on && G.connected()) saving = saving.then(function () { return G.save(FILE, bundle()); }).catch(function () { gState = 'bad'; paintAcc(); }); }
  function google() {
    gState = 'wait'; paintAcc();
    G.connect().then(function (m) { mail = m; return G.load(FILE); }).then(function (o) {
      if (o && o.arena && o.arena.k && o.arena.priv && !account()) write(ARENA, o.arena); // his Play! account comes back with the answers
      open(); if (o) me = merge(me, clean(o.psy)); keep(); write('kbk-psy-google', mail);
      return G.save(FILE, bundle());
    }).then(function () { gState = ''; if (view === 'home') home(); else paintAcc(); }, function () { gState = 'bad'; paintAcc(); });
  }
  var acc = el('div', 'psy-acc');
  function gBtn(txt) {
    var b = btn('psy-g', '', google), i = svg('svg', { viewBox: '0 0 48 48', 'aria-hidden': 'true' });
    [['#EA4335', 'M24 9.500c3.540 0 6.710 1.220 9.210 3.600l6.850-6.850C35.900 2.380 30.470 0 24 0 14.620 0 6.510 5.380 2.560 13.220l7.980 6.190C12.430 13.720 17.740 9.500 24 9.500z'], ['#4285F4', 'M46.980 24.550c0-1.570-.15-3.090-.38-4.550H24v9.020h12.940c-.58 2.960-2.260 5.480-4.780 7.180l7.730 6c4.510-4.180 7.090-10.360 7.090-17.650z'], ['#FBBC05', 'M10.530 28.590c-.48-1.450-.76-2.990-.76-4.590s.27-3.140.76-4.590l-7.980-6.190C.92 16.460 0 20.120 0 24c0 3.880.92 7.540 2.560 10.780l7.970-6.190z'], ['#34A853', 'M24 48c6.480 0 11.930-2.130 15.890-5.810l-7.730-6c-2.150 1.450-4.920 2.300-8.160 2.300-6.260 0-11.570-4.220-13.470-9.910l-7.980 6.190C6.510 42.620 14.620 48 24 48z']].forEach(function (p) { i.appendChild(svg('path', { fill: p[0], d: p[1] })); });
    b.appendChild(i); b.appendChild(el('span', '', txt)); return b;
  }
  function paintAcc() {
    var a = account(), on = G.on && G.connected() && !gState; acc.textContent = '';
    var av = el('span', 'psy-av', a ? a.a : '✿'); av.setAttribute('aria-hidden', 'true'); acc.appendChild(av);
    acc.appendChild(el('div', 'psy-who', null, [el('b', '', a ? t('hi', { n: a.n }) : t('guest')), a ? el('small', '', t('asPlay')) : null,
      el('p', '', gState === 'bad' ? t('gbad') : on ? t('gok', { n: mail }) : G.on ? t('gwhy') : t('here'))]));
    if (gState === 'wait') { var w = el('p', 'psy-gw', t('gwait')); acc.appendChild(w); if (window.KBKProgress) KBKProgress.on(w, 'psy-google', 6000, { lang: LANGS[li()] }); }
    else if (G.on && !on) acc.appendChild(gBtn(t(mail ? 'gs' : 'g')));
    else if (!G.on && !a) { var l = el('a', 'btn outline', t('mk')); l.href = '/play/#arena'; acc.appendChild(l); }
  }

  // ---- The flower
  function petal(len, w) { return 'M0-16C' + w + ' ' + (-len * .42) + ' ' + w + ' ' + (-len * .8) + ' 0 ' + (-len) + 'C' + (-w) + ' ' + (-len * .8) + ' ' + (-w) + ' ' + (-len * .42) + ' 0-16Z'; }
  function flower() {
    var n = T.length, k = T.filter(done).length, s = svg('svg', { viewBox: '-150 -150 300 300', class: 'psy-flower', role: 'img', 'aria-label': t('flower') });
    [70, 105, 140].forEach(function (r) { s.appendChild(svg('circle', { r: r, class: 'ring' })); });
    T.forEach(function (q, i) {
      var g = svg('g', { transform: 'rotate(' + (i * 360 / n) + ')' }), ok = done(q), len = ok ? 62 + score(q) * .78 : 62, d = petal(len, ok ? 6 + len * .2 : 20), p = svg('path', { d: d, class: ok ? 'on' : 'off' });
      if (ok) { p.style.fill = q.c; p.style.stroke = q.c; p.style.animationDelay = i * 70 + 'ms'; }
      p.appendChild(svg('title', {}, [document.createTextNode(x(q.n) + (ok ? ' · ' + x(band(q)[0]) : ''))])); g.appendChild(p); s.appendChild(g);
    });
    s.appendChild(svg('circle', { r: 25, class: 'heart' }));
    var c = svg('text', { class: 'num', y: 6, 'text-anchor': 'middle', direction: 'ltr' }); c.textContent = k + '/' + n; s.appendChild(c); return s;
  }
  function line(q) {
    var s = score(q), b = el('div', 'psy-line'), tr = el('span', 'psy-track'), d = el('i'); b.style.setProperty('--c', q.c);
    d.style.insetInlineStart = s + '%'; tr.appendChild(d); tr.setAttribute('aria-hidden', 'true');
    b.appendChild(el('span', s < 50 ? 'on' : '', x(q.p[0]))); b.appendChild(tr); b.appendChild(el('span', s > 50 ? 'on' : '', x(q.p[1]))); return b;
  }

  // ---- Screens
  var box = el('div', 'psy-box'), view = '', cur = null, at = 0, lock = 0;
  root.appendChild(acc); root.appendChild(box);
  function show(name, kids, move) {
    view = name; clearTimeout(lock); lock = 0; box.textContent = ''; kids.forEach(function (k) { if (k) box.appendChild(k); });
    box.classList.remove('in'); void box.offsetWidth; box.classList.add('in'); acc.hidden = name === 'quiz';
    if (move) { var h = document.querySelector('.site-header'), y = (name === 'home' ? root : box).getBoundingClientRect().top + scrollY - (h ? h.offsetHeight : 0) - 14; if (scrollY > y || name !== 'quiz' || !at) scrollTo(0, y); var f = box.querySelector('[data-f]'); if (f) f.focus({ preventScroll: true }); }
  }
  function goTo(h) { if (location.hash.slice(1) === h) route(true); else location.hash = h; }

  function home(move) {
    cur = null; paintAcc();
    var ok = T.filter(done), txt = el('div', 'psy-sum');
    var h = el('h2', '', t('portrait')); txt.appendChild(h);
    txt.appendChild(el('p', '', !ok.length ? t('none') : ok.length < T.length ? t('some', { a: ok.length, b: T.length }) : t('full')));
    if (ok.length === T.length) {
      var ul = el('ul', 'psy-top');
      ok.slice().sort(function (a, b) { return Math.abs(score(b) - 50) - Math.abs(score(a) - 50); }).slice(0, 3).forEach(function (q) { var l = el('li', '', null, [icon(q), el('b', '', x(band(q)[0])), el('small', '', x(q.n))]); l.style.setProperty('--c', q.c); ul.appendChild(l); });
      txt.appendChild(ul);
    }
    var hero = el('section', 'psy-hero', null, [flower(), txt]);
    var grid = el('div', 'psy-grid');
    T.forEach(function (q) {
      var c = count(q), d = c === 10, b = btn('psy-card' + (d ? ' done' : ''), '', function () { goTo(q.id); }); b.style.setProperty('--c', q.c);
      b.appendChild(icon(q)); b.appendChild(el('b', '', x(q.n)));
      b.appendChild(el('span', 'psy-say', d ? x(band(q)[0]) : x(q.s)));
      if (d) b.appendChild(line(q));
      b.appendChild(el('span', 'psy-go', d ? t('see') : c ? t('go') + ' · ' + c + '/10' : t('start') + ' · ' + t('q10')));
      grid.appendChild(b);
    });
    var er = Object.keys(me.a).length ? btn('psy-erase', t('erase'), function () { if (!confirm(t('sure'))) return; me = { a: {}, t: {}, reset: Date.now() }; keep(); push(); home(true); }) : null;
    show('home', [hero, el('h2', '', t('all')), grid, er], move);
  }

  function quiz(move) {
    var q = cur, a = me.a[q.id] || [], v = a[at] || 0, p = q.q[at];
    var bar = el('div', 'psy-steps'); bar.setAttribute('aria-hidden', 'true');
    for (var i = 0; i < 10; i++) bar.appendChild(el('i', i < at ? 'on' : i === at ? 'now' : ''));
    var head = el('div', 'psy-qh', null, [icon(q), el('b', '', x(q.n)), btn('psy-x', t('quit'), function () { goTo(''); })]);
    var ask = el('p', 'psy-q', x(p.slice(1))); ask.tabIndex = -1; ask.setAttribute('data-f', ''); ask.id = 'psy-q';
    var opts = el('div', 'psy-opts'); opts.setAttribute('role', 'group'); opts.setAttribute('aria-labelledby', 'psy-q');
    W.scale.forEach(function (s, i) {
      var b = btn('psy-opt', '', function () { pick(i + 1, b); }); b.setAttribute('aria-pressed', String(v === i + 1));
      var m = el('i', 'm' + i); m.setAttribute('aria-hidden', 'true'); b.appendChild(m); b.appendChild(el('span', '', x(s))); opts.appendChild(b);
    });
    var back = btn('psy-back', t('back'), function () { at--; quiz(true); }); back.disabled = !at;
    var c = el('section', 'psy-quiz', null, [head, bar, el('p', 'psy-n', t('of', { a: at + 1, b: 10 })), ask, opts, back]); c.style.setProperty('--c', q.c);
    show('quiz', [c], move);
  }
  function pick(n, b) {
    if (lock) return;
    var q = cur; if (!me.a[q.id]) me.a[q.id] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
    me.a[q.id][at] = n; me.t[q.id] = Date.now(); keep();
    Array.prototype.forEach.call(b.parentNode.children, function (o) { o.setAttribute('aria-pressed', String(o === b)); });
    lock = setTimeout(function () { // the choice is seen for a moment, then the next one comes by itself
      lock = 0; if (cur !== q) return;
      if (at < 9) { at++; quiz(true); } else { at = me.a[q.id].indexOf(0); if (at > -1) quiz(true); else { push(); result(true); } }
    }, 260);
  }
  function result(move) {
    var q = cur, r = band(q), i = T.indexOf(q), nx = null;
    for (var k = 1; k < T.length && !nx; k++) if (!done(T[(i + k) % T.length])) nx = T[(i + k) % T.length];
    var h = el('h2', '', x(r[0])); h.tabIndex = -1; h.setAttribute('data-f', '');
    var tip = el('p', 'psy-tip', null, [el('b', '', t('tip')), document.createTextNode(x(r[2]))]);
    var acts = el('div', 'btns', null, [nx ? btn('btn', t('next', { n: x(nx.n) }), function () { goTo(nx.id); }) : null, btn(nx ? 'btn outline' : 'btn', t('portrait'), function () { goTo(''); }),
      btn('psy-back', t('again'), function () { delete me.a[q.id]; delete me.t[q.id]; keep(); at = 0; quiz(true); })]);
    var c = el('section', 'psy-res', null, [el('div', 'psy-rt', null, [el('p', 'psy-n', x(q.n)), h, line(q), el('p', 'psy-txt', x(r[1])), tip, acts]), flower()]); c.style.setProperty('--c', q.c);
    paintAcc(); show('result', [c], move);
  }
  function route(move) {
    var id = location.hash.slice(1); cur = T.filter(function (q) { return q.id === id; })[0] || null;
    if (!cur) return home(move);
    if (done(cur)) return result(move);
    at = Math.max(0, (me.a[cur.id] || [0]).indexOf(0)); quiz(move);
  }
  function paint() { root.lang = LANGS[li()]; root.dir = li() === 2 ? 'rtl' : 'ltr'; if (view === 'quiz') quiz(); else if (view === 'result') result(); else if (view) home(); paintAcc(); }

  addEventListener('hashchange', function () { route(true); });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-gt-lang]')) setTimeout(paint, 40); });
  addEventListener('storage', function (e) { if (e.key === 'kbk-lang') paint(); else if (e.key === ARENA || e.key === key()) { open(); if (view !== 'quiz') paint(); } });
  addEventListener('pageshow', function (e) { if (e.persisted) { open(); paint(); } });
  open(); paint(); route(false); if (G.on) G.ready();
})();
