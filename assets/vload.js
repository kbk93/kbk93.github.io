// Video loading bar for Lisicafé (loaded by assets/lisicafe.js): while a video loads,
// a veil covers it with a green progress bar and the percentage. Hooks by itself on
// every video of the page, including the next ones and Telegram's fallback player.
// Nothing stored, runs only in the visitor's browser.
//  - <video>: the percentage is real, from what the browser has already downloaded
//    of the part needed to start playing.
//  - Telegram's own player (fallback iframe): it doesn't tell the page how far it is,
//    so the bar advances on its own and jumps to 100 % the moment the player is ready.
(function () {
  if (window.kbkVload) return;
  window.kbkVload = true;

  var WORDS = {
    en: 'Loading the video', fr: 'Chargement de la vidéo', ar: 'جارٍ تحميل الفيديو'
  };
  var VIDEO_FRAME = /youtube(-nocookie)?\.com\/embed|youtube\.com\/watch|t\.me\/|player\.vimeo\.com|dailymotion\.com\/embed/i;
  var AHEAD = 4; // seconds of video downloaded ahead before playing feels smooth

  function lang() {
    try { var v = localStorage.getItem('kbk-lang'); if (WORDS[v]) return v; } catch (e) {}
    return 'en';
  }

  function makeVeil() {
    var l = lang();
    var veil = document.createElement('div');
    veil.className = 'vload';
    veil.setAttribute('role', 'progressbar');
    veil.setAttribute('aria-valuemin', '0');
    veil.setAttribute('aria-valuemax', '100');
    veil.innerHTML =
      '<div class="vload-box">' +
        '<span class="vload-pct" translate="no"><b>0</b><i>%</i></span>' +
        '<span class="vload-track"><span class="vload-fill"></span></span>' +
        '<span class="vload-label" translate="no"></span>' +
      '</div>';
    var lab = veil.querySelector('.vload-label');
    lab.setAttribute('data-t-en', WORDS.en + '…');
    lab.setAttribute('data-t-fr', WORDS.fr + '…');
    lab.setAttribute('data-t-ar', WORDS.ar + '…');
    lab.setAttribute('data-t-dir', '1');
    lab.setAttribute('lang', l);
    lab.setAttribute('dir', l === 'ar' ? 'rtl' : 'ltr');
    lab.textContent = WORDS[l] + '…';
    veil.setAttribute('aria-label', WORDS[l]);
    return veil;
  }

  // One loader per video element or iframe
  function Loader(el, kind) {
    this.el = el;
    this.kind = kind;
    this.shown = 0;      // number on screen (eases towards target)
    this.target = 0;     // where the bar is heading
    this.real = false;   // true once the browser gives real figures
    this.active = false;
    this.done = false;
    this.t0 = 0;
    this.veil = null;
    this.raf = 0;
  }

  Loader.prototype.start = function () {
    if (this.active) return;
    this.active = true;
    this.done = false;
    this.shown = 0; this.target = 0; this.real = false;
    this.t0 = performance.now();
    if (!this.veil) this.veil = makeVeil();
    var host = this.el.parentNode;
    if (!host) return;
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    if (this.veil.parentNode !== host) host.insertBefore(this.veil, this.el.nextSibling);
    this.veil.classList.remove('out');
    this.veil.style.display = '';
    this.place();
    this.loop();
  };

  Loader.prototype.finish = function () {
    if (!this.active || this.done) return;
    this.done = true;
    this.target = 100;
  };

  // The veil sits exactly over the video, wherever the video is in its box
  Loader.prototype.place = function () {
    var el = this.el, v = this.veil;
    v.style.left = el.offsetLeft + 'px';
    v.style.top = el.offsetTop + 'px';
    v.style.width = el.offsetWidth + 'px';
    v.style.height = el.offsetHeight + 'px';
    var r = getComputedStyle(el).borderRadius;
    if (r) v.style.borderRadius = r;
    v.classList.toggle('small', el.offsetWidth < 240);
  };

  Loader.prototype.loop = function () {
    var self = this;
    cancelAnimationFrame(this.raf);
    function frame() {
      // Video taken off the page (next video, fallback player…): clean up
      if (!self.el.isConnected) { self.remove(); return; }
      if (self.kind === 'video') self.measure();
      if (!self.real && !self.done) {
        // No figure available: advance by itself, slower and slower, never past 90
        var s = (performance.now() - self.t0) / 1000;
        self.target = Math.max(self.target, 90 * (1 - Math.exp(-s / 2.2)));
      }
      self.shown += (self.target - self.shown) * (self.done ? 0.22 : 0.12);
      if (self.target - self.shown < 0.4 && self.done) self.shown = 100;
      var n = Math.min(100, Math.floor(self.shown));
      var v = self.veil;
      v.querySelector('.vload-pct b').textContent = n;
      v.querySelector('.vload-fill').style.width = self.shown.toFixed(2) + '%';
      v.setAttribute('aria-valuenow', n);
      self.place();
      if (self.done && self.shown >= 100) {
        v.classList.add('out');
        setTimeout(function () { if (!self.active || self.done) { v.style.display = 'none'; } }, 450);
        self.active = false;
        return;
      }
      self.raf = requestAnimationFrame(frame);
    }
    this.raf = requestAnimationFrame(frame);
  };

  // <video>: share of the next seconds (or of the whole video, when it's short)
  // already in the browser
  Loader.prototype.measure = function () {
    var el = this.el, d = el.duration;
    if (!d || !isFinite(d) || !el.buffered) return;
    var t = el.currentTime, b = el.buffered, ahead = 0;
    for (var i = 0; i < b.length; i++) {
      if (b.start(i) <= t + 0.25 && b.end(i) > t) { ahead = b.end(i) - t; break; }
    }
    var need = Math.min(AHEAD, Math.max(0.5, d - t));
    var p = Math.min(99, ahead / need * 100);
    if (b.length || el.readyState >= 1) {
      this.real = true;
      if (p > this.target) this.target = p;
    }
  };

  // Paused before it was ready: the veil steps aside without claiming 100 %
  Loader.prototype.hide = function () {
    if (!this.active) return;
    cancelAnimationFrame(this.raf);
    this.active = false;
    var v = this.veil;
    v.classList.add('out');
    setTimeout(function () { if (v.classList.contains('out')) v.style.display = 'none'; }, 450);
  };

  Loader.prototype.remove = function () {
    cancelAnimationFrame(this.raf);
    if (this.veil && this.veil.parentNode) this.veil.parentNode.removeChild(this.veil);
    this.active = false;
  };

  function hookVideo(v) {
    if (v.__vload) return;
    var L = v.__vload = new Loader(v, 'video');
    function ready() { L.finish(); }
    // The veil comes when the video is asked to play and can't yet, or stalls while playing
    v.addEventListener('play', function () { if (v.readyState < 3) L.start(); });
    v.addEventListener('waiting', function () { if (!v.paused) L.start(); });
    v.addEventListener('seeking', function () { if (!v.paused && v.readyState < 3) L.start(); });
    v.addEventListener('playing', ready);
    v.addEventListener('canplay', function () { if (!v.paused || v.autoplay) ready(); });
    v.addEventListener('canplaythrough', ready);
    v.addEventListener('error', function () { L.remove(); });
    v.addEventListener('pause', function () { if (L.active) L.hide(); });
    // Already playing when we arrive
    if (!v.paused && v.readyState < 3) L.start();
  }

  function hookFrame(f) {
    if (f.__vload) return;
    var src = f.getAttribute('src') || '';
    if (!VIDEO_FRAME.test(src)) return;
    var L = f.__vload = new Loader(f, 'frame');
    L.start();
    f.addEventListener('load', function () {
      // The player page is there; give it a breath to show its first image
      setTimeout(function () { L.finish(); }, 350);
    });
    // Safety: never leave the veil forever
    setTimeout(function () { L.finish(); }, 20000);
  }

  function scan(node) {
    if (!node || node.nodeType !== 1) return;
    if (node.tagName === 'VIDEO') hookVideo(node);
    else if (node.tagName === 'IFRAME') hookFrame(node);
    if (node.querySelectorAll) {
      node.querySelectorAll('video').forEach(hookVideo);
      node.querySelectorAll('iframe').forEach(hookFrame);
    }
  }

  scan(document.body);
  new MutationObserver(function (list) {
    list.forEach(function (m) { m.addedNodes.forEach(scan); });
  }).observe(document.body, { childList: true, subtree: true });
})();
