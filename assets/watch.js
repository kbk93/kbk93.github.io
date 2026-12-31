// Home page: the green watch above the framed print (drawn in code by home_watch() in
// build/build.py: no image). It shows the visitor's own local time, read from their device,
// the day in the language chosen on the site, and the date on the small dial.
// Nothing is stored or sent, Claude is not involved.
(function () {
  var w = document.getElementById('kw');
  if (!w || !w.animate || !window.Intl) return;
  var DAYS = {
    en: ['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
    fr: ['DIM', 'LUN', 'MAR', 'MER', 'JEU', 'VEN', 'SAM'],
    ar: ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت']
  };
  var fmt = new Intl.DateTimeFormat('en-GB', {
    hour12: false, calendar: 'gregory', numberingSystem: 'latn', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: 'numeric', minute: 'numeric', second: 'numeric'
  });
  var day = w.querySelector('.kw-day'), num = w.querySelector('.kw-num'), small = w.querySelector('.kw-small');
  var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function hand(cls, seconds, easing) {
    return w.querySelector(cls).animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(360deg)' }],
      { duration: seconds * 1000, iterations: Infinity, easing: easing || 'linear' });
  }
  // The browser turns the hands by itself; sync() only puts them back on the right time
  var h = hand('.kw-h', 43200), m = hand('.kw-m', 3600), s = hand('.kw-s', 60, calm ? 'steps(60)' : 'linear');

  function lang() {
    try { var l = localStorage.getItem('kbk-lang'); if (DAYS[l]) return l; } catch (e) {}
    return 'en';
  }
  function sync(hands) {
    var now = new Date(), p = {};
    fmt.formatToParts(now).forEach(function (x) { p[x.type] = +x.value; });
    var l = lang(), name = DAYS[l][new Date(Date.UTC(p.year, p.month - 1, p.day)).getUTCDay()];
    if (day.textContent !== name) {
      day.textContent = name;
      day.setAttribute('class', 'kw-day' + (l === 'ar' ? ' ar' : ''));
    }
    if (num.textContent !== String(p.day)) {
      num.textContent = p.day;
      small.setAttribute('transform', 'rotate(' + (p.day % 31) * 360 / 31 + ' 220 293)');
    }
    if (hands === true) {
      var t = ((p.hour % 12) * 3600 + p.minute * 60 + p.second) * 1000 + now.getMilliseconds();
      h.currentTime = t; m.currentTime = t % 3600000; s.currentTime = t % 60000;
    }
  }
  sync(true);
  w.classList.add('on');
  setInterval(sync, 1000);
  setInterval(function () { sync(true); }, 60000);
  document.addEventListener('visibilitychange', function () { if (!document.hidden) sync(true); });
  window.addEventListener('pageshow', function () { sync(true); });
})();
