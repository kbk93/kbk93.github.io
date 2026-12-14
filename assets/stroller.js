// A cat strolls along the bottom of the screen now and then, stops, loves the site, walks off.
(function () {
  if (/^\/(manage|admin)\//.test(location.pathname)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var css = document.createElement('style');
  css.textContent =
    '.stroll{position:fixed;left:0;bottom:0;width:100%;height:90px;pointer-events:none;z-index:40;overflow:hidden}' +
    '.stroll .walker{position:absolute;bottom:4px;left:0;width:96px;height:66px;will-change:transform}' +
    '.stroll .face{width:100%;height:100%}' +
    '.stroll.left .face{transform:scaleX(-1)}' +
    '.stroll .leg{transform-box:fill-box;transform-origin:50% 0}' +
    '.stroll.walking .leg.a{animation:st-leg .5s ease-in-out infinite}' +
    '.stroll.walking .leg.b{animation:st-leg .5s ease-in-out infinite reverse}' +
    '.stroll.walking .bod{animation:st-bob .25s ease-in-out infinite alternate}' +
    '.stroll .tail{transform-box:fill-box;transform-origin:0% 100%;animation:st-tail 1.6s ease-in-out infinite alternate}' +
    '.stroll.love .tail{animation-duration:.35s}' +
    '.stroll.love .head{animation:st-tilt 1.4s ease-in-out infinite alternate}' +
    '.stroll .head{transform-box:fill-box;transform-origin:30% 80%}' +
    '.stroll .eye-c{display:none}.stroll.love .eye-o{display:none}.stroll.love .eye-c{display:inline}' +
    '.stroll .heart{position:absolute;font-size:16px;color:#e0567a;opacity:0;animation:st-heart 1.8s ease-out forwards}' +
    '@keyframes st-leg{0%{transform:rotate(-22deg)}50%{transform:rotate(22deg)}100%{transform:rotate(-22deg)}}' +
    '@keyframes st-bob{from{transform:translateY(0)}to{transform:translateY(-1.5px)}}' +
    '@keyframes st-tail{from{transform:rotate(-12deg)}to{transform:rotate(14deg)}}' +
    '@keyframes st-tilt{from{transform:rotate(-6deg)}to{transform:rotate(8deg)}}' +
    '@keyframes st-heart{0%{opacity:0;transform:translate(0,0) scale(.5)}20%{opacity:1}100%{opacity:0;transform:translate(var(--dx),-60px) scale(1.2)}}';
  document.head.appendChild(css);

  // Original cat, drawn here (grey tabby, green collar like the site)
  var CAT =
    '<svg class="face" viewBox="0 0 120 80" aria-hidden="true">' +
    '<path class="tail" d="M22 44 C8 40 4 24 12 14" fill="none" stroke="#6b6b66" stroke-width="6" stroke-linecap="round"/>' +
    '<g class="bod">' +
    '<g class="leg a"><rect x="30" y="50" width="7" height="22" rx="3.5" fill="#5d5d58"/></g>' +
    '<g class="leg b"><rect x="38" y="50" width="7" height="22" rx="3.5" fill="#7a7a74"/></g>' +
    '<g class="leg b"><rect x="70" y="50" width="7" height="22" rx="3.5" fill="#5d5d58"/></g>' +
    '<g class="leg a"><rect x="78" y="50" width="7" height="22" rx="3.5" fill="#7a7a74"/></g>' +
    '<ellipse cx="56" cy="46" rx="36" ry="15" fill="#7a7a74"/>' +
    '<path d="M40 34 q3 8 0 16 M52 32 q3 9 0 18 M64 32 q3 9 0 18" stroke="#5d5d58" stroke-width="3" fill="none" stroke-linecap="round"/>' +
    '<g class="head">' +
    '<path d="M86 22 L88 6 L97 17 Z M104 17 L112 6 L112 23 Z" fill="#7a7a74"/>' +
    '<path d="M89 11 L91 18 L95 17 Z M109 11 L109 19 L106 17 Z" fill="#e9a3b4"/>' +
    '<circle cx="99" cy="29" r="15" fill="#7a7a74"/>' +
    '<g class="eye-o"><circle cx="94" cy="27" r="2.6" fill="#1d1d1b"/><circle cx="105" cy="27" r="2.6" fill="#1d1d1b"/>' +
    '<circle cx="94.8" cy="26.2" r=".9" fill="#fff"/><circle cx="105.8" cy="26.2" r=".9" fill="#fff"/></g>' +
    '<g class="eye-c" fill="none" stroke="#1d1d1b" stroke-width="2" stroke-linecap="round"><path d="M91 28 q3 -4 6 0 M102 28 q3 -4 6 0"/></g>' +
    '<path d="M98 32 l1.6 2 l1.6 -2 Z" fill="#e0567a"/>' +
    '<path d="M99.6 34 q-2 3 -4 1 M99.6 34 q2 3 4 1" stroke="#1d1d1b" stroke-width="1.2" fill="none" stroke-linecap="round"/>' +
    '<path d="M88 33 h-9 M88 35 l-8 3 M111 33 h9 M111 35 l8 3" stroke="#3a3a37" stroke-width="1" stroke-linecap="round"/>' +
    '<path d="M86 39 q13 7 26 0" stroke="#2e7d4f" stroke-width="3.5" fill="none" stroke-linecap="round"/>' +
    '</g></g></svg>';

  var box = document.createElement('div');
  box.className = 'stroll';
  box.setAttribute('aria-hidden', 'true');
  var w = document.createElement('div');
  w.className = 'walker';
  w.innerHTML = CAT;
  box.appendChild(w);

  var busy = false;
  function hearts() {
    for (var i = 0; i < 5; i++) (function (i) {
      setTimeout(function () {
        var h = document.createElement('span');
        h.className = 'heart';
        h.textContent = '♥';
        h.style.left = (60 + Math.random() * 26) + 'px';
        h.style.top = (Math.random() * 10) + 'px';
        h.style.setProperty('--dx', (Math.random() * 30 - 15) + 'px');
        w.appendChild(h);
        setTimeout(function () { h.remove(); }, 1900);
      }, i * 380);
    })(i);
  }

  function go() {
    if (busy) return;
    if (document.hidden || document.querySelector('.lb.open')) { later(20000); return; }
    busy = true;
    if (!box.parentNode) document.body.appendChild(box);
    var W = window.innerWidth, cat = 96;
    var toLeft = Math.random() < 0.5;
    var start = toLeft ? W + 10 : -cat - 10;
    var end = toLeft ? -cat - 10 : W + 10;
    var stop = W * (0.35 + Math.random() * 0.3) - cat / 2;
    var speed = 70; // px per second, a calm stroll
    box.className = 'stroll walking' + (toLeft ? ' left' : '');
    w.style.transition = 'none';
    w.style.transform = 'translateX(' + start + 'px)';
    void w.offsetWidth;
    var t1 = Math.abs(stop - start) / speed;
    w.style.transition = 'transform ' + t1 + 's linear';
    w.style.transform = 'translateX(' + stop + 'px)';
    setTimeout(function () {
      box.className = 'stroll love' + (toLeft ? ' left' : '');
      hearts();
      setTimeout(function () {
        box.className = 'stroll walking' + (toLeft ? ' left' : '');
        var t2 = Math.abs(end - stop) / speed;
        w.style.transition = 'transform ' + t2 + 's linear';
        w.style.transform = 'translateX(' + end + 'px)';
        setTimeout(function () {
          box.remove();
          busy = false;
          later(120000 + Math.random() * 120000);
        }, t2 * 1000 + 200);
      }, 3200);
    }, t1 * 1000);
  }
  var timer;
  function later(ms) { clearTimeout(timer); timer = setTimeout(go, ms); }
  later(15000 + Math.random() * 10000);
})();
