// Home page: a 4-second opening, once per visit. The K logo (in colour) flies over
// a white page while a crazy comic-book city, in black and white, pops up under it;
// then the city folds away and the logo lands on its place in the header.
// - Loaded right after <body>, before anything is painted, so the page never flashes.
// - Only a layer on top of the page, removed at the end: address, title, texts and
//   tags of the home page are untouched (the HTML is complete underneath).
// - Nothing in it can be clicked. Not played when the device asks for less motion.
// - Everything is drawn here, in the visitor's browser: no image, nothing stored
//   but a "seen" mark for the visit (sessionStorage "kbk-intro").
// Three versions, chosen alone by the date in Tunis, same length:
// - every Friday, for ever: a mosque, another one each week (100 in turn, the Tunisian one
//   first), the faithful walking to it (blank faces), and the Friday greeting, always in
//   Arabic, no other words;
// - until 15 January 2027 included, except Fridays: "2027" alone, over an office city;
// - all other days: one of 100 openings, another at each visit (the city is number 1). On one
//   device the 100 all play, in a shuffled order, before any comes back (localStorage
//   "kbk-intro-deck"; nothing else is kept).
// The 99 other openings and 99 other mosques are drawn by intro-more.js, loaded only when one
// of them is about to play. If it cannot load, the city or the first mosque plays instead.
// To see it again: open /?intro (or /?intro=1 to /?intro=100, /?intro=friday,
// /?intro=friday-1 to /?intro=friday-100, /?intro=newyear, /?intro=city)
(function () {
  var NEW_YEAR_END = '2027-01-15';
  var COUNT = 100, WEEK = 604800000, FIRST_FRIDAY = Date.UTC(2027, 0, 1);
  var num = /[?&]intro=(friday-)?(\d{1,3})\b/.exec(location.search);
  var asked = num ? (num[1] ? 'friday' : 'city') : (/[?&]intro=(friday|newyear|city)\b/.exec(location.search) || [])[1];
  var me = document.currentScript;
  var tunis = new Date(Date.now() + 3600000);   // Tunis is UTC+1 all year
  var MODE = asked || (tunis.getUTCDay() === 5 ? 'friday' : tunis.toISOString().slice(0, 10) <= NEW_YEAR_END ? 'newyear' : 'city');
  var TOTAL = 4000;
  var root = document.documentElement, NS = 'http://www.w3.org/2000/svg';
  try {
    if (!Element.prototype.animate) return;
    if (!/[?&]intro\b/.test(location.search)) {
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      var seen = sessionStorage.getItem('kbk-intro');   // '1': set by other pages, no opening at all
      if (seen === '1' || seen === MODE) return;
    }
    sessionStorage.setItem('kbk-intro', MODE);
  } catch (e) { return; }

  // Which one plays
  var PICK = 1;
  function deck() {   // next card of this device's shuffled deck
    var d = [], last = 0, i, j, t;
    try { d = JSON.parse(localStorage.getItem('kbk-intro-deck')) || []; } catch (e) { d = []; }
    if (!Array.isArray(d)) d = [];
    d = d.filter(function (v) { return v >= 1 && v <= COUNT; });
    if (d.length < 2) {
      last = d[0] || 0; d = [];
      for (i = 1; i <= COUNT; i++) if (i !== last) d.push(i);
      for (i = d.length - 1; i > 0; i--) { j = Math.floor(Math.random() * (i + 1)); t = d[i]; d[i] = d[j]; d[j] = t; }
      if (last) d.push(last);
    }
    last = d.pop();
    try { localStorage.setItem('kbk-intro-deck', JSON.stringify(d)); } catch (e) {}
    return last;
  }
  if (num) PICK = Math.max(1, Math.min(COUNT, +num[2]));
  else if (MODE === 'friday') PICK = ((Math.floor((tunis - FIRST_FRIDAY) / WEEK) % COUNT) + COUNT) % COUNT + 1;
  else if (MODE === 'city' && !/[?&]intro=city\b/.test(location.search)) PICK = deck();

  var css = document.createElement('style');
  css.textContent =
    '#kbk-intro{position:fixed;inset:0;z-index:9999;overflow:hidden;contain:strict;touch-action:none;cursor:default;direction:ltr;-webkit-user-select:none;user-select:none}' +
    '#kbk-intro .sky,#kbk-intro .town{position:absolute;inset:0}' +
    '#kbk-intro .sky{background:#fff}' +
    '#kbk-intro svg{position:absolute;display:block;overflow:visible;will-change:transform}' +
    '#kbk-intro .say{position:absolute;left:0;right:0;z-index:60;text-align:center}' +
    '#kbk-intro .say svg{position:static;margin:0 auto}' +
    '#kbk-intro .say .years{display:flex;justify-content:center;direction:ltr}#kbk-intro .say .years svg{margin:0}' +
    '#kbk-intro .kbk-draw path{stroke-dasharray:1 1.3;animation:kbk-line .95s var(--t) ease-in-out both,kbk-fill .35s calc(var(--t) + .75s) ease-in both}' +
    '@keyframes kbk-line{from{stroke-dashoffset:1.15}to{stroke-dashoffset:0}}@keyframes kbk-fill{from{fill-opacity:0}to{fill-opacity:1}}' +
    '@keyframes kbk-turn{to{transform:rotate(360deg)}}@keyframes kbk-rock{from{transform:rotate(calc(-1*var(--a)))}to{transform:rotate(var(--a))}}' +
    '.brand .logo-fx{visibility:hidden;animation:none!important}';
  document.head.appendChild(css);
  var box = document.createElement('div');
  box.id = 'kbk-intro';
  box.className = 'notranslate';
  box.setAttribute('aria-hidden', 'true');
  box.innerHTML = '<div class="sky"></div><div class="town"></div>';
  document.body.appendChild(box);
  var sky = box.firstChild, town = box.lastChild;
  function stop(ev) { ev.preventDefault(); ev.stopPropagation(); }
  ['wheel', 'touchmove', 'click'].forEach(function (n) { box.addEventListener(n, stop, { passive: false }); });

  function end() {
    if (box.parentNode) box.parentNode.removeChild(box);
    if (css.parentNode) css.parentNode.removeChild(css);
  }

  // ---------- Pen: slightly shaky ink lines ----------
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
  function rr(a, b) { return a + rnd() * (b - a); }
  function n1(v) { return Math.round(v * 10) / 10; }
  function shake(a) { return (rnd() - .5) * 2 * a; }
  var INK = '#111', S = 1, SW = 2.4;

  function path(pts, closed) {
    var d = 'M' + n1(pts[0][0]) + ' ' + n1(pts[0][1]), k = pts.length + (closed ? 1 : 0);
    for (var i = 1; i < k; i++) {
      var a = pts[i - 1], b = pts[i % pts.length];
      var len = Math.hypot(b[0] - a[0], b[1] - a[1]), j = Math.min(2.4, len * .035);
      d += 'Q' + n1((a[0] + b[0]) / 2 + shake(j)) + ' ' + n1((a[1] + b[1]) / 2 + shake(j)) + ' ' + n1(b[0]) + ' ' + n1(b[1]);
    }
    return d + (closed ? 'Z' : '');
  }
  function el(d, fill, w) {
    return '<path d="' + d + '" fill="' + (fill || 'none') + '" stroke="' + INK + '" stroke-width="' + n1((w || 1) * SW) + '" stroke-linejoin="round" stroke-linecap="round"/>';
  }
  function poly(pts, fill, w) { return el(path(pts, true), fill || '#fff', w); }
  function line(pts, w) { return el(path(pts, false), 'none', w); }
  function oval(x, y, rx, ry, fill, w) {
    return '<ellipse cx="' + n1(x) + '" cy="' + n1(y) + '" rx="' + n1(rx) + '" ry="' + n1(ry) + '" fill="' + (fill || '#fff') + '" stroke="' + INK + '" stroke-width="' + n1((w || 1) * SW) + '"/>';
  }
  function rect(x, y, w, h, fill, k) { return poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill, k); }

  // ---------- Buildings: each draws itself in a w x h box, feet at the bottom ----------
  // A tower that leans, bends, swells or pinches
  function tower(w, h) {
    var lean = shake(w * .28), bend = shake(w * .26), belly = rr(-.13, .16), dark = rnd() < .3;
    var roof = Math.floor(rnd() * 6), top = roof === 5 ? 0 : w * rr(.3, .55), H = h - top;
    function P(u, v) {   // u: 0 left..1 right, v: 0 foot..1 top
      var hw = w * (.41 + belly * Math.sin(v * Math.PI)) * (1 - .1 * v);
      return [w / 2 + lean * v * v + bend * Math.sin(v * Math.PI) + (u - .5) * 2 * hw, h - v * H];
    }
    var L = [], R = [], i, o = '';
    for (i = 0; i <= 7; i++) { L.push(P(0, i / 7)); R.unshift(P(1, i / 7)); }
    // roof first: the walls cover its foot
    var a = P(0, 1), b = P(1, 1), m = [(a[0] + b[0]) / 2, a[1]], rw = b[0] - a[0];
    if (roof === 0) o += poly([[a[0] - 7, a[1]], [m[0] + shake(rw * .3), a[1] - top], [b[0] + 7, b[1]]], dark ? '#fff' : INK);
    if (roof === 1) o += line([[m[0], m[1] - top * .5], [m[0] + 3, m[1] - top]]) + oval(m[0] + 3, m[1] - top, 4 * S, 4 * S, INK) +
      el('M' + n1(a[0] + 3) + ' ' + n1(a[1] + 2) + 'Q' + n1(a[0]) + ' ' + n1(a[1] - top * .7) + ' ' + n1(m[0]) + ' ' + n1(m[1] - top * .7) + 'T' + n1(b[0] - 3) + ' ' + n1(b[1] + 2) + 'Z', '#fff');
    if (roof === 2) o += line([[m[0] - rw * .2, m[1]], [m[0] - rw * .24, m[1] - top * .5]]) + line([[m[0] + rw * .2, m[1]], [m[0] + rw * .24, m[1] - top * .5]]) +
      rect(m[0] - rw * .3, m[1] - top * .85, rw * .6, top * .5, '#fff') + poly([[m[0] - rw * .38, m[1] - top * .82], [m[0], m[1] - top * 1.1], [m[0] + rw * .38, m[1] - top * .82]], INK);
    if (roof === 3) o += poly([[a[0], a[1] + 3], [a[0] - 4, a[1] - top * .8], [b[0], b[1] + 3]], '#fff');
    if (roof === 4) o += line([[m[0], m[1]], [m[0] - 4, m[1] - top]]) + line([[m[0] - 9 * S, m[1] - top * .75], [m[0] + 8 * S, m[1] - top * .7]], .8) + line([[m[0] - 7 * S, m[1] - top * .5], [m[0] + 7 * S, m[1] - top * .45]], .8);
    o += poly(L.concat(R), dark ? INK : '#fff', 1.15);
    // windows
    var kind = Math.floor(rnd() * 4), cols = Math.max(2, Math.round(w / (24 * S))), rows = Math.max(3, Math.round(H / (30 * S)));
    var litF = '#fff', offF = dark ? INK : '#fff', c, r;
    var W = dark ? .5 : .75;
    for (r = 0; r < rows; r++) {
      var v0 = (r + .3) / (rows + .15), v1 = (r + .85) / (rows + .15);
      if (r === 0) {   // door
        o += poly([P(.38, 0), P(.38, v1 * .95), P(.62, v1 * .95), P(.62, 0)], dark ? '#fff' : INK, .8);
        continue;
      }
      if (kind === 3) {   // long bands
        o += poly([P(.12, v0), P(.12, v1), P(.88, v1), P(.88, v0)], dark ? '#fff' : r % 2 ? INK : '#fff', W);
        continue;
      }
      for (c = 0; c < cols; c++) {
        if (rnd() < .07) continue;
        var u0 = (c + .24) / cols * .9 + .05, u1 = (c + .8) / cols * .9 + .05, f = dark ? litF : (rnd() < .5 ? INK : offF);
        if (kind === 1) { var q = P((u0 + u1) / 2, (v0 + v1) / 2), rad = Math.min((P(u1, v0)[0] - P(u0, v0)[0]) / 2, 8.5 * S); o += oval(q[0], q[1], rad, rad * 1.1, f, W); }
        else o += poly([P(u0, v0), P(u0 + shake(.015), v1), P(u1, v1 + shake(.006)), P(u1, v0)], f, W);
      }
    }
    if (!dark) {   // hatching on the shadow side
      for (i = 0; i < h / (9 * S); i++) { var vv = i / (h / (9 * S)); if (vv < .97) o += line([P(.93, vv), P(1, Math.min(1, vv + .02))], .5); }
    }
    return o;
  }
  // Read: a pile of books you could live in
  function books(w, h) {
    var o = '', y = h, i = 0;
    while (y > h * .12) {
      var bh = Math.min(y, rr(26, 40) * S), bw = w * rr(.74, .98), x = (w - bw) / 2 + shake(w * .07), f = i % 3 === 1;
      o += rect(x, y - bh, bw, bh, f ? INK : '#fff', 1.1);
      var ink = f ? '#fff' : INK;
      o += rect(x + bw * .08, y - bh, bw * .05, bh, ink, .6);
      for (var k = 0; k < 3; k++) o += rect(x + bw * (.26 + k * .2), y - bh * .72, bw * .11, bh * .45, f ? '#fff' : k === i % 3 ? INK : '#fff', .7);
      y -= bh; i++;
    }
    return o;
  }
  // Arts: a pencil tower
  function pencil(w, h) {
    var a = w * .16, b = w * .84, t = Math.min(h * .34, w * 1.25), o = '';
    o += poly([[a, t], [w / 2, 0], [b, t]], '#fff', 1.1) + poly([[w / 2 - w * .1, t * .3], [w / 2, 0], [w / 2 + w * .1, t * .3]], INK);
    o += rect(a, t, b - a, h - t, '#fff', 1.15) + rect(a, t, (b - a) * .3, h - t, INK);
    o += el('M' + n1(a) + ' ' + n1(t) + 'q' + n1((b - a) / 6) + ' ' + n1(14 * S) + ' ' + n1((b - a) / 3) + ' 0t' + n1((b - a) / 3) + ' 0t' + n1((b - a) / 3) + ' 0', '#fff');
    o += line([[a + (b - a) * .68, t + 8], [a + (b - a) * .68, h]], .7);
    for (var y = t + 26 * S; y < h - 40 * S; y += 30 * S) o += rect(a + (b - a) * .4, y, (b - a) * .18, 15 * S, rnd() < .5 ? INK : '#fff', .75);
    return o + rect(a - 4, h - 22 * S, b - a + 8, 9 * S, '#fff');
  }
  // Videos: a television block on legs
  function tv(w, h) {
    var t = h * .24, o = line([[w * .5, t], [w * .24, 2]]) + line([[w * .5, t], [w * .8, h * .05]]) + oval(w * .24, 3, 4 * S, 4 * S, INK) + oval(w * .8, h * .05, 4 * S, 4 * S, INK);
    o += line([[w * .24, h * .84], [w * .14, h]], 1.6) + line([[w * .76, h * .84], [w * .86, h]], 1.6);
    o += poly([[w * .05, t + 3], [w * .96, t - 3], [w * .93, h * .87], [w * .08, h * .87]], '#fff', 1.25);
    o += poly([[w * .14, t + h * .07], [w * .7, t + h * .06], [w * .69, h * .78], [w * .15, h * .78]], INK, 1);
    o += poly([[w * .34, t + h * .17], [w * .57, h * .53], [w * .34, h * .68]], '#fff', .8);
    return o + oval(w * .82, t + h * .15, w * .05, w * .05, INK) + oval(w * .82, t + h * .28, w * .05, w * .05) + line([[w * .76, h * .66], [w * .88, h * .66]], .8) + line([[w * .76, h * .72], [w * .88, h * .72]], .8);
  }
  // Play!: a chess rook
  function rook(w, h) {
    var o = poly([[w * .24, h * .9], [w * .31, h * .28], [w * .69, h * .28], [w * .76, h * .9]], '#fff', 1.15), t = h * .06, b = h * .27;
    o += poly([[w * .16, b], [w * .14, t], [w * .3, t], [w * .3, t + h * .08], [w * .42, t + h * .08], [w * .42, t], [w * .58, t], [w * .58, t + h * .08], [w * .7, t + h * .08], [w * .7, t], [w * .86, t], [w * .84, b]], INK);
    o += rect(w * .1, h * .88, w * .8, h * .12, INK);
    o += rect(w * .42, h * .4, w * .16, h * .11, INK, .8) + rect(w * .34, h * .6, w * .12, h * .09, '#fff', .8) + rect(w * .56, h * .6, w * .12, h * .09, INK, .8);
    return o;
  }
  // Random: two dice on top of each other
  function dice(w, h) {
    var o = '', s = Math.min(w * .8, h * .52);
    function die(x, y, a, dots, f) {
      var g = '<g transform="rotate(' + a + ' ' + n1(x + s / 2) + ' ' + n1(y + s / 2) + ')">' + rect(x, y, s, s, f ? INK : '#fff', 1.15);
      dots.forEach(function (p) { g += oval(x + s * p[0], y + s * p[1], s * .085, s * .085, f ? '#fff' : INK, .5); });
      return g + '</g>';
    }
    o += die(w * .06, h - s, 0, [[.25, .25], [.75, .25], [.5, .5], [.25, .75], [.75, .75]], false);
    return o + die(w * .16, h - 2 * s + 1, -9, [[.27, .27], [.5, .5], [.73, .73]], true);
  }
  // Café: a cup with a door
  function cup(w, h) {
    var t = h * .4, o = '';
    [.3, .48, .64].forEach(function (x, i) {
      o += el('M' + n1(w * x) + ' ' + n1(t - 6) + 'q-9 -' + n1(h * .09) + ' 0 -' + n1(h * .16) + 't0 -' + n1(h * (.12 + (i % 2) * .06)), 'none', .9);
    });
    o += '<ellipse cx="' + n1(w * .85) + '" cy="' + n1(h * .62) + '" rx="' + n1(w * .12) + '" ry="' + n1(h * .13) + '" fill="#fff" stroke="' + INK + '" stroke-width="' + n1(SW * 2.6) + '"/>';
    o += poly([[w * .06, t], [w * .86, t], [w * .74, h * .95], [w * .2, h * .95]], '#fff', 1.2) + oval(w * .46, t, w * .4, h * .055, INK);
    o += el('M' + n1(w * .37) + ' ' + n1(h * .95) + 'V' + n1(h * .74) + 'q' + n1(w * .09) + ' -' + n1(h * .13) + ' ' + n1(w * .18) + ' 0V' + n1(h * .95) + 'Z', INK);
    return o + oval(w * .25, h * .64, w * .055, w * .055) + oval(w * .67, h * .64, w * .055, w * .055) + rect(w * .02, h * .95, w * .9, h * .05, INK);
  }
  // A white dome, for home
  function dome(w, h) {
    var t = h * .52, o = line([[w / 2, h * .16], [w / 2, h * .02]]) + oval(w / 2, h * .1, 3.5 * S, 3.5 * S, INK);
    o += el('M' + n1(w * .16) + ' ' + n1(t) + 'C' + n1(w * .14) + ' ' + n1(h * .04) + ' ' + n1(w * .86) + ' ' + n1(h * .04) + ' ' + n1(w * .84) + ' ' + n1(t) + 'Z', '#fff', 1.15);
    for (var i = 0; i < 5; i++) o += line([[w * (.66 + i * .03), h * (.22 + i * .055)], [w * (.76 + i * .015), h * (.27 + i * .055)]], .6);
    o += rect(w * .06, t, w * .88, h - t, '#fff', 1.15) + line([[w * .06, t + h * .07], [w * .94, t + h * .07]], .8);
    o += el('M' + n1(w * .36) + ' ' + n1(h) + 'V' + n1(h * .76) + 'a' + n1(w * .14) + ' ' + n1(w * .14) + ' 0 0 1 ' + n1(w * .28) + ' 0V' + n1(h) + 'Z', INK);
    return o + rect(w * .15, h * .7, w * .1, h * .11, INK, .8) + rect(w * .75, h * .7, w * .1, h * .11, INK, .8);
  }
  // A crane holding a speech bubble
  function crane(w, h) {
    var x = w * .24, k = 9 * S, y, o = line([[x - k, h], [x - k, h * .1]]) + line([[x + k, h], [x + k, h * .1]]);
    for (y = h; y > h * .16; y -= 24 * S) o += line([[x - k, y], [x + k, y - 24 * S]], .7);
    o += line([[0, h * .13], [w, h * .1]], 1.3) + line([[x, 0], [w * .92, h * .1]], .8) + line([[x, 0], [w * .03, h * .13]], .8) + line([[x, 0], [x, h * .12]], 1.2) + rect(0, h * .13, w * .12, h * .06, INK);
    var bx = w * .74, by = h * .33, rx = w * .27, ry = h * .085;
    o += line([[bx, h * .105], [bx, by - ry]], .8);
    o += el('M' + n1(bx - rx) + ' ' + n1(by) + 'a' + n1(rx) + ' ' + n1(ry) + ' 0 1 1 ' + n1(rx * 1.35) + ' ' + n1(ry * .93) + 'l' + n1(rx * .22) + ' ' + n1(ry * .7) + 'l-' + n1(rx * .62) + ' -' + n1(ry * .62) + 'A' + n1(rx) + ' ' + n1(ry) + ' 0 0 1 ' + n1(bx - rx) + ' ' + n1(by) + 'Z', '#fff', 1.1);
    return o + oval(bx - rx * .42, by, 3 * S, 3 * S, INK) + oval(bx, by, 3 * S, 3 * S, INK) + oval(bx + rx * .42, by, 3 * S, 3 * S, INK);
  }
  function palm(w, h) {
    var o = el('M' + n1(w * .44) + ' ' + n1(h) + 'Q' + n1(w * .62) + ' ' + n1(h * .6) + ' ' + n1(w * .48) + ' ' + n1(h * .28) + 'L' + n1(w * .56) + ' ' + n1(h * .28) + 'Q' + n1(w * .74) + ' ' + n1(h * .6) + ' ' + n1(w * .6) + ' ' + n1(h) + 'Z', '#fff');
    [[-.5, .16], [-.4, -.2], [0, -.28], [.4, -.18], [.5, .18], [-.2, .3], [.24, .32]].forEach(function (p) {
      var x = w * .52, y = h * .28, ex = x + p[0] * w, ey = y + p[1] * h;
      o += el('M' + n1(x) + ' ' + n1(y) + 'Q' + n1((x + ex) / 2) + ' ' + n1(Math.min(y, ey) - h * .1) + ' ' + n1(ex) + ' ' + n1(ey) + 'Q' + n1((x + ex) / 2) + ' ' + n1(Math.min(y, ey) + h * .02) + ' ' + n1(x) + ' ' + n1(y) + 'Z', INK, .6);
    });
    return o;
  }
  function lamp(w, h) {
    return el('M' + n1(w * .3) + ' ' + n1(h) + 'V' + n1(h * .22) + 'Q' + n1(w * .3) + ' ' + n1(h * .02) + ' ' + n1(w * .72) + ' ' + n1(h * .12), 'none', 1.6) + poly([[w * .5, h * .22], [w * .72, h * .1], [w * .96, h * .22]], INK) + oval(w * .73, h * .25, w * .1, w * .09);
  }
  function car(w, h) {
    return el('M' + n1(w * .04) + ' ' + n1(h * .8) + 'V' + n1(h * .5) + 'L' + n1(w * .22) + ' ' + n1(h * .44) + 'Q' + n1(w * .3) + ' 0 ' + n1(w * .52) + ' ' + n1(h * .04) + 'Q' + n1(w * .7) + ' ' + n1(h * .06) + ' ' + n1(w * .76) + ' ' + n1(h * .45) + 'L' + n1(w * .96) + ' ' + n1(h * .54) + 'V' + n1(h * .8) + 'Z', '#fff', 1.1) +
      poly([[w * .3, h * .42], [w * .36, h * .16], [w * .48, h * .15], [w * .48, h * .42]], INK, .8) + poly([[w * .54, h * .42], [w * .54, h * .15], [w * .64, h * .2], [w * .68, h * .42]], INK, .8) +
      oval(w * .25, h * .82, w * .1, w * .1, INK) + oval(w * .25, h * .82, w * .035, w * .035) + oval(w * .75, h * .82, w * .1, w * .1, INK) + oval(w * .75, h * .82, w * .035, w * .035);
  }
  // ---------- Sky ----------
  function cloud(w, h) {
    return el('M' + n1(w * .12) + ' ' + n1(h * .9) + 'C' + n1(-w * .08) + ' ' + n1(h * .8) + ' ' + n1(w * .02) + ' ' + n1(h * .4) + ' ' + n1(w * .22) + ' ' + n1(h * .5) + 'C' + n1(w * .24) + ' ' + n1(-h * .05) + ' ' + n1(w * .6) + ' ' + n1(-h * .05) + ' ' + n1(w * .64) + ' ' + n1(h * .36) + 'C' + n1(w * .86) + ' ' + n1(h * .15) + ' ' + n1(w * 1.1) + ' ' + n1(h * .75) + ' ' + n1(w * .88) + ' ' + n1(h * .9) + 'Z', '#fff');
  }
  function burst(w, h) {
    var p = [], n = 11, i, a, r;
    for (i = 0; i < n * 2; i++) { a = i / n * Math.PI; r = i % 2 ? .3 : rr(.42, .5); p.push([w / 2 + Math.cos(a) * w * r, h / 2 + Math.sin(a) * h * r]); }
    return poly(p, INK) + poly([[w * .45, h * .28], [w * .57, h * .27], [w * .53, h * .55], [w * .48, h * .55]], '#fff', .4) + oval(w * .505, h * .66, w * .04, w * .04, '#fff', .4);
  }
  function balloon(w, h) {
    var o = line([[w * .3, h * .5], [w * .42, h * .82]], .8) + line([[w * .7, h * .5], [w * .58, h * .82]], .8);
    o += oval(w / 2, h * .33, w * .44, h * .31, '#fff', 1.1) + '<path d="M' + n1(w * .5) + ' ' + n1(h * .02) + 'C' + n1(w * .2) + ' ' + n1(h * .15) + ' ' + n1(w * .2) + ' ' + n1(h * .5) + ' ' + n1(w * .5) + ' ' + n1(h * .64) + 'C' + n1(w * .8) + ' ' + n1(h * .5) + ' ' + n1(w * .8) + ' ' + n1(h * .15) + ' ' + n1(w * .5) + ' ' + n1(h * .02) + 'Z" fill="' + INK + '"/>';
    return o + rect(w * .39, h * .82, w * .22, h * .16, '#fff');
  }
  function plane(w, h) {
    return poly([[0, h * .45], [w, 0], [w * .52, h]], '#fff') + poly([[w * .3, h * .62], [w, 0], [w * .4, h * .95]], INK);
  }

  // ---------- Friday ----------
  function crescent(x, y, r) {
    return '<path d="M' + n1(x + r * .5) + ' ' + n1(y - r * .85) + 'A' + n1(r) + ' ' + n1(r) + ' 0 1 0 ' + n1(x + r * .5) + ' ' + n1(y + r * .85) + 'A' + n1(r * .85) + ' ' + n1(r * .85) + ' 0 1 1 ' + n1(x + r * .5) + ' ' + n1(y - r * .85) + 'Z" fill="' + INK + '"/>';
  }
  // Horseshoe arch, foot at (x, y), w wide, h high
  function arch(x, y, w, h, fill, k) {
    var r = w * .56, t = y - h + r;
    return el('M' + n1(x - w / 2) + ' ' + n1(y) + 'V' + n1(t + r * .45) + 'A' + n1(r) + ' ' + n1(r) + ' 0 1 1 ' + n1(x + w / 2) + ' ' + n1(t + r * .45) + 'V' + n1(y) + 'Z', fill, k);
  }
  function cupola(x, y, r, k) {   // foot at (x, y)
    var o = line([[x, y - r], [x, y - r * 1.45]], .8) + el('M' + n1(x - r) + ' ' + n1(y) + 'C' + n1(x - r * 1.12) + ' ' + n1(y - r * .85) + ' ' + n1(x - r * .45) + ' ' + n1(y - r * 1.12) + ' ' + n1(x) + ' ' + n1(y - r * 1.15) + 'C' + n1(x + r * .45) + ' ' + n1(y - r * 1.12) + ' ' + n1(x + r * 1.12) + ' ' + n1(y - r * .85) + ' ' + n1(x + r) + ' ' + n1(y) + 'Z', '#fff', k);
    [.35, .62, .84].forEach(function (u) { o += el('M' + n1(x + r * u) + ' ' + n1(y - 2) + 'Q' + n1(x + r * u * 1.08) + ' ' + n1(y - r * .7) + ' ' + n1(x + r * u * .4) + ' ' + n1(y - r * 1.08), 'none', .5); });
    return o;
  }
  function merlons(x, y, w, n, a) {
    var o = '', u = w / n;
    for (var i = 0; i < n; i++) o += poly([[x + u * (i + .14), y + 1], [x + u * (i + .14), y - a * .55], [x + u * (i + .5), y - a], [x + u * (i + .86), y - a * .55], [x + u * (i + .86), y + 1]], '#fff', .7);
    return o;
  }
  // A Tunisian mosque: square minaret, white cupolas, horseshoe arches
  function mosque(w, h) {
    var o = '', i, hall = h * .4, y = h - hall, k = h / 100;
    // minaret
    var mw = Math.min(w * .19, h * .24), mx = w * .8, a = mx - mw / 2, b = mx + mw / 2, mt = h * .27;
    o += line([[mx, h * .12], [mx, h * .05]], .9) + crescent(mx, h * .035, h * .026);
    o += poly([[mx - mw * .27, h * .175], [mx, h * .085], [mx + mw * .27, h * .175]], INK);
    o += rect(mx - mw * .24, h * .175, mw * .48, mt - h * .175, '#fff') + arch(mx, mt, mw * .17, h * .065, INK, .6);
    o += merlons(a - mw * .05, mt, mw * 1.1, 5, h * .032);
    o += rect(a, mt, mw, h - mt, '#fff', 1.15) + rect(a - mw * .05, mt, mw * 1.1, h * .02, INK, .7);
    [-.24, .24].forEach(function (u) { o += arch(mx + mw * u, mt + h * .135, mw * .24, h * .085, INK, .7); });
    o += rect(a + mw * .12, mt + h * .16, mw * .76, h * .13, '#fff', .8);
    for (i = 0; i < 3; i++) { var dx = a + mw * (.12 + .76 * (i + .5) / 3), dy = mt + h * .225, q = mw * .12; o += poly([[dx, dy - h * .05], [dx + q, dy], [dx, dy + h * .05], [dx - q, dy]], i % 2 ? '#fff' : INK, .6); }
    for (i = 0; i < 16; i++) { var hy = mt + h * (.04 + i * .02); o += line([[b - mw * .09, hy], [b, hy + 2]], .45); }
    // cupolas behind the hall
    var cx = w * .4, R0 = Math.min(w * .19, h * .2);
    o += line([[cx, y - R0 * 1.5], [cx, y - R0 * 2]], .9) + crescent(cx, y - R0 * 2.1, h * .026);
    o += cupola(cx, y - R0 * .32, R0, 1.15) + rect(cx - R0 * 1.06, y - R0 * .34, R0 * 2.12, R0 * .5, '#fff');
    for (i = 0; i < 5; i++) o += arch(cx + R0 * (i - 2) * .4, y - R0 * .02, R0 * .14, R0 * .24, INK, .5);
    [.11, .665].forEach(function (u) { o += cupola(w * u, y, R0 * .42, .9); });
    // hall
    o += merlons(w * .02, y, w * .68, 13, h * .035) + rect(w * .02, y, w * .68, hall, '#fff', 1.2) + rect(w * .02, y, w * .68, h * .018, INK, .6);
    [.1, .2, .6].forEach(function (u) { o += arch(w * u, h - hall * .1, w * .062, hall * .55, INK, .8); });
    o += rect(w * .7, h - hall * .62, w * .28, hall * .62, '#fff', 1.1) + rect(w * .7, h - hall * .62, w * .28, h * .014, INK, .5);
    [.77, .84, .91].forEach(function (u) { o += arch(w * u, h - hall * .06, w * .045, hall * .4, '#fff', .8); });
    // porch and open door
    var pw = w * .25;
    o += merlons(cx - pw / 2, h - hall * 1.08, pw, 5, h * .035) + rect(cx - pw / 2, h - hall * 1.08, pw, hall * 1.08, '#fff', 1.2);
    o += arch(cx, h, pw * .66, hall * .86, '#fff', .9) + arch(cx, h, pw * .5, hall * .74, INK, .9);
    return o;
  }
  // The faithful: seen from the side of the road, faces left blank
  function faithful(kind) {
    return function (w, h) {
      var c = w / 2, dark = kind === 1 || kind === 3, f = dark ? INK : '#fff', l = dark ? '#fff' : INK, r = h * .092, hy = h * .13, o = '';
      o += oval(c - w * .13, h * .975, w * .13, h * .022, INK, .5) + oval(c + w * .15, h * .975, w * .13, h * .022, INK, .5);
      if (kind === 2) o += line([[c + w * .42, h * .5], [c + w * .46, h * .98]], 1.1);   // walking stick
      if (kind !== 1) o += oval(c, hy, r * .84, r, '#fff', .9);
      o += el('M' + n1(c - w * .16) + ' ' + n1(h * .24) + 'Q' + n1(c) + ' ' + n1(h * .2) + ' ' + n1(c + w * .16) + ' ' + n1(h * .24) + 'Q' + n1(c + w * .3) + ' ' + n1(h * .6) + ' ' + n1(c + w * .34) + ' ' + n1(h * .95) + 'Q' + n1(c) + ' ' + n1(h * .99) + ' ' + n1(c - w * .34) + ' ' + n1(h * .95) + 'Q' + n1(c - w * .3) + ' ' + n1(h * .6) + ' ' + n1(c - w * .16) + ' ' + n1(h * .24) + 'Z', f, 1);
      // sleeve, folds
      o += '<path d="M' + n1(c - w * .06) + ' ' + n1(h * .3) + 'Q' + n1(c - w * .1) + ' ' + n1(h * .46) + ' ' + n1(c + w * .16) + ' ' + n1(h * .53) + 'M' + n1(c - w * .12) + ' ' + n1(h * .66) + 'L' + n1(c - w * .16) + ' ' + n1(h * .9) + 'M' + n1(c + w * .08) + ' ' + n1(h * .7) + 'L' + n1(c + w * .1) + ' ' + n1(h * .91) + '" fill="none" stroke="' + l + '" stroke-width="' + n1(SW * .6) + '" stroke-linecap="round"/>';
      if (kind === 1) {   // veil around a blank face
        o += el('M' + n1(c) + ' ' + n1(hy - r * 1.35) + 'C' + n1(c - r * 1.6) + ' ' + n1(hy - r * 1.3) + ' ' + n1(c - r * 1.3) + ' ' + n1(hy + r) + ' ' + n1(c - w * .2) + ' ' + n1(h * .34) + 'Q' + n1(c) + ' ' + n1(h * .4) + ' ' + n1(c + w * .2) + ' ' + n1(h * .34) + 'C' + n1(c + r * 1.3) + ' ' + n1(hy + r) + ' ' + n1(c + r * 1.6) + ' ' + n1(hy - r * 1.3) + ' ' + n1(c) + ' ' + n1(hy - r * 1.35) + 'Z', '#fff', .9) + oval(c + r * .12, hy, r * .62, r * .82, '#fff', .7);
      } else if (kind === 3) {   // hood
        o += el('M' + n1(c - r * 1.1) + ' ' + n1(h * .25) + 'Q' + n1(c - r * 1.5) + ' ' + n1(hy - r) + ' ' + n1(c - r * .1) + ' ' + n1(hy - r * 1.6) + 'Q' + n1(c + r * 1.4) + ' ' + n1(hy - r) + ' ' + n1(c + r * 1.05) + ' ' + n1(h * .25) + 'Z', INK, .8) + oval(c + r * .15, hy + r * .05, r * .62, r * .82, '#fff', .5);
      } else {   // chechia
        o += el('M' + n1(c - r * .82) + ' ' + n1(hy - r * .35) + 'L' + n1(c - r * .66) + ' ' + n1(hy - r * 1.3) + 'Q' + n1(c) + ' ' + n1(hy - r * 1.5) + ' ' + n1(c + r * .66) + ' ' + n1(hy - r * 1.3) + 'L' + n1(c + r * .82) + ' ' + n1(hy - r * .35) + 'Z', kind === 4 ? '#fff' : INK, .8);
      }
      if (kind === 0) o += rect(c + w * .1, h * .47, w * .3, h * .055, '#fff', .8) + line([[c + w * .32, h * .47], [c + w * .32, h * .525]], .6);   // rolled prayer mat
      return '<g>' + o + '</g>';
    };
  }
  function dove(w, h) {
    return el('M0 ' + n1(h * .3) + 'Q' + n1(w * .3) + ' ' + n1(-h * .1) + ' ' + n1(w * .5) + ' ' + n1(h * .62) + 'Q' + n1(w * .7) + ' ' + n1(-h * .1) + ' ' + n1(w) + ' ' + n1(h * .3) + 'Q' + n1(w * .7) + ' ' + n1(h * .28) + ' ' + n1(w * .52) + ' ' + n1(h) + 'Q' + n1(w * .32) + ' ' + n1(h * .28) + ' 0 ' + n1(h * .3) + 'Z', '#fff', .8);
  }
  // ---------- New administrative year ----------
  function firework(w, h) {
    var o = '', n = 12, c = w / 2, d = h / 2;
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2 + .13, q = i % 2 ? .34 : .44, x = Math.cos(a), y = Math.sin(a);
      o += line([[c + x * w * .12, d + y * h * .12], [c + x * w * q, d + y * h * q]], .9) + oval(c + x * w * (q + .05), d + y * h * (q + .05), w * .022, w * .022, i % 2 ? '#fff' : INK, .6);
    }
    return o;
  }
  function calendar(w, h) {   // a building of days, the first one ticked
    var o = rect(w * .06, h * .08, w * .88, h * .92, '#fff', 1.15) + rect(w * .06, h * .08, w * .88, h * .16, INK), r, c;
    [.28, .72].forEach(function (u) { o += rect(w * u - w * .035, 0, w * .07, h * .14, '#fff', .8); });
    for (r = 0; r < 5; r++) for (c = 0; c < 4; c++) o += rect(w * (.15 + c * .19), h * (.31 + r * .135), w * .13, h * .085, (r + c) % 3 === 1 ? INK : '#fff', .7);
    return o + oval(w * .215, h * .352, w * .13, h * .08, 'none', 1.3);
  }
  function cabinet(w, h) {   // a filing cabinet tower
    var o = rect(w * .08, 0, w * .84, h, '#fff', 1.2), n = Math.max(3, Math.round(h / (44 * S))), u = h / n;
    for (var i = 0; i < n; i++) { var f = i % 3 === 1; o += rect(w * .16, u * (i + .12), w * .68, u * .76, f ? INK : '#fff', .8) + rect(w * .36, u * (i + .24), w * .28, u * .18, '#fff', .6) + rect(w * .4, u * (i + .58), w * .2, u * .1, f ? '#fff' : INK, .6); }
    return o;
  }
  function stamp(w, h) {   // the office rubber stamp
    return el('M' + n1(w * .4) + ' ' + n1(h * .66) + 'Q' + n1(w * .46) + ' ' + n1(h * .5) + ' ' + n1(w * .36) + ' ' + n1(h * .3) + 'C' + n1(w * .2) + ' ' + n1(-h * .08) + ' ' + n1(w * .8) + ' ' + n1(-h * .08) + ' ' + n1(w * .64) + ' ' + n1(h * .3) + 'Q' + n1(w * .54) + ' ' + n1(h * .5) + ' ' + n1(w * .6) + ' ' + n1(h * .66) + 'Z', INK) +
      poly([[w * .2, h * .64], [w * .8, h * .64], [w * .92, h * .86], [w * .08, h * .86]], '#fff', 1.1) + rect(w * .05, h * .86, w * .9, h * .14, INK);
  }

  // ---------- Words ----------
  var GREEN = '#1f5c39';
  // The Friday greeting, drawn from Amiri; the digits from Labrada (no font to wait for)
  var JUMUA = 'M54.1 95.1Q55.8 107.7 57.4 116.3Q59 125 60.4 129.9Q63.3 139.6 68.5 143.7Q74 147.8 71.6 157.1Q70.2 162.2 68.9 164.4Q66.1 168.6 62.4 166.3Q54.8 161.3 50.7 140.6Q46.6 152.9 42.4 154.2Q38.3 155.6 30.3 154.7Q21.6 154 19.4 152Q14.5 147.2 16.2 142.1Q19.6 133.7 21.7 129Q23.8 124.3 24.5 123.5Q31.3 115.8 44.2 110.7L43.7 106Q43.2 101.9 44.2 99.9L47.6 92.2Q52.4 82 54.1 95.1ZM46.9 120.9Q33 125.2 28.3 133.5Q30.3 135.2 35.4 136Q37.9 136.4 40.7 135.9Q43.4 135.5 46.1 134.5Q49.3 133.3 48 126.4Q47.3 123 46.9 120.9ZM26.4 71.8Q27.4 70.5 29.3 71Q32.7 72.2 35.9 74Q39.1 75.9 41.9 78.3Q43.2 79.6 42.4 81.3L34.2 94.2Q32.8 96.1 31.1 94.6Q30.5 93.9 28.2 92.5Q25.9 91 22.1 88.8L16.5 98Q15.4 99.7 13.5 98.3Q12.6 97.6 9.5 95.8Q6.3 93.9 1.1 90.7Q-0.8 89.7 0.6 87.8L8.7 75.6Q9.7 74.2 11.6 74.7Q16.7 76.4 21.1 79.6ZM165 0.3Q166.7 -0.2 168.4 0.1Q172.3 1.2 171.1 6.4L169.3 14.1Q167.7 20 164.7 20.9Q89.8 44.6 66.3 58.9Q83.5 75 94.7 96.5Q109 123.8 105 144Q102.7 154.9 98.1 158.8Q81.1 172.4 65.6 167.6Q57 164.6 56.5 153.7Q56 142.7 61.9 141.6Q64.4 141.3 68.5 143.7Q78.9 149.8 94.5 137.7Q89.6 114.6 64.6 86.1Q60.7 89.5 58.2 86.4L50 77.3Q48.3 75.4 48.8 71.8Q49.2 70 49.3 67.8Q49.5 65.7 49.7 63.5Q50 59.1 51.7 55.9Q56.6 46.3 62.9 41.8Q75.3 32.8 100.9 22.5Q126.4 12.2 165 0.3ZM169.8 108.2Q170.1 106.6 171 106.3Q172.8 105.8 176.4 110.2Q179.1 113.4 181.5 118.2Q183.9 123 185.6 129.4Q193.5 157.9 175.4 181.4Q164.8 195 149.6 199.1Q143.9 200.6 140 198.7Q132.6 195.5 126.7 192.9Q120.8 190.2 116.6 188.2Q113.9 186.7 114.7 184.8Q115.7 182.7 118.5 183.4Q130 186.8 136.8 185.1Q144.1 183.3 155.5 176.5Q175.5 164.4 179.8 153Q180 152.7 180 152Q178.4 144 165.5 130.6Q164.3 129.4 164.8 127.4ZM210.7 35.1Q214.1 29.2 215 36.3Q218.5 67.9 219 94.1Q219.5 120.6 220 126.2Q220.7 139.4 236.2 140.5Q241.5 140.8 242.1 145.5Q242.3 146.4 242.2 148Q242.1 149.6 241.8 151.8Q241.1 155.9 239.9 158.5Q238.9 160.8 236.2 160.8Q212.2 160.8 210.7 137.7Q210.4 132.5 210 123.5Q209.7 114.5 209.3 101.9Q209 90.3 207.6 78.1Q206.1 65.9 203.6 52.8Q202.7 48.4 204.4 45.8ZM267.1 133.7Q272.4 140.1 277.6 140.6Q282.4 141.1 283.1 144Q283.6 146.1 283.1 151.2Q282.9 153.7 282.3 155.5Q281.7 157.3 281.2 158.5Q280.2 160.8 277.6 160.8Q268.1 160.8 259.3 150Q248.8 160.8 236.2 160.8Q232.6 160.8 231.6 156.2L230.1 149.3Q229.6 146.6 231.4 143.7Q233.3 140.6 236.2 140.5Q256.4 138.9 261 130.4Q262.5 127.9 264.2 127.9Q266.8 127.9 266.8 130.8Q266.8 132.1 266.9 132.8Q267.1 133.5 267.1 133.7ZM254 176.6Q255 175.3 256.9 175.8Q260.3 177 263.4 178.8Q266.6 180.7 269.3 183.1Q270.7 184.4 269.8 186.1L261.7 199.1Q260.5 200.8 258.6 199.4Q256.9 198 246.4 191.8Q244.5 190.6 245.7 188.9ZM317.2 101.7Q329.8 102.1 334.5 133Q335.1 135.9 333.5 137.7L325.2 148.6Q323 151.3 319.3 150.6Q305.5 147.2 296.7 138.4Q289.5 160.7 277.6 160.8Q274.2 160.8 272.7 155.9Q271.2 151 271.2 146.9Q271.2 142.8 274.7 141.1Q275.4 140.8 276.2 140.6Q277 140.5 277.6 140.5Q286.8 139.9 292.9 130.9Q293.8 129.6 296.4 125.2Q299 120.9 303.1 113.6Q309.7 101.7 317.2 101.7ZM305 120.9Q310.9 126.7 320.3 128.7Q320.4 121.4 315.3 119Q310.2 116.7 305 120.9ZM437.3 79.5Q441.2 74.4 442.1 84.1L447 124.8Q448.9 140.6 457.7 140.5Q461.8 140.5 463.3 144.2Q464.8 148.3 463 154.5Q461.1 160.8 457.7 160.8Q447.2 160.8 442.7 155.4Q438.5 150.1 436.6 136.9Q430.2 146.6 427.6 147.8Q425.3 148.9 419 148.4Q410.8 147.9 405 144.2Q401.3 141.8 401.8 136.9Q402.3 132 405.5 126Q407.2 123 408.6 120.7Q410 118.5 411 117.3Q419.1 108.7 431.5 101.7Q430.2 88.3 432.2 85.8ZM433.1 114Q420.2 118 415.4 124.8Q414.7 125.8 415.9 126.5Q424.4 130.1 434.9 127.2Q434.6 124.5 434.1 121.2Q433.6 117.9 433.1 114ZM422 52.6Q423 51.3 424.9 51.8Q428.3 53 431.5 54.8Q434.8 56.7 437.5 59.1Q438.8 60.4 438 62.1L429.8 75Q428.5 76.9 426.8 75.4Q426.1 74.7 423.8 73.3Q421.5 71.8 417.8 69.6L412.2 78.8Q411 80.5 409.1 79.1Q408.3 78.4 405.1 76.6Q402 74.7 396.7 71.5Q394.8 70.5 396.2 68.6L404.4 56.4Q405.4 55 407.2 55.5Q412.3 57.2 416.8 60.4ZM519.9 140.5Q526.3 140.5 527.3 145.7Q527.5 146.6 527.6 147.5Q527.7 148.4 527.5 149.3Q525.6 160.8 520 160.8Q502.7 160.8 488.3 143.5Q468.7 160.8 457.7 160.8Q451.6 160.8 450.1 152.3Q448.5 143.8 454 141.3Q456 140.5 457.7 140.5Q468.4 140.3 476 135.7Q472.8 133.1 461.9 131.6Q458.4 131.1 459.1 126.9Q460.4 119.9 468.7 113.3Q484.7 101 504.4 112.3Q514.3 118 512.7 124.8Q511.2 131.1 501 137.1Q503.7 138.8 508.5 139.5Q513.2 140.3 519.9 140.5ZM565.9 155.1Q558.6 154.5 551 152.1Q543.5 149.6 536 145Q528.9 160.8 519.9 160.8Q515.6 160.8 514.1 155.2Q511 143.5 516.6 141.1Q518 140.5 519.9 140.5Q527.3 140.5 531.6 136.2Q534.5 129.4 537.5 124.8Q540.6 120.2 543.7 117.9Q545.7 116.3 550.6 115.8Q561.7 114.5 568.3 123Q576.1 132.8 574.6 140.3Q573 147.2 570 151.2Q566.9 155.1 565.9 155.1ZM557.2 129.7Q547.4 123.6 543.3 129.7Q554.7 136.2 564.4 137.1Q562.8 133.3 557.2 129.7ZM566.4 85.1Q572.4 85.1 578.5 88.3Q584.3 91.4 590.5 95.8Q607.7 107.5 632.5 111.9Q634.7 112.4 635.2 114Q635.7 115.5 635.2 118.2Q634.7 120.9 630.6 127.4Q628.6 130.3 625.4 129.2Q606 123 593.1 121.8Q580.3 120.6 567.8 123.1Q561.7 124.3 556.5 124.7Q551.3 125 547.1 124.1Q544.3 123.6 542.8 121.9Q541.3 120.2 543.8 118Q553.7 110.2 575.4 109Q562.5 101 547.7 104.1Q545.7 104.6 544.7 103.2Q542.3 100.2 544.7 97.3Q554.7 85.1 566.4 85.1ZM609.4 149.3Q610.4 147.9 612.3 148.4Q615.7 149.6 618.8 151.5Q622 153.4 624.7 155.7Q626 157.1 625.2 158.8L617 171.7Q615.8 173.4 614 172Q612.3 170.7 601.7 164.4Q599.9 163.2 601.1 161.5Z';
  var DIGITS = { 2: [168, 'M8.3 200 0 184.9Q10.6 177.7 24.9 165.5Q39.2 153.2 52.8 138.5Q67.9 121.9 78.9 106.4Q89.8 90.9 95.7 78.7Q101.5 66.4 101.5 60.8Q99.6 53.2 94.5 46.4Q89.4 39.6 84.7 35.3Q80 30.9 77.7 30.6Q69.1 31.3 60.4 34.5Q51.7 37.7 44 42.1Q36.2 46.4 30.4 50.4Q24.5 54.3 21.5 56.6H17.4L8.3 46Q13.6 40.4 20.9 32.8Q28.3 25.3 36.8 18.1Q45.3 10.9 53.6 5.8Q61.9 0.8 68.3 0Q87.5 0 104 3.6Q120.4 7.2 134 17Q135.5 18.5 138.3 25.3Q141.1 32.1 143.4 41.5Q145.7 50.9 145.7 61.1Q145.7 70.2 139.6 81.7Q133.6 93.2 123.6 105.7Q113.6 118.1 101.9 130Q90.2 141.9 79.2 151.7Q68.3 161.5 60 167.9L60.8 172.8Q69.8 172.1 80 170.2Q90.2 168.3 100.9 165.8Q111.7 163.4 122.5 160.6Q133.2 157.7 143.4 154.7L152.5 135.1Q156.2 135.5 160.6 136.6Q164.9 137.7 167.9 139.6L164.9 195.5Q142.3 195.1 118.1 194.7Q94 194.3 69.6 194Q45.3 193.6 22.6 193.6Z'], 0: [179, 'M83.8 200Q60 200 40.9 188.5Q21.9 177 10.9 155.7Q0 134.3 0 105.7Q0 83.8 5.8 64.9Q11.7 46 20 32.1Q35.8 20.4 55.5 11.5Q75.1 2.6 95.8 0Q118.9 0 137.5 10.9Q156.2 21.9 167.5 42.3Q178.9 62.6 178.9 90.6Q178.9 104.2 176 118.5Q173.2 132.8 168.3 145.8Q163.4 158.9 156.6 169.4Q142.3 180.4 123.2 188.9Q104.2 197.4 83.8 200ZM83.4 169.1Q97.4 169.1 109.8 163Q122.3 157 130 146Q137.7 135.1 137.7 121.1Q138.9 103.8 134 87.5Q129.1 71.3 121.5 58.1Q116.6 46.8 109.8 40Q103 33.2 95.1 31.3Q84.5 31.3 74.9 34.7Q65.3 38.1 57.7 44.3Q50.2 50.6 45.5 59.4Q40.8 68.3 40.4 79.6Q39.2 96.6 44.2 112.8Q49.1 129.1 57 142.3Q61.9 153.6 68.5 160.4Q75.1 167.2 83.4 169.1Z'], 7: [132, 'M49.2 200Q47 200 42.6 199.2Q38.2 198.4 32.8 197.2Q27.4 195.9 22.2 194.3Q17 192.7 13.6 191.5L11.7 185.8L102.8 34.7Q88.3 35 73.7 35.3Q59 35.6 45.6 36.3Q32.2 36.9 20.8 38.2L12.6 60.3L0 58L3.2 6L6 3.8Q20.8 3.8 37.9 3.6Q54.9 3.5 71.8 3.2Q88.6 2.8 103.5 2.1Q118.3 1.3 128.7 0L132.5 12.6Q118.3 42 106.5 66.6Q94.6 91.2 84.7 112.9Q74.8 134.7 65.9 156Q57.1 177.3 49.2 200Z'] };
  // Writes the greeting from y down; returns where it stops
  function say(W, H, y) {
    var d = document.createElement('div');
    d.className = 'say';
    d.style.top = Math.round(y) + 'px';
    if (MODE === 'friday') {
      var w = Math.round(Math.min(W * .8, H * .42, 460));
      d.innerHTML = '<svg class="j" viewBox="-6 -6 647 212" width="' + w + '" height="' + Math.round(w * 212 / 647) + '"><path d="' + JUMUA + '" fill="' + GREEN + '" stroke="#fff" stroke-width="10" stroke-linejoin="round" paint-order="stroke"/></svg>';
    } else {
      var h = Math.round(Math.min(W * .245, H * .13, 170));
      d.innerHTML = '<div class="years" style="gap:' + Math.round(h * .07) + 'px;margin-top:' + Math.round(h * .08) + 'px">' + [2, 0, 2, 7].map(function (n) {
        var g = DIGITS[n];
        return '<svg viewBox="-6 -6 ' + (g[0] + 12) + ' 212" height="' + h + '" width="' + Math.round(h * (g[0] + 12) / 212) + '"><path d="' + g[1] + '" fill="' + GREEN + '" stroke="' + INK + '" stroke-width="7" stroke-linejoin="round"/></svg>';
      }).join('') + '</div>';
    }
    box.appendChild(d);
    var j = d.querySelector('.j');
    // written from right to left, like the hand does
    if (j) j.animate([{ clipPath: 'inset(-10% -2% -10% 102%)' }, { clipPath: 'inset(-10% -2% -10% -2%)' }], { duration: 850, delay: 450, easing: 'ease-in-out', fill: 'backwards' });
    d.querySelectorAll('.years svg').forEach(function (s, i) {
      s.style.transformOrigin = '50% 100%';
      s.animate([{ transform: 'scale(.6,0)' }, { transform: 'none' }], { duration: 430, delay: 650 + i * 120, easing: EASE_POP, fill: 'backwards' });
    });
    d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 3080, fill: 'forwards' });
    return y + d.offsetHeight;
  }

  // ---------- Staging ----------
  var EASE_POP = 'cubic-bezier(.3,1.5,.5,1)';
  function sprite(fn, x, foot, w, h, z) {
    var s = document.createElementNS(NS, 'svg');
    s.setAttribute('width', Math.round(w)); s.setAttribute('height', Math.round(h));
    s.style.cssText = 'left:' + Math.round(x) + 'px;top:' + Math.round(foot - h) + 'px;z-index:' + z + ';transform-origin:50% 100%';
    s.innerHTML = fn(w, h);
    town.appendChild(s);
    return s;
  }
  function comeGo(s, tin, tout, air) {
    var a = shake(9), from = air ? 'scale(0) rotate(' + a * 3 + 'deg)' : 'scale(.7,0) skewX(' + a + 'deg)';
    if (air) s.style.transformOrigin = '50% 50%';
    s.animate([{ transform: from }, { transform: 'none' }], { duration: 430, delay: tin, easing: EASE_POP, fill: 'backwards' });
    s.animate([{ transform: 'none' }, { transform: air ? 'scale(0) rotate(' + -a * 4 + 'deg)' : 'scale(.75,0) skewX(' + -a + 'deg)' }],
      { duration: 270, delay: tout, easing: 'cubic-bezier(.6,-.3,.8,.4)', fill: 'forwards' });
  }

  function run() {
    var W = box.clientWidth, H = box.clientHeight, wide = W > H;
    S = Math.max(.82, Math.min(1.9, Math.min(W / 430, H / 760)));
    if (wide) S = Math.max(.7, Math.min(1.9, H / 800));
    SW = 2.3 * Math.sqrt(S);
    var ground = H - 26 * S, OUT = 2700;

    var size = Math.min(W * .46, H * .3, 270);   // the logo

    var hw = size / 2, yt = Math.max(hw * .9, H * .2);
    var special = MODE !== 'city', low = special ? say(W, H, yt + size * .43 + 6 * S) + 10 * S : 0;   // the scene stays under the words

    // the street
    function road() {
    var st = sprite(function (w, h) {
      var o = '<rect x="-20" y="2" width="' + (w + 40) + '" height="' + (h + 20) + '" fill="' + INK + '"/>';
      for (var x = 10; x < w; x += 58 * S) o += '<rect x="' + n1(x) + '" y="' + n1(h * .5) + '" width="' + n1(28 * S) + '" height="' + n1(3.5 * S) + '" fill="#fff"/>';
      return o;
    }, 0, H, W, H - ground + 2, 40);
    st.style.transformOrigin = '0 100%';
    st.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 900, delay: 100, easing: 'ease-out', fill: 'backwards' });
    st.animate([{ transform: 'none' }, { transform: 'translateY(110%)' }], { duration: 250, delay: OUT + 330, easing: 'ease-in', fill: 'forwards' });
    }
    var more = PICK > 1 && window.kbkIntroMore && window.kbkIntroMore({
      n1: n1, rnd: rnd, rr: rr, sprite: sprite, road: road, town: town, W: W, H: H, S: S, SW: SW, OUT: OUT, ground: ground, size: size, top: yt + size * .6,
      old: { books: books, pencil: pencil, tower: tower, tv: tv, rook: rook, dice: dice, cup: cup, dome: dome, crane: crane, palm: palm, lamp: lamp, car: car, cloud: cloud, burst: burst, balloon: balloon, plane: plane, dove: dove }
    });
    if (!more || MODE !== 'city') road();

    function row(list, wMin, wMax, hMin, hMax, gap, z, t0, t1, back) {
      var x = -wMin * rr(.15, .4), i = 0;
      while (x < W - wMin * .15) {
        var it = list[i % list.length], w = rr(wMin, wMax) * (it[1] || 1), h = it[2] ? w * it[2] : rr(hMin, hMax);
        var s = sprite(it[0], x, ground + 3, w, h, z + (i % 2));
        var p = Math.max(0, Math.min(1, (x + w / 2) / W));
        comeGo(s, t0 + (back ? 1 - p : p) * (t1 - t0), OUT + (back ? .35 : 0) * 250 + rnd() * 170);
        x += w * gap + rr(0, 6) * S; i++;
      }
    }
    var T = [tower], bw = 74 * S, bh = wide ? .5 : .47;
    var room = ground - low;
    if (MODE === 'friday') friday(more && more.mosque(PICK));
    else if (MODE === 'city' && more) more.scene(PICK);
    else if (MODE === 'newyear') {
      row([T, [cabinet, .9], T, [pencil, .8], T, [cabinet, .8], T], bw, bw * 1.35, room * .7, room * .98, .93, 1, 1050, 1800, true);
      row([[calendar, 1.15, 1.2], T, [stamp, .95, 1.15], [books, 1.05], [cabinet, .85], [calendar, 1.05, 1.2], T], bw * .95, bw * 1.2, room * .45, room * .68, .94, 10, 450, 1400);
      row([[dome, 1.25, .95], [palm, .8, 1.55], [stamp, .8, 1.15], [car, 1.05, .5], [lamp, .5, 2.6], [cup, 1.05, .95], [palm, .7, 1.7], [car, .95, .5]], 62 * S, 78 * S, 0, 0, 1.06, 20, 250, 1200);
      sides([[firework, 1.1, 1], [firework, .8, 1], [cloud, 1, .55], [firework, .9, 1]]);
    } else {
    // back: tall towers, on the logo's way back
    row([T, T, [pencil, .8], T, [crane, 1.7], T, T], bw, bw * 1.45, H * bh * .78, H * bh * 1.22, .93, 1, 1150, 2000, true);
    // middle
    row([[books, 1.05], T, [tv, 1.35, 1.05], T, [rook, .95, 1.75], T, [pencil, .72]], bw * .95, bw * 1.3, H * .24, H * .36, .92, 10, 450, 1500);
    // front
    row([[dome, 1.25, .95], [palm, .8, 1.55], [cup, 1.15, .95], [car, 1.05, .5], [lamp, .5, 2.6], [dice, .85, 1.75], [palm, .7, 1.7], [car, .95, .5]], 62 * S, 78 * S, 0, 0, 1.06, 20, 250, 1300);
    // sky
    var top = H * (wide ? .06 : .09), n = Math.max(4, Math.min(9, Math.round(W / (150 * S)))), kinds = [[cloud, 1.2, .55], [burst, .85, 1], [plane, .7, .62], [cloud, .9, .55], [balloon, .75, 1.45]];
    for (var i = 0; i < n; i++) {
      var k = kinds[i % kinds.length], w = 82 * S * k[1], hh = w * k[2];
      var cx = W * (i + .5) / n + shake(W / n * .2), cy = top + (i % 2 ? H * .235 : H * .02) + rr(0, H * .05);
      if (i % 2 === 0 && Math.abs(cx - W / 2) < size * .7) cx = W / 2 + size * .8;   // not behind the logo
      var c = sprite(k[0], Math.max(6, Math.min(W - w - 6, cx - w / 2)), cy + hh, w, hh, 0);
      comeGo(c, 500 + rnd() * 1500, OUT + rnd() * 200, true);
    }
    }

    // sky on both sides of the logo
    function sides(kinds) {
      var band = Math.max(70, W / 2 - size * .5), m = Math.max(2, Math.min(5, Math.round(band / (150 * S)) + 1));
      for (var i = 0; i < m * 2; i++) {
        var k = kinds[i % kinds.length], q = Math.floor(i / 2), w = Math.min(band * .8, 84 * S * k[1]), hh = w * k[2];
        var cx = m > 2 || band > 200 ? band * (q + .5) / m : band * (.42 + .16 * (q % 2)), cy = H * (.03 + (q % 2) * .14 + rnd() * .03);
        if (i % 2) cx = W - cx;
        comeGo(sprite(k[0], Math.max(4, Math.min(W - w - 4, cx - w / 2)), cy + hh, w, hh, 0), 450 + rnd() * 1300, OUT + rnd() * 200, true);
      }
    }

    function friday(other) {
      var mh = Math.min(room, H * .46), mw = Math.min(W * .98, mh * 1.35), mx = (W - mw) / 2;
      if (mh > mw * 1.15) mh = mw * 1.15;
      if (other) {
        mh = Math.min(mh, mw / 1.32);
        if (W > mw * 1.25) row(other.around.concat(other.around[0]).map(function (k) { var a = more.pick(k); return [a.fn, a.wide * (a.ratio ? 1 : .9), a.ratio || 2.1]; }), mh * .26, mh * .36, 0, 0, 1.04, 1, 500, 1300, true);
        else other.around.forEach(function (k, i) { var a = more.pick(k), w = W * .2 * a.wide; comeGo(sprite(a.fn, i ? W - w * .8 : -w * .2, ground + 3, w, w * (a.ratio || 2.1), 1), 700 + i * 150, OUT + 60); });
        more.play(sprite(other.fn, mx, ground + 3, mw, mh, 10), ['pop', 'draw', 'fold', 'sea', 'zoom', 'draw'][PICK % 6], 200, OUT + 120, false, true);
      } else {
      // a few white houses and palms around, when there is room
      if (W > mw * 1.25) row([[dome, 1.5, .8], [palm, .9, 1.7], [dome, 1.2, .95], [palm, .75, 1.9]], mh * .28, mh * .36, 0, 0, 1.02, 1, 500, 1300, true);
      else [[palm, -.05], [palm, .86]].forEach(function (p, i) { comeGo(sprite(p[0], W * p[1], ground + 3, W * .2, W * .36, 12), 700 + i * 150, OUT + 60); });
      comeGo(sprite(mosque, mx, ground + 3, mw, mh, 10), 250, OUT + 120);
      }
      // people walk in from both sides, towards the door
      var n = Math.max(7, Math.min(14, Math.round(W / (62 * S)))), ph = other ? Math.max(50, mh * .215) : Math.max(58, mh * .27), door = mx + mw * (other ? .5 : .4), foot = ground + 9 * S;
      for (var i = 0; i < n; i++) {
        var left = i % 2 === 0, kid = i % 5 === 3, h = ph * (kid ? .66 : rr(.92, 1.06)), w = h * .46, q = Math.floor(i / 2) / Math.ceil(n / 2);
        var span = Math.min(mw * .62, (left ? door : W - door) - w * .4), to = door + (left ? -1 : 1) * (mw * .1 + q * span) + shake(6);
        var s = sprite(faithful(kid ? 4 : [0, 1, 2, 3, 1, 0][i % 6]), to - w / 2, foot + (i % 3) * 4 * S, w, h, 41 + i % 3);
        var from = (left ? -w * 1.6 - to : W + w * 1.6 - to), t0 = 150 + q * 550, t1 = OUT + 60;
        if (!left) s.firstChild.setAttribute('transform', 'matrix(-1 0 0 1 ' + n1(w) + ' 0)');
        s.animate([{ transform: 'translateX(' + n1(from) + 'px)' }, { transform: 'none' }], { duration: t1 - t0, delay: t0, easing: 'cubic-bezier(.2,.6,.5,1)', fill: 'backwards' });
        s.style.willChange = 'transform,rotate';
        s.animate([{ rotate: '-2.2deg' }, { rotate: '2.2deg' }], { duration: 230 + rnd() * 60, iterations: Math.ceil(t1 / 230), direction: 'alternate', easing: 'ease-in-out' });
        s.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + n1((door - to) * .5) + 'px,-6px) scale(.8)', opacity: 0 }], { duration: 270, delay: t1 + rnd() * 120, easing: 'ease-in', fill: 'forwards' });
      }
      sides([[dove, .68, .55], [cloud, 1.05, .55], [cloud, .85, .55], [dove, .58, .55]]);
    }

    // ---------- The logo ----------
    var L = document.createElementNS(NS, 'svg');
    L.setAttribute('viewBox', '0 0 512 512'); L.setAttribute('width', size); L.setAttribute('height', size);
    L.style.cssText = 'left:0;top:0;transform-origin:0 0';
    L.innerHTML = '<path class="bub" d="M402 368 428 440 343 402C316 412 287 417 256 417 140 417 48 341 48 247S140 77 256 77 463 153 463 247C463 293 440 336 402 368Z" fill="#fff" stroke="#000" stroke-width="8" stroke-linejoin="round"/>' +
      '<path class="yel" d="M261 145H362A101 98 0 0 1 261 243Z" fill="#f2e38c"/>' +
      '<path class="pur" d="M150 341V145A101 98 0 0 1 251 243V341Z" fill="#5d189b"/><path class="pur" d="M261 254H362V351A101 98 0 0 1 261 254Z" fill="#5d189b"/>';
    box.appendChild(L);
    var k0 = size / 512;
    // x, y: centre of the logo; s: scale; r: rotation
    function at(x, y, s, r) {
      return 'translate(' + n1(x) + 'px,' + n1(y) + 'px) rotate(' + r + 'deg) scale(' + s + ') translate(' + n1(-size / 2) + 'px,' + n1(-size / 2) + 'px)';
    }
    // flight: in from the left, along the street, up and back over the towers
    var x0 = -size * .7, xr = W - hw * .85;
    var pts = [[0, x0, H * .5, .7, -16], [.2, W * .24, H * .33, .8, -8], [.4, W * .58, H * .4, .85, 7], [.55, xr, H * .3, .85, -10], [.68, W * .74, yt * .82, .92, -14], [.84, W * .44, yt * 1.08, 1.05, 5], [1, W * .5, yt, 1.12, 0]];
    if (special) pts.forEach(function (p) { p[2] = Math.min(p[2], yt * 1.08); });   // above the words
    var frames = [], N = 48;
    function cr(a, b, c, d, t) { return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t); }
    for (i = 0; i <= N; i++) {
      var u = i / N, j = 0;
      while (j < pts.length - 2 && u > pts[j + 1][0]) j++;
      var A = pts[Math.max(0, j - 1)], B = pts[j], C = pts[j + 1], D = pts[Math.min(pts.length - 1, j + 2)], tt = (u - B[0]) / (C[0] - B[0]);
      frames.push({ transform: at(cr(A[1], B[1], C[1], D[1], tt), cr(A[2], B[2], C[2], D[2], tt), n1(cr(A[3], B[3], C[3], D[3], tt) * 100) / 100, n1(cr(A[4], B[4], C[4], D[4], tt))) });
    }
    L.animate(frames, { duration: 2550, fill: 'both', easing: 'linear' });

    // landing: the K turns into the header logo, exactly on top of it
    setTimeout(function () {
      var fx = document.querySelector('.brand .logo-fx'), b = fx && fx.getBoundingClientRect();
      sky.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 480, delay: 330, easing: 'ease-in-out', fill: 'forwards' });
      if (!b || !b.width) { L.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 300, delay: 300, fill: 'forwards' }); return; }
      var s = b.width / 300 * (233 / 212) / k0;   // same K, 212 units wide here, 233/300 of the header logo
      var ex = b.left + b.width * 28 / 300 - 150 * k0 * s, ey = b.top + b.height * 40 / 300 - 145 * k0 * s;
      var cx = ex + size * s / 2, cy = ey + size * s / 2;
      var x1 = W * .5, y1 = yt;
      var fr = [{ transform: at(x1, y1, 1.12, 0), easing: 'ease-out' }, { transform: at(x1 + (x1 - cx) * .1, y1 + size * .1, 1.2, 8), offset: .24, easing: 'cubic-bezier(.6,0,.25,1)' }, { transform: at(cx, cy, s, 0) }];
      var o = { duration: 850, fill: 'both' };
      L.animate(fr, o);
      L.querySelector('.bub').animate([{ opacity: 1 }, { opacity: 1, offset: .62 }, { opacity: 0 }], o);
      L.querySelector('.yel').animate([{ opacity: 1 }, { opacity: 1, offset: .62 }, { opacity: 0 }], o);
      L.querySelectorAll('.pur').forEach(function (p) { p.animate([{ fill: '#5d189b' }, { fill: '#5d189b', offset: .62 }, { fill: '#38443a' }], o); });
      setTimeout(function () {
        css.textContent = css.textContent.replace('visibility:hidden;', '');
        L.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 190, fill: 'forwards' });
      }, 880);
    }, 2800);
    setTimeout(end, TOTAL);
  }

  // The white page is already up; the other drawings are fetched, then it starts
  var started = false;
  function go() {
    if (started) return;
    started = true;
    seed = PICK === 1 ? 11 : 1000 + PICK * 7919;
    try { run(); } catch (e) { end(); }
  }
  if (PICK > 1) {
    var get = document.createElement('script');
    get.src = '/assets/intro-more.js?v=' + ((me && me.getAttribute('data-more')) || '1');
    get.onload = ready;
    get.onerror = function () { PICK = 1; ready(); };
    document.head.appendChild(get);
    setTimeout(function () { if (!window.kbkIntroMore) PICK = 1; ready(); }, 2500);
  } else ready();
  function ready() {
  if (!document.hidden) go();
  else document.addEventListener('visibilitychange', function f() {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', f);
    go();
  });
  }
})();
