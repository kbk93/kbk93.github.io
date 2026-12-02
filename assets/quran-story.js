// Page القرآن حكاية / Quran as story (/alhamdulillah/quran-story/).
// The 114 surahs as cards. Tap one: it opens on its own (address #18, the phone's
// back button returns to the list) and the surah is told like a short story,
// then a few key points.
// Everything runs in the visitor's browser, nothing is written in the repo:
//   - api.alquran.cloud: surah list and Tafsir al-Muyassar of the whole surah.
//   - Puter.js (as on Talk now and تفسير القرآن): an AI retells the surah ONLY from
//     al-Muyassar, in the language picked with EN / FR / عربي (free Puter sign-in).
//   - The story is then kept in this browser (localStorage), so the same visitor
//     finds the same story next time, without asking the AI again.
(function () {
  var box = document.getElementById('qs-app');
  if (!box) return;

  var API = 'https://api.alquran.cloud/v1/';
  var T = {
    search: { ar: 'ابحث عن سورة…', en: 'Find a surah…', fr: 'Chercher une sourate…' },
    loading: { ar: 'جارٍ التحميل…', en: 'Loading…', fr: 'Chargement…' },
    error: { ar: 'تعذّر التحميل. تحقّق من الاتصال ثم أعد المحاولة.', en: 'Could not load. Check your connection and try again.', fr: 'Chargement impossible. Vérifiez la connexion et réessayez.' },
    retry: { ar: 'أعد المحاولة', en: 'Try again', fr: 'Réessayer' },
    ayat: { ar: 'آية', en: 'ayat', fr: 'versets' },
    meccan: { ar: 'مكية', en: 'Meccan', fr: 'mecquoise' },
    medinan: { ar: 'مدنية', en: 'Medinan', fr: 'médinoise' },
    back: { ar: '→ كل السور', en: '← All surahs', fr: '← Toutes les sourates' },
    tell: { ar: 'احكِ لي هذه السورة', en: 'Tell me this surah', fr: 'Raconte-moi cette sourate' },
    tellNote: {
      ar: 'تُروى السورة كحكاية قصيرة، اعتمادًا على تفسير الميسّر وحده. يتطلّب ذلك تسجيل دخول مجاني إلى Puter في المرة الأولى.',
      en: 'The surah is told as a short story, based only on Tafsir al-Muyassar. The first time, a free Puter sign-in is needed.',
      fr: 'La sourate est racontée comme une courte histoire, uniquement à partir du tafsir al-Muyassar. La première fois, une connexion gratuite à Puter est nécessaire.'
    },
    writing: { ar: 'نقرأ التفسير ونكتب الحكاية… (قد يستغرق ذلك دقيقة)', en: 'Reading the tafsir and writing the story… (this can take a minute)', fr: 'Lecture du tafsir et écriture du récit… (cela peut prendre une minute)' },
    failed: { ar: 'لم تُكتب الحكاية. أعد المحاولة بعد قليل.', en: 'The story could not be written. Try again in a moment.', fr: 'Le récit n’a pas pu être écrit. Réessayez dans un instant.' },
    points: { ar: 'النقاط الرئيسية', en: 'Key points', fr: 'Points clés' },
    note: {
      ar: 'حكاية مبسّطة كتبها ذكاء اصطناعي اعتمادًا على تفسير الميسّر. ليست هي القرآن ولا تُغني عنه، وقد تخطئ: ارجع دائمًا إلى نص القرآن وكتب التفسير وأهل العلم. والله أعلم.',
      en: 'A simplified story written by an AI from Tafsir al-Muyassar. It is not the Quran and does not replace it, and it can be wrong: always go back to the Quran itself, the books of tafsir and people of knowledge. Allah knows best.',
      fr: 'Un récit simplifié écrit par une IA à partir du tafsir al-Muyassar. Ce n’est pas le Coran et il ne le remplace pas, et il peut se tromper : revenez toujours au texte du Coran, aux livres de tafsir et aux savants. Allah sait mieux.'
    },
    readAyat: { ar: 'اقرأ آيات السورة وتفسيرها', en: 'Read the ayat and their tafsir', fr: 'Lire les versets et leur tafsir' },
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
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function dirOf(node) { node.setAttribute('dir', L === 'ar' ? 'rtl' : 'ltr'); node.setAttribute('lang', L); }
  function plainName(s) { return s.name.replace(/^سُورَةُ\s*/, ''); }

  var surahs = [];
  var intro = document.querySelector('.qs-intro');

  // ---- List of the 114 surahs
  function drawList() {
    box.textContent = '';
    if (intro) intro.hidden = false;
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
      if (lsGet('kbk-qs:' + L + ':' + s.number)) a.classList.add('read');
      grid.appendChild(a);
    });
    box.appendChild(grid);
    box.appendChild(empty);
    input.addEventListener('input', function () {
      var q = input.value.trim().toLowerCase().replace(/[ً-ْٰ]/g, '');
      var shown = 0;
      grid.querySelectorAll('.qs-card').forEach(function (c) {
        var hay = c.getAttribute('data-q').replace(/[ً-ْٰ]/g, '');
        var ok = !q || hay.indexOf(q) > -1;
        c.hidden = !ok;
        if (ok) shown++;
      });
      empty.hidden = shown > 0;
    });
  }

  // ---- One surah, told as a story
  function drawSurah(n) {
    var s = surahs[n - 1];
    box.textContent = '';
    if (intro) intro.hidden = true;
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
    box.appendChild(head);

    var body = el('div', 'qs-body');
    box.appendChild(body);
    var saved = lsGet('kbk-qs:' + L + ':' + n);
    if (saved && saved.story) showStory(body, saved);
    else askButton(body, n);

    var links = el('div', 'qs-links');
    var tf = el('a', 'btn outline', t('readAyat'));
    tf.href = '/alhamdulillah/tafsir/#' + n;
    links.appendChild(tf);
    box.appendChild(links);

    var nav = el('div', 'qs-nav');
    if (n > 1) { var p = el('a', 'qs-step', t('prev') + ' · ' + plainName(surahs[n - 2])); p.href = '#' + (n - 1); nav.appendChild(p); }
    else nav.appendChild(el('span'));
    if (n < 114) { var x = el('a', 'qs-step next', t('next') + ' · ' + plainName(surahs[n])); x.href = '#' + (n + 1); nav.appendChild(x); }
    box.appendChild(nav);
    window.scrollTo(0, 0);
  }

  function askButton(body, n) {
    body.textContent = '';
    var wrap = el('div', 'qs-ask');
    wrap.appendChild(el('p', 'qs-muted', t('tellNote')));
    var go = el('button', 'btn qs-go', t('tell'));
    go.type = 'button';
    wrap.appendChild(go);
    body.appendChild(wrap);
    go.addEventListener('click', function () { write(body, n, go); });
  }

  function showStory(body, st) {
    body.textContent = '';
    var story = el('div', 'qs-story');
    dirOf(story);
    st.story.split(/\n+/).forEach(function (line) {
      line = line.trim();
      if (!line) return;
      if (/^#{1,4}\s*/.test(line)) story.appendChild(el('h3', '', line.replace(/^#{1,4}\s*/, '')));
      else story.appendChild(el('p', '', line));
    });
    body.appendChild(story);
    if (st.points && st.points.length) {
      var kp = el('div', 'qs-points');
      dirOf(kp);
      kp.appendChild(el('h3', '', t('points')));
      var ul = el('ul');
      st.points.forEach(function (p) { ul.appendChild(el('li', '', p)); });
      kp.appendChild(ul);
      body.appendChild(kp);
    }
    body.appendChild(el('p', 'qs-note', t('note')));
  }

  // ---- AI (Puter.js, loaded only when asked)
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

  // Long surahs: each aya's tafsir is shortened so the whole surah still fits
  function tafsirText(ayahs) {
    var MAX = 45000;
    var all = ayahs.map(function (a) { return a.numberInSurah + '. ' + a.text.replace(/\s+/g, ' ').trim(); });
    var total = all.join('\n').length;
    if (total <= MAX) return all.join('\n');
    var each = Math.max(80, Math.floor(MAX / ayahs.length));
    return all.map(function (x) { return x.length > each ? x.slice(0, each) + '…' : x; }).join('\n');
  }

  function prompt(s, tafsir) {
    var lname = { ar: 'simple Modern Standard Arabic', en: 'English', fr: 'French' }[L];
    var words = s.numberOfAyahs < 20 ? '180 to 300' : s.numberOfAyahs < 80 ? '300 to 500' : '450 to 700';
    return 'You retell surahs of the Quran as short, lively, easy stories for ordinary readers (young people included), with deep respect.\n' +
      'Retell Surah ' + s.englishName + ' (' + s.name + ', number ' + s.number + ', ' + s.numberOfAyahs + ' ayat, ' + s.revelationType + ') in ' + lname + '.\n' +
      'Rules:\n' +
      '- Use ONLY what Tafsir al-Muyassar below says. Do not add hadiths, scholars, opinions, dates, names or details that are not in it. No fatwas.\n' +
      '- Tell it like a story that flows, in the order of the surah, not aya by aya. No aya numbers. Short paragraphs (2 to 4 sentences). About ' + words + ' words.\n' +
      '- You may add 2 to 4 short subheadings, each on its own line starting with "## ".\n' +
      '- Speak of Allah with respect (in Arabic: الله سبحانه وتعالى or الله عزّ وجلّ; after the Prophet ﷺ). If you quote the Quran, only a few words, in Arabic, exactly as in the tafsir.\n' +
      '- Then 4 to 6 key points: lessons a reader can keep, one short sentence each.\n' +
      '- No markdown other than "## " and "- ". No introduction like "Here is".\n' +
      'Answer exactly in this form:\n###STORY\n(the story)\n###POINTS\n- point\n- point\n\n' +
      'Tafsir al-Muyassar of the surah (Arabic):\n' + tafsir;
  }

  function parse(txt) {
    txt = txt.replace(/\*\*/g, '').replace(/\r/g, '');
    var parts = txt.split(/#{2,3}\s*POINTS\s*/i);
    var story = parts[0].replace(/#{2,3}\s*STORY\s*/i, '').trim();
    var points = (parts[1] || '').split(/\n+/).map(function (l) { return l.replace(/^\s*[-•*\d.)]+\s*/, '').trim(); }).filter(Boolean);
    return { v: 1, story: story, points: points.slice(0, 8) };
  }

  function write(body, n, go) {
    var s = surahs[n - 1];
    go.disabled = true;
    var wait = el('p', 'qs-muted qs-wait', t('writing'));
    body.appendChild(wait);
    loadPuter().then(function () {
      if (!puter.auth.isSignedIn()) return puter.auth.signIn();
    }).then(function () {
      if (!puter.auth.isSignedIn()) throw new Error('signin');
      return getJSON(API + 'surah/' + n + '/ar.muyassar');
    }).then(function (j) {
      return puter.ai.chat(prompt(s, tafsirText(j.data.ayahs)));
    }).then(function (r) {
      var txt = typeof r === 'string' ? r : (r && r.message && (typeof r.message.content === 'string' ? r.message.content
        : (r.message.content || []).map(function (c) { return c.text || ''; }).join(''))) || String(r || '');
      var st = parse(txt);
      if (st.story.length < 80) throw new Error('short');
      lsSet('kbk-qs:' + L + ':' + n, st);
      if (location.hash === '#' + n) showStory(body, st);
    }).catch(function () {
      go.disabled = false;
      wait.textContent = t('failed');
    });
  }

  // ---- Address: #18 opens surah 18, empty address shows the list
  function route() {
    if (!surahs.length) return;
    var m = location.hash.match(/^#(\d{1,3})$/);
    var n = m ? +m[1] : 0;
    if (n >= 1 && n <= 114) drawSurah(n);
    else drawList();
  }
  window.addEventListener('hashchange', route);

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

  load();
})();
