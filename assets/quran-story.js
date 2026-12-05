// Page القرآن حكاية / Quran as story (/alhamdulillah/quran-story/).
// The 114 surahs as cards. Tap one: it opens on its own (address #18, or #18:30 to
// start at aya 30; the phone's back button returns to the list) and the surah is
// read like a book: a detailed story that retells the ayat together, part after
// part, as one continuous text (the ayat themselves are not shown on this page), passage after passage, then the key points of the surah.
// Everything runs in the visitor's browser, nothing is written in the repo:
//   - api.alquran.cloud: surah list, Quran text (Uthmani) and Tafsir al-Muyassar.
//   - Puter.js (as on Talk now and تفسير القرآن): an AI writes each passage ONLY from
//     al-Muyassar, in the language picked with EN / FR / عربي (free Puter sign-in).
//     The next passage is written by itself when the reader gets near the end.
//   - Written passages and the reading place (bookmark) are kept in this browser
//     (localStorage): the same visitor finds them again without asking the AI.
//     When the browser is full, the oldest passages are forgotten.
(function () {
  var box = document.getElementById('qs-app');
  if (!box) return;

  var API = 'https://api.alquran.cloud/v1/';
  var KEY = 'kbk-qs4';                // passages: kbk-qs4:<lang>:<surah>:<first aya>
  var MAX_AYAT = 10, MAX_CHARS = 5500; // size of one passage
  var T = {
    search: { ar: 'ابحث عن سورة…', en: 'Find a surah…', fr: 'Chercher une sourate…' },
    loading: { ar: 'جارٍ التحميل…', en: 'Loading…', fr: 'Chargement…' },
    error: { ar: 'تعذّر التحميل. تحقّق من الاتصال ثم أعد المحاولة.', en: 'Could not load. Check your connection and try again.', fr: 'Chargement impossible. Vérifiez la connexion et réessayez.' },
    retry: { ar: 'أعد المحاولة', en: 'Try again', fr: 'Réessayer' },
    ayat: { ar: 'آية', en: 'ayat', fr: 'versets' },
    aya: { ar: 'الآية', en: 'Aya', fr: 'Verset' },
    ayatRange: { ar: 'الآيات', en: 'Ayat', fr: 'Versets' },
    of: { ar: 'من', en: 'of', fr: 'sur' },
    meccan: { ar: 'مكية', en: 'Meccan', fr: 'mecquoise' },
    medinan: { ar: 'مدنية', en: 'Medinan', fr: 'médinoise' },
    back: { ar: '→ كل السور', en: '← All surahs', fr: '← Toutes les sourates' },
    start: { ar: 'ابدأ القراءة', en: 'Start reading', fr: 'Commencer la lecture' },
    resume: { ar: 'تابع من الآية', en: 'Continue from aya', fr: 'Reprendre au verset' },
    fromStart: { ar: 'من البداية', en: 'From the beginning', fr: 'Depuis le début' },
    goTo: { ar: 'انتقل إلى:', en: 'Go to:', fr: 'Aller à :' },
    tellNote: {
      ar: 'تُقرأ السورة كالكتاب: كل آية بترتيبها، مع شرحها في حكاية متّصلة، اعتمادًا على تفسير الميسّر وحده. يتطلّب ذلك تسجيل دخول مجاني إلى Puter في المرة الأولى.',
      en: 'The surah reads like a book: every aya in order, explained as one flowing story, based only on Tafsir al-Muyassar. The first time, a free Puter sign-in is needed.',
      fr: 'La sourate se lit comme un livre : chaque verset dans l’ordre, expliqué comme une histoire continue, uniquement à partir du tafsir al-Muyassar. La première fois, une connexion gratuite à Puter est nécessaire.'
    },
    writing: { ar: 'نقرأ التفسير ونكتب هذا المقطع…', en: 'Reading the tafsir and writing this passage…', fr: 'Lecture du tafsir et écriture de ce passage…' },
    failed: { ar: 'لم يُكتب هذا المقطع. أعد المحاولة بعد قليل.', en: 'This passage could not be written. Try again in a moment.', fr: 'Ce passage n’a pas pu être écrit. Réessayez dans un instant.' },
    signin: { ar: 'يجب تسجيل الدخول المجاني إلى Puter لكتابة الشرح. إن لم تظهر النافذة، اسمح بالنوافذ المنبثقة لهذا الموقع ثم أعد المحاولة.', en: 'A free Puter sign-in is needed to write the explanation. If no window opened, allow pop-ups for this site and try again.', fr: 'Une connexion gratuite à Puter est nécessaire pour écrire l’explication. Si aucune fenêtre ne s’est ouverte, autorisez les fenêtres pop-up pour ce site et réessayez.' },
    listen: { ar: 'استمع', en: 'Listen', fr: 'Écouter' },
    pause: { ar: 'إيقاف مؤقت', en: 'Pause', fr: 'Pause' },
    stop: { ar: 'إيقاف', en: 'Stop', fr: 'Arrêter' },
    page: { ar: 'صفحة', en: 'Page', fr: 'Page' },
    juz: { ar: 'الجزء', en: 'Juz', fr: 'Juz’' },
    surahW: { ar: 'سورة', en: 'Surah', fr: 'Sourate' },
    noVoice: { ar: 'هذا المتصفح لا يستطيع القراءة بصوت عالٍ.', en: 'This browser cannot read aloud.', fr: 'Ce navigateur ne sait pas lire à voix haute.' },
    cont: { ar: 'تابع القراءة', en: 'Keep reading', fr: 'Continuer la lecture' },
    earlier: { ar: 'اقرأ ما قبل هذا المقطع', en: 'Read what comes before', fr: 'Lire ce qui précède' },
    end: { ar: 'تمّت السورة', en: 'End of the surah', fr: 'Fin de la sourate' },
    points: { ar: 'النقاط الرئيسية', en: 'Key points', fr: 'Points clés' },
    pointsWait: { ar: 'نكتب النقاط الرئيسية…', en: 'Writing the key points…', fr: 'Écriture des points clés…' },
    note: {
      ar: 'شرح مبسّط كتبه ذكاء اصطناعي اعتمادًا على تفسير الميسّر. ليس هو القرآن ولا يُغني عنه، وقد يخطئ: ارجع دائمًا إلى نص القرآن وكتب التفسير وأهل العلم. والله أعلم.',
      en: 'A simplified explanation written by an AI from Tafsir al-Muyassar. It is not the Quran and does not replace it, and it can be wrong: always go back to the Quran itself, the books of tafsir and people of knowledge. Allah knows best.',
      fr: 'Une explication simplifiée écrite par une IA à partir du tafsir al-Muyassar. Ce n’est pas le Coran et elle ne le remplace pas, et elle peut se tromper : revenez toujours au texte du Coran, aux livres de tafsir et aux savants. Allah sait mieux.'
    },
    readAyat: { ar: 'تفاسير أخرى لهذه السورة', en: 'Other tafsirs of this surah', fr: 'Autres tafsirs de cette sourate' },
    prev: { ar: 'السورة السابقة', en: 'Previous surah', fr: 'Sourate précédente' },
    next: { ar: 'السورة التالية', en: 'Next surah', fr: 'Sourate suivante' },
    none: { ar: 'لا توجد سورة بهذا الاسم.', en: 'No surah with this name.', fr: 'Aucune sourate de ce nom.' }
  };
  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return AR_DIGITS[d]; }); }
  function num(n) { return L === 'ar' ? arNum(n) : String(n); }

  function lang() {
    try { var v = localStorage.getItem('kbk-lang'); if (v === 'en' || v === 'fr' || v === 'ar') return v; } catch (e) {}
    return 'ar';
  }
  var L = lang();
  function t(k) { return T[k][L]; }

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    n.setAttribute('translate', 'no');
    return n;
  }
  function getJSON(url) {
    return fetch(url).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsRaw(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } }
  // Passages: when the browser storage is full, forget the oldest ones and try again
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
  function plainName(s) { return s.name.replace(/^سُورَةُ\s*/, ''); }
  function bare(s) { return s.replace(/[ً-ٰٟۖ-ۭ]/g, '').replace(/ٱ/g, 'ا'); }
  var BM = 'kbk-qs3-bm'; // reading place per surah (kept when the story style changes)
  function bmGet(n) { return +(lsGet(BM) || {})[n] || 0; }
  function bmSet(n, a) { var b = lsGet(BM) || {}; b[n] = a; lsRaw(BM, b); }

  var surahs = [];
  var introEls = document.querySelectorAll('.qs-intro, .deen > h1, .deen > .lead');
  function intro(show) { introEls.forEach(function (x) { x.hidden = !show; }); }
  var player = null; // read-aloud bar of the surah on screen
  var run = 0; // changes each time a page is drawn: old work stops writing into it

  // ---- List of the 114 surahs
  function drawList() {
    run++;
    if (player) { player.close(); player = null; }
    box.textContent = '';
    intro(true);
    dirOf(box);
    var input = el('input', 'qs-search');
    input.type = 'search';
    input.placeholder = t('search');
    input.setAttribute('aria-label', t('search'));
    box.appendChild(input);
    var grid = el('div', 'qs-grid');
    var empty = el('p', 'qs-muted', t('none'));
    empty.hidden = true;
    surahs.forEach(function (s) {
      var a = el('a', 'qs-card');
      a.href = '#' + s.number;
      a.setAttribute('data-q', [s.number, s.name, plainName(s), s.englishName, s.englishNameTranslation].join(' ').toLowerCase());
      a.appendChild(el('span', 'qs-n', num(s.number)));
      var txt = el('span', 'qs-card-txt');
      var ar = el('b', 'qs-ar', plainName(s));
      ar.setAttribute('lang', 'ar');
      txt.appendChild(ar);
      txt.appendChild(el('small', '', (L === 'ar' ? '' : s.englishName + ' · ') + num(s.numberOfAyahs) + ' ' + t('ayat')));
      a.appendChild(txt);
      var bm = bmGet(s.number);
      if (bm) {
        a.classList.add('read');
        var bar = el('i', 'qs-card-bar');
        bar.style.width = Math.round(100 * bm / s.numberOfAyahs) + '%';
        a.appendChild(bar);
      }
      grid.appendChild(a);
    });
    box.appendChild(grid);
    box.appendChild(empty);
    input.addEventListener('input', function () {
      var q = bare(input.value.trim().toLowerCase());
      var shown = 0;
      grid.querySelectorAll('.qs-card').forEach(function (c) {
        var ok = !q || bare(c.getAttribute('data-q')).indexOf(q) > -1;
        c.hidden = !ok;
        if (ok) shown++;
      });
      empty.hidden = shown > 0;
    });
  }

  // ---- One surah: Quran text + al-Muyassar, cut into passages
  var cache = {}; // surah number -> { ayat: [{n, text, tf}], parts: [[from, to]] }
  function loadSurah(n) {
    if (cache[n]) return Promise.resolve(cache[n]);
    return getJSON(API + 'surah/' + n + '/editions/quran-uthmani,ar.muyassar').then(function (j) {
      var q = j.data[0].ayahs, m = j.data[1].ayahs;
      var ayat = q.map(function (a, i) {
        var text = a.text;
        if (n !== 1 && i === 0 && /^بسم/.test(bare(text))) text = text.split(/\s+/).slice(4).join(' ');
        return { n: a.numberInSurah, text: text, tf: (m[i] ? m[i].text : '').replace(/\s+/g, ' ').trim(), page: a.page, juz: a.juz };
      });
      var parts = [], from = 0, chars = 0;
      ayat.forEach(function (a, i) {
        if (i > from && (i - from >= MAX_AYAT || chars + a.tf.length > MAX_CHARS)) { parts.push([from, i - 1]); from = i; chars = 0; }
        chars += a.tf.length;
      });
      parts.push([from, ayat.length - 1]);
      return (cache[n] = { ayat: ayat, parts: parts });
    });
  }

  function partKey(n, d, p) { return KEY + ':' + L + ':' + n + ':' + d.ayat[d.parts[p][0]].n; }
  function partOf(d, aya) {
    for (var p = 0; p < d.parts.length; p++) if (aya - 1 <= d.parts[p][1]) return p;
    return 0;
  }
  function rangeText(d, p) { return t('ayatRange') + ' ' + num(d.ayat[d.parts[p][0]].n) + '–' + num(d.ayat[d.parts[p][1]].n); }

  function drawSurah(n, startAya) {
    var my = ++run;
    if (player) { player.close(); player = null; }
    var s = surahs[n - 1];
    box.textContent = '';
    intro(false);
    dirOf(box);
    var back = el('a', 'qs-back', t('back'));
    back.href = '#';
    box.appendChild(back);

    var head = el('div', 'qs-head');
    var h = el('h2', 'qs-name', s.name);
    h.setAttribute('lang', 'ar');
    h.setAttribute('dir', 'rtl');
    head.appendChild(h);
    var type = s.revelationType === 'Meccan' ? t('meccan') : t('medinan');
    head.appendChild(el('p', 'qs-meta', (L === 'ar' ? 'سورة ' + type : s.englishName + ' · ' + s.englishNameTranslation + ' · ' + type) + ' · ' + num(s.numberOfAyahs) + ' ' + t('ayat')));
    var prog = el('div', 'qs-prog');
    var progBar = el('i');
    prog.appendChild(progBar);
    var progTxt = el('small', 'qs-prog-txt');
    head.appendChild(prog);
    head.appendChild(progTxt);
    box.appendChild(head);
    function showProgress(a) {
      progBar.style.width = Math.round(100 * a / s.numberOfAyahs) + '%';
      progTxt.textContent = a ? t('aya') + ' ' + num(a) + ' ' + t('of') + ' ' + num(s.numberOfAyahs) : '';
    }
    showProgress(bmGet(n));

    var body = el('div', 'qs-body');
    box.appendChild(body);
    body.appendChild(el('p', 'qs-muted', t('loading')));

    var links = el('div', 'qs-links');
    var tf = el('a', 'btn outline', t('readAyat'));
    tf.href = '/alhamdulillah/tafsir/#' + n;
    links.appendChild(tf);
    var nav = el('div', 'qs-nav');
    if (n > 1) { var p = el('a', 'qs-step', t('prev') + ' · ' + plainName(surahs[n - 2])); p.href = '#' + (n - 1); nav.appendChild(p); }
    else nav.appendChild(el('span'));
    if (n < 114) { var x = el('a', 'qs-step next', t('next') + ' · ' + plainName(surahs[n])); x.href = '#' + (n + 1); nav.appendChild(x); }
    window.scrollTo(0, 0);

    loadSurah(n).then(function (d) {
      if (my !== run) return;
      body.textContent = '';
      // Tools: go to a passage, show / hide the Arabic text of the ayat
      var tools = el('div', 'qs-tools');
      var lab = el('label', 'qs-goto');
      lab.appendChild(el('span', '', t('goTo') + ' '));
      var sel = el('select');
      d.parts.forEach(function (pt, i) { var o = el('option', '', rangeText(d, i)); o.value = i; sel.appendChild(o); });
      lab.appendChild(sel);
      tools.appendChild(lab);
      body.appendChild(tools);
      var book = el('div', 'qs-book');
      body.appendChild(book);
      sel.addEventListener('change', function () { reader(+sel.value, null, true); });

      // First screen: start, or continue where the reader stopped
      var bm = bmGet(n);
      var any = d.parts.some(function (pt, i) { return lsGet(partKey(n, d, i)); });
      if (startAya) reader(partOf(d, startAya), startAya);
      else if (any || bm) {
        var w = el('div', 'qs-ask');
        if (bm && bm < s.numberOfAyahs) {
          var r = el('button', 'btn qs-go', t('resume') + ' ' + num(bm));
          r.type = 'button';
          r.addEventListener('click', function () { reader(partOf(d, bm), bm, true); });
          w.appendChild(r);
        }
        var f = el('button', 'btn outline qs-go', t('fromStart'));
        f.type = 'button';
        f.addEventListener('click', function () { reader(0, null, true); });
        w.appendChild(f);
        book.appendChild(w);
      } else {
        var w2 = el('div', 'qs-ask');
        w2.appendChild(el('p', 'qs-muted', t('tellNote')));
        var go = el('button', 'btn qs-go', t('start'));
        go.type = 'button';
        go.addEventListener('click', function () { reader(0, null, true); });
        w2.appendChild(go);
        book.appendChild(w2);
      }

      // ---- The book itself, from passage p0
      function reader(p0, scrollAya, clicked) {
        var mine = ++run;
        my = mine;
        sel.value = p0;
        book.textContent = '';
        var next = p0, busy = false, ended = false, waiting = false;
        if (p0 > 0) {
          var up = el('button', 'btn outline qs-earlier', t('earlier'));
          up.type = 'button';
          up.addEventListener('click', function () { reader(p0 - 1, d.ayat[d.parts[p0 - 1][0]].n, true); });
          book.appendChild(up);
        }
        var foot = el('div', 'qs-foot');
        book.appendChild(foot);

        // Bookmark: the last aya the reader has scrolled past
        var seen = window.IntersectionObserver ? new IntersectionObserver(function (es) {
          if (mine !== run) return;
          es.forEach(function (e) {
            if (!e.isIntersecting) return;
            var a = +e.target.getAttribute('data-aya');
            bmSet(n, a);
            showProgress(a);
          });
        }, { rootMargin: '0px 0px -70% 0px' }) : null;
        // Near the end of what is written: the next passage comes by itself
        var near = window.IntersectionObserver ? new IntersectionObserver(function (es) {
          if (es[0].isIntersecting) more(false);
        }, { rootMargin: '0px 0px 900px 0px' }) : null;
        if (near) near.observe(foot);

        function more(byClick) {
          if (mine !== run || busy || ended) return;
          waiting = false;
          if (next >= d.parts.length) return finish();
          var st = lsGet(partKey(n, d, next));
          if (st && st.s) { draw(next, st); next++; return later(); }
          if (byClick || (window.puter && puter.auth.isSignedIn())) return writePart(next);
          foot.textContent = '';
          waiting = true;
          var c = el('button', 'btn qs-go', t('cont'));
          c.type = 'button';
          c.addEventListener('click', function () { more(true); });
          foot.appendChild(c);
        }
        // Let the page settle, then check again if more is needed
        function later() { setTimeout(function () { if (near) { near.unobserve(foot); near.observe(foot); } else more(false); }, 60); }

        function draw(p, st) {
          var sec = el('section', 'qs-part');
          dirOf(sec);
          // No title or separator: the passages follow each other like book pages.
          // Each paragraph gets an approximate aya number, for the bookmark.
          var first = d.ayat[d.parts[p][0]].n, last = d.ayat[d.parts[p][1]].n;
          sec.id = 'a' + first;
          var paras = st.s.split(/\n+/).map(function (x) { return x.trim(); }).filter(Boolean);
          paras.forEach(function (line, i) {
            var para = el('p', 'qs-x', line);
            para.setAttribute('data-aya', Math.round(first + (i + 1) * (last - first) / paras.length));
            sec.appendChild(para);
            if (seen) seen.observe(para);
          });
          book.insertBefore(sec, foot);
          if (scrollAya && scrollAya >= d.ayat[d.parts[p][0]].n && scrollAya <= d.ayat[d.parts[p][1]].n) {
            var target = sec;
            scrollAya = null;
            if (target) setTimeout(function () { target.scrollIntoView({ block: 'start' }); }, 30);
          }
        }

        function writePart(p) {
          busy = true;
          foot.textContent = '';
          foot.appendChild(el('p', 'qs-muted qs-wait', t('writing') + ' (' + rangeText(d, p) + ')'));
          var prevSt = p > 0 ? lsGet(partKey(n, d, p - 1)) : null;
          signIn().then(function () {
            return ask(n, d, p, prevSt).catch(function (e) { if (e && e.message === 'signin') throw e; return ask(n, d, p, prevSt, true); }); // one more try
          }).then(function (st) {
            busy = false;
            lsSave(partKey(n, d, p), st);
            if (mine !== run) return;
            foot.textContent = '';
            draw(p, st);
            next = p + 1;
            later();
          }).catch(function (err) {
            busy = false;
            if (mine !== run) return;
            foot.textContent = '';
            var signin = err && err.message === 'signin';
            foot.appendChild(el('p', 'qs-muted', signin ? t('signin') : t('failed')));
            var why = err && (err.message || (err.error && err.error.message) || (typeof err === 'string' ? err : ''));
            if (why && !signin) foot.appendChild(el('p', 'qs-why', String(why).slice(0, 160)));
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
          foot.textContent = '';
          var e = el('p', 'qs-end', '﴾ ' + t('end') + ' ﴿');
          foot.appendChild(e);
          var kp = el('div', 'qs-points');
          dirOf(kp);
          foot.appendChild(kp);
          foot.appendChild(el('p', 'qs-note', t('note')));
          foot.appendChild(links);
          foot.appendChild(nav);
          var pk = KEY + ':' + L + ':' + n + ':points';
          var pts = lsGet(pk);
          function show(list) {
            kp.textContent = '';
            kp.appendChild(el('h3', '', t('points')));
            var ul = el('ul');
            list.forEach(function (x) { ul.appendChild(el('li', '', x)); });
            kp.appendChild(ul);
          }
          if (pts && pts.length) return show(pts);
          if (!(window.puter && puter.auth.isSignedIn())) { kp.remove(); return; }
          kp.appendChild(el('p', 'qs-muted', t('pointsWait')));
          askPoints(n, d).then(function (list) {
            lsSave(pk, list);
            if (mine === run) show(list);
          }).catch(function () { kp.remove(); });
        }

        more(!!clicked);
        makePlayer();

        // ---- Read aloud (the browser's own voice, free, nothing stored).
        // Reads paragraph after paragraph, follows the text on the screen, and
        // goes on into the next parts as they are written, until the key points.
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
          // While listening: where we are (surah, aya, page, juz), above the buttons
          var info = el('div', 'qs-pl-info');
          dirOf(info);
          info.setAttribute('aria-live', 'polite');
          info.hidden = true;
          document.body.appendChild(info);
          var on = false, cur = null, token = 0, watch = null, saidPage = 0;
          function where(p) {
            var a = p ? +p.getAttribute('data-aya') : 0;
            var ay = a ? d.ayat[Math.min(a, d.ayat.length) - 1] : null;
            return ay ? { aya: ay.n, page: ay.page, juz: ay.juz } : null;
          }
          function showWhere(w) {
            info.textContent = '';
            if (!w) return;
            [[t('surahW'), plainName(s)], [t('aya'), num(w.aya)], [t('page'), num(w.page)], [t('juz'), num(w.juz)]].forEach(function (x) {
              var c = el('span', 'qs-pl-chip');
              c.appendChild(el('small', '', x[0]));
              c.appendChild(el('b', '', x[1]));
              info.appendChild(c);
            });
          }
          var LC = { ar: 'ar-SA', fr: 'fr-FR', en: 'en-US' }[L];
          // Pick the voice of the main country first (France for French,
          // Saudi Arabia for Arabic, US for English), never a regional variant
          // such as Quebec French when the main one exists.
          function voice() {
            var vs = synth ? synth.getVoices() : [];
            var want = LC.toLowerCase();
            function code(v) { return (v.lang || '').toLowerCase().replace('_', '-'); }
            function good(v) { return /google|natural|neural|premium|enhanced/i.test(v.name); }
            function best(list) { return list.filter(good)[0] || list[0] || null; }
            var exact = vs.filter(function (v) { return code(v) === want; });
            if (exact.length) return best(exact);
            var mine = vs.filter(function (v) { return code(v).indexOf(L) === 0; });
            if (L === 'fr') {
              // No France voice: still avoid Canada if another French voice exists
              var notCA = mine.filter(function (v) { return code(v) !== 'fr-ca' && !/canad|qu[ée]b/i.test(v.name); });
              if (notCA.length) mine = notCA;
            }
            return best(mine);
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
            (txt.match(/[^.!?؟۔…]+[.!?؟۔…]*\s*/g) || [txt]).forEach(function (sn) {
              if ((buf + sn).length > 220 && buf) { out.push(buf); buf = ''; }
              buf += sn;
            });
            if (buf.trim()) out.push(buf);
            return out;
          }
          function say(p) {
            cur = p;
            mark(p);
            var my = ++token, parts = chunks(p.textContent), k = 0, v = voice();
            // Show where we are; when the page of the Mushaf changes, the voice
            // first says only "page N"
            var w = where(p);
            if (w) {
              showWhere(w);
              if (w.page !== saidPage) { saidPage = w.page; parts.unshift(t('page') + ' ' + w.page + '.'); }
            }
            show();
            (function one() {
              if (my !== token || !on) return;
              if (k >= parts.length) return after(p, my);
              var u = new SpeechSynthesisUtterance(parts[k++]);
              u.lang = v ? v.lang.replace('_', '-') : LC;
              if (v) u.voice = v;
              u.rate = 0.95;
              u.onend = function () { if (my === token) one(); };
              u.onerror = function (e) { if (my === token && e.error !== 'interrupted' && e.error !== 'canceled') one(); };
              synth.speak(u);
            })();
          }
          // After a paragraph: the next one, or wait until the next part is written
          function after(p, my) {
            function loading() { return busy || !!foot.querySelector('.qs-points .qs-muted'); }
            var nx = nextOf(p);
            if (nx) return say(nx);
            if (ended && !loading()) return stopAll();
            if (!ended && !busy) more(true);
            watch = new MutationObserver(function () {
              if (my !== token || !on) return watch.disconnect();
              var n2 = nextOf(p);
              if (n2) { watch.disconnect(); say(n2); }
              else if (ended && !loading()) { watch.disconnect(); stopAll(); }
            });
            watch.observe(book, { childList: true, subtree: true });
          }
          function stopAll() {
            on = false; cur = null; token++; saidPage = 0;
            info.textContent = '';
            if (watch) watch.disconnect();
            if (synth) synth.cancel();
            mark(null);
            show();
          }
          playB.addEventListener('click', function () {
            if (!synth || !window.SpeechSynthesisUtterance) { playB.textContent = t('noVoice'); playB.disabled = true; return; }
            if (on) { // pause: stop the voice, keep the place (pause() is unreliable on phones)
              on = false; token++; synth.cancel(); if (watch) watch.disconnect(); show(); return;
            }
            on = true; show();
            synth.cancel();
            say(cur && document.contains(cur) ? cur : firstVisible());
          });
          stopB.addEventListener('click', stopAll);
          if (synth && synth.getVoices().length === 0 && 'onvoiceschanged' in synth) synth.onvoiceschanged = function () {};
          player = { close: function () { stopAll(); bar.remove(); info.remove(); } };
        }
        // Puter is loaded in the background: if the reader is already signed in,
        // the next passages are written without waiting for a tap
        loadPuter().then(function () {
          if (mine === run && waiting && puter.auth.isSignedIn()) more(true);
        }, function () {});
      }
    }).catch(function () {
      if (my !== run) return;
      body.textContent = '';
      var pe = el('p', 'qs-muted', t('error') + ' ');
      var bt = el('button', 'btn outline', t('retry'));
      bt.addEventListener('click', function () { drawSurah(n, startAya); });
      pe.appendChild(bt);
      body.appendChild(pe);
      box.appendChild(links);
      box.appendChild(nav);
    });
  }

  // ---- AI (Puter.js, loaded only when needed)
  var puterLoading = null;
  function loadPuter() {
    if (window.puter) return Promise.resolve();
    if (puterLoading) return puterLoading;
    puterLoading = new Promise(function (ok, ko) {
      var sc = document.createElement('script');
      sc.src = 'https://js.puter.com/v2/';
      sc.onload = ok;
      sc.onerror = function () { puterLoading = null; ko(); };
      document.head.appendChild(sc);
    });
    return puterLoading;
  }
  function signIn() {
    return loadPuter().then(function () {
      if (!puter.auth.isSignedIn()) return puter.auth.signIn();
    }).then(function () {
      if (!puter.auth.isSignedIn()) throw new Error('signin');
    }, function () { throw new Error('signin'); });
  }
  function textOf(r) {
    return typeof r === 'string' ? r : (r && r.message && (typeof r.message.content === 'string' ? r.message.content
      : (r.message.content || []).map(function (c) { return c.text || ''; }).join(''))) || String(r || '');
  }
  var LNAME = { ar: 'simple, beautiful Modern Standard Arabic', en: 'English', fr: 'French' };

  function ask(n, d, p, prevSt, lenient) {
    var s = surahs[n - 1];
    var a0 = d.parts[p][0], a1 = d.parts[p][1];
    var list = d.ayat.slice(a0, a1 + 1);
    var before = '';
    if (prevSt && prevSt.s) {
      before = 'The story so far ended with: "' + prevSt.s.slice(-500) + '"\nContinue naturally from there, as the next pages of the same book, without summing up what came before.\n';
    }
    var words = list.length <= 3 ? '150 to 300' : '300 to 600';
    var prompt =
      'You are writing a book that tells the Quran to a 16-year-old reader as a detailed, flowing story: fun to read, lively and very easy to understand, while always respectful.\n' +
      'Style: simple everyday words and short sentences; explain any difficult word or idea in a few simple words; make the reader see the scenes (what happens, who speaks, what they feel); you may talk to the reader directly now and then ("imagine…", "picture this…") and use a light, warm tone, but never jokes about Allah, the prophets, the angels, the Hereafter or anything sacred, no slang, no emojis.\n' +
      'Book language: ' + LNAME[L] + '.\n' +
      'Surah ' + s.englishName + ' (' + s.name + ', number ' + s.number + ', ' + s.numberOfAyahs + ' ayat, ' + s.revelationType + '). ' +
      'This is part ' + (p + 1) + ' of ' + d.parts.length + ' of the surah' + (p === 0 ? ' (the beginning)' : '') + (p === d.parts.length - 1 ? ' (the end of the surah)' : '') + ': ayat ' + list[0].n + ' to ' + list[list.length - 1].n + '.\n' + before +
      'Rules:\n' +
      '- Tell these ayat TOGETHER as one detailed story that flows. Do NOT go aya by aya: never write "aya 1 says…, then aya 2…", no aya numbers. Group, reorder slightly if it reads better, and retell in your own words what they say, as one connected narration.\n' +
      '- Be detailed: every idea, event, promise, warning and image in these ayat must be in the story, nothing left out, but woven together, never a list.\n' +
      '- The reader does not see the ayat: your text alone must carry everything.\n' +
      '- Use ONLY what Tafsir al-Muyassar below says. Do not add hadiths, scholars, opinions, dates, names or details that are not in it. No fatwas.\n' +
      '- About ' + words + ' words, in paragraphs of 2 to 5 sentences, each paragraph on its own line. No titles, no headings, no lists, no markdown, no introduction like "Here is", no conclusion like "In this passage".\n' +
      '- Speak of Allah with respect (in Arabic: الله سبحانه وتعالى or الله عزّ وجلّ; after the Prophet ﷺ). If you quote the Quran, only a few words, in Arabic, exactly as in the text.\n\n' +
      'Ayat (Arabic text, then Tafsir al-Muyassar):\n' +
      list.map(function (a) { return a.n + '. ' + a.text + '\nTafsir: ' + a.tf; }).join('\n\n');
    var call = lenient ? puter.ai.chat(prompt, { model: 'gpt-4o-mini' }) : puter.ai.chat(prompt);
    return call.then(function (r) {
      var txt = textOf(r).replace(/\r/g, '').replace(/\*\*|__/g, '')
        .split('\n').filter(function (l) { return !/^\s*(#|TITLE\s*[:：])/i.test(l); })
        .map(function (l) { return l.replace(/^\s*[-•]\s+/, '').trim(); }).join('\n').trim();
      if (txt.length < 120) {
        try { console.warn('[quran-story] answer too short:', txt); } catch (e) {}
        throw new Error('short');
      }
      return { v: 3, s: txt };
    });
  }

  // Key points of the whole surah (each aya's tafsir is shortened for long surahs)
  function askPoints(n, d) {
    var s = surahs[n - 1];
    var MAX = 40000;
    var all = d.ayat.map(function (a) { return a.n + '. ' + a.tf; });
    var each = all.join('\n').length > MAX ? Math.max(80, Math.floor(MAX / all.length)) : 1e9;
    var tafsir = all.map(function (x) { return x.length > each ? x.slice(0, each) + '…' : x; }).join('\n');
    var prompt = 'From Tafsir al-Muyassar of Surah ' + s.englishName + ' (' + s.name + ') below, write 4 to 7 key points for a 16-year-old: lessons to keep in everyday life, one short, simple and lively sentence each, in ' + LNAME[L] + '. ' +
      'Use only what the tafsir says. Speak of Allah with respect. Answer only with the points, one per line, each starting with "- ".\n\n' + tafsir;
    return puter.ai.chat(prompt).then(function (r) {
      var list = textOf(r).replace(/\*\*/g, '').split(/\n+/).map(function (l) { return l.replace(/^\s*[-•*\d.)]+\s*/, '').trim(); }).filter(function (l) { return l.length > 8; });
      if (!list.length) throw new Error('empty');
      return list.slice(0, 8);
    });
  }

  // ---- Address: #18 opens surah 18, #18:30 starts at aya 30, empty shows the list
  function route() {
    if (!surahs.length) return;
    var m = location.hash.match(/^#(\d{1,3})(?:[:.](\d{1,3}))?$/);
    var n = m ? +m[1] : 0;
    if (n >= 1 && n <= 114) {
      var a = m[2] ? Math.min(+m[2], surahs[n - 1].numberOfAyahs) : 0;
      drawSurah(n, a || 0);
    } else drawList();
  }
  window.addEventListener('hashchange', route);
  window.addEventListener('pagehide', function () { if (player) player.close(); });

  function load() {
    box.textContent = '';
    box.appendChild(el('p', 'qs-muted', t('loading')));
    getJSON(API + 'surah').then(function (j) {
      surahs = j.data;
      route();
    }).catch(function () {
      box.textContent = '';
      var p = el('p', 'qs-muted', t('error') + ' ');
      var b = el('button', 'btn outline', t('retry'));
      b.addEventListener('click', load);
      p.appendChild(b);
      box.appendChild(p);
    });
  }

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

  // Old short stories (first version of the page) are no longer used
  try { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('kbk-qs:') === 0 || k.indexOf('kbk-qs2') === 0 || k.indexOf('kbk-qs3:') === 0 || k === 'kbk-qs3-idx') localStorage.removeItem(k); }); } catch (e) {}

  load();
})();
