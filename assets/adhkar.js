// Adhkar bar, just under the news ticker, on every page.
// One dhikr at a time, in Arabic, with its meaning in the visitor's language
// (EN / FR, written here so it changes at once when they switch; in Arabic only
// the dhikr is shown). Each one stays 7 seconds, with a quick fade between them.
// Everything runs in the visitor's browser: nothing stored, Claude not involved.
(function () {
  if (document.querySelector('.adhkar')) return;
  var header = document.querySelector('.site-header');
  if (!header) return;

  var STAY = 7000, FADE = 350;

  var ADHKAR = [
    ['سُبْحَانَ اللهِ', 'Glory be to Allah', 'Gloire à Allah'],
    ['الْحَمْدُ لِلَّهِ', 'Praise be to Allah', 'Louange à Allah'],
    ['لَا إِلَهَ إِلَّا اللهُ', 'There is no god but Allah', "Il n'y a de dieu qu'Allah"],
    ['اللهُ أَكْبَرُ', 'Allah is the Greatest', 'Allah est le plus Grand'],
    ['أَسْتَغْفِرُ اللهَ', 'I seek forgiveness from Allah', "Je demande pardon à Allah"],
    ['سُبْحَانَ اللهِ وَبِحَمْدِهِ', 'Glory and praise be to Allah', 'Gloire et louange à Allah'],
    ['سُبْحَانَ اللهِ الْعَظِيمِ', 'Glory be to Allah, the Almighty', 'Gloire à Allah, le Très Grand'],
    ['لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللهِ', 'There is no power and no strength except with Allah', "Il n'y a de force ni de puissance qu'en Allah"],
    ['أَسْتَغْفِرُ اللهَ وَأَتُوبُ إِلَيْهِ', 'I seek forgiveness from Allah and turn to Him in repentance', 'Je demande pardon à Allah et je me repens à Lui'],
    ['اللَّهُمَّ صَلِّ وَسَلِّمْ عَلَى نَبِيِّنَا مُحَمَّدٍ', 'O Allah, send prayers and peace upon our Prophet Muhammad', 'Ô Allah, prie sur notre Prophète Muhammad et salue-le'],
    ['حَسْبُنَا اللهُ وَنِعْمَ الْوَكِيلُ', 'Allah is enough for us, and He is the best Guardian', 'Allah nous suffit, et quel excellent Garant'],
    ['لَا إِلَهَ إِلَّا أَنْتَ سُبْحَانَكَ إِنِّي كُنْتُ مِنَ الظَّالِمِينَ', 'There is no god but You, glory be to You, I was among the wrongdoers', "Il n'y a de dieu que Toi, gloire à Toi, j'ai été parmi les injustes"],
    ['رَبِّ اغْفِرْ لِي', 'My Lord, forgive me', 'Seigneur, pardonne-moi'],
    ['اللَّهُمَّ إِنَّكَ عَفُوٌّ تُحِبُّ الْعَفْوَ فَاعْفُ عَنِّي', 'O Allah, You are Forgiving and love to forgive, so forgive me', "Ô Allah, Tu es Celui qui pardonne et Tu aimes le pardon, alors pardonne-moi"],
    ['رَضِيتُ بِاللهِ رَبًّا، وَبِالْإِسْلَامِ دِينًا، وَبِمُحَمَّدٍ ﷺ نَبِيًّا', 'I am pleased with Allah as Lord, Islam as religion and Muhammad ﷺ as Prophet', "J'agrée Allah comme Seigneur, l'islam comme religion et Muhammad ﷺ comme Prophète"],
    ['تَوَكَّلْتُ عَلَى اللهِ', 'I put my trust in Allah', "Je place ma confiance en Allah"],
    ['يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ', 'O Ever-Living, O Sustainer, in Your mercy I seek relief', "Ô Vivant, ô Subsistant, c'est Ta miséricorde que j'implore"],
    ['رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ', 'Our Lord, give us good in this world and good in the Hereafter, and protect us from the Fire', "Seigneur, accorde-nous une belle part ici-bas et une belle part dans l'au-delà, et protège-nous du Feu"],
    ['سُبْحَانَ اللهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللهُ، وَاللهُ أَكْبَرُ', "Glory be to Allah, praise be to Allah, there is no god but Allah, Allah is the Greatest", "Gloire à Allah, louange à Allah, il n'y a de dieu qu'Allah, Allah est le plus Grand"],
    ['مَا شَاءَ اللهُ لَا قُوَّةَ إِلَّا بِاللهِ', 'What Allah wills; there is no strength except with Allah', "Ce qu'Allah veut ; il n'y a de force qu'en Allah"]
  ];
  var COL = { en: 1, fr: 2 };

  function getLang() {
    try { var v = localStorage.getItem('kbk-lang'); if (v === 'fr' || v === 'ar' || v === 'en') return v; } catch (e) {}
    return 'en';
  }
  var lang = getLang();

  var bar = document.createElement('div');
  bar.className = 'adhkar notranslate';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Adhkar');
  bar.innerHTML = '<p class="adhkar-line"><span class="adhkar-ar" lang="ar" dir="rtl"></span><span class="adhkar-tr"></span></p>';
  var ticker = header.querySelector('.ticker');
  if (ticker) ticker.parentNode.insertBefore(bar, ticker.nextSibling);
  else header.appendChild(bar); // inside the sticky header: stays fixed on every page
  var line = bar.querySelector('.adhkar-line');
  var ar = bar.querySelector('.adhkar-ar');
  var tr = bar.querySelector('.adhkar-tr');

  // A different starting point on each visit, then in order
  var i = Math.floor(Math.random() * ADHKAR.length);

  function fill() {
    var d = ADHKAR[i];
    ar.textContent = d[0];
    var col = COL[lang];
    tr.textContent = col ? d[col] : '';
    tr.hidden = !col;
    if (col) tr.setAttribute('lang', lang); else tr.removeAttribute('lang');
  }
  fill();
  line.classList.add('on');

  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function next() {
    if (document.hidden) return; // wait while the tab is not visible
    i = (i + 1) % ADHKAR.length;
    if (calm) { fill(); return; }
    line.classList.remove('on');
    setTimeout(function () { fill(); line.classList.add('on'); }, FADE);
  }
  setInterval(next, STAY + FADE);

  // Language picked with EN / FR / عربي: the meaning changes at once
  document.addEventListener('click', function (e) {
    var a = e.target.closest ? e.target.closest('[data-gt-lang]') : null;
    if (!a) return;
    setTimeout(function () {
      var l = getLang();
      if (l !== lang) { lang = l; fill(); }
    }, 50);
  });
})();
