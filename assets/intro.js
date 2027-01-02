// Home page: a 4-second opening, once per visit. The K logo (in colour) flies over a large
// black and white engraving that the burin uncovers under it; then the engraving is taken
// back and the logo lands on its place in the header.
// - Loaded right after <body>, before anything is painted, so the page never flashes.
// - Only a layer on top of the page, removed at the end: address, title, texts and
//   tags of the home page are untouched (the HTML is complete underneath).
// - Nothing in it can be clicked. Not played when the device asks for less motion.
// - Everything is drawn here, in the visitor's browser: no image, nothing stored
//   but a "seen" mark for the visit (sessionStorage "kbk-intro").
// Two versions, chosen alone by the date in Tunis, same length:
// - every Friday, for ever: a mosque, another one each week (100 in turn, a Tunisian one
//   first), the faithful walking to it (blank faces), and the Friday greeting, always in
//   Arabic, no other words;
// - all other days: one of 100 openings, another at each visit. On one
//   device the 100 all play, in a shuffled order, before any comes back (localStorage
//   "kbk-intro-deck"; nothing else is kept).
// The engravings (Piranesi, old maps, art nouveau, art deco, contemporary, crowds, mosques) are
// drawn by intro-more.js. If it cannot load, the logo flies alone.
// To see it again: open /?intro (or /?intro=1 to /?intro=100, /?intro=friday,
// /?intro=friday-1 to /?intro=friday-100, /?intro=city)
(function () {
  var COUNT = 100, WEEK = 604800000, FIRST_FRIDAY = Date.UTC(2027, 0, 1);
  var num = /[?&]intro=(friday-)?(\d{1,3})\b/.exec(location.search);
  var asked = num ? (num[1] ? 'friday' : 'city') : (/[?&]intro=(friday|city)\b/.exec(location.search) || [])[1];
  var me = document.currentScript;
  var tunis = new Date(Date.now() + 3600000);   // Tunis is UTC+1 all year
  var MODE = asked || (tunis.getUTCDay() === 5 ? 'friday' : 'city');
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

  function n1(v) { return Math.round(v * 10) / 10; }

  // ---------- Words ----------
  var GREEN = '#1f5c39';
  // The Friday greeting, drawn from Amiri (no font to wait for)
  var JUMUA = 'M54.1 95.1Q55.8 107.7 57.4 116.3Q59 125 60.4 129.9Q63.3 139.6 68.5 143.7Q74 147.8 71.6 157.1Q70.2 162.2 68.9 164.4Q66.1 168.6 62.4 166.3Q54.8 161.3 50.7 140.6Q46.6 152.9 42.4 154.2Q38.3 155.6 30.3 154.7Q21.6 154 19.4 152Q14.5 147.2 16.2 142.1Q19.6 133.7 21.7 129Q23.8 124.3 24.5 123.5Q31.3 115.8 44.2 110.7L43.7 106Q43.2 101.9 44.2 99.9L47.6 92.2Q52.4 82 54.1 95.1ZM46.9 120.9Q33 125.2 28.3 133.5Q30.3 135.2 35.4 136Q37.9 136.4 40.7 135.9Q43.4 135.5 46.1 134.5Q49.3 133.3 48 126.4Q47.3 123 46.9 120.9ZM26.4 71.8Q27.4 70.5 29.3 71Q32.7 72.2 35.9 74Q39.1 75.9 41.9 78.3Q43.2 79.6 42.4 81.3L34.2 94.2Q32.8 96.1 31.1 94.6Q30.5 93.9 28.2 92.5Q25.9 91 22.1 88.8L16.5 98Q15.4 99.7 13.5 98.3Q12.6 97.6 9.5 95.8Q6.3 93.9 1.1 90.7Q-0.8 89.7 0.6 87.8L8.7 75.6Q9.7 74.2 11.6 74.7Q16.7 76.4 21.1 79.6ZM165 0.3Q166.7 -0.2 168.4 0.1Q172.3 1.2 171.1 6.4L169.3 14.1Q167.7 20 164.7 20.9Q89.8 44.6 66.3 58.9Q83.5 75 94.7 96.5Q109 123.8 105 144Q102.7 154.9 98.1 158.8Q81.1 172.4 65.6 167.6Q57 164.6 56.5 153.7Q56 142.7 61.9 141.6Q64.4 141.3 68.5 143.7Q78.9 149.8 94.5 137.7Q89.6 114.6 64.6 86.1Q60.7 89.5 58.2 86.4L50 77.3Q48.3 75.4 48.8 71.8Q49.2 70 49.3 67.8Q49.5 65.7 49.7 63.5Q50 59.1 51.7 55.9Q56.6 46.3 62.9 41.8Q75.3 32.8 100.9 22.5Q126.4 12.2 165 0.3ZM169.8 108.2Q170.1 106.6 171 106.3Q172.8 105.8 176.4 110.2Q179.1 113.4 181.5 118.2Q183.9 123 185.6 129.4Q193.5 157.9 175.4 181.4Q164.8 195 149.6 199.1Q143.9 200.6 140 198.7Q132.6 195.5 126.7 192.9Q120.8 190.2 116.6 188.2Q113.9 186.7 114.7 184.8Q115.7 182.7 118.5 183.4Q130 186.8 136.8 185.1Q144.1 183.3 155.5 176.5Q175.5 164.4 179.8 153Q180 152.7 180 152Q178.4 144 165.5 130.6Q164.3 129.4 164.8 127.4ZM210.7 35.1Q214.1 29.2 215 36.3Q218.5 67.9 219 94.1Q219.5 120.6 220 126.2Q220.7 139.4 236.2 140.5Q241.5 140.8 242.1 145.5Q242.3 146.4 242.2 148Q242.1 149.6 241.8 151.8Q241.1 155.9 239.9 158.5Q238.9 160.8 236.2 160.8Q212.2 160.8 210.7 137.7Q210.4 132.5 210 123.5Q209.7 114.5 209.3 101.9Q209 90.3 207.6 78.1Q206.1 65.9 203.6 52.8Q202.7 48.4 204.4 45.8ZM267.1 133.7Q272.4 140.1 277.6 140.6Q282.4 141.1 283.1 144Q283.6 146.1 283.1 151.2Q282.9 153.7 282.3 155.5Q281.7 157.3 281.2 158.5Q280.2 160.8 277.6 160.8Q268.1 160.8 259.3 150Q248.8 160.8 236.2 160.8Q232.6 160.8 231.6 156.2L230.1 149.3Q229.6 146.6 231.4 143.7Q233.3 140.6 236.2 140.5Q256.4 138.9 261 130.4Q262.5 127.9 264.2 127.9Q266.8 127.9 266.8 130.8Q266.8 132.1 266.9 132.8Q267.1 133.5 267.1 133.7ZM254 176.6Q255 175.3 256.9 175.8Q260.3 177 263.4 178.8Q266.6 180.7 269.3 183.1Q270.7 184.4 269.8 186.1L261.7 199.1Q260.5 200.8 258.6 199.4Q256.9 198 246.4 191.8Q244.5 190.6 245.7 188.9ZM317.2 101.7Q329.8 102.1 334.5 133Q335.1 135.9 333.5 137.7L325.2 148.6Q323 151.3 319.3 150.6Q305.5 147.2 296.7 138.4Q289.5 160.7 277.6 160.8Q274.2 160.8 272.7 155.9Q271.2 151 271.2 146.9Q271.2 142.8 274.7 141.1Q275.4 140.8 276.2 140.6Q277 140.5 277.6 140.5Q286.8 139.9 292.9 130.9Q293.8 129.6 296.4 125.2Q299 120.9 303.1 113.6Q309.7 101.7 317.2 101.7ZM305 120.9Q310.9 126.7 320.3 128.7Q320.4 121.4 315.3 119Q310.2 116.7 305 120.9ZM437.3 79.5Q441.2 74.4 442.1 84.1L447 124.8Q448.9 140.6 457.7 140.5Q461.8 140.5 463.3 144.2Q464.8 148.3 463 154.5Q461.1 160.8 457.7 160.8Q447.2 160.8 442.7 155.4Q438.5 150.1 436.6 136.9Q430.2 146.6 427.6 147.8Q425.3 148.9 419 148.4Q410.8 147.9 405 144.2Q401.3 141.8 401.8 136.9Q402.3 132 405.5 126Q407.2 123 408.6 120.7Q410 118.5 411 117.3Q419.1 108.7 431.5 101.7Q430.2 88.3 432.2 85.8ZM433.1 114Q420.2 118 415.4 124.8Q414.7 125.8 415.9 126.5Q424.4 130.1 434.9 127.2Q434.6 124.5 434.1 121.2Q433.6 117.9 433.1 114ZM422 52.6Q423 51.3 424.9 51.8Q428.3 53 431.5 54.8Q434.8 56.7 437.5 59.1Q438.8 60.4 438 62.1L429.8 75Q428.5 76.9 426.8 75.4Q426.1 74.7 423.8 73.3Q421.5 71.8 417.8 69.6L412.2 78.8Q411 80.5 409.1 79.1Q408.3 78.4 405.1 76.6Q402 74.7 396.7 71.5Q394.8 70.5 396.2 68.6L404.4 56.4Q405.4 55 407.2 55.5Q412.3 57.2 416.8 60.4ZM519.9 140.5Q526.3 140.5 527.3 145.7Q527.5 146.6 527.6 147.5Q527.7 148.4 527.5 149.3Q525.6 160.8 520 160.8Q502.7 160.8 488.3 143.5Q468.7 160.8 457.7 160.8Q451.6 160.8 450.1 152.3Q448.5 143.8 454 141.3Q456 140.5 457.7 140.5Q468.4 140.3 476 135.7Q472.8 133.1 461.9 131.6Q458.4 131.1 459.1 126.9Q460.4 119.9 468.7 113.3Q484.7 101 504.4 112.3Q514.3 118 512.7 124.8Q511.2 131.1 501 137.1Q503.7 138.8 508.5 139.5Q513.2 140.3 519.9 140.5ZM565.9 155.1Q558.6 154.5 551 152.1Q543.5 149.6 536 145Q528.9 160.8 519.9 160.8Q515.6 160.8 514.1 155.2Q511 143.5 516.6 141.1Q518 140.5 519.9 140.5Q527.3 140.5 531.6 136.2Q534.5 129.4 537.5 124.8Q540.6 120.2 543.7 117.9Q545.7 116.3 550.6 115.8Q561.7 114.5 568.3 123Q576.1 132.8 574.6 140.3Q573 147.2 570 151.2Q566.9 155.1 565.9 155.1ZM557.2 129.7Q547.4 123.6 543.3 129.7Q554.7 136.2 564.4 137.1Q562.8 133.3 557.2 129.7ZM566.4 85.1Q572.4 85.1 578.5 88.3Q584.3 91.4 590.5 95.8Q607.7 107.5 632.5 111.9Q634.7 112.4 635.2 114Q635.7 115.5 635.2 118.2Q634.7 120.9 630.6 127.4Q628.6 130.3 625.4 129.2Q606 123 593.1 121.8Q580.3 120.6 567.8 123.1Q561.7 124.3 556.5 124.7Q551.3 125 547.1 124.1Q544.3 123.6 542.8 121.9Q541.3 120.2 543.8 118Q553.7 110.2 575.4 109Q562.5 101 547.7 104.1Q545.7 104.6 544.7 103.2Q542.3 100.2 544.7 97.3Q554.7 85.1 566.4 85.1ZM609.4 149.3Q610.4 147.9 612.3 148.4Q615.7 149.6 618.8 151.5Q622 153.4 624.7 155.7Q626 157.1 625.2 158.8L617 171.7Q615.8 173.4 614 172Q612.3 170.7 601.7 164.4Q599.9 163.2 601.1 161.5Z';
  // Writes the greeting from y down; returns where it stops
  function say(W, H, y) {
    var d = document.createElement('div');
    d.className = 'say';
    d.style.top = Math.round(y) + 'px';
    var w = Math.round(Math.min(W * .8, H * .42, 460));
    d.innerHTML = '<svg class="j" viewBox="-6 -6 647 212" width="' + w + '" height="' + Math.round(w * 212 / 647) + '"><path d="' + JUMUA + '" fill="' + GREEN + '" stroke="#fff" stroke-width="10" stroke-linejoin="round" paint-order="stroke"/></svg>';
    box.appendChild(d);
    var j = d.querySelector('.j');
    // written from right to left, like the hand does
    if (j) j.animate([{ clipPath: 'inset(-10% -2% -10% 102%)' }, { clipPath: 'inset(-10% -2% -10% -2%)' }], { duration: 850, delay: 450, easing: 'ease-in-out', fill: 'backwards' });
    d.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 260, delay: 3080, fill: 'forwards' });
    return y + d.offsetHeight;
  }

  // ---------- Staging ----------
  function run() {
    var W = box.clientWidth, H = box.clientHeight, wide = W > H, i, S;
    S = Math.max(.82, Math.min(1.9, Math.min(W / 430, H / 760)));
    if (wide) S = Math.max(.7, Math.min(1.9, H / 800));
    var OUT = 2700;
    var size = Math.min(W * .46, H * .3, 270);   // the logo

    var hw = size / 2, yt = Math.max(hw * .9, H * .2);
    var special = MODE !== 'city', low = special ? say(W, H, yt + size * .43 + 6 * S) + 10 * S : 0;   // the scene stays under the words

    // the plate itself: engraved by intro-more.js (without it, the logo flies alone)
    try { window.kbkIntroMore({ town: town, W: W, H: H, S: S, OUT: OUT, low: low }).play(PICK, special); } catch (e) { town.textContent = ''; }

    // ---------- The logo ----------
    var L = document.createElementNS(NS, 'svg');
    L.setAttribute('viewBox', '0 0 512 512'); L.setAttribute('width', size); L.setAttribute('height', size);
    L.style.cssText = 'left:0;top:0;transform-origin:0 0';
    var bub = 'M402 368 428 440 343 402C316 412 287 417 256 417 140 417 48 341 48 247S140 77 256 77 463 153 463 247C463 293 440 336 402 368Z';
    L.innerHTML = '<path class="bub" d="' + bub + '" fill="#fff" stroke="#fff" stroke-width="44" stroke-linejoin="round"/><path class="bub" d="' + bub + '"M402 368 428 440 343 402C316 412 287 417 256 417 140 417 48 341 48 247S140 77 256 77 463 153 463 247C463 293 440 336 402 368Z" fill="#fff" stroke="#000" stroke-width="8" stroke-linejoin="round"/>' +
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
      L.querySelectorAll('.bub').forEach(function (p, i) { p.animate([{ opacity: 1 }, { opacity: 1, offset: i ? .62 : .1 }, { opacity: 0, offset: i ? 1 : .4 }, { opacity: 0 }], o); });
      L.querySelector('.yel').animate([{ opacity: 1 }, { opacity: 1, offset: .62 }, { opacity: 0 }], o);
      L.querySelectorAll('.pur').forEach(function (p) { p.animate([{ fill: '#5d189b' }, { fill: '#5d189b', offset: .62 }, { fill: '#38443a' }], o); });
      setTimeout(function () {
        css.textContent = css.textContent.replace('visibility:hidden;', '');
        L.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 190, fill: 'forwards' });
      }, 880);
    }, 2800);
    setTimeout(end, TOTAL);
  }

  // The white page is already up; the engravings are fetched, then it starts
  var started = false;
  function go() {
    if (started) return;
    started = true;
    try { run(); } catch (e) { end(); }
  }
  var get = document.createElement('script');
  get.src = '/assets/intro-more.js?v=' + ((me && me.getAttribute('data-more')) || '1');
  get.onload = get.onerror = ready;
  document.head.appendChild(get);
  setTimeout(ready, 3000);
  function ready() {
  if (!document.hidden) go();
  else document.addEventListener('visibilitychange', function f() {
    if (document.hidden) return;
    document.removeEventListener('visibilitychange', f);
    go();
  });
  }
})();
