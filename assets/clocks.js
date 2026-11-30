// Clocks of the Random banner: each one shows the time of its own time zone
// (data-tz), read from the visitor's device clock. Nothing is stored or sent.
(function () {
  var clocks = Array.prototype.slice.call(document.querySelectorAll('.clock[data-tz]'));
  if (!clocks.length || !window.Intl || !Intl.DateTimeFormat) return;

  var items = clocks.map(function (el) {
    var tz = el.getAttribute('data-tz');
    var fmt;
    try {
      fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
        weekday: 'short', day: 'numeric', month: 'short'
      });
    } catch (e) { return null; }
    return {
      el: el, fmt: fmt,
      h: el.querySelector('.h'), m: el.querySelector('.m'), s: el.querySelector('.s'),
      time: el.querySelector('.clock-time'), date: el.querySelector('.clock-date')
    };
  }).filter(Boolean);

  function turn(line, deg) { line.setAttribute('transform', 'rotate(' + deg + ' 100 100)'); }

  function tick() {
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

  tick();
  var timer = setInterval(tick, 1000);
  document.addEventListener('visibilitychange', function () {
    clearInterval(timer);
    if (!document.hidden) { tick(); timer = setInterval(tick, 1000); }
  });
})();
