// Clocks of the Random banner. Each one shows the time of its own time zone
// (data-tz), read from the visitor's device clock. Nothing is stored or sent.
// The two clocks in #clocks-random show other cities drawn from POOL: the draw
// changes every 2 minutes and is the same for every visitor.
(function () {
  if (!window.Intl || !Intl.DateTimeFormat) return;

  var POOL = [['Tokyo', 'Asia/Tokyo'], ['Dubai', 'Asia/Dubai'], ['Istanbul', 'Europe/Istanbul'], ['Cairo', 'Africa/Cairo'],
    ['London', 'Europe/London'], ['Moscow', 'Europe/Moscow'], ['Beijing', 'Asia/Shanghai'], ['Sydney', 'Australia/Sydney'],
    ['Los Angeles', 'America/Los_Angeles'], ['Toronto', 'America/Toronto'], ['São Paulo', 'America/Sao_Paulo'], ['Riyadh', 'Asia/Riyadh'],
    ['Casablanca', 'Africa/Casablanca'], ['Algiers', 'Africa/Algiers'], ['New Delhi', 'Asia/Kolkata'], ['Singapore', 'Asia/Singapore'],
    ['Mexico City', 'America/Mexico_City'], ['Johannesburg', 'Africa/Johannesburg']];
  var randomBox = document.getElementById('clocks-random');

  // The visitor's own clock: data-tz="local" becomes the time zone of their device.
  Array.prototype.forEach.call(document.querySelectorAll('.clock[data-tz="local"]'), function (el) {
    var tz = '';
    try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) {}
    if (!tz) { el.parentNode.removeChild(el); return; }
    el.setAttribute('data-tz', tz);
    var place = tz.split('/').pop().replace(/_/g, ' ');
    var city = el.querySelector('.clock-city');
    city.textContent = 'Your time';
    var sub = document.createElement('div');
    sub.className = 'clock-where';
    sub.textContent = place;
    city.parentNode.insertBefore(sub, city.nextSibling);
    el.querySelector('svg').setAttribute('aria-label', 'Clock: your time (' + place + ')');
  });
  var items = [];
  var lastSlot = -1;

  function collect() {
    items = Array.prototype.slice.call(document.querySelectorAll('.clock[data-tz]')).map(function (el) {
      var fmt;
      try {
        fmt = new Intl.DateTimeFormat('en-GB', {
          timeZone: el.getAttribute('data-tz'), hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
          weekday: 'long', day: 'numeric', month: 'short'
        });
      } catch (e) { return null; }
      return {
        el: el, fmt: fmt,
        h: el.querySelector('.h'), m: el.querySelector('.m'), s: el.querySelector('.s'),
        time: el.querySelector('.clock-time'), date: el.querySelector('.clock-date')
      };
    }).filter(Boolean);
  }

  function drawRandom() {
    if (!randomBox) return;
    var slot = Math.floor(Date.now() / 120000);
    if (slot === lastSlot) return;
    lastSlot = slot;
    var n = POOL.length;
    var x = (slot * 2654435761) >>> 0;
    var a = x % n;
    var b = (a + 1 + ((x >>> 8) % (n - 1))) % n;
    var els = randomBox.querySelectorAll('.clock');
    [a, b].forEach(function (k, i) {
      if (!els[i]) return;
      els[i].setAttribute('data-tz', POOL[k][1]);
      els[i].querySelector('.clock-city').textContent = POOL[k][0];
      els[i].querySelector('svg').setAttribute('aria-label', 'Clock: ' + POOL[k][0]);
    });
    collect();
  }

  function turn(line, deg) { line.setAttribute('transform', 'rotate(' + deg + ' 100 100)'); }

  function tick() {
    drawRandom();
    var now = new Date();
    items.forEach(function (c) {
      var p = {};
      c.fmt.formatToParts(now).forEach(function (x) { p[x.type] = x.value; });
      var hh = parseInt(p.hour, 10) % 24, mm = parseInt(p.minute, 10), ss = parseInt(p.second, 10);
      turn(c.h, (hh % 12) * 30 + mm * 0.5);
      turn(c.m, mm * 6 + ss * 0.1);
      turn(c.s, ss * 6);
      c.time.textContent = p.hour + ':' + p.minute + ':' + p.second;
      c.date.textContent = p.weekday + ' ' + p.day + ' ' + p.month;
      c.el.classList.toggle('night', hh < 6 || hh >= 19);
    });
  }

  collect();
  tick();
  var timer = setInterval(tick, 1000);
  document.addEventListener('visibilitychange', function () {
    clearInterval(timer);
    if (!document.hidden) { tick(); timer = setInterval(tick, 1000); }
  });
})();
