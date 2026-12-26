// Home page: a 4-second opening, once per visit. The K logo (in colour) flies over
// a white page while a crazy comic-book city, in black and white, pops up under it;
// then the city folds away and the logo lands on its place in the header.
// - Loaded right after <body>, before anything is painted, so the page never flashes.
// - Only a layer on top of the page, removed at the end: address, title, texts and
//   tags of the home page are untouched (the HTML is complete underneath).
// - Nothing in it can be clicked. Not played when the device asks for less motion.
// - Everything is drawn here, in the visitor's browser: no image, nothing stored
//   but a "seen" mark for the visit (sessionStorage "kbk-intro").
// To see it again: open /?intro
(function () {
  var TOTAL = 4000;
  var root = document.documentElement, NS = 'http://www.w3.org/2000/svg';
  try {
    if (!Element.prototype.animate) return;
    if (!/[?&]intro\b/.test(location.search)) {
      if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      if (sessionStorage.getItem('kbk-intro')) return;
    }
    sessionStorage.setItem('kbk-intro', '1');
  } catch (e) { return; }

  var css = document.createElement('style');
  css.textContent =
    '#kbk-intro{position:fixed;inset:0;z-index:9999;overflow:hidden;contain:strict;touch-action:none;cursor:default;direction:ltr;-webkit-user-select:none;user-select:none}' +
    '#kbk-intro .sky,#kbk-intro .town{position:absolute;inset:0}' +
    '#kbk-intro .sky{background:#fff}' +
    '#kbk-intro svg{position:absolute;display:block;overflow:visible;will-change:transform}' +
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

    // the street
    var st = sprite(function (w, h) {
      var o = '<rect x="-20" y="2" width="' + (w + 40) + '" height="' + (h + 20) + '" fill="' + INK + '"/>';
      for (var x = 10; x < w; x += 58 * S) o += '<rect x="' + n1(x) + '" y="' + n1(h * .5) + '" width="' + n1(28 * S) + '" height="' + n1(3.5 * S) + '" fill="#fff"/>';
      return o;
    }, 0, H, W, H - ground + 2, 40);
    st.style.transformOrigin = '0 100%';
    st.animate([{ transform: 'scaleX(0)' }, { transform: 'none' }], { duration: 900, delay: 100, easing: 'ease-out', fill: 'backwards' });
    st.animate([{ transform: 'none' }, { transform: 'translateY(110%)' }], { duration: 250, delay: OUT + 330, easing: 'ease-in', fill: 'forwards' });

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
    var hw = size / 2, x0 = -size * .7, xr = W - hw * .85, yt = Math.max(hw * .9, H * .2);
    var pts = [[0, x0, H * .5, .7, -16], [.2, W * .24, H * .33, .8, -8], [.4, W * .58, H * .4, .85, 7], [.55, xr, H * .3, .85, -10], [.68, W * .74, yt * .82, .92, -14], [.84, W * .44, yt * 1.08, 1.05, 5], [1, W * .5, yt, 1.12, 0]];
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

  function go() {
    try { run(); } catch (e) { end(); }
  }
  if (!document.hidden) go();
  else document.addEventListener('visibilitychange', function f() {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', f);
    go();
  });
})();
