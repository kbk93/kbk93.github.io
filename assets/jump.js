// JUMP! — full-screen jump scares, generated in the visitor's browser.
// Nothing is downloaded or stored: every scare (place, creature, sound, timing)
// is drawn and synthesised on the spot from random numbers, so each one is new.
// One scare inside every 2-minute window, at a moment nobody can predict.
// Sound needs a tap first (browser rule): that's the "Enter" button.
(function () {
  'use strict';
  var go = document.getElementById('jump-go');
  var agree = document.getElementById('jump-agree');
  if (!go || !agree) return;

  var WINDOW = 120000;            // one scare per 2 minutes
  var FIRST = [7000, 15000];      // first scare, after entering
  var TENSION = [7000, 12000];    // the build-up before each scare

  var TXT = {
    en: { stop: 'Stop', hint: 'Sound up. Lights off. Keep looking…', next: 'Still here? The next one is already on its way.', fail: 'Your browser blocked the sound. Tap Enter again.' },
    fr: { stop: 'Arrêter', hint: 'Son à fond. Lumière éteinte. Continue de regarder…', next: 'Toujours là ? Le prochain est déjà en route.', fail: 'Ton navigateur a bloqué le son. Touche « Entrer » à nouveau.' },
    ar: { stop: 'إيقاف', hint: 'ارفع الصوت. أطفئ الضوء. واصل النظر…', next: 'ما زلت هنا؟ التالي في الطريق.', fail: 'المتصفح منع الصوت. اضغط «ادخل» مرة أخرى.' }
  };
  function L() {
    try { var v = localStorage.getItem('kbk-lang'); if (TXT[v]) return TXT[v]; } catch (e) {}
    return TXT.en;
  }

  agree.addEventListener('change', function () { go.disabled = !agree.checked; });
  go.disabled = !agree.checked;

  // ---------- random ----------
  var R = Math.random;
  function rnd(a, b) { return a + R() * (b - a); }
  function ri(a, b) { return Math.floor(rnd(a, b + 1)); }
  function pick(a) { return a[Math.floor(R() * a.length)]; }

  // ---------- state ----------
  var ov, cv, cx, ui, stopBtn, msg, W = 0, H = 0;
  var ac, master, droneGain, windGain;
  var running = false, raf = 0, timers = [], wake = null;
  var env = null, envCanvas = null, faceCanvas = null, scare = null;
  var phase = 'idle', phaseAt = 0, nextAt = 0, entered = 0, windowIdx = 0;
  var lastMonster = '', lastEnv = '';
  var noise = [], vignette = null, flick = 1;

  function later(fn, ms) { var id = setTimeout(fn, ms); timers.push(id); return id; }
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  // ---------- overlay ----------
  function buildOverlay() {
    ov = document.createElement('div');
    ov.id = 'jx';
    ov.className = 'notranslate';
    ov.setAttribute('translate', 'no');
    cv = document.createElement('canvas');
    ov.appendChild(cv);
    ui = document.createElement('div');
    ui.className = 'jx-ui';
    stopBtn = document.createElement('button');
    stopBtn.type = 'button';
    stopBtn.className = 'jx-stop';
    stopBtn.textContent = '✕ ' + L().stop;
    stopBtn.addEventListener('click', stop);
    msg = document.createElement('p');
    msg.className = 'jx-msg';
    ui.appendChild(stopBtn);
    ui.appendChild(msg);
    ov.appendChild(ui);
    document.body.appendChild(ov);
    cx = cv.getContext('2d');
    resize();
    window.addEventListener('resize', resize);
  }

  function resize() {
    if (!cv) return;
    // Low resolution on purpose: cheaper, and the grain looks like old film.
    var d = Math.min(window.devicePixelRatio || 1, 1.25);
    W = Math.round(window.innerWidth * d);
    H = Math.round(window.innerHeight * d);
    cv.width = W; cv.height = H;
    makeNoise(); makeVignette();
    if (env) envCanvas = renderEnv(env);
    if (scare) faceCanvas = renderFace(scare);
  }

  function say(t, ms) {
    msg.textContent = t;
    msg.classList.add('on');
    if (ms) later(function () { msg.classList.remove('on'); }, ms);
  }

  // ---------- canvas helpers ----------
  function off(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function ell(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(rx, 0.1), Math.max(ry, 0.1), rot || 0, 0, Math.PI * 2); }
  function rad(c, x, y, r0, r1, stops) {
    var g = c.createRadialGradient(x, y, r0, x, y, r1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }
  function lin(c, x0, y0, x1, y1, stops) {
    var g = c.createLinearGradient(x0, y0, x1, y1);
    stops.forEach(function (s) { g.addColorStop(s[0], s[1]); });
    return g;
  }
  function walk(c, x, y, ang, len, step, wob, width, col) {
    c.strokeStyle = col; c.lineWidth = width; c.beginPath(); c.moveTo(x, y);
    for (var i = 0; i < len; i += step) {
      ang += rnd(-wob, wob); x += Math.cos(ang) * step; y += Math.sin(ang) * step; c.lineTo(x, y);
    }
    c.stroke();
  }

  function makeNoise() {
    noise = [];
    for (var k = 0; k < 4; k++) {
      var n = off(160, 160), c = n.getContext('2d'), img = c.createImageData(160, 160), d = img.data;
      for (var i = 0; i < d.length; i += 4) {
        var v = R() * 255; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = R() * 60;
      }
      c.putImageData(img, 0, 0);
      noise.push(n);
    }
  }
  function makeVignette() {
    vignette = off(W, H);
    var c = vignette.getContext('2d'), r = Math.hypot(W, H) / 2;
    c.fillStyle = rad(c, W / 2, H / 2, r * 0.25, r, [[0, 'rgba(0,0,0,0)'], [0.7, 'rgba(0,0,0,.65)'], [1, 'rgba(0,0,0,.97)']]);
    c.fillRect(0, 0, W, H);
  }
  function grain(alpha) {
    cx.save();
    cx.globalAlpha = alpha;
    var p = cx.createPattern(pick(noise), 'repeat');
    cx.translate(ri(0, 160), ri(0, 160));
    cx.fillStyle = p;
    cx.fillRect(-160, -160, W + 320, H + 320);
    cx.restore();
  }
  function scanlines(alpha) {
    cx.fillStyle = 'rgba(0,0,0,' + alpha + ')';
    for (var y = 0; y < H; y += 4) cx.fillRect(0, y, W, 2);
  }

  // ---------- places ----------
  // Each place is drawn once, then shown with flicker, drift and grain.
  // anchor = where something stands in the dark, in fractions of the screen.
  var ENVS = ['corridor', 'window', 'stairs', 'forest', 'door', 'tv', 'basement'];

  function newEnv() {
    var k; do { k = pick(ENVS); } while (k === lastEnv);
    lastEnv = k;
    return { kind: k, hue: pick([[40, 45, 50], [30, 38, 34], [38, 32, 30], [28, 32, 42]]), seed: R() };
  }

  function renderEnv(e) {
    var c0 = off(W, H), c = c0.getContext('2d'), w = W, h = H, t = e.hue;
    var col = function (m, a) { return 'rgba(' + Math.round(t[0] * m) + ',' + Math.round(t[1] * m) + ',' + Math.round(t[2] * m) + ',' + (a === undefined ? 1 : a) + ')'; };
    c.fillStyle = '#000'; c.fillRect(0, 0, w, h);
    var vx = w / 2, vy = h * 0.46;
    if (e.kind === 'corridor' || e.kind === 'basement') {
      var bw = w * 0.13, bh = h * 0.18;
      // walls, floor, ceiling as perspective quads
      function quad(p, fill) { c.beginPath(); c.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); c.closePath(); c.fillStyle = fill; c.fill(); }
      quad([0, 0, vx - bw, vy - bh, vx - bw, vy + bh, 0, h], lin(c, 0, 0, vx, 0, [[0, col(1.6)], [1, col(0.15)]]));
      quad([w, 0, vx + bw, vy - bh, vx + bw, vy + bh, w, h], lin(c, w, 0, vx, 0, [[0, col(1.4)], [1, col(0.15)]]));
      quad([0, h, vx - bw, vy + bh, vx + bw, vy + bh, w, h], lin(c, 0, h, 0, vy, [[0, col(1.1)], [1, col(0.1)]]));
      quad([0, 0, vx - bw, vy - bh, vx + bw, vy - bh, w, 0], lin(c, 0, 0, 0, vy, [[0, col(0.9)], [1, col(0.1)]]));
      c.fillStyle = '#000'; c.fillRect(vx - bw, vy - bh, bw * 2, bh * 2);
      // doors along the walls
      for (var i = 0; i < 3; i++) {
        var f = 0.25 + i * 0.22, x1 = vx - (vx - 0) * (1 - f), top = vy - (vy) * (1 - f), bot = vy + (h - vy) * (1 - f) * 0.9;
        var f2 = f + 0.09, x2 = vx - vx * (1 - f2), top2 = vy - vy * (1 - f2), bot2 = vy + (h - vy) * (1 - f2) * 0.9;
        c.fillStyle = col(0.35); c.beginPath(); c.moveTo(x1, top * 1.05 + h * 0.08); c.lineTo(x2, top2 * 1.05 + h * 0.06); c.lineTo(x2, bot2); c.lineTo(x1, bot); c.closePath(); c.fill();
        c.fillStyle = col(0.35); c.beginPath(); c.moveTo(w - x1, top * 1.05 + h * 0.08); c.lineTo(w - x2, top2 * 1.05 + h * 0.06); c.lineTo(w - x2, bot2); c.lineTo(w - x1, bot); c.closePath(); c.fill();
      }
      // one weak bulb
      c.fillStyle = rad(c, vx, h * 0.12, 2, w * 0.5, [[0, 'rgba(255,240,200,.35)'], [1, 'rgba(255,240,200,0)']]);
      c.fillRect(0, 0, w, h);
      if (e.kind === 'basement') { // pipes and stains
        c.strokeStyle = col(0.6); c.lineWidth = w * 0.012;
        c.beginPath(); c.moveTo(0, h * 0.08); c.lineTo(vx - bw, vy - bh * 0.8); c.stroke();
        for (var s = 0; s < 14; s++) { c.fillStyle = 'rgba(20,10,5,' + rnd(0.2, 0.5) + ')'; ell(c, rnd(0, w), rnd(h * 0.6, h), rnd(10, 60), rnd(4, 18)); c.fill(); }
      }
      e.anchor = [0.5, 0.46 + 0.05, 0.42];
    } else if (e.kind === 'stairs') {
      c.fillStyle = col(0.2); c.fillRect(0, 0, w, h);
      var n = 11;
      for (var k = 0; k < n; k++) {
        var f1 = k / n, y = h - (h - vy) * f1 * 1.1, sw = w * (0.9 - 0.75 * f1);
        c.fillStyle = col(1.3 - f1 * 1.2); c.fillRect(vx - sw / 2, y - h * 0.035, sw, h * 0.035);
        c.fillStyle = col(0.6 - f1 * 0.5); c.fillRect(vx - sw / 2, y - h * 0.07 * (1 - f1 * 0.5), sw, h * 0.035);
      }
      c.fillStyle = '#000'; c.fillRect(vx - w * 0.1, vy - h * 0.22, w * 0.2, h * 0.2);
      c.strokeStyle = col(1.2); c.lineWidth = w * 0.008;
      c.beginPath(); c.moveTo(w * 0.02, h * 0.55); c.lineTo(vx - w * 0.11, vy - h * 0.12); c.stroke();
      e.anchor = [0.5, 0.36, 0.35];
    } else if (e.kind === 'window') {
      c.fillStyle = col(0.25); c.fillRect(0, 0, w, h);
      var ww = Math.min(w, h) * 0.55, wh = ww * 1.3, wx = vx - ww / 2, wy = h * 0.42 - wh / 2;
      c.fillStyle = lin(c, 0, wy, 0, wy + wh, [[0, '#0b1220'], [1, '#1c2533']]); c.fillRect(wx, wy, ww, wh);
      c.fillStyle = 'rgba(220,230,255,.8)'; ell(c, wx + ww * 0.72, wy + wh * 0.22, ww * 0.07, ww * 0.07); c.fill();
      c.fillStyle = rad(c, wx + ww * 0.72, wy + wh * 0.22, 0, ww * 0.5, [[0, 'rgba(180,200,255,.25)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(wx, wy, ww, wh);
      for (var tr = 0; tr < 7; tr++) walk(c, wx + rnd(0, ww), wy + wh, -Math.PI / 2 + rnd(-.2, .2), wh * rnd(0.3, 0.8), 8, 0.25, rnd(2, 9), '#05070a');
      c.strokeStyle = col(0.9); c.lineWidth = ww * 0.04; c.strokeRect(wx, wy, ww, wh);
      c.beginPath(); c.moveTo(vx, wy); c.lineTo(vx, wy + wh); c.moveTo(wx, wy + wh / 2); c.lineTo(wx + ww, wy + wh / 2); c.stroke();
      c.fillStyle = lin(c, 0, wy, 0, wy + wh, [[0, 'rgba(160,180,220,.18)'], [1, 'rgba(0,0,0,0)']]);
      c.beginPath(); c.moveTo(wx, wy + wh); c.lineTo(wx + ww, wy + wh); c.lineTo(wx + ww * 1.6, h); c.lineTo(wx - ww * 0.6, h); c.closePath(); c.fill();
      e.anchor = [0.5 + 0.12 * (R() < .5 ? -1 : 1), 0.47, 0.32];
    } else if (e.kind === 'forest') {
      c.fillStyle = lin(c, 0, 0, 0, h, [[0, '#06080a'], [0.6, col(0.5)], [1, '#020202']]); c.fillRect(0, 0, w, h);
      for (var tt = 0; tt < 26; tt++) {
        var d = R(), x = rnd(-0.05, 1.05) * w, tw = w * (0.012 + d * 0.06);
        c.fillStyle = 'rgba(0,0,0,' + (0.4 + d * 0.6) + ')'; c.fillRect(x - tw / 2, 0, tw, h);
        if (d > .6) for (var b = 0; b < 3; b++) walk(c, x, rnd(0.1, 0.5) * h, R() < .5 ? -2.6 : -0.5, w * 0.15, 6, 0.3, tw * 0.2, '#000');
      }
      c.fillStyle = lin(c, 0, h * 0.5, 0, h, [[0, 'rgba(120,130,130,0)'], [0.5, 'rgba(120,130,130,.18)'], [1, 'rgba(0,0,0,.9)']]); c.fillRect(0, 0, w, h);
      e.anchor = [rnd(0.3, 0.7), 0.55, 0.3];
    } else if (e.kind === 'door') {
      c.fillStyle = col(0.45); c.fillRect(0, 0, w, h);
      var dw = Math.min(w * 0.5, h * 0.33), dh = dw * 2.1, dx = vx - dw / 2, dy = h * 0.5 - dh / 2;
      c.fillStyle = '#000'; c.fillRect(dx, dy, dw, dh);
      c.fillStyle = col(1.1); c.beginPath(); c.moveTo(dx, dy); c.lineTo(dx + dw * 0.72, dy + dh * 0.04); c.lineTo(dx + dw * 0.72, dy + dh * 0.97); c.lineTo(dx, dy + dh); c.closePath(); c.fill();
      c.fillStyle = col(0.5); ell(c, dx + dw * 0.62, dy + dh * 0.52, dw * 0.03, dw * 0.03); c.fill();
      c.strokeStyle = col(0.7); c.lineWidth = dw * 0.05; c.strokeRect(dx, dy, dw, dh);
      c.fillStyle = rad(c, vx, h, 0, h * 0.6, [[0, col(1.6, .5)], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, w, h);
      e.anchor = [(dx + dw * 0.86) / w, 0.5, 0.42];
    } else { // tv: an old set alone in a dark room, showing static
      c.fillStyle = col(0.15); c.fillRect(0, 0, w, h);
      var tvw = Math.min(w * 0.7, h * 0.55), tvh = tvw * 0.78, tx = vx - tvw / 2, ty = h * 0.45 - tvh / 2;
      c.fillStyle = '#16130f'; c.fillRect(tx - tvw * 0.08, ty - tvw * 0.08, tvw * 1.16, tvh + tvw * 0.16);
      e.screen = [tx, ty, tvw, tvh];
      c.fillStyle = rad(c, vx, h * 0.45, 0, w, [[0, 'rgba(180,190,200,.18)'], [1, 'rgba(0,0,0,0)']]); c.fillRect(0, 0, w, h);
      e.anchor = [0.5, 0.45, 0.25];
    }
    return c0;
  }

  // A tall, thin figure with long hair, seen for a split second in the dark.
  function lurker(x, y, s, alpha) {
    var u = Math.min(W, H) * s;
    cx.save(); cx.globalAlpha = alpha; cx.translate(x, y); cx.fillStyle = '#000';
    ell(cx, 0, -u * 0.62, u * 0.09, u * 0.12); cx.fill();
    cx.beginPath(); cx.moveTo(-u * 0.11, -u * 0.6); cx.quadraticCurveTo(-u * 0.16, -u * 0.2, -u * 0.13, u * 0.05);
    cx.lineTo(u * 0.13, u * 0.05); cx.quadraticCurveTo(u * 0.16, -u * 0.2, u * 0.11, -u * 0.6); cx.closePath(); cx.fill();
    cx.beginPath(); cx.moveTo(-u * 0.08, -u * 0.48); cx.lineTo(-u * 0.13, u * 0.6); cx.lineTo(u * 0.13, u * 0.6); cx.lineTo(u * 0.08, -u * 0.48); cx.closePath(); cx.fill();
    cx.lineWidth = u * 0.025; cx.strokeStyle = '#000';
    cx.beginPath(); cx.moveTo(-u * 0.1, -u * 0.42); cx.lineTo(-u * 0.17, u * 0.2); cx.moveTo(u * 0.1, -u * 0.42); cx.lineTo(u * 0.17, u * 0.2); cx.stroke();
    // two pale points where the eyes should be
    cx.fillStyle = 'rgba(230,230,210,' + (0.7 * alpha) + ')';
    ell(cx, -u * 0.03, -u * 0.64, u * 0.008, u * 0.005); cx.fill();
    ell(cx, u * 0.03, -u * 0.64, u * 0.008, u * 0.005); cx.fill();
    cx.restore();
  }

  // ---------- creatures ----------
  var MONSTERS = ['pale', 'skull', 'eyes', 'grin', 'hollow', 'crawler'];

  function newScare() {
    var m; do { m = pick(MONSTERS); } while (m === lastMonster);
    lastMonster = m;
    return {
      monster: m,
      style: pick(['cut', 'rush', 'rush', 'strobe']),
      grade: pick(['none', 'red', 'green', 'cold', 'none', 'red']),
      skin: pick([[217, 214, 200], [200, 206, 196], [214, 200, 190], [190, 196, 204]]),
      eyes: ri(5, 11), mouthW: rnd(0.8, 1.6), white: R() < .45,
      dur: rnd(1.6, 2.6), pitch: rnd(500, 900), stab: R() < .7, seed: R()
    };
  }

  function renderFace(s) {
    var c0 = off(W, H), c = c0.getContext('2d');
    c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    var k = Math.max(W / 900, H / 1150);
    c.save(); c.translate(W / 2, H / 2 + H * 0.02); c.scale(k, k);
    var sk = s.skin, S = function (m, a) { return 'rgba(' + Math.round(sk[0] * m) + ',' + Math.round(sk[1] * m) + ',' + Math.round(sk[2] * m) + ',' + (a === undefined ? 1 : a) + ')'; };
    ({ pale: fPale, skull: fSkull, eyes: fEyes, grin: fGrin, hollow: fHollow, crawler: fCrawler })[s.monster](c, s, S);
    c.restore();
    // grime: blotchy low-res noise, then fine grain, multiplied over the face
    c.globalCompositeOperation = 'multiply';
    [[18, 24, 110], [90, 120, 170]].forEach(function (q) {
      var n = off(q[0], q[1]), nc = n.getContext('2d'), img = nc.createImageData(q[0], q[1]), d = img.data;
      for (var i = 0; i < d.length; i += 4) { var v = q[2] + R() * (255 - q[2]); d[i] = v; d[i + 1] = v * 0.97; d[i + 2] = v * 0.94; d[i + 3] = 255; }
      nc.putImageData(img, 0, 0);
      c.imageSmoothingEnabled = true; c.drawImage(n, 0, 0, W, H);
    });
    // light from below, like a torch under the chin
    c.fillStyle = lin(c, 0, 0, 0, H, [[0, '#2a2a2a'], [0.45, '#bdbdbd'], [0.8, '#ffffff'], [1, '#777']]);
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
    // colour grading
    if (s.grade !== 'none') {
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = { red: '#ff5a4a', green: '#a8d39a', cold: '#9fb4d8' }[s.grade];
      c.fillRect(0, 0, W, H);
      c.globalCompositeOperation = 'source-over';
    }
    var r = Math.hypot(W, H) / 2;
    c.fillStyle = rad(c, W / 2, H / 2, r * 0.35, r, [[0, 'rgba(0,0,0,0)'], [1, 'rgba(0,0,0,.85)']]);
    c.fillRect(0, 0, W, H);
    return c0;
  }

  function teeth(c, x0, x1, y, h, n, down, col) {
    var st = (x1 - x0) / n;
    c.fillStyle = col;
    for (var i = 0; i < n; i++) {
      var x = x0 + i * st, th = h * rnd(0.6, 1.2);
      c.beginPath(); c.moveTo(x + st * 0.08, y); c.lineTo(x + st * 0.92, y); c.lineTo(x + st * rnd(0.35, 0.65), y + (down ? th : -th)); c.closePath(); c.fill();
    }
  }
  function sockets(c, xs, y, rx, ry, glint) {
    xs.forEach(function (x) {
      c.fillStyle = rad(c, x, y, 0, rx * 1.9, [[0, 'rgba(0,0,0,1)'], [0.45, 'rgba(0,0,0,.95)'], [1, 'rgba(0,0,0,0)']]);
      ell(c, x, y, rx * 1.9, ry * 1.9); c.fill();
      c.fillStyle = '#000'; ell(c, x, y, rx, ry); c.fill();
      if (glint) { c.fillStyle = glint; ell(c, x + rnd(-6, 6), y + rnd(-4, 4), 7, 7); c.fill(); }
    });
  }
  function tears(c, xs, y, n) {
    xs.forEach(function (x) {
      for (var i = 0; i < n; i++) walk(c, x + rnd(-40, 40), y + 30, Math.PI / 2 + rnd(-.15, .15), rnd(120, 420), 10, 0.12, rnd(3, 9), 'rgba(5,0,0,.85)');
    });
  }
  function cracks(c, n, col) {
    for (var i = 0; i < n; i++) walk(c, rnd(-280, 280), rnd(-380, 300), rnd(0, 6.28), rnd(60, 200), 9, 0.7, rnd(1, 3), col);
  }

  function fPale(c, s, S) {
    c.fillStyle = '#030303'; ell(c, 0, 60, 560, 760); c.fill();
    for (var i = 0; i < 140; i++) { var x = rnd(-520, 520); walk(c, x * 0.5, -480, Math.PI / 2 + x / 2000, rnd(500, 1300), 14, 0.06, rnd(2, 6), 'rgba(' + ri(10, 30) + ',' + ri(10, 28) + ',' + ri(10, 25) + ',.9)'); }
    c.fillStyle = rad(c, 0, -90, 40, 470, [[0, S(1)], [0.55, S(0.68)], [0.85, S(0.3)], [1, S(0.08)]]);
    ell(c, 0, -10, 300, 430); c.fill();
    cracks(c, 26, 'rgba(60,40,50,.5)');
    sockets(c, [-120, 120], -70, 70, 58, s.white ? null : 'rgba(255,255,240,.95)');
    if (s.white) [-120, 120].forEach(function (x) { c.fillStyle = '#e9e6da'; ell(c, x, -70, 44, 30); c.fill(); c.fillStyle = '#000'; ell(c, x + rnd(-4, 4), -70, 7, 7); c.fill(); });
    tears(c, [-120, 120], -70, 3);
    c.fillStyle = 'rgba(0,0,0,.6)'; ell(c, -18, 70, 9, 16, .3); c.fill(); ell(c, 18, 70, 9, 16, -.3); c.fill();
    var mw = 85 * s.mouthW;
    c.fillStyle = rad(c, 0, 230, 10, 200, [[0, '#000'], [0.7, '#0b0000'], [1, '#3a0d0d']]);
    ell(c, 0, 230, mw, 175); c.fill();
    teeth(c, -mw * 0.8, mw * 0.8, 230 - 150, 40, 9, true, 'rgba(205,195,160,.95)');
    teeth(c, -mw * 0.7, mw * 0.7, 230 + 155, 34, 8, false, 'rgba(190,180,150,.9)');
    for (var j = 0; j < 30; j++) { var xx = rnd(-300, 300); walk(c, xx * 0.6, -440, Math.PI / 2 + rnd(-.05, .05), rnd(200, 600), 12, 0.05, rnd(2, 5), 'rgba(8,8,8,.85)'); }
  }

  function fSkull(c, s, S) {
    var bone = function (m) { return 'rgba(' + Math.round(232 * m) + ',' + Math.round(222 * m) + ',' + Math.round(196 * m) + ',1)'; };
    if (R() < .6) { c.fillStyle = '#1a1410'; [-1, 1].forEach(function (d) { c.beginPath(); c.moveTo(d * 200, -330); c.quadraticCurveTo(d * 420, -520, d * 330, -720); c.quadraticCurveTo(d * 360, -480, d * 120, -360); c.closePath(); c.fill(); }); }
    c.fillStyle = rad(c, 0, -160, 30, 460, [[0, bone(1)], [0.6, bone(0.72)], [1, bone(0.25)]]);
    ell(c, 0, -110, 330, 350); c.fill();
    c.beginPath(); c.moveTo(-250, 60); c.lineTo(-200, 400); c.lineTo(200, 400); c.lineTo(250, 60); c.closePath(); c.fill();
    cracks(c, 34, 'rgba(40,25,15,.7)');
    sockets(c, [-130, 130], -60, 88, 80, null);
    [-130, 130].forEach(function (x) { c.fillStyle = rad(c, x, -60, 0, 40, [[0, 'rgba(255,40,20,1)'], [0.3, 'rgba(200,0,0,.8)'], [1, 'rgba(120,0,0,0)']]); ell(c, x, -60, 40, 40); c.fill(); });
    c.fillStyle = '#000'; c.beginPath(); c.moveTo(0, 30); c.lineTo(-40, 130); c.lineTo(0, 115); c.lineTo(40, 130); c.closePath(); c.fill();
    var open = rnd(60, 170);
    c.fillStyle = '#000'; c.fillRect(-190, 200, 380, open + 40);
    teeth(c, -190, 190, 200, 60, 12, true, bone(0.85));
    teeth(c, -180, 180, 240 + open, 55, 11, false, bone(0.75));
  }

  function fEyes(c, s, S) {
    c.fillStyle = rad(c, 0, 0, 40, 620, [[0, '#5a2a24'], [0.6, '#2c1210'], [1, '#050101']]);
    c.beginPath();
    for (var a = 0; a <= 6.3; a += 0.3) { var r = rnd(470, 580); c.lineTo(Math.cos(a) * r, Math.sin(a) * r * 1.15); }
    c.closePath(); c.fill();
    for (var i = 0; i < 70; i++) walk(c, rnd(-450, 450), rnd(-550, 550), rnd(0, 6.28), rnd(40, 160), 8, 0.5, rnd(1, 4), 'rgba(15,3,3,.6)');
    var placed = [], n = s.eyes, tries = 0;
    while (placed.length < n && tries++ < 400) {
      var e = { x: rnd(-380, 380), y: rnd(-450, 450), r: rnd(45, 130) };
      if (placed.some(function (p) { return Math.hypot(p.x - e.x, p.y - e.y) < p.r + e.r + 10; })) continue;
      placed.push(e);
    }
    var iris = pick(['#c8a020', '#7f9a2a', '#a01818', '#c0c8c8']);
    placed.forEach(function (e) {
      c.fillStyle = 'rgba(0,0,0,.7)'; ell(c, e.x, e.y, e.r * 1.35, e.r * 0.9); c.fill();
      c.fillStyle = rad(c, e.x, e.y, 0, e.r, [[0, '#f2eee0'], [0.8, '#d8c8b8'], [1, '#8a4a40']]);
      ell(c, e.x, e.y, e.r, e.r * 0.62); c.fill();
      for (var v = 0; v < 6; v++) walk(c, e.x + (R() < .5 ? -e.r : e.r) * 0.95, e.y + rnd(-e.r * .3, e.r * .3), R() * 6.28, e.r * 0.5, 4, 0.8, 1.5, 'rgba(170,20,20,.7)');
      c.fillStyle = iris; ell(c, e.x, e.y, e.r * 0.42, e.r * 0.42); c.fill();
      c.fillStyle = '#000'; ell(c, e.x, e.y, e.r * 0.13, e.r * 0.13); c.fill();
      c.fillStyle = 'rgba(255,255,255,.8)'; ell(c, e.x - e.r * .15, e.y - e.r * .15, e.r * 0.06, e.r * 0.06); c.fill();
    });
  }

  function fGrin(c, s, S) {
    c.fillStyle = rad(c, 0, -60, 20, 560, [[0, '#2b2b2b'], [0.7, '#121212'], [1, '#000']]);
    ell(c, 0, -40, 380, 500); c.fill();
    [-1, 1].forEach(function (d) {
      c.save(); c.translate(d * 140, -120); c.rotate(d * 0.28);
      c.fillStyle = 'rgba(255,255,235,.08)'; ell(c, 0, 0, 120, 50); c.fill();
      c.fillStyle = '#f4f1e2'; c.beginPath(); c.moveTo(-85, 0); c.quadraticCurveTo(0, -38, 85, 0); c.quadraticCurveTo(0, 26, -85, 0); c.fill();
      c.fillStyle = '#000'; ell(c, rnd(-6, 6), -2, 9, 12); c.fill();
      c.restore();
    });
    var gw = 300 * s.mouthW * 0.95 + 60;
    c.fillStyle = '#4a0c0c';
    c.beginPath(); c.moveTo(-gw - 15, 110); c.quadraticCurveTo(0, 330, gw + 15, 110); c.quadraticCurveTo(0, 470, -gw - 15, 110); c.fill();
    c.fillStyle = '#ece6cf';
    c.beginPath(); c.moveTo(-gw, 120); c.quadraticCurveTo(0, 340, gw, 120); c.quadraticCurveTo(0, 450, -gw, 120); c.fill();
    c.strokeStyle = 'rgba(40,20,10,.85)'; c.lineWidth = 4;
    var n = 26;
    for (var i = 1; i < n; i++) { var x = -gw + (2 * gw) * i / n; c.beginPath(); c.moveTo(x, 110); c.lineTo(x * 0.98, 440); c.stroke(); }
    c.beginPath(); c.moveTo(-gw, 122); c.quadraticCurveTo(0, 400, gw, 122); c.stroke();
  }

  function fHollow(c, s, S) {
    for (var g = 4; g >= 0; g--) {
      c.save(); c.globalAlpha = g === 0 ? 1 : 0.18; c.translate(0, g * 45); c.scale(0.82, 1.45);
      c.fillStyle = rad(c, 0, -60, 30, 400, [[0, S(0.85)], [0.7, S(0.42)], [1, S(0.05)]]);
      ell(c, 0, 0, 290, 360); c.fill();
      c.restore();
    }
    c.save(); c.scale(0.82, 1.45);
    sockets(c, [-115, 115], -100, 75, 95, null);
    c.restore();
    tears(c, [-95, 95], -145, 4);
    c.fillStyle = rad(c, 0, 280, 10, 260, [[0, '#000'], [0.8, '#000'], [1, '#200606']]);
    ell(c, 0, 290, 110 * s.mouthW, 270); c.fill();
    cracks(c, 20, 'rgba(30,20,20,.6)');
  }

  function fCrawler(c, s, S) {
    // upside-down face coming from the top, hair hanging down, mouth on top
    c.save(); c.rotate(Math.PI);
    fPale(c, s, S);
    c.restore();
    for (var i = 0; i < 60; i++) walk(c, rnd(-450, 450), 380, Math.PI / 2 + rnd(-.1, .1), rnd(200, 600), 14, 0.06, rnd(2, 6), 'rgba(8,8,8,.9)');
  }

  // ---------- sound ----------
  var noiseBuf = null;
  function audioInit() {
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ac = new AC();
    var comp = ac.createDynamicsCompressor();
    comp.threshold.value = -12; comp.knee.value = 6; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.2;
    master = ac.createGain(); master.gain.value = 0.95;
    master.connect(comp); comp.connect(ac.destination);
    noiseBuf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
    var d = noiseBuf.getChannelData(0), last = 0;
    for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // brown noise for the wind
    var bb = ac.createBuffer(1, ac.sampleRate * 4, ac.sampleRate), bd = bb.getChannelData(0);
    for (var j = 0; j < bd.length; j++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[j] = last * 3.5; }
    // drone: low detuned saws, slowly breathing
    droneGain = ac.createGain(); droneGain.gain.value = 0;
    var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 180;
    lp.connect(droneGain); droneGain.connect(master);
    [41.2, 41.7, 61.7, 43.6].forEach(function (f) { var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; var g = ac.createGain(); g.gain.value = 0.25; o.connect(g); g.connect(lp); o.start(); });
    var lfo = ac.createOscillator(), lg = ac.createGain(); lfo.frequency.value = 0.13; lg.gain.value = 70; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    windGain = ac.createGain(); windGain.gain.value = 0;
    var w = ac.createBufferSource(); w.buffer = bb; w.loop = true;
    var wf = ac.createBiquadFilter(); wf.type = 'bandpass'; wf.frequency.value = 400; wf.Q.value = 0.7;
    var wl = ac.createOscillator(), wlg = ac.createGain(); wl.frequency.value = 0.07; wlg.gain.value = 250; wl.connect(wlg); wlg.connect(wf.frequency); wl.start();
    w.connect(wf); wf.connect(windGain); windGain.connect(master); w.start();
    return true;
  }
  function ramp(p, v, sec) { var t = ac.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + sec); }
  function curve(k) {
    var n = 2048, c = new Float32Array(n), deg = Math.PI / 180;
    for (var i = 0; i < n; i++) { var x = i * 2 / n - 1; c[i] = (3 + k) * x * 20 * deg / (Math.PI + k * Math.abs(x)); }
    return c;
  }
  function noiseSrc() { var s = ac.createBufferSource(); s.buffer = noiseBuf; s.loop = true; return s; }

  function heartbeat(vol) {
    var t = ac.currentTime;
    [0, 0.17].forEach(function (dt, i) {
      var o = ac.createOscillator(), g = ac.createGain();
      o.frequency.setValueAtTime(70, t + dt); o.frequency.exponentialRampToValueAtTime(38, t + dt + 0.15);
      g.gain.setValueAtTime(0, t + dt); g.gain.linearRampToValueAtTime(vol * (i ? 0.7 : 1), t + dt + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + dt + 0.22);
      o.connect(g); g.connect(master); o.start(t + dt); o.stop(t + dt + 0.3);
    });
  }
  function whisper(vol, len) {
    var t = ac.currentTime, s = noiseSrc(), f = ac.createBiquadFilter(), g = ac.createGain();
    f.type = 'bandpass'; f.Q.value = 6;
    for (var k = 0; k < len * 8; k++) f.frequency.setValueAtTime(rnd(700, 3200), t + k / 8);
    g.gain.setValueAtTime(0, t);
    for (var j = 0; j < len * 4; j++) g.gain.linearRampToValueAtTime(R() < .7 ? vol : 0, t + j / 4 + 0.12);
    g.gain.linearRampToValueAtTime(0, t + len);
    var out = g;
    if (ac.createStereoPanner) { var p = ac.createStereoPanner(); p.pan.value = rnd(-1, 1); g.connect(p); out = p; }
    s.connect(f); f.connect(g); out.connect(master); s.start(t); s.stop(t + len + 0.1);
  }
  function creak(vol) {
    var t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(), f = ac.createBiquadFilter();
    o.type = 'sawtooth'; f.type = 'bandpass'; f.frequency.value = 900; f.Q.value = 12;
    o.frequency.setValueAtTime(rnd(30, 60), t);
    for (var k = 1; k < 14; k++) o.frequency.linearRampToValueAtTime(rnd(25, 90), t + k * 0.09);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.1); g.gain.linearRampToValueAtTime(0, t + 1.3);
    o.connect(f); f.connect(g); g.connect(master); o.start(t); o.stop(t + 1.4);
  }
  function scream(s) {
    var t = ac.currentTime + 0.005, dur = s.dur;
    var out = ac.createGain();
    out.gain.setValueAtTime(0, t); out.gain.linearRampToValueAtTime(1, t + 0.008);
    out.gain.setValueAtTime(1, t + dur * 0.55); out.gain.exponentialRampToValueAtTime(0.001, t + dur);
    var ws = ac.createWaveShaper(); ws.curve = curve(320); ws.oversample = '4x';
    var hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 280;
    ws.connect(hp); hp.connect(out); out.connect(master);
    // the shriek: detuned saws with a wide vibrato, sliding down
    for (var k = 0; k < 4; k++) {
      var o = ac.createOscillator(), g = ac.createGain(), base = s.pitch * (1 + k * 0.017) * (k === 3 ? 1.5 : 1);
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(base * 1.4, t); o.frequency.exponentialRampToValueAtTime(base, t + 0.12);
      o.frequency.linearRampToValueAtTime(base * 0.62, t + dur);
      var v = ac.createOscillator(), vg = ac.createGain(); v.frequency.value = rnd(6, 11); vg.gain.value = base * 0.06;
      v.connect(vg); vg.connect(o.frequency); v.start(t); v.stop(t + dur);
      g.gain.value = 0.22; o.connect(g); g.connect(ws); o.start(t); o.stop(t + dur);
    }
    // breath of the scream
    var n = noiseSrc(), bp = ac.createBiquadFilter(), ng = ac.createGain();
    bp.type = 'bandpass'; bp.Q.value = 1.8; bp.frequency.setValueAtTime(4200, t); bp.frequency.exponentialRampToValueAtTime(1100, t + dur);
    ng.gain.value = 0.9; n.connect(bp); bp.connect(ng); ng.connect(ws); n.start(t); n.stop(t + dur);
    // the hit: a deep boom you feel in the chest
    var b = ac.createOscillator(), bg = ac.createGain();
    b.frequency.setValueAtTime(90, t); b.frequency.exponentialRampToValueAtTime(26, t + 1.1);
    bg.gain.setValueAtTime(1.1, t); bg.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
    b.connect(bg); bg.connect(master); b.start(t); b.stop(t + 1.5);
    var bn = noiseSrc(), bl = ac.createBiquadFilter(), bng = ac.createGain();
    bl.type = 'lowpass'; bl.frequency.value = 500; bng.gain.setValueAtTime(1, t); bng.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    bn.connect(bl); bl.connect(bng); bng.connect(master); bn.start(t); bn.stop(t + 0.6);
    // a dissonant orchestra stab
    if (s.stab) [207.6, 220, 233.1, 311.1, 329.6].forEach(function (f) {
      var o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.value = f * pick([1, 2]);
      g.gain.setValueAtTime(0.09, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.9);
      o.connect(g); g.connect(master); o.start(t); o.stop(t + 1);
    });
  }

  // ---------- timeline ----------
  function schedule(first) {
    clearTimers();
    var now = Date.now(), at;
    if (first) at = now + rnd(FIRST[0], FIRST[1]);
    else {
      windowIdx++;
      var start = entered + windowIdx * WINDOW;
      if (start < now) { windowIdx = Math.ceil((now - entered) / WINDOW); start = entered + windowIdx * WINDOW; }
      at = start + rnd(15000, WINDOW - 15000);
      if (at - now < 35000) at = now + rnd(35000, 50000);
    }
    nextAt = at;
    env = newEnv(); envCanvas = renderEnv(env);
    scare = newScare(); faceCanvas = renderFace(scare);
    setPhase('idle');
    var lead = Math.min(rnd(TENSION[0], TENSION[1]), at - now - 1000);
    later(function () { setPhase('tension'); tensionSounds(at); }, Math.max(0, at - now - lead));
    later(function () { if (ac) ramp(droneGain.gain, 0.008, 0.25); }, Math.max(0, at - now - rnd(500, 900)));
    later(doScare, at - now);
    // idle life: whispers, creaks, sometimes a false alarm
    var t = now + rnd(6000, 14000);
    while (t < at - lead - 4000) {
      (function (d) { later(function () { if (phase !== 'idle') return; var x = R(); if (x < .45) whisper(0.06, rnd(1.5, 3)); else if (x < .75) creak(0.12); else falseAlarm(); }, d); })(t - now);
      t += rnd(9000, 22000);
    }
  }

  function tensionSounds(at) {
    if (!ac) return;
    ramp(droneGain.gain, 0.32, (at - Date.now()) / 1000 * 0.8);
    ramp(windGain.gain, 0.25, 3);
    var beat = function () {
      if (phase !== 'tension') return;
      var left = at - Date.now();
      if (left < 900) return;
      heartbeat(0.55);
      later(beat, Math.max(420, Math.min(1000, left / 9)));
    };
    beat();
    if (R() < .6) later(function () { whisper(0.09, 2.2); }, rnd(1000, 3000));
  }

  function falseAlarm() {
    if (!ac) return;
    creak(0.18);
    flick = 0.05;
    later(function () { flick = 1; }, 140);
    later(function () { flick = 0.1; }, 260);
    later(function () { flick = 1; }, 330);
  }

  function setPhase(p) { phase = p; phaseAt = performance.now(); }

  function doScare() {
    setPhase('scare');
    msg.classList.remove('on');
    if (ac) { scream(scare); ramp(windGain.gain, 0, 0.05); }
    try { if (navigator.vibrate) navigator.vibrate([350, 60, 500, 60, 250]); } catch (e) {}
    later(function () {
      setPhase('after');
      if (ac) { ramp(droneGain.gain, 0.05, 4); ramp(windGain.gain, 0.12, 6); }
      later(function () { say(L().next, 4500); }, 1800);
      later(function () { schedule(false); }, 6000);
    }, scare.dur * 1000 + 250);
  }

  // ---------- drawing loop ----------
  function frame() {
    if (!running) return;
    raf = requestAnimationFrame(frame);
    var now = performance.now(), el = now - phaseAt;
    cx.setTransform(1, 0, 0, 1, 0, 0);
    cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
    if (phase === 'scare') return drawScare(el);
    cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
    if (phase === 'after') {
      var a = Math.max(0, 1 - el / 700);
      if (a > 0) { cx.fillStyle = 'rgba(120,0,0,' + a * 0.7 + ')'; cx.fillRect(0, 0, W, H); }
      grain(0.35);
      return;
    }
    if (!envCanvas) return;
    var tension = phase === 'tension' ? Math.min(1, el / 9000) : 0;
    // light: a slow breath, with flickers that get worse with the tension
    var light = 0.55 + 0.1 * Math.sin(now / 2300);
    if (R() < 0.006 + tension * 0.06) flick = rnd(0, 0.4);
    else flick += (1 - flick) * 0.25;
    light *= flick;
    // slow drift, as if someone holds the camera
    var zx = 1.04 + tension * 0.08, dx = Math.sin(now / 3100) * W * 0.008, dy = Math.cos(now / 2700) * H * 0.006;
    cx.save();
    cx.translate(W / 2 + dx, H / 2 + dy); cx.scale(zx, zx); cx.translate(-W / 2, -H / 2);
    cx.globalAlpha = light;
    cx.drawImage(envCanvas, 0, 0);
    if (env.screen) { // tv static
      var sc = env.screen;
      cx.globalAlpha = light * 0.9;
      cx.fillStyle = '#777'; cx.fillRect(sc[0], sc[1], sc[2], sc[3]);
      cx.globalAlpha = light;
      for (var k = 0; k < 3; k++) { var n = pick(noise); cx.drawImage(n, ri(0, 80), ri(0, 80), 80, 60, sc[0], sc[1], sc[2], sc[3]); }
    }
    cx.globalAlpha = 1;
    // something standing in the dark during the build-up
    if (phase === 'tension' && env.anchor && el > 2500) {
      var on = (Math.sin(now / 90) > 0.6 && R() < 0.5) || (el > 6000 && R() < 0.25);
      if (on) lurker(env.anchor[0] * W, env.anchor[1] * H, env.anchor[2] * (1 + tension * 0.6), 0.55 + tension * 0.4);
    }
    cx.restore();
    cx.drawImage(vignette, 0, 0);
    grain(0.22 + tension * 0.25);
    if (tension > 0.5 && R() < tension * 0.08) { // the picture tears
      var y = ri(0, H), hh = ri(4, 40);
      cx.drawImage(cv, 0, y, W, hh, rnd(-40, 40), y, W, hh);
    }
  }

  function drawScare(el) {
    var s = scare, z, show = true;
    if (s.style === 'rush') z = 0.35 + 0.8 * Math.min(1, el / 110);
    else z = 1.04;
    if (s.style === 'strobe') show = el > 380 || Math.floor(el / 70) % 2 === 0;
    var shake = Math.max(0, 1 - el / (s.dur * 1000)) * Math.min(W, H) * 0.05 + Math.min(W, H) * 0.006;
    z += Math.sin(el / 40) * 0.012 + el / 20000;
    cx.fillStyle = '#000'; cx.fillRect(0, 0, W, H);
    if (show) {
      cx.save();
      cx.translate(W / 2 + rnd(-shake, shake), H / 2 + rnd(-shake, shake));
      cx.scale(z, z); cx.rotate(rnd(-0.015, 0.015));
      cx.drawImage(faceCanvas, -W / 2, -H / 2);
      cx.restore();
      // colour fringes: two shifted copies
      cx.globalCompositeOperation = 'lighter';
      cx.globalAlpha = 0.18;
      var o = 6 + shake * 0.3;
      cx.drawImage(cv, o, 0); cx.drawImage(cv, -o, 0);
      cx.globalAlpha = 1; cx.globalCompositeOperation = 'source-over';
      // glitch slices
      var nS = el < 600 ? 7 : 3;
      for (var i = 0; i < nS; i++) { var y = ri(0, H), h = ri(6, H * 0.08); cx.drawImage(cv, 0, y, W, h, rnd(-W * 0.06, W * 0.06), y, W, h); }
    }
    // white / red flash on the first frames, then a negative frame now and then
    if (el < 60) { cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H); }
    else if (el < 140) { cx.fillStyle = 'rgba(200,0,0,.55)'; cx.fillRect(0, 0, W, H); }
    else if (R() < 0.05) { cx.globalCompositeOperation = 'difference'; cx.fillStyle = '#fff'; cx.fillRect(0, 0, W, H); cx.globalCompositeOperation = 'source-over'; }
    grain(0.45);
    scanlines(0.18);
  }

  // ---------- start / stop ----------
  function start() {
    if (running) return;
    if (!ac && !audioInit()) { /* no Web Audio: still play, silently */ }
    if (ac && ac.state === 'suspended') ac.resume();
    buildOverlay();
    document.documentElement.classList.add('jx-on');
    var fs = ov.requestFullscreen || ov.webkitRequestFullscreen;
    if (fs) { try { var p = fs.call(ov, { navigationUI: 'hide' }); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').then(function (w) { wake = w; }).catch(function () {}); } catch (e) {}
    running = true; entered = Date.now(); windowIdx = 0;
    if (ac) { ramp(droneGain.gain, 0.06, 3); ramp(windGain.gain, 0.12, 4); }
    say(L().hint, 4000);
    schedule(true);
    raf = requestAnimationFrame(frame);
    if (ac) later(function () { if (ac.state !== 'running') { stop(); var m = document.getElementById('jump-msg'); if (m) m.textContent = L().fail; } }, 1500);
  }

  function stop() {
    running = false;
    cancelAnimationFrame(raf);
    clearTimers();
    try { if (navigator.vibrate) navigator.vibrate(0); } catch (e) {}
    if (ac) { ramp(droneGain.gain, 0, 0.2); ramp(windGain.gain, 0, 0.2); later(function () { if (!running && ac) ac.suspend(); }, 400); }
    if (wake) { try { wake.release(); } catch (e) {} wake = null; }
    var fe = document.fullscreenElement || document.webkitFullscreenElement;
    if (fe) { var ex = document.exitFullscreen || document.webkitExitFullscreen; try { var p = ex.call(document); if (p && p.catch) p.catch(function () {}); } catch (e) {} }
    window.removeEventListener('resize', resize);
    if (ov && ov.parentNode) ov.parentNode.removeChild(ov);
    ov = null; cv = null; env = null; scare = null;
    document.documentElement.classList.remove('jx-on');
    phase = 'idle';
  }

  // Leaving the tab pauses everything; coming back gives a fresh countdown.
  document.addEventListener('visibilitychange', function () {
    if (!running) return;
    if (document.hidden) { clearTimers(); if (ac) ac.suspend(); }
    else { if (ac) ac.resume(); if (phase !== 'scare') schedule(false); }
  });
  // Leaving full screen (back button on Android) ends the session.
  var wasFs = false;
  function onFs() {
    var fe = document.fullscreenElement || document.webkitFullscreenElement;
    if (fe) wasFs = true;
    else if (wasFs && running) { wasFs = false; stop(); }
  }
  document.addEventListener('fullscreenchange', onFs);
  document.addEventListener('webkitfullscreenchange', onFs);
  document.addEventListener('keydown', function (e) { if (running && e.key === 'Escape') stop(); });

  go.addEventListener('click', function () {
    var m = document.getElementById('jump-msg'); if (m) m.textContent = '';
    start();
  });
})();
