// Reading bar of القرآن حكاية and تفسير القرآن: a small panel at the bottom of the screen
// that says where the reader is (surah, aya, page, juz) and how much of the surah is read:
// a bar, a golden star that rolls along it, and the percentage.
//   var rb = KBKReadBar({ lang: 'fr', rows: function () {…}, at: function (aya) {…}, ended: function () {…}, total: 286, player: true });
//     rows()   the blocks being read, in order: [{ node, from, to }] (from / to in ayat, decimals allowed)
//     at(aya)  what to show for that aya: [[label, value], …]
//     ended()  true when the last block of the surah is on the page (then 100 % at the bottom)
//     moved(aya)  optional, called when the aya changes while scrolling
//     player   true when a player bar already sits under it
//   rb.hold(value) the voice decides the place (in ayat); rb.hold(null) the scroll decides again
//   rb.update()    the page has changed; rb.close()
// Everything is worked out in the visitor's browser, nothing is stored. Style: assets/read-bar.css.
window.KBKReadBar = function (o) {
  var LABEL = { ar: 'ما قرأته من السورة', en: 'Surah read', fr: 'Sourate lue' };
  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    return n;
  }
  function num(n) { return o.lang === 'ar' ? String(n).replace(/\d/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[d]; }) : String(n); }

  var box = el('div', 'rb' + (o.player ? ' with-player' : ''));
  box.setAttribute('translate', 'no');
  box.setAttribute('lang', o.lang);
  box.setAttribute('dir', o.lang === 'ar' ? 'rtl' : 'ltr');
  var chips = el('div', 'rb-chips');
  var line = el('div', 'rb-line');
  var track = el('div', 'rb-track');
  track.setAttribute('role', 'progressbar');
  track.setAttribute('aria-label', LABEL[o.lang]);
  track.setAttribute('aria-valuemin', 0);
  track.setAttribute('aria-valuemax', 100);
  track.appendChild(el('i', 'rb-fill'));
  var dots = [25, 50, 75].map(function (v) {
    var d = el('i', 'rb-dot');
    d.style.setProperty('--at', v / 100);
    track.appendChild(d);
    return { v: v, node: d };
  });
  var star = el('i', 'rb-star');
  track.appendChild(star);
  var pct = el('b', 'rb-pct');
  line.appendChild(track);
  line.appendChild(pct);
  box.appendChild(chips);
  box.appendChild(line);
  document.body.appendChild(box);
  document.body.classList.add('has-rb');

  var held = null, shownAya = 0, shownPct = -1, asked = 0, closed = false;

  function draw(v) { // v: ayat read, with decimals
    v = Math.max(0, Math.min(o.total, v));
    var aya = Math.max(1, Math.min(o.total, Math.ceil(v - 0.001)));
    var p = v >= o.total - 0.001 ? 100 : Math.min(99, Math.floor(100 * v / o.total));
    box.style.setProperty('--p', v / o.total);
    if (aya !== shownAya) {
      var first = !shownAya;
      shownAya = aya;
      chips.textContent = '';
      o.at(aya).forEach(function (x) {
        var c = el('span', 'rb-chip');
        c.appendChild(el('small', '', x[0]));
        c.appendChild(el('b', '', x[1].replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, '').replace(/\u0671/g, '\u0627'))); // without vowel signs: easier to read small
        chips.appendChild(c);
      });
      if (!first && o.moved) o.moved(aya);
    }
    if (p !== shownPct) {
      var step = shownPct >= 0 && [25, 50, 75, 100].some(function (m) { return shownPct < m && p >= m; });
      shownPct = p;
      pct.textContent = o.lang === 'ar' ? num(p) + '٪' : p + (o.lang === 'fr' ? '\u202f%' : '%');
      track.setAttribute('aria-valuenow', p);
      dots.forEach(function (d) { d.node.classList.toggle('on', p >= d.v); });
      box.classList.toggle('full', p === 100);
      if (step) { // a quarter more: the star jumps
        star.classList.remove('hop');
        void star.offsetWidth;
        star.classList.add('hop');
      }
    }
  }

  // The reading line: a little above the middle of the screen. It starts at the top of the
  // screen when the page is at its top, and ends at the bottom when the page is at its end,
  // so short surahs also go from 0 to 100 %.
  function readingLine() {
    var h = window.innerHeight, y = Math.max(0, window.pageYOffset), left = document.documentElement.scrollHeight - h - y;
    var a = y < h * 0.45 ? y / h : 0.45;
    if (o.ended()) {
      if (y + left < h) return left < 2 ? h : h * y / (y + left);
      if (left < h * 0.55) a = 1 - Math.max(0, left) / h;
    }
    return h * a;
  }
  function measure() {
    asked = 0;
    if (closed) return;
    if (held != null) return draw(held);
    var rows = o.rows();
    if (!rows.length) return draw(o.start ? o.start - 1 : 0);
    var y = readingLine(), lo = 0, hi = rows.length - 1;
    while (lo < hi) { // first block whose bottom is under the line
      var mid = (lo + hi) >> 1;
      if (rows[mid].node.getBoundingClientRect().bottom > y) hi = mid; else lo = mid + 1;
    }
    var r = rows[lo], b = r.node.getBoundingClientRect();
    var f = b.height ? Math.max(0, Math.min(1, (y - b.top) / b.height)) : 0;
    draw(r.from + f * (r.to - r.from));
  }
  function update() { if (!asked) asked = requestAnimationFrame(measure); }
  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  // A tafsir opened or closed, a new passage, another text size: measure again
  var sized = window.ResizeObserver ? new ResizeObserver(update) : null;
  if (sized) sized.observe(document.body);
  measure();

  return {
    update: update,
    hold: function (v) { held = v; update(); },
    close: function () {
      closed = true;
      if (sized) sized.disconnect();
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
      box.remove();
      document.body.classList.remove('has-rb');
    }
  };
};
