// Page تفسير القرآن (/alhamdulillah/tafsir/).
// Pick a surah, its ayat are listed one under the other. Tap an aya: it turns red
// and opens, with its explanation from the tafsirs published online, or a short
// explanation by an AI based on those tafsirs.
// Everything is loaded in the visitor's browser from free public APIs:
//   - api.alquran.cloud: surah list, Quran text (Uthmani), meaning in English
//     (Saheeh International) and French (Hamidullah), and the Arabic tafsirs
//     (al-Muyassar, al-Jalalayn, al-Baghawi, al-Waseet, al-Qurtubi, Tanwir al-Miqbas).
//   - api.quran.com: Ibn Kathir (abridged, English).
//   - assets/free-ai.js: the AI explanation, by free AIs, without account or credit.
// Nothing is stored in the repo; the browser only keeps what it loaded in memory.
(function () {
  var box = document.getElementById('tafsir-app');
  if (!box) return;

  var API = 'https://api.alquran.cloud/v1/';
  var TAFSIRS = [
    { id: 'ar.muyassar', ar: 'الميسّر', en: 'Al-Muyassar', fr: 'Al-Muyassar' },
    { id: 'ar.jalalayn', ar: 'الجلالين', en: 'Al-Jalalayn', fr: 'Al-Jalalayn' },
    { id: 'ar.baghawi', ar: 'البغوي', en: 'Al-Baghawi', fr: 'Al-Baghawi' },
    { id: 'ar.waseet', ar: 'الوسيط', en: 'Al-Waseet', fr: 'Al-Waseet' },
    { id: 'ar.qurtubi', ar: 'القرطبي', en: 'Al-Qurtubi', fr: 'Al-Qurtubi' },
    { id: 'ar.miqbas', ar: 'تنوير المقباس', en: 'Tanwir al-Miqbas', fr: 'Tanwir al-Miqbas' },
    { id: 'qc.169', ar: 'ابن كثير (بالإنجليزية)', en: 'Ibn Kathir (English)', fr: 'Ibn Kathir (anglais)', qc: 169 },
    { id: 'ai', ar: 'شرح بالذكاء الاصطناعي', en: 'AI explanation', fr: 'Explication par IA' }
  ];
  var T = {
    pick: { ar: 'اختر سورة', en: 'Choose a surah', fr: 'Choisissez une sourate' },
    loading: { ar: 'جارٍ التحميل…', en: 'Loading…', fr: 'Chargement…' },
    error: { ar: 'تعذّر التحميل. تحقّق من الاتصال ثم أعد المحاولة.', en: 'Could not load. Check your connection and try again.', fr: 'Chargement impossible. Vérifiez la connexion et réessayez.' },
    retry: { ar: 'أعد المحاولة', en: 'Try again', fr: 'Réessayer' },
    hint: { ar: 'اضغط على آية لتظهر تفسيرها.', en: 'Tap an aya to see its tafsir.', fr: 'Touchez une aya pour voir son tafsir.' },
    ayat: { ar: 'آية', en: 'ayat', fr: 'versets' },
    meccan: { ar: 'مكية', en: 'Meccan', fr: 'mecquoise' },
    medinan: { ar: 'مدنية', en: 'Medinan', fr: 'médinoise' },
    meaning: { ar: '', en: 'Meaning (Saheeh International)', fr: 'Sens (Hamidullah)' },
    source: { ar: 'المصدر', en: 'Source', fr: 'Source' },
    none: { ar: 'لا يوجد تفسير لهذه الآية في هذا الكتاب.', en: 'No tafsir for this aya in this book.', fr: 'Pas de tafsir pour cette aya dans ce livre.' },
    aiNote: {
      ar: 'شرح مختصر يكتبه ذكاء اصطناعي اعتمادًا على تفسيري الميسّر والجلالين. قد يخطئ، فارجع دائمًا إلى كتب التفسير وأهل العلم.',
      en: 'A short explanation written by an AI from the tafsirs al-Muyassar and al-Jalalayn. It can be wrong: always check the books of tafsir and people of knowledge.',
      fr: 'Une courte explication écrite par une IA à partir des tafsirs al-Muyassar et al-Jalalayn. Elle peut se tromper : vérifiez toujours dans les livres de tafsir et auprès des savants.'
    },
    aiGo: { ar: 'اشرح هذه الآية', en: 'Explain this aya', fr: 'Expliquer cette aya' },
    aiWait: { ar: 'يكتب الشرح…', en: 'Writing…', fr: 'Rédaction…' },
    aiFail: { ar: 'لم يتمّ الشرح. أعد المحاولة بعد قليل.', en: 'The explanation failed. Try again in a moment.', fr: 'L’explication a échoué. Réessayez dans un instant.' },
    close: { ar: 'إغلاق', en: 'Close', fr: 'Fermer' },
    ayaPick: { ar: 'الآية (اختياري)', en: 'Aya (optional)', fr: 'Aya (facultatif)' },
    allAyat: { ar: 'كل الآيات', en: 'All ayat', fr: 'Tous les versets' },
    surahW: { ar: 'سورة', en: 'Surah', fr: 'Sourate' },
    page: { ar: 'صفحة', en: 'Page', fr: 'Page' },
    juz: { ar: 'الجزء', en: 'Juz', fr: 'Juz’' },
    ayaN: { ar: 'الآية', en: 'Aya', fr: 'Aya' },
    smaller: { ar: 'تصغير الخط', en: 'Smaller text', fr: 'Texte plus petit' },
    bigger: { ar: 'تكبير الخط', en: 'Bigger text', fr: 'Texte plus grand' }
  };
  var AR_DIGITS = '٠١٢٣٤٥٦٧٨٩';
  function arNum(n) { return String(n).replace(/\d/g, function (d) { return AR_DIGITS[d]; }); }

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
    return n;
  }
  function getJSON(url) {
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }

  // ---- Layout
  box.textContent = '';
  var bar = el('div', 'tf-bar');
  var select = el('select', 'tf-select');
  select.setAttribute('translate', 'no');
  select.setAttribute('aria-label', t('pick'));
  bar.appendChild(select);
  // Optional: jump straight to one aya once the surah is chosen
  var ayaSel = el('select', 'tf-select tf-aya-select');
  ayaSel.setAttribute('translate', 'no');
  ayaSel.hidden = true;
  bar.appendChild(ayaSel);
  // Size of the Quran text: − / + (the choice is kept in this browser only)
  var SIZES = [1.2, 1.4, 1.6, 1.85, 2.1, 2.4, 2.8, 3.2];
  var size = 2;
  try { var sv = +localStorage.getItem('kbk-quran-size'); if (sv >= 0 && sv < SIZES.length && localStorage.getItem('kbk-quran-size') !== null) size = sv; } catch (e) {}
  var zoom = el('div', 'tf-zoom');
  zoom.setAttribute('translate', 'no');
  var minus = el('button', 'tf-zoom-btn', '−');
  var plus = el('button', 'tf-zoom-btn', '+');
  minus.type = plus.type = 'button';
  zoom.appendChild(minus);
  zoom.appendChild(plus);
  bar.appendChild(zoom);
  function applySize() {
    box.style.setProperty('--quran-size', SIZES[size] + 'rem');
    minus.disabled = size === 0;
    plus.disabled = size === SIZES.length - 1;
    minus.setAttribute('aria-label', t('smaller')); minus.title = t('smaller');
    plus.setAttribute('aria-label', t('bigger')); plus.title = t('bigger');
  }
  function setSize(d) {
    size = Math.max(0, Math.min(SIZES.length - 1, size + d));
    try { localStorage.setItem('kbk-quran-size', size); } catch (e) {}
    applySize();
  }
  // Size of the tafsir text: its own − / + in each open aya (kept in this browser only)
  var TSIZES = [0.9, 1, 1.15, 1.3, 1.5, 1.75, 2];
  var tsize = 2;
  try { var tv = localStorage.getItem('kbk-tafsir-size'); if (tv !== null && +tv >= 0 && +tv < TSIZES.length) tsize = +tv; } catch (e) {}
  function applyTSize() {
    box.style.setProperty('--tafsir-size', TSIZES[tsize] + 'rem');
    box.querySelectorAll('.tf-tzoom').forEach(function (z) {
      var b = z.querySelectorAll('button');
      b[0].disabled = tsize === 0;
      b[1].disabled = tsize === TSIZES.length - 1;
    });
  }
  function tzoomBar() {
    var z = el('div', 'tf-zoom tf-tzoom');
    z.setAttribute('translate', 'no');
    [[-1, '−', 'smaller'], [1, '+', 'bigger']].forEach(function (x) {
      var b = el('button', 'tf-zoom-btn', x[1]);
      b.type = 'button';
      b.setAttribute('aria-label', t(x[2]));
      b.title = t(x[2]);
      b.addEventListener('click', function () {
        tsize = Math.max(0, Math.min(TSIZES.length - 1, tsize + x[0]));
        try { localStorage.setItem('kbk-tafsir-size', tsize); } catch (e) {}
        applyTSize();
      });
      z.appendChild(b);
    });
    return z;
  }
  applyTSize();

  minus.addEventListener('click', function () { setSize(-1); });
  plus.addEventListener('click', function () { setSize(1); });
  applySize();
  var head = el('div', 'tf-head');
  var list = el('div', 'tf-list');
  var status = el('p', 'tf-status');
  status.setAttribute('translate', 'no');
  box.appendChild(bar);
  box.appendChild(head);
  box.appendChild(status);
  box.appendChild(list);

  var surahs = [];
  var current = null; // { n, ayat: [{n, ar, en, fr}] }
  var cache = {};     // "edition:s:a" -> text

  function setStatus(msg, retry) {
    status.textContent = msg || '';
    status.hidden = !msg;
    if (retry) {
      var b = el('button', 'btn outline tf-retry', t('retry'));
      b.addEventListener('click', retry);
      status.appendChild(document.createTextNode(' '));
      status.appendChild(b);
    }
  }

  function fillSelect() {
    select.textContent = '';
    var o = el('option', '', t('pick'));
    o.value = '';
    select.appendChild(o);
    surahs.forEach(function (s) {
      var name = L === 'ar' ? s.name.replace(/^سُورَةُ\s*/, '') : s.englishName + ' (' + s.englishNameTranslation + ')';
      var op = el('option', '', (L === 'ar' ? arNum(s.number) : s.number) + '. ' + name);
      op.value = s.number;
      select.appendChild(op);
    });
    if (current) select.value = current.n;
  }

  function loadList() {
    setStatus(t('loading'));
    KBKProgress.on(status, 'tafsir-surah', 1500, { delay: 300, lang: L });
    return getJSON(API + 'surah').then(function (j) {
      surahs = j.data;
      setStatus('');
      fillSelect();
    }).catch(function () { setStatus(t('error'), loadList); });
  }

  // ---- Surah
  // Reading bar at the bottom (assets/read-bar.js): surah, aya, page, juz and percentage read
  var readBar = null;
  function closeBar() { if (readBar) { readBar.close(); readBar = null; } }
  function makeBar() {
    closeBar();
    var c = current;
    var name = c.info.name.replace(/^سُورَةُ\s*/, '');
    var rows = Array.prototype.map.call(list.children, function (r, i) { return { node: r, from: i, to: i + 1 }; });
    function nb(n) { return L === 'ar' ? arNum(n) : String(n); }
    readBar = KBKReadBar({
      lang: L, total: c.ayat.length,
      rows: function () { return rows; },
      at: function (a) { var y = c.ayat[a - 1]; return [[t('surahW'), name], [t('ayaN'), nb(a)], [t('page'), nb(y.page)], [t('juz'), nb(y.juz)]]; },
      ended: function () { return true; }
    });
  }

  function loadSurah(n, openAya) {
    closeBar();
    list.textContent = '';
    head.textContent = '';
    ayaSel.hidden = true;
    setStatus(t('loading'));
    KBKProgress.on(status, 'tafsir-surah', 1500, { delay: 300, lang: L });
    getJSON(API + 'surah/' + n + '/editions/quran-uthmani,en.sahih,fr.hamidullah').then(function (j) {
      var q = j.data[0], en = j.data[1], fr = j.data[2];
      current = {
        n: n, info: q,
        ayat: q.ayahs.map(function (a, i) {
          return { n: a.numberInSurah, page: a.page, juz: a.juz, ar: a.text, en: en.ayahs[i] && en.ayahs[i].text, fr: fr.ayahs[i] && fr.ayahs[i].text };
        })
      };
      // The basmala opens the first aya in this text (except al-Fatiha and at-Tawba): shown on its own
      var basmala = '';
      if (n !== 1 && n !== 9) {
        var w = current.ayat[0].ar.split(' ');
        if (w.length > 4 && /^بِسْمِ/.test(w[0])) { basmala = w.slice(0, 4).join(' '); current.ayat[0].ar = w.slice(4).join(' '); }
      }
      setStatus('');
      drawSurah(basmala);
      if (openAya) {
        var row = list.querySelector('[data-aya="' + openAya + '"]');
        if (row) { toggle(row); row.scrollIntoView({ block: 'center' }); }
      }
    }).catch(function () { setStatus(t('error'), function () { loadSurah(n, openAya); }); });
  }

  function fillAyaSelect() {
    ayaSel.textContent = '';
    ayaSel.setAttribute('aria-label', t('ayaPick'));
    var o = el('option', '', t('ayaPick'));
    o.value = '';
    ayaSel.appendChild(o);
    current.ayat.forEach(function (a) {
      var op = el('option', '', L === 'ar' ? arNum(a.n) : String(a.n));
      op.value = a.n;
      ayaSel.appendChild(op);
    });
    ayaSel.hidden = false;
    ayaSel.value = '';
  }

  function drawSurah(basmala) {
    var s = current.info;
    head.textContent = '';
    var h = el('h2', 'tf-name', s.name);
    h.setAttribute('translate', 'no');
    h.setAttribute('lang', 'ar');
    head.appendChild(h);
    var meta = el('p', 'tf-meta');
    meta.setAttribute('translate', 'no');
    var type = s.revelationType === 'Meccan' ? t('meccan') : t('medinan');
    meta.textContent = L === 'ar'
      ? 'سورة ' + type + ' · ' + arNum(s.numberOfAyahs) + ' ' + t('ayat')
      : s.englishName + ' · ' + type + ' · ' + s.numberOfAyahs + ' ' + t('ayat');
    head.appendChild(meta);
    if (basmala) {
      var b = el('p', 'tf-basmala quran', basmala);
      b.setAttribute('translate', 'no');
      b.setAttribute('lang', 'ar');
      head.appendChild(b);
    }
    var hint = el('p', 'tf-hint', t('hint'));
    hint.setAttribute('translate', 'no');
    head.appendChild(hint);

    list.textContent = '';
    current.ayat.forEach(function (a) {
      var row = el('div', 'tf-aya');
      row.setAttribute('data-aya', a.n);
      var btn = el('button', 'tf-aya-btn');
      btn.type = 'button';
      btn.setAttribute('aria-expanded', 'false');
      var txt = el('span', 'quran', a.ar + ' ');
      txt.setAttribute('translate', 'no');
      txt.setAttribute('lang', 'ar');
      var num = el('span', 'tf-num', '﴿' + arNum(a.n) + '﴾');
      num.setAttribute('translate', 'no');
      txt.appendChild(num);
      btn.appendChild(txt);
      btn.addEventListener('click', function () { toggle(row); });
      row.appendChild(btn);
      list.appendChild(row);
    });
    fillAyaSelect();
    makeBar();
  }

  // ---- One aya: open / close
  // Several ayat can be open at the same time: each one opens and closes on its own.
  function toggle(row) {
    if (row.classList.contains('open')) {
      row.classList.remove('open');
      row.querySelector('.tf-aya-btn').setAttribute('aria-expanded', 'false');
      var p = row.querySelector('.tf-panel');
      if (p) p.remove();
      var last = list.querySelectorAll('.tf-aya.open');
      last = last.length ? +last[last.length - 1].getAttribute('data-aya') : null;
      setHash(current.n, last);
      ayaSel.value = '';
      return;
    }
    row.classList.add('open');
    row.querySelector('.tf-aya-btn').setAttribute('aria-expanded', 'true');
    var a = current.ayat[+row.getAttribute('data-aya') - 1];
    row.appendChild(panel(a));
    setHash(current.n, a.n);
    ayaSel.value = a.n;
  }

  function panel(a) {
    var p = el('div', 'tf-panel');
    if (L !== 'ar' && a[L]) {
      var m = el('div', 'tf-meaning');
      var lab = el('p', 'tf-label', t('meaning'));
      lab.setAttribute('translate', 'no');
      m.appendChild(lab);
      var mt = el('p', '', a[L]);
      mt.setAttribute('translate', 'no');
      mt.setAttribute('lang', L);
      m.appendChild(mt);
      p.appendChild(m);
    }
    var tabs = el('div', 'tf-tabs');
    tabs.setAttribute('translate', 'no');
    tabs.setAttribute('role', 'tablist');
    var body = el('div', 'tf-body');
    TAFSIRS.forEach(function (tf, i) {
      var b = el('button', 'tf-tab' + (tf.id === 'ai' ? ' ai' : ''), tf[L]);
      b.type = 'button';
      b.setAttribute('role', 'tab');
      b.addEventListener('click', function () {
        tabs.querySelectorAll('.tf-tab').forEach(function (x) { x.setAttribute('aria-selected', 'false'); });
        b.setAttribute('aria-selected', 'true');
        show(tf, a, body);
      });
      tabs.appendChild(b);
      if (i === 0) b.setAttribute('aria-selected', 'true');
    });
    p.appendChild(tabs);
    p.appendChild(tzoomBar());
    p.appendChild(body);
    var close = el('button', 'tf-close', t('close'));
    close.type = 'button';
    close.setAttribute('translate', 'no');
    close.addEventListener('click', function () { toggle(p.parentNode); });
    p.appendChild(close);
    show(TAFSIRS[0], a, body);
    setTimeout(applyTSize, 0);
    return p;
  }

  function getTafsir(tf, s, n) {
    var key = tf.id + ':' + s + ':' + n;
    if (cache[key] != null) return Promise.resolve(cache[key]);
    var req = tf.qc
      ? getJSON('https://api.quran.com/api/v4/tafsirs/' + tf.qc + '/by_ayah/' + s + ':' + n).then(function (j) { return j.tafsir && j.tafsir.text || ''; })
      : getJSON(API + 'ayah/' + s + ':' + n + '/' + tf.id).then(function (j) { return j.data && j.data.text || ''; });
    return req.then(function (x) { cache[key] = x; return x; });
  }

  // Text from the APIs is shown as plain text; Ibn Kathir comes as HTML and is
  // cleaned (only paragraphs, titles and emphasis are kept).
  function cleanHTML(html) {
    var doc = new DOMParser().parseFromString(html, 'text/html');
    var out = document.createDocumentFragment();
    doc.body.querySelectorAll('h1, h2, h3, p, li').forEach(function (n) {
      var tag = /^H/.test(n.tagName) ? 'h4' : 'p';
      var txt = n.textContent.trim();
      if (txt) out.appendChild(el(tag, '', txt));
    });
    if (!out.childNodes.length) out.appendChild(el('p', '', doc.body.textContent.trim()));
    return out;
  }

  function show(tf, a, body) {
    body.textContent = '';
    if (tf.id === 'ai') return showAI(a, body);
    var wait = el('p', 'tf-wait', t('loading'));
    wait.setAttribute('translate', 'no');
    body.appendChild(wait);
    KBKProgress.on(wait, 'tafsir-text', 1200, { delay: 300, lang: L });
    var ar = !tf.qc;
    getTafsir(tf, current.n, a.n).then(function (txt) {
      body.textContent = '';
      if (!txt) { var none = el('p', 'tf-wait', t('none')); none.setAttribute('translate', 'no'); body.appendChild(none); return; }
      var d = el('div', 'tf-text');
      d.setAttribute('lang', ar ? 'ar' : 'en');
      d.setAttribute('dir', ar ? 'rtl' : 'ltr');
      if (tf.qc) d.appendChild(cleanHTML(txt));
      else txt.split(/\n+/).forEach(function (line) { if (line.trim()) d.appendChild(el('p', '', line.trim())); });
      body.appendChild(d);
      var src = el('p', 'tf-src');
      src.setAttribute('translate', 'no');
      src.textContent = t('source') + ' : ' + (tf.qc ? 'quran.com' : 'alquran.cloud') + ' · ' + tf[L];
      body.appendChild(src);
    }).catch(function () {
      body.textContent = '';
      setInline(body, t('error'), function () { show(tf, a, body); });
    });
  }

  function setInline(body, msg, retry) {
    var p = el('p', 'tf-wait', msg + ' ');
    p.setAttribute('translate', 'no');
    var b = el('button', 'btn outline tf-retry', t('retry'));
    b.addEventListener('click', retry);
    p.appendChild(b);
    body.appendChild(p);
  }

  // ---- AI explanation (assets/free-ai.js, only when asked)
  function showAI(a, body) {
    var note = el('p', 'tf-ai-note', t('aiNote'));
    note.setAttribute('translate', 'no');
    body.appendChild(note);
    var go = el('button', 'btn tf-ai-go', t('aiGo'));
    go.type = 'button';
    go.setAttribute('translate', 'no');
    body.appendChild(go);
    var out = el('div', 'tf-text');
    out.setAttribute('lang', L);
    out.setAttribute('dir', L === 'ar' ? 'rtl' : 'ltr');
    body.appendChild(out);
    go.addEventListener('click', function () {
      go.disabled = true;
      out.textContent = '';
      var wait = KBKProgress({ id: 'tafsir-ai', title: t('aiWait'), est: 12000, lang: L });
      out.appendChild(wait.node);
      var s = current.n, n = a.n, lg = L;
      Promise.all([
        getTafsir(TAFSIRS[0], s, n).catch(function () { return ''; }),
        getTafsir(TAFSIRS[1], s, n).catch(function () { return ''; })
      ]).then(function (tx) {
        var lname = { ar: 'Arabic', en: 'English', fr: 'French' }[L];
        var prompt =
          'You explain the Quran simply and respectfully, for ordinary Muslims. ' +
          'Explain the aya below in ' + lname + ', in 4 to 8 short sentences, using ONLY what the two classical tafsirs given say. ' +
          'Do not invent hadiths, opinions, scholars or rulings. Do not give fatwas. If the tafsirs say little, say little. ' +
          'Write the aya itself only in Arabic, never translate it word for word. End with "Allah knows best" in ' + lname + ' (والله أعلم in Arabic).\n\n' +
          'Surah ' + current.info.englishName + ' (' + s + '), aya ' + n + ':\n' + a.ar + '\n\n' +
          'Tafsir al-Muyassar:\n' + (tx[0] || '(not available)') + '\n\n' +
          'Tafsir al-Jalalayn:\n' + (tx[1] || '(not available)');
        if (!tx[0] && !tx[1]) throw new Error('tafsir');
        return KBKAI.write({ prompt: prompt, lang: lg, min: 60, sacred: true, rounds: 2 });
      }).then(function (txt) {
        return wait.done(true).then(function () { return txt; });
      }).then(function (txt) {
        out.textContent = '';
        txt.replace(/\*\*/g, '').split(/\n+/).forEach(function (line) { if (line.trim()) out.appendChild(el('p', '', line.trim())); });
        go.disabled = false;
      }).catch(function () {
        wait.stop();
        out.textContent = t('aiFail');
        go.disabled = false;
      });
    });
  }

  // ---- Address: #2 or #2:255 opens that surah (and aya)
  function setHash(s, a) {
    try { history.replaceState(null, '', '#' + s + (a ? ':' + a : '')); } catch (e) {}
  }
  function fromHash() {
    var m = location.hash.match(/^#(\d{1,3})(?::(\d{1,3}))?$/);
    if (!m || +m[1] < 1 || +m[1] > 114) return null;
    return { s: +m[1], a: m[2] ? +m[2] : null };
  }

  select.addEventListener('change', function () {
    var n = +select.value;
    if (!n) return;
    setHash(n);
    loadSurah(n);
  });

  ayaSel.addEventListener('change', function () {
    var n = +ayaSel.value;
    if (!n || !current) return;
    var row = list.querySelector('[data-aya="' + n + '"]');
    if (!row) return;
    if (!row.classList.contains('open')) toggle(row);
    row.scrollIntoView({ behavior: 'smooth', block: 'start' });
  });

  // Language picked with EN / FR / عربي: labels change at once, open ayat stay open
  document.addEventListener('click', function (e) {
    if (!(e.target.closest && e.target.closest('[data-gt-lang]'))) return;
    setTimeout(function () {
      var l = lang();
      if (l === L) return;
      L = l;
      select.setAttribute('aria-label', t('pick'));
      applySize();
      if (surahs.length) fillSelect();
      if (current) {
        var openNs = Array.prototype.map.call(list.querySelectorAll('.tf-aya.open'), function (r) { return r.getAttribute('data-aya'); });
        var b = head.querySelector('.tf-basmala');
        drawSurah(b ? b.textContent : '');
        openNs.forEach(function (k) { toggle(list.querySelector('[data-aya="' + k + '"]')); });
      }
    }, 40);
  });

  loadList().then(function () {
    var h = fromHash();
    if (h) { select.value = h.s; loadSurah(h.s, h.a); }
  });
})();
