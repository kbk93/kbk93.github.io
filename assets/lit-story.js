// Literature: one page per novel (/literature/<country>/<writer>/<slug>/), read like a book, the same
// way as القرآن حكاية (assets/quran-story.js): the novel is cut into its own parts
// (parts, books, chapters…), and for each part an AI retells what happens there as
// one detailed, flowing story, easy for a 16-year-old to follow. The parts follow
// each other without titles, like the pages of a book; the next one is written by
// itself when the reader gets near the end, then come the key ideas of the novel.
// Everything runs in the visitor's browser, nothing is written in the repo:
//   - The book (title, author, parts) is in the page itself (<script id="lit-data">),
//     written by build/build.py from build/data/literature.json.
//   - en.wikipedia.org (public API): the plot summary of the novel, given to the AI
//     as a reminder so that it sticks to the real story. Kept in this browser.
//   - assets/free-ai.js: free AIs, without account or credit, write each part in the
//     language picked with EN / FR / عربي.
//   - Written parts and the reading place (bookmark) stay in this browser
//     (localStorage). When the browser is full, the oldest parts are forgotten.
// Address: #3 starts the book at part 3.
(function () {
  var box = document.getElementById('lit-app');
  var dataEl = document.getElementById('lit-data');
  if (!box || !dataEl) return;
  var D;
  try { D = JSON.parse(dataEl.textContent); } catch (e) { return; }
  var B = D.book;

  var KEY = 'kbk-lit1'; // parts: kbk-lit1:<lang>:<book>:<part number>
  var T = {
    loading: { ar: 'جارٍ التحميل…', en: 'Loading…', fr: 'Chargement…' },
    retry: { ar: 'أعد المحاولة', en: 'Try again', fr: 'Réessayer' },
    parts: { ar: 'أقسام', en: 'parts', fr: 'parties' },
    of: { ar: 'من', en: 'of', fr: 'sur' },
    start: { ar: 'ابدأ القراءة', en: 'Start reading', fr: 'Commencer la lecture' },
    resume: { ar: 'تابع من', en: 'Continue from', fr: 'Reprendre à' },
    fromStart: { ar: 'من البداية', en: 'From the beginning', fr: 'Depuis le début' },
    goTo: { ar: 'انتقل إلى:', en: 'Go to:', fr: 'Aller à :' },
    tellNote: {
      ar: 'تُقرأ الرواية ككتاب: كل قسم بترتيبه، يُروى بالتفصيل في حكاية متّصلة سهلة الفهم. مجانًا وبلا حساب.',
      en: 'The novel reads like a book: every part in order, retold in detail as one flowing, easy story. Free, no account needed.',
      fr: 'Le roman se lit comme un livre : chaque partie dans l’ordre, racontée en détail comme une histoire continue et facile à suivre. Gratuit, sans compte.'
    },
    writingNow: { ar: 'قصتك تُكتب الآن', en: 'Your story is being written', fr: 'Votre récit s’écrit…' },
    writingWhy: { ar: 'يكتب ذكاء اصطناعي هذا القسم لك. سيظهر النص هنا وحده.', en: 'An AI is writing this part for you. The text will appear here by itself.', fr: 'Une IA écrit cette partie pour vous. Le texte s’affichera ici tout seul.' },
    failed: { ar: 'لم يُكتب هذا القسم. أعد المحاولة بعد قليل.', en: 'This part could not be written. Try again in a moment.', fr: 'Cette partie n’a pas pu être écrite. Réessayez dans un instant.' },
    busy: { ar: 'خدمات الذكاء الاصطناعي المجانية مشغولة الآن، نعيد المحاولة تلقائيًا…', en: 'The free AIs are all busy, trying again by itself…', fr: 'Les IA gratuites sont toutes occupées, je réessaie tout seul…' },
    listen: { ar: 'استمع', en: 'Listen', fr: 'Écouter' },
    pause: { ar: 'إيقاف مؤقت', en: 'Pause', fr: 'Pause' },
    stop: { ar: 'إيقاف', en: 'Stop', fr: 'Arrêter' },
    bookW: { ar: 'الرواية', en: 'Book', fr: 'Livre' },
    partW: { ar: 'القسم', en: 'Part', fr: 'Partie' },
    noVoice: { ar: 'هذا المتصفح لا يستطيع القراءة بصوت عالٍ.', en: 'This browser cannot read aloud.', fr: 'Ce navigateur ne sait pas lire à voix haute.' },
    cont: { ar: 'تابع القراءة', en: 'Keep reading', fr: 'Continuer la lecture' },
    earlier: { ar: 'اقرأ ما قبل هذا القسم', en: 'Read what comes before', fr: 'Lire ce qui précède' },
    end: { ar: 'نهاية الرواية', en: 'The end', fr: 'Fin du roman' },
    points: { ar: 'الأفكار الرئيسية', en: 'Key ideas', fr: 'Idées clés' },
    pointsWait: { ar: 'نكتب الأفكار الرئيسية…', en: 'Writing the key ideas…', fr: 'Écriture des idées clés…' },
    note: {
      ar: 'حكاية مبسّطة كتبها ذكاء اصطناعي. ليست الرواية نفسها ولا تُغني عنها، وقد تخطئ في بعض التفاصيل: اقرأ الكتاب الأصلي إن استطعت.',
      en: 'A simplified retelling written by an AI. It is not the novel itself and does not replace it, and it can get details wrong: read the real book if you can.',
      fr: 'Un récit simplifié écrit par une IA. Ce n’est pas le roman lui-même et il ne le remplace pas, et il peut se tromper sur des détails : lisez le vrai livre si vous le pouvez.'
    },
    // Books of ideas ("essay": true), e.g. The Prince
    tellNoteE: {
      ar: 'يُقرأ الكتاب قسمًا بعد قسم: كل فكرة مشروحة بالتفصيل وبكلمات سهلة، مع أمثلتها الحقيقية. مجانًا وبلا حساب.',
      en: 'Read the book part after part: every idea explained in detail and in easy words, with its real examples. Free, no account needed.',
      fr: 'Le livre se lit partie après partie : chaque idée expliquée en détail et avec des mots simples, avec ses vrais exemples. Gratuit, sans compte.'
    },
    endE: { ar: 'نهاية الكتاب', en: 'The end', fr: 'Fin du livre' },
    noteE: {
      ar: 'شرح مبسّط كتبه ذكاء اصطناعي. ليس الكتاب نفسه ولا يُغني عنه، وقد يخطئ في بعض التفاصيل: اقرأ الكتاب الأصلي إن استطعت.',
      en: 'A simplified version written by an AI. It is not the book itself and does not replace it, and it can get details wrong: read the real book if you can.',
      fr: 'Une version simplifiée écrite par une IA. Ce n’est pas le livre lui-même et elle ne le remplace pas, et elle peut se tromper sur des détails : lisez le vrai livre si vous le pouvez.'
    },
    prev: { ar: 'الرواية السابقة', en: 'Previous book', fr: 'Livre précédent' },
    next: { ar: 'الرواية التالية', en: 'Next book', fr: 'Livre suivant' },
    // Names of the parts of a novel
    P: { ar: 'الجزء', en: 'Part', fr: 'Partie' },
    B: { ar: 'الكتاب', en: 'Book', fr: 'Livre' },
    C: { ar: 'الفصل', en: 'Chapter', fr: 'Chapitre' },
    Cs: { ar: 'الفصول', en: 'Chapters', fr: 'Chapitres' },
    V: { ar: 'المجلد', en: 'Volume', fr: 'Tome' },
    E: { ar: 'الخاتمة', en: 'Epilogue', fr: 'Épilogue' }
  };
  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return AR_DIGITS[d]; }); }
  function num(n) { return L === 'ar' ? arNum(n) : String(n); }

  function lang() {
    try { var v = localStorage.getItem('kbk-lang'); if (v === 'en' || v === 'fr' || v === 'ar') return v; } catch (e) {}
    return 'en';
  }
  var L = lang();
  var LI = { en: 0, fr: 1, ar: 2 };
  function t(k) { return T[k][L]; }
  function te(k) { return t(B.essay ? k + 'E' : k); }
  function tx(arr) { return arr[LI[L]] || arr[0]; } // [en, fr, ar]

  // "P3" Part 3 · "B5" Book 5 · "C7" Chapter 7 · "C1-4" Chapters 1–4 ·
  // "V1P2" Volume 1, Part 2 · "E" Epilogue · "E1" Epilogue, part 1 · [en, fr, ar] a name
  function partName(code, l) {
    var keep = L;
    if (l) L = l;
    var out;
    if (Array.isArray(code)) out = tx(code);
    else {
      var m;
      if ((m = code.match(/^V(\d+)P(\d+)$/))) out = t('V') + ' ' + num(m[1]) + ' · ' + t('P') + ' ' + num(m[2]);
      else if ((m = code.match(/^C(\d+)-(\d+)$/))) out = t('Cs') + ' ' + num(m[1]) + '–' + num(m[2]);
      else if ((m = code.match(/^E(\d+)$/))) out = t('E') + ' · ' + num(m[1]);
      else if (code === 'E') out = t('E');
      else if ((m = code.match(/^([PBC])(\d+)$/))) out = t(m[1]) + ' ' + num(m[2]);
      else out = code;
    }
    L = keep;
    return out;
  }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    n.setAttribute('translate', 'no');
    return n;
  }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsRaw(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  // Parts: when the browser storage is full, forget the oldest ones and try again
  function lsSave(k, v) {
    var idx = lsGet(KEY + '-idx') || [];
    idx = idx.filter(function (x) { return x !== k; });
    idx.push(k);
    for (var i = 0; i < 60; i++) {
      if (lsRaw(k, v) && lsRaw(KEY + '-idx', idx)) return;
      var old = idx.shift();
      if (!old || old === k) return;
      try { localStorage.removeItem(old); } catch (e) {}
    }
  }
  function dirOf(node) { node.setAttribute('dir', L === 'ar' ? 'rtl' : 'ltr'); node.setAttribute('lang', L); }
  var BM = 'kbk-lit-bm'; // reading place per book: number of the part reached (1…)
  function bmGet() { return +(lsGet(BM) || {})[B.slug] || 0; }
  function bmSet(a) { var b = lsGet(BM) || {}; b[B.slug] = a; lsRaw(BM, b); }

  var N = B.parts.length;
  var player = null;
  var run = 0;

  // ---- Wikipedia plot summary of the novel (a reminder for the AI, kept in this browser)
  var WK = 'kbk-lit-wiki:' + B.slug;
  var plotP = null;
  function plot() {
    if (plotP) return plotP;
    var had = lsGet(WK);
    if (had && had.s) return (plotP = Promise.resolve(had.s));
    var api = 'https://en.wikipedia.org/w/api.php?format=json&origin=*&action=parse&redirects=1&page=' + encodeURIComponent(B.wiki);
    plotP = fetch(api + '&prop=sections').then(function (r) { return r.json(); }).then(function (j) {
      var secs = (j.parse && j.parse.sections) || [];
      var s = secs.filter(function (x) { return x.toclevel === 1 && /plot|synopsis|summary/i.test(x.line); })[0];
      // No plot section: the introduction of the article, better than nothing
      return fetch(api + '&prop=text&section=' + (s ? s.index : 0)).then(function (r) { return r.json(); }).then(function (j2) {
        var h = (j2.parse && j2.parse.text && j2.parse.text['*']) || '';
        var doc = new DOMParser().parseFromString(h, 'text/html');
        doc.querySelectorAll('sup, .mw-editsection, style, table, .hatnote, .reference, figure').forEach(function (x) { x.remove(); });
        var out = [];
        doc.querySelectorAll('h2, h3, h4, p, li').forEach(function (x) {
          var s2 = x.textContent.replace(/\s+/g, ' ').trim();
          if (s2) out.push(/^H/.test(x.tagName) ? '## ' + s2 : s2);
        });
        var txt = out.join('\n').slice(0, 14000);
        if (txt) lsRaw(WK, { s: txt });
        return txt;
      });
    }).catch(function () { plotP = null; return ''; });
    return plotP;
  }

  // ---- The real text of a part, when the book is in the public domain on Wikisource
  // ("source" in literature.json). Read live, kept for this visit only.
  var srcP = {};
  function source(p) {
    if (!B.source) return Promise.resolve('');
    if (srcP[p]) return srcP[p];
    var api = 'https://' + B.source.site + '/w/api.php?format=json&origin=*&action=parse&redirects=1&prop=text&page=';
    return (srcP[p] = Promise.all(B.source.pages[p].map(function (pg) {
      return fetch(api + encodeURIComponent(pg)).then(function (r) { return r.json(); }).then(function (j) {
        var doc = new DOMParser().parseFromString(j.parse.text['*'], 'text/html');
        doc.querySelectorAll('.ws-noexport, .ws-header, style, sup, .reference, .references, .wst-center').forEach(function (x) { x.remove(); });
        var out = [];
        doc.querySelectorAll('p').forEach(function (x) { var l = x.textContent.replace(/\s+/g, ' ').trim(); if (l) out.push(l); });
        return '## ' + pg.split('/').pop() + '\n' + out.join('\n');
      });
    })).then(function (a) { return a.join('\n').slice(0, 26000); }).catch(function () { delete srcP[p]; return ''; }));
  }

  // ---- The book
  function draw(startPart) {
    var my = ++run;
    if (player) { player.close(); player = null; }
    box.textContent = '';
    dirOf(box);

    var head = el('div', 'qs-head');
    head.appendChild(el('p', 'qs-meta', tx(B.author) + ' · ' + (B.when ? tx(B.when) : num(B.year)) + ' · ' + num(N) + ' ' + t('parts')));
    var prog = el('div', 'qs-prog');
    var progBar = el('i');
    prog.appendChild(progBar);
    var progTxt = el('small', 'qs-prog-txt');
    head.appendChild(prog);
    head.appendChild(progTxt);
    box.appendChild(head);
    function showProgress(a) {
      progBar.style.width = Math.round(100 * a / N) + '%';
      progTxt.textContent = a ? partName(B.parts[a - 1]) + ' · ' + num(a) + ' ' + t('of') + ' ' + num(N) : '';
    }
    showProgress(bmGet());

    var tools = el('div', 'qs-tools');
    var lab = el('label', 'qs-goto');
    lab.appendChild(el('span', '', t('goTo') + ' '));
    var sel = el('select');
    B.parts.forEach(function (c, i) { var o = el('option', '', partName(c)); o.value = i; sel.appendChild(o); });
    lab.appendChild(sel);
    tools.appendChild(lab);
    box.appendChild(tools);
    var book = el('div', 'qs-book');
    box.appendChild(book);
    sel.addEventListener('change', function () { reader(+sel.value, true); });

    var nav = el('div', 'qs-nav');
    if (D.prev) { var p = el('a', 'qs-step', t('prev') + ' · ' + tx(D.prev.title)); p.href = D.prev.url || '/literature/' + D.prev.slug + '/'; nav.appendChild(p); }
    else nav.appendChild(el('span'));
    if (D.next) { var x = el('a', 'qs-step next', t('next') + ' · ' + tx(D.next.title)); x.href = D.next.url || '/literature/' + D.next.slug + '/'; nav.appendChild(x); }

    // First screen: start, or continue where the reader stopped
    var bm = bmGet();
    var any = B.parts.some(function (c, i) { return lsGet(partKey(i)); });
    if (startPart) reader(startPart - 1, true);
    else if (any || bm) {
      var w = el('div', 'qs-ask');
      if (bm && bm <= N) {
        var r = el('button', 'btn qs-go', t('resume') + ' ' + partName(B.parts[bm - 1]));
        r.type = 'button';
        r.addEventListener('click', function () { reader(bm - 1, true); });
        w.appendChild(r);
      }
      var f = el('button', 'btn outline qs-go', t('fromStart'));
      f.type = 'button';
      f.addEventListener('click', function () { reader(0, true); });
      w.appendChild(f);
      book.appendChild(w);
    } else {
      var w2 = el('div', 'qs-ask');
      w2.appendChild(el('p', 'qs-muted', te('tellNote')));
      var go = el('button', 'btn qs-go', t('start'));
      go.type = 'button';
      go.addEventListener('click', function () { reader(0, true); });
      w2.appendChild(go);
      book.appendChild(w2);
    }
    KBKAI.ready();
    plot();

    // ---- The book itself, from part p0
    function reader(p0, clicked) {
      var mine = ++run;
      my = mine;
      sel.value = p0;
      book.textContent = '';
      var next = p0, busy = false, ended = false, stuck = false, jumpTo = clicked && p0 > 0 ? p0 : -1;
      if (p0 > 0) {
        var up = el('button', 'btn outline qs-earlier', t('earlier'));
        up.type = 'button';
        up.addEventListener('click', function () { reader(p0 - 1, true); });
        book.appendChild(up);
      }
      var foot = el('div', 'qs-foot');
      book.appendChild(foot);
      if (clicked) setTimeout(function () { book.scrollIntoView({ block: 'start' }); }, 30);

      // Bookmark: the last part the reader has scrolled into
      var seen = window.IntersectionObserver ? new IntersectionObserver(function (es) {
        if (mine !== run) return;
        es.forEach(function (e) {
          if (!e.isIntersecting) return;
          var a = +e.target.getAttribute('data-part');
          bmSet(a);
          showProgress(a);
        });
      }, { rootMargin: '0px 0px -70% 0px' }) : null;
      // Near the end of what is written: the next part comes by itself
      var near = window.IntersectionObserver ? new IntersectionObserver(function (es) {
        if (es[0].isIntersecting) more(false);
      }, { rootMargin: '0px 0px 900px 0px' }) : null;
      if (near) near.observe(foot);

      function more(byClick) {
        if (mine !== run || busy || ended) return;
        if (next >= N) return finish();
        var st = lsGet(partKey(next));
        if (st && st.s) { drawPart(next, st); next++; return later(); }
        if (stuck && !byClick) return;          // it failed: only the button tries again
        writePart(next);
      }
      function later() { setTimeout(function () { if (near) { near.unobserve(foot); near.observe(foot); } else more(false); }, 60); }

      function drawPart(p, st) {
        // No title or separator: the parts follow each other like book pages
        var sec = el('section', 'qs-part');
        dirOf(sec);
        sec.id = 'p' + (p + 1);
        st.s.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean).forEach(function (line) {
          var para = el('p', 'qs-x', line);
          para.setAttribute('data-part', p + 1);
          sec.appendChild(para);
          if (seen) seen.observe(para);
        });
        book.insertBefore(sec, foot);
        if (p === jumpTo) { jumpTo = -1; setTimeout(function () { sec.scrollIntoView({ block: 'start' }); }, 30); }
      }

      function writePart(p) {
        busy = true;
        stuck = false;
        foot.textContent = '';
        var wait = KBKProgress({ id: 'book-p', title: t('writingNow'), sub: partName(B.parts[p]), why: t('writingWhy'), est: 35000, lang: L });
        foot.appendChild(wait.node);
        var prevSt = p > 0 ? lsGet(partKey(p - 1)) : null;
        Promise.all([plot(), source(p)]).then(function (r) {
          return (B.essay ? askEssay : ask)(p, prevSt, r[0], function () { wait.busy(t('busy')); }, r[1]);
        }).then(function (st) {
          lsSave(partKey(p), st);
          return wait.done(true).then(function () { return st; });
        }).then(function (st) {
          busy = false;
          if (mine !== run) return;
          foot.textContent = '';
          drawPart(p, st);
          next = p + 1;
          later();
        }).catch(function () {
          busy = false;
          stuck = true;
          if (mine !== run) return;
          foot.textContent = '';
          foot.appendChild(el('p', 'qs-muted', t('failed')));
          var c = el('button', 'btn qs-go', t('retry'));
          c.type = 'button';
          c.addEventListener('click', function () { more(true); });
          foot.appendChild(c);
        });
      }

      function finish() {
        if (ended) return;
        ended = true;
        if (near) near.disconnect();
        bmSet(N);
        showProgress(N);
        foot.textContent = '';
        foot.appendChild(el('p', 'qs-end', '❦ ' + te('end') + ' ❦'));
        var kp = el('div', 'qs-points');
        dirOf(kp);
        foot.appendChild(kp);
        foot.appendChild(el('p', 'qs-note', te('note')));
        foot.appendChild(nav);
        var pk = KEY + ':' + L + ':' + B.slug + ':points';
        var pts = lsGet(pk);
        function show(list) {
          kp.textContent = '';
          kp.appendChild(el('h3', '', t('points')));
          var ul = el('ul');
          list.forEach(function (x) { ul.appendChild(el('li', '', x)); });
          kp.appendChild(ul);
        }
        if (pts && pts.length) return show(pts);
        var wait = KBKProgress({ id: 'book-k', title: t('pointsWait'), est: 15000, lang: L });
        kp.appendChild(wait.node);
        plot().then(askPoints).then(function (list) {
          lsSave(pk, list);
          return wait.done(true).then(function () { return list; });
        }).then(function (list) {
          if (mine === run) show(list);
        }).catch(function () { kp.remove(); });
      }

      more(!!clicked);
      makePlayer();

      // ---- Read aloud (the browser's own voice, free, nothing stored).
      // Reads paragraph after paragraph, follows the text on the screen, and goes
      // on into the next parts as they are written, until the key ideas.
      function makePlayer() {
        if (player) player.close();
        var synth = window.speechSynthesis;
        var bar = el('div', 'qs-player');
        dirOf(bar);
        var playB = el('button', 'qs-pl-play');
        playB.type = 'button';
        var stopB = el('button', 'qs-pl-stop', '■');
        stopB.type = 'button';
        stopB.title = t('stop'); stopB.setAttribute('aria-label', t('stop'));
        bar.appendChild(playB);
        bar.appendChild(stopB);
        document.body.appendChild(bar);
        var info = el('div', 'qs-pl-info');
        dirOf(info);
        info.setAttribute('aria-live', 'polite');
        info.hidden = true;
        document.body.appendChild(info);
        var on = false, cur = null, token = 0, watch = null, saidPart = 0;
        function showWhere(a) {
          info.textContent = '';
          if (!a) return;
          [[t('bookW'), tx(B.title)], [t('partW'), partName(B.parts[a - 1])]].forEach(function (x) {
            var c = el('span', 'qs-pl-chip');
            c.appendChild(el('small', '', x[0]));
            c.appendChild(el('b', '', x[1]));
            info.appendChild(c);
          });
        }
        var LC = { ar: 'ar-SA', fr: 'fr-FR', en: 'en-US' }[L];
        // The voice of the main country first (France for French, Saudi Arabia
        // for Arabic, US for English), never Quebec French when another exists
        function voice() {
          var vs = synth ? synth.getVoices() : [];
          var want = LC.toLowerCase();
          function code(v) { return (v.lang || '').toLowerCase().replace('_', '-'); }
          function good(v) { return /google|natural|neural|premium|enhanced/i.test(v.name); }
          function best(list) { return list.filter(good)[0] || list[0] || null; }
          var exact = vs.filter(function (v) { return code(v) === want; });
          if (exact.length) return best(exact);
          var mine2 = vs.filter(function (v) { return code(v).indexOf(L) === 0; });
          if (L === 'fr') {
            var notCA = mine2.filter(function (v) { return code(v) !== 'fr-ca' && !/canad|qu[ée]b/i.test(v.name); });
            if (notCA.length) mine2 = notCA;
          }
          return best(mine2);
        }
        function show() {
          playB.textContent = on ? '❚❚ ' + t('pause') : '▶ ' + t('listen');
          stopB.hidden = !on && !cur;
          info.hidden = !(on || cur) || !info.firstChild;
        }
        show();
        function paras() { return Array.prototype.slice.call(book.querySelectorAll('.qs-x, .qs-points li')); }
        function firstVisible() {
          var all = paras();
          for (var i = 0; i < all.length; i++) { var r = all[i].getBoundingClientRect(); if (r.bottom > 90) return all[i]; }
          return all[0] || null;
        }
        function mark(p) {
          book.querySelectorAll('.qs-speaking').forEach(function (x) { x.classList.remove('qs-speaking'); });
          if (p) { p.classList.add('qs-speaking'); p.scrollIntoView({ block: 'center', behavior: 'smooth' }); }
        }
        function nextOf(p) { var all = paras(); var i = all.indexOf(p); return i > -1 ? all[i + 1] || null : null; }
        function chunks(txt) {
          var out = [], buf = '';
          (txt.match(/[^.!?؟…]+[.!?؟…]*\s*/g) || [txt]).forEach(function (sn) {
            if ((buf + sn).length > 220 && buf) { out.push(buf); buf = ''; }
            buf += sn;
          });
          if (buf.trim()) out.push(buf);
          return out;
        }
        function say(p) {
          if (!p) return stopAll();
          cur = p;
          mark(p);
          var my2 = ++token, parts = chunks(p.textContent), k = 0, v = voice();
          // When a new part of the novel begins, the voice first says its name
          var a = +p.getAttribute('data-part') || 0;
          if (a) {
            showWhere(a);
            if (a !== saidPart) { saidPart = a; parts.unshift(partName(B.parts[a - 1]) + '.'); }
          }
          show();
          (function one() {
            if (my2 !== token || !on) return;
            if (k >= parts.length) return after(p, my2);
            var u = new SpeechSynthesisUtterance(parts[k++]);
            u.lang = v ? v.lang.replace('_', '-') : LC;
            if (v) u.voice = v;
            u.rate = 0.95;
            u.onend = function () { if (my2 === token) one(); };
            u.onerror = function (e) { if (my2 === token && e.error !== 'interrupted' && e.error !== 'canceled') one(); };
            synth.speak(u);
          })();
        }
        function after(p, my2) {
          function loading() { return busy || !!foot.querySelector('.qs-points .kb-load'); }
          var nx = nextOf(p);
          if (nx) return say(nx);
          if (ended && !loading()) return stopAll();
          if (!ended && !busy) more(true);
          watch = new MutationObserver(function () {
            if (my2 !== token || !on) return watch.disconnect();
            var n2 = nextOf(p);
            if (n2) { watch.disconnect(); say(n2); }
            else if (ended && !loading()) { watch.disconnect(); stopAll(); }
          });
          watch.observe(book, { childList: true, subtree: true });
        }
        function stopAll() {
          on = false; cur = null; token++; saidPart = 0;
          info.textContent = '';
          if (watch) watch.disconnect();
          if (synth) synth.cancel();
          mark(null);
          show();
        }
        playB.addEventListener('click', function () {
          if (!synth || !window.SpeechSynthesisUtterance) { playB.textContent = t('noVoice'); playB.disabled = true; return; }
          if (on) { on = false; token++; synth.cancel(); if (watch) watch.disconnect(); show(); return; }
          on = true; show();
          synth.cancel();
          say(cur && document.contains(cur) ? cur : firstVisible());
        });
        stopB.addEventListener('click', stopAll);
        if (synth && synth.getVoices().length === 0 && 'onvoiceschanged' in synth) synth.onvoiceschanged = function () {};
        player = { close: function () { stopAll(); bar.remove(); info.remove(); } };
      }
    }
  }

  function partKey(p) { return KEY + ':' + L + ':' + B.slug + ':' + (p + 1); }

  // ---- The free AIs (assets/free-ai.js)
  var LNAME = { ar: 'simple, beautiful Modern Standard Arabic', en: 'English', fr: 'French' };
  function bookLine() {
    return '"' + B.title[0] + '" by ' + B.author[0] + ' (' + B.year + ')';
  }

  function ask(p, prevSt, summary, busy) {
    var before = '';
    if (prevSt && prevSt.s) {
      before = 'The story so far ended with: "' + prevSt.s.slice(-600) + '"\nContinue naturally from there, as the next pages of the same book, without summing up what came before.\n';
    }
    var outline = B.parts.map(function (c, i) { return (i + 1) + '. ' + partName(c, 'en'); }).join(' | ');
    var prompt =
      'You are writing a book that retells the classic ' + (B.kind || 'novel') + ' ' + bookLine() + ' to a 16-year-old reader, as a detailed, flowing story: fun to read, lively and very easy to understand.\n' +
      'Style: simple everyday words and short sentences; explain in a few simple words any difficult word, old custom, ' + (B.hint || 'Russian title or name form (patronymics, nicknames)') + ', or bit of history the reader needs; make the reader see the scenes (what happens, who speaks, what they feel and think); you may talk to the reader directly now and then ("imagine…", "picture this…"). Warm and clear, no slang, no emojis.\n' +
      'Book language: ' + LNAME[L] + '. Write only in that language, never a word of another one; character names in the usual way for that language.\n' +
      'The novel is cut into ' + N + ' parts: ' + outline + '.\n' +
      'Now write part ' + (p + 1) + ' of ' + N + ' only: "' + partName(B.parts[p], 'en') + '" of the novel' + (p === 0 ? ' (the beginning: introduce the setting and the main characters as they appear)' : '') + (p === N - 1 ? ' (the very end of the novel)' : '') + '.\n' + before +
      'Rules:\n' +
      '- Retell what happens in this part of the novel, in order, as one detailed story that flows: every important event, conversation, turn and feeling of this part, woven together, never a list or a summary of summaries.\n' +
      '- Stay faithful to the novel: only characters, events and ideas that are really in it. Do not invent scenes, do not tell what happens in later parts, do not judge the book.\n' +
      '- The reader has not read the novel: your text alone must carry everything. When a character comes back after a long time, remind who they are in a few words.\n' +
      '- 700 to 1000 words: at least 8 full paragraphs of 4 to 6 sentences, each paragraph on its own line. No titles, no headings, no part names, no lists, no markdown, no introduction like "Here is", no conclusion like "In this part".\n' +
      '- If you quote the novel, only a few words.\n' +
      (summary ? '\nReminder of the whole plot, from Wikipedia (it covers all the novel: use only what belongs to this part, together with what you know of the novel):\n' + summary : '') +
      '\n\nWrite the part now, in ' + LNAME[L] + ' only.';
    // The same request for the AIs that take 1000 characters at most
    var short = 'Retell part ' + (p + 1) + ' of ' + N + ', "' + partName(B.parts[p], 'en') + '", of the ' + (B.kind || 'novel').slice(0, 40) + ' ' + bookLine() + ' to a 16-year-old, as one detailed, lively story in ' + LNAME[L] + ' only. ' +
      'Faithful: only what really happens in this part, in order, with the right names; invent nothing, reveal nothing of what comes later. Simple words, short sentences. 600 to 900 words, paragraphs only, no title, no list, no markdown, no introduction or conclusion.' +
      (p > 0 ? ' Previous part: "' + partName(B.parts[p - 1], 'en') + '".' : '');
    // Real facts for this part: the matching piece of the plot
    var room = 960 - short.length;
    if (summary && room > 120) {
      var body = summary.replace(/^## .*$/gm, '').replace(/\s+/g, ' ').trim(), from = Math.floor(Math.max(0, body.length - room) * p / Math.max(1, N - 1));
      short += ' Real plot around here: ' + body.slice(from, from + room);
    }
    return write(prompt, short, busy);
  }
  function write(prompt, short, busy) {
    return KBKAI.write({ prompt: prompt, short: short, lang: L, min: 700, rounds: 4, busy: busy }).then(function (r) {
      var txt = r
        .split('\n').filter(function (l) { return !/^\s*(#|TITLE\s*[:：])/i.test(l); })
        .map(function (l) { return l.replace(/^\s*[-•]\s+/, '').trim(); }).join('\n').trim();
      return { v: 1, s: txt };
    });
  }

  // A book of ideas: each part is explained with its own examples, not told like a plot
  function askEssay(p, prevSt, summary, busy, text) {
    var name = partName(B.parts[p], 'en'), kind = B.kind || 'essay';
    var prompt =
      'You are writing a book that explains the classic ' + kind + ' ' + bookLine() + ' to a 16-year-old reader, in detail: lively, flowing and very easy to understand.\n' +
      'Style: simple everyday words and short sentences; explain in a few simple words any difficult word, ' + (B.hint || 'old custom') + ', or bit of history the reader needs; tell the real examples of the author as little stories (who, where, what happened, what it proves); you may talk to the reader directly now and then. Warm and clear, no slang, no emojis.\n' +
      'Book language: ' + LNAME[L] + '. Write only in that language, never a word of another one; names of people and places in the usual way for that language.\n' +
      'The book is cut into ' + N + ' parts: ' + B.parts.map(function (c, i) { return (i + 1) + '. ' + partName(c, 'en'); }).join(' | ') + '.\n' +
      'Now write part ' + (p + 1) + ' of ' + N + ' only: "' + name + '"' + (p === 0 ? ' (the beginning: say in a few sentences who the author is, when and why he writes, then start)' : '') + (p === N - 1 ? ' (the very end of the book)' : '') + '.\n' +
      (prevSt && prevSt.s ? 'The previous part ended with: "' + prevSt.s.slice(-600) + '"\nContinue naturally from there, without summing up what came before.\n' : '') +
      'Rules:\n' +
      '- Follow the author step by step through this part, in order: every important idea, his reasons, and his examples from history, woven together in one flowing text, never a list.\n' +
      '- Make clear that these are the ideas of the author ("for him…", "he answers…"). Stay faithful: invent no example, no date and no quotation, do not soften or exaggerate what he says, do not give lessons and do not judge the book. Nothing from later parts.\n' +
      '- 700 to 1000 words: at least 8 full paragraphs of 4 to 6 sentences, each paragraph on its own line. No titles, no headings, no part names, no lists, no markdown, no introduction like "Here is", no conclusion like "In this part".\n' +
      '- If you quote the book, only a few words.\n' +
      (text ? '\nThe real text of this part, in an old public-domain translation (your only source for facts and ideas; retell it in your own simple words, do not copy its sentences):\n' + text
        : summary ? '\nReminder of the whole book, from Wikipedia (use only what belongs to this part):\n' + summary : '') +
      '\n\nWrite the part now, in ' + LNAME[L] + ' only.';
    var short = 'Explain part ' + (p + 1) + ' of ' + N + ', "' + name + '", of the ' + kind.slice(0, 40) + ' ' + bookLine() + ' to a 16-year-old, in ' + LNAME[L] + ' only. ' +
      'Faithful: the author\'s ideas in this part, in order, with his own historical examples; invent nothing. Simple words, short sentences. 600 to 900 words, paragraphs only, no title, no list, no markdown.';
    var room = 960 - short.length;
    if (text && room > 120) short += ' His text begins: ' + text.replace(/^## .*$/gm, '').replace(/\s+/g, ' ').trim().slice(0, room);
    return write(prompt, short, busy);
  }

  // Key ideas of the whole novel
  function askPoints(summary) {
    var prompt = 'Write 5 to 8 key ideas of the ' + (B.essay ? B.kind : 'novel') + ' ' + bookLine() + ' for a 16-year-old who has just read it: ' + (B.essay ? 'what the author says about his subject, as his own ideas,' : 'what the novel shows about people and life, and what to keep from it,') + ' one short, simple and lively sentence each, in ' + LNAME[L] + '. ' +
      'Stay faithful to the book. Answer only with the ideas, one per line, each starting with "- ".' +
      (summary ? '\n\nPlot, from Wikipedia:\n' + summary : '');
    var short = 'Write 5 to 8 key ideas of the ' + (B.kind || 'novel').slice(0, 40) + ' ' + bookLine() + ' for a 16-year-old who has just read it: what it shows about people and life, one short, simple, lively sentence each, in ' + LNAME[L] + ' only. Stay faithful to the book. Answer only with the ideas, one per line, each starting with "- ".';
    return KBKAI.write({ prompt: prompt, short: short, lang: L, min: 150, rounds: 2 }).then(function (r) {
      var list = r.split(/\n+/).map(function (l) { return l.replace(/^\s*[-•*\d.)]+\s*/, '').trim(); }).filter(function (l) { return l.length > 8; });
      if (!list.length) throw new Error('empty');
      return list.slice(0, 8);
    });
  }

  // ---- Address: #3 starts at part 3
  function route() {
    var m = location.hash.match(/^#(\d{1,2})$/);
    var p = m ? Math.min(Math.max(+m[1], 1), N) : 0;
    draw(p);
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', function () { if (player) player.close(); });

  // Language picked with EN / FR / عربي: the page is redrawn at once in that language
  document.addEventListener('click', function (e) {
    if (!(e.target.closest && e.target.closest('[data-gt-lang]'))) return;
    setTimeout(function () {
      var l = lang();
      if (l === L) return;
      L = l;
      route();
    }, 40);
  });

  route();
})();
