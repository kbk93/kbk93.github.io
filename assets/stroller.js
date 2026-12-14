// A cat, a bird, a snail or a robot strolls along the bottom of the screen now and then, stops, loves the site, walks off.
(function () {
  if (/^\/(manage|admin)\//.test(location.pathname)) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var css = document.createElement('style');
  css.textContent =
    '.stroll{position:fixed;left:0;bottom:0;width:100%;height:90px;pointer-events:none;z-index:40;overflow:hidden}' +
    '.stroll .walker{position:absolute;bottom:4px;left:0;width:96px;height:66px;will-change:transform}' +
    '.stroll .face{width:100%;height:100%}' +
    '.stroll.left .face{transform:scaleX(-1)}' +
    '.stroll .leg{transform-box:fill-box;transform-origin:50% 8%}' +
    '.stroll.walking .leg.a{animation:st-leg .5s ease-in-out infinite}' +
    '.stroll.walking .leg.b{animation:st-leg .5s ease-in-out infinite reverse}' +
    '.stroll.walking .bod{animation:st-bob .25s ease-in-out infinite alternate}' +
    '.stroll .tail{transform-box:fill-box;transform-origin:0% 100%;animation:st-tail 1.6s ease-in-out infinite alternate}' +
    '.stroll.love .tail{animation-duration:.35s}' +
    '.stroll.love .head{animation:st-tilt 1.4s ease-in-out infinite alternate}' +
    '.stroll .head{transform-box:fill-box;transform-origin:30% 80%}' +
    '.stroll .eye-c{display:none}.stroll.love .eye-o{display:none}.stroll.love .eye-c{display:inline}' +
    '.stroll .heart{position:absolute;font-size:16px;color:#e0567a;opacity:0;animation:st-heart 1.8s ease-out forwards}' +
    '.stroll .walker.bird{width:60px;height:50px}.stroll .walker.snail{width:84px;height:52px}.stroll .walker.robot{width:66px;height:84px}' +
    '.stroll.walking .bird .bod{animation:st-hop .42s ease-in-out infinite}' +
    '.stroll .wing{transform-box:fill-box;transform-origin:20% 30%}' +
    '.stroll.love .bird .wing{animation:st-flap .18s ease-in-out infinite alternate}' +
    '.stroll.walking .snail .bod{animation:st-ooze 1.1s ease-in-out infinite;transform-box:fill-box;transform-origin:100% 100%}' +
    '.stroll .snail .shell{transform-box:fill-box;transform-origin:50% 100%}' +
    '.stroll.love .snail .shell{animation:st-wob .5s ease-in-out infinite alternate}' +
    '.stroll .lamp{animation:st-blink 1.2s steps(1) infinite}.stroll.love .lamp{fill:#e0567a;animation:st-blink .3s steps(1) infinite}' +
    '.stroll.love .robot .arm{animation:st-wave .3s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:50% 8%}' +
    '@keyframes st-hop{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}' +
    '@keyframes st-flap{from{transform:rotate(0)}to{transform:rotate(-35deg)}}' +
    '@keyframes st-ooze{0%,100%{transform:scaleX(1)}50%{transform:scaleX(1.08)}}' +
    '@keyframes st-wob{from{transform:rotate(-5deg)}to{transform:rotate(5deg)}}' +
    '@keyframes st-blink{0%{opacity:1}50%{opacity:.25}}' +
    '@keyframes st-wave{from{transform:rotate(0)}to{transform:rotate(-110deg)}}' +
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

  // Little bird (original): hops along, flaps its wings when happy
  var BIRD =
    '<svg class="face" viewBox="0 0 60 50" aria-hidden="true"><g class="bod">' +
    '<path d="M24 38 v8 M32 38 v8 M21 46 h6 M29 46 h6" stroke="#c47a2c" stroke-width="2" stroke-linecap="round"/>' +
    '<path d="M10 26 L2 20 L4 30 Z" fill="#1f5c39"/>' +
    '<ellipse cx="28" cy="28" rx="17" ry="13" fill="#2e7d4f"/>' +
    '<ellipse cx="31" cy="32" rx="10" ry="7" fill="#e8d9a8"/>' +
    '<g class="head"><circle cx="40" cy="17" r="10" fill="#2e7d4f"/>' +
    '<path d="M49 16 L57 19 L49 21 Z" fill="#e3b23c"/>' +
    '<g class="eye-o"><circle cx="43" cy="15" r="2.2" fill="#1d1d1b"/><circle cx="43.7" cy="14.3" r=".7" fill="#fff"/></g>' +
    '<path class="eye-c" d="M40.5 15.5 q2.5 -3 5 0" stroke="#1d1d1b" stroke-width="1.6" fill="none" stroke-linecap="round"/>' +
    '<circle cx="44" cy="20" r="2" fill="#e9a3b4" opacity=".7"/></g>' +
    '<path class="wing" d="M18 24 q10 -6 18 2 q-8 8 -18 -2 Z" fill="#1f5c39"/>' +
    '</g></svg>';

  // Snail (original): very slow, green shell, wobbles its shell when happy
  var SNAIL =
    '<svg class="face" viewBox="0 0 84 52" aria-hidden="true"><g class="bod">' +
    '<path d="M4 46 Q4 38 16 38 L64 38 Q76 38 76 30 L76 24 Q76 18 70 18 Q66 18 66 24 L66 30 Q60 46 46 46 Z" fill="#d8c9a3"/>' +
    '<g class="head"><path d="M68 19 L64 6 M73 19 L77 6" stroke="#d8c9a3" stroke-width="3" stroke-linecap="round"/>' +
    '<circle cx="64" cy="6" r="3" fill="#1d1d1b"/><circle cx="77" cy="6" r="3" fill="#1d1d1b"/>' +
    '<g class="eye-c"><path d="M61.5 6 q2.5 -3 5 0 M74.5 6 q2.5 -3 5 0" stroke="#fff" stroke-width="1.4" fill="none"/></g>' +
    '<path d="M70 28 q3 3 6 0" stroke="#1d1d1b" stroke-width="1.3" fill="none" stroke-linecap="round"/></g>' +
    '<g class="shell"><circle cx="34" cy="26" r="17" fill="#2e7d4f"/>' +
    '<path d="M34 26 m0 0 a4 4 0 1 1 4 4 a8 8 0 1 1 -8 -8 a12 12 0 1 1 12 12" stroke="#e3b23c" stroke-width="2.5" fill="none" stroke-linecap="round"/></g>' +
    '</g></svg>';

  // Small robot (original): blinking antenna, waves when happy
  var ROBOT =
    '<svg class="face" viewBox="0 0 66 84" aria-hidden="true"><g class="bod">' +
    '<g class="leg a"><rect x="20" y="62" width="9" height="18" rx="3" fill="#5d5d58"/></g>' +
    '<g class="leg b"><rect x="37" y="62" width="9" height="18" rx="3" fill="#5d5d58"/></g>' +
    '<rect x="14" y="36" width="38" height="30" rx="7" fill="#9a9a93"/>' +
    '<rect x="22" y="44" width="22" height="12" rx="3" fill="#2e7d4f"/>' +
    '<path d="M25 50 h4 M33 50 h8" stroke="#e8f5ec" stroke-width="2" stroke-linecap="round"/>' +
    '<g class="arm"><rect x="50" y="38" width="7" height="20" rx="3.5" fill="#7a7a74"/></g>' +
    '<rect x="9" y="38" width="7" height="20" rx="3.5" fill="#7a7a74"/>' +
    '<g class="head"><path d="M33 12 v-7" stroke="#5d5d58" stroke-width="2.5"/><circle class="lamp" cx="33" cy="5" r="4" fill="#e3b23c"/>' +
    '<rect x="16" y="12" width="34" height="24" rx="8" fill="#b4b4ad"/>' +
    '<g class="eye-o"><circle cx="27" cy="23" r="3.5" fill="#1d1d1b"/><circle cx="40" cy="23" r="3.5" fill="#1d1d1b"/>' +
    '<circle cx="28" cy="22" r="1.2" fill="#7fe0a6"/><circle cx="41" cy="22" r="1.2" fill="#7fe0a6"/></g>' +
    '<g class="eye-c" stroke="#1d1d1b" stroke-width="2" fill="none" stroke-linecap="round"><path d="M24 24 q3 -4 6 0 M37 24 q3 -4 6 0"/></g>' +
    '<path d="M28 30 q5 3 10 0" stroke="#1d1d1b" stroke-width="1.6" fill="none" stroke-linecap="round"/></g>' +
    '</g></svg>';

  var CAST = [
    { name: 'cat', svg: CAT, w: 96, speed: 70 },
    { name: 'bird', svg: BIRD, w: 60, speed: 85 },
    { name: 'snail', svg: SNAIL, w: 84, speed: 32 },
    { name: 'robot', svg: ROBOT, w: 66, speed: 55 }
  ];
  var order = [];
  function pick() {
    if (!order.length) {
      order = CAST.slice();
      for (var i = order.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = order[i]; order[i] = order[j]; order[j] = t; }
    }
    return order.pop();
  }

  var box = document.createElement('div');
  box.className = 'stroll';
  box.setAttribute('aria-hidden', 'true');
  var w = document.createElement('div');
  w.className = 'walker';
  box.appendChild(w);

  var busy = false;
  function hearts() {
    for (var i = 0; i < 5; i++) (function (i) {
      setTimeout(function () {
        var h = document.createElement('span');
        h.className = 'heart';
        h.textContent = '♥';
        h.style.left = (w.offsetWidth * (0.4 + Math.random() * 0.5)) + 'px';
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
    var who = pick();
    w.className = 'walker ' + who.name;
    w.innerHTML = who.svg;
    var W = window.innerWidth, cat = who.w;
    var toLeft = Math.random() < 0.5;
    var start = toLeft ? W + 10 : -cat - 10;
    var end = toLeft ? -cat - 10 : W + 10;
    var stop = W * (0.35 + Math.random() * 0.3) - cat / 2;
    var speed = who.speed; // px per second, a calm stroll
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
