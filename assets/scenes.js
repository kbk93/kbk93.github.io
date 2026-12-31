// Home page: the picture under the watch becomes a loop of three scenes, in the same frame
// and at the same ratio:
//   1. the framed print (the image itself), 3 s
//   2. a thick green oil, seen from inside: it fills the frame and drips over itself, 10 s
//   3. trees under the weather of this very moment in Menzel Abderrahmen, in front of the
//      sky of the hour (sun, dusk, moon, stars, clouds, rain, fog, storm), 15 s. No text.
// Everything is drawn by the visitor's browser: no image, no video, nothing stored on GitHub.
// The weather comes from Open-Meteo, or from MET Norway when Open-Meteo refuses (its free limit
// is counted per internet address, often shared on mobile networks). Both are free, no key, and
// asked at most every 15 minutes. If neither answers, scene 3 is skipped rather than showing invented weather. The position of the sun
// and the moon is calculated here. Claude is not involved.
(function () {
  var fig = document.querySelector('.home-side .page-cover');
  var print = fig && fig.querySelector('img');
  if (!print || !window.requestAnimationFrame) return;
  if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  var LAT = 37.23, LON = 9.86, HOLD = { print: 3, oil: 10, sky: 15 }, SLIDE = 1.1;
  var FRESH = 15 * 60e3, OLD = 90 * 60e3, KEY = 'kbk-sky';

  function layer() {
    var c = document.createElement('canvas');
    c.setAttribute('aria-hidden', 'true');
    c.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;visibility:hidden';
    return c;
  }
  function clamp(x, a, b) { return x < a ? a : x > b ? b : x; }
  function size(c, most) {
    var d = Math.min(window.devicePixelRatio || 1, most || 2);
    var w = Math.max(2, Math.round(fig.clientWidth * d)), h = Math.max(2, Math.round(fig.clientHeight * d));
    if (c.width === w && c.height === h) return false;
    c.width = w; c.height = h;
    return true;
  }

  // ==================== Scene 2: the green oil ====================
  function Oil(canvas) {
    var gl = canvas.getContext('webgl', { alpha: false, antialias: false });
    if (!gl) return null;
    var FS = [
      '#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif',
      'uniform vec2 S; uniform float T;',
      'const float EVERY=3.3, CELL=.27;',
      'float hash(vec2 p){p=fract(p*vec2(123.34,345.45));p+=dot(p,p+34.345);return fract(p.x*p.y);}',
      'float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
      ' return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}',
      'float smin(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*k*.25;}',
      'float smax(float a,float b,float k){return -smin(-a,-b,k);}',
      // One coat of oil coming down: x = its thickness, y = distance to its edge
      // (negative inside), z = how much it hides what is under it.
      // A wavy front, and drips running ahead of it: a thread that thins out behind a heavy drop
      'vec3 coat(vec2 p,float id,float t){',
      ' float s=.68-.050*t-.019*t*t;',
      ' float d=(s+.085*sin(p.x*1.9+id*1.9)+.045*sin(p.x*4.3-id*2.7)+.02*sin(p.x*9.7+id*4.)-p.y)*.9;',
      ' float d0=d, k=1.-clamp((-d+.012)/.12,0.,1.), h=.050*(1.-k*k), melt=1.-smoothstep(-.02,.17,-d0), bare=1.-smoothstep(.0,.15,-d0);',
      ' float c=floor(p.x/CELL+id*.37);',
      ' for(int j=-1;j<=1;j++){',
      '  float n=c+float(j),h1=hash(vec2(n,id+3.1)),h2=hash(vec2(n+17.,id+9.7)),h3=hash(vec2(n+5.,id+21.3));',
      '  if(h3<.14)continue;',
      '  float x=(n+.5-id*.37+(h1-.5)*.8)*CELL, w=.022+.042*h2*h2;',
      '  float u=max(0.,t-.3-1.9*h3), run=(.05+.13*h2)*u+(.012+.030*h1)*u*u, tip=s+.03-run;',
      '  x+=.010*sin(p.y*5.+h1*40.)+.004*sin(p.y*13.+t);',
      '  float y=max(p.y-tip,0.), low=min(p.y-tip,0.);',
      '  float ww=w*(.62+.55*exp(-y*y/.016)+.05*sin(p.y*17.+t*2.4+h1*30.)+.75*smoothstep(.10,-.03,d0));',
      '  vec2 q=vec2(p.x-x,low)/ww; float z=1.-dot(q,q);',
      '  vec2 m=vec2(p.x-x,p.y-tip-.006);m.y*=m.y>0.?.45:.95; m/=w*1.5; float b=1.-dot(m,m);',
      '  float hd=smax(ww*.80*max(z,-4.),w*1.25*max(b,-4.),.012);',
      '  h=smax(h,hd*melt-.08*(1.-melt),.026);',
      '  d=smin(d,min((length(q)-1.)*ww,(length(m)-1.)*w*1.5),.07);',
      ' }',
      ' return vec3(max(h,0.),d,1.-bare);}',
      // Slow folds of the oil itself, always going down
      'float folds(vec2 p){',
      ' vec2 q=vec2(p.x*1.7,p.y*.62+T*.15); float a=noise(q*1.3+4.);',
      ' q.x+=1.1*a; float b=noise(vec2(q.x*2.3,q.y*1.4+T*.08)+9.);',
      ' return a*.6+b*.4;}',
      'float height(vec2 p,float k0){',
      ' float h=folds(p)*.19;',
      ' float o=0.;',
      // Each new coat smooths out the relief of the ones it covers
      ' for(int i=0;i<4;i++){float k=k0-3.+float(i);vec3 c=coat(p,k,T-k*EVERY);o=o*(1.-.96*c.z)+c.x;}',
      ' return h+o;}',
      // What the oil reflects: a tall window, a second softer light, a dark room
      'vec3 room(vec3 r){',
      ' float up=smoothstep(-.35,.95,r.y);',
      ' vec3 c=mix(vec3(.0,.035,.025),vec3(.10,.42,.27),up*up);',
      ' float win=smoothstep(.0,.16,r.x+.74)*smoothstep(.16,.0,r.x+.34)*smoothstep(-.05,.35,r.y);',
      ' c+=vec3(.86,1.,.91)*win*1.15;',
      ' float band=smoothstep(.02,.13,r.x)*smoothstep(.30,.15,r.x)*smoothstep(-.55,.25,r.y);',
      ' c+=vec3(.45,.95,.66)*band*.50;',
      ' c+=vec3(.25,.85,.62)*smoothstep(.50,.78,r.x)*smoothstep(-.5,.4,r.y)*.42;',
      ' return c;}',
      'void main(){',
      ' vec2 p=(gl_FragCoord.xy-.5*S)/S.y; float k0=floor(T/EVERY);',
      ' vec2 e=vec2(.0035,0.); float h=height(p,k0);',
      ' vec2 g=vec2(height(p+e.xy,k0)-h,height(p+e.yx,k0)-h)/e.x;',
      ' vec3 n=normalize(vec3(-g*.95,1.));',
      // Shadow of each coat on the oil under it
      ' float sh=0.,cov=0.;',
      ' for(int i=0;i<4;i++){float k=k0-float(i),t=T-k*EVERY;',
      '  float d=coat(p,k,t).y,ds=coat(p+vec2(-.022,.036),k,t).y;',
      '  float out_=smoothstep(-.004,.006,d);',
      '  sh=max(sh,(1.-cov)*out_*smoothstep(.034,-.040,ds)); cov=max(cov,1.-out_);}',
      ' float f=folds(p);',
      ' vec3 deep=vec3(.002,.110,.062),mid=vec3(.008,.42,.21),lit=vec3(.14,.74,.40);',
      ' vec3 c=mix(deep,mid,smoothstep(.18,.72,f+n.y*.35));',
      ' c=mix(c,lit,smoothstep(.05,.75,dot(n.xy,normalize(vec2(-.5,.85))))*.55);',
      ' c*=1.-.62*sh;',
      ' vec3 r=reflect(vec3(p*vec2(.16,.22),-1.),n);',
      ' float fr=.30+.70*pow(1.-clamp(n.z,0.,1.),2.2);',
      ' c+=room(r)*fr*(1.-.55*sh);',
      // The faint colours of petrol, on the slopes only
      ' float film=f*7.+h*30.+T*.12;',
      ' c+=(.5+.5*cos(film+vec3(2.4,.0,1.1)))*vec3(.04,.10,.08)*smoothstep(.04,.5,length(n.xy));',
      ' vec3 l=normalize(vec3(-.42,.62,.66));',
      ' c+=vec3(.85,1.,.92)*pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),70.)*.85*(1.-sh);',
      ' c*=1.-.16*dot(p*vec2(.55,1.),p*vec2(.55,1.))*2.;',
      ' c+=(hash(gl_FragCoord.xy*.37)-.5)*.010;',
      ' gl_FragColor=vec4(pow(clamp(c,0.,1.),vec3(.94)),1.);',
      '}'].join('\n');
    function sh(type, src) {
      var s = gl.createShader(type);
      gl.shaderSource(s, src); gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { if (window.console) console.warn(gl.getShaderInfoLog(s)); return null; }
      return s;
    }
    var vs = sh(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return null;
    var pr = gl.createProgram();
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null;
    gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(pr, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    var U = {};
    ['S', 'T'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });

    var lost = false;
    canvas.addEventListener('webglcontextlost', function () { lost = true; });
    return {
      ok: function () { return !lost; },
      draw: function (t) {
        size(canvas, 1.5);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(U.S, canvas.width, canvas.height);
        gl.uniform1f(U.T, t + 11.6);            // already dripping when it comes in
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      }
    };
  }

  // ==================== Scene 3: the trees and the real sky ====================
  var now = null;                         // the last weather received: { t, code, cloud, rain, wind, gust, dir }
  try { now = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  var asked = 0;
  function askWeather() {
    if (now && Date.now() - now.t < FRESH || Date.now() - asked < 60e3) return;
    asked = Date.now();
    openMeteo().catch(metNorway).then(function (w) {
      w.t = Date.now(); now = w;
      try { localStorage.setItem(KEY, JSON.stringify(w)); } catch (e) {}
    }).catch(function () {});
  }
  function json(u) { return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function openMeteo() {
    return json('https://api.open-meteo.com/v1/forecast?latitude=' + LAT + '&longitude=' + LON +
      '&current=weather_code,cloud_cover,precipitation,wind_speed_10m,wind_gusts_10m,wind_direction_10m').then(function (j) {
      var c = j.current;
      if (!c || typeof c.weather_code !== 'number') throw 0;
      return { code: c.weather_code, cloud: +c.cloud_cover || 0, rain: +c.precipitation || 0,
        wind: +c.wind_speed_10m || 0, gust: +c.wind_gusts_10m || 0, dir: +c.wind_direction_10m || 0 };
    });
  }
  // Second source: the hour we are in, its symbol turned into the same codes
  function metNorway() {
    return json('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=' + LAT + '&lon=' + LON).then(function (j) {
      var e = null, i, l = j.properties.timeseries;
      for (i = 0; i < l.length && (!e || Date.parse(l[i].time) <= Date.now()); i++) e = l[i];
      if (Math.abs(Date.parse(e.time) - Date.now()) > 3 * 36e5) throw 0;
      var d = e.data.instant.details, n = e.data.next_1_hours || e.data.next_6_hours || {}, y = (n.summary || {}).symbol_code || '';
      var level = /^light/.test(y) ? 0 : /^heavy/.test(y) ? 2 : 1, code = 0;
      if (/thunder/.test(y)) code = 95;
      else if (/snow|sleet/.test(y)) code = [71, 73, 75][level];
      else if (/rain/.test(y)) code = [61, 63, 65][level];
      else if (/fog/.test(y)) code = 45;
      return { code: code, cloud: +d.cloud_area_fraction || 0, rain: 0, wind: (+d.wind_speed || 0) * 3.6,
        gust: (+d.wind_speed || 0) * 3.6 * 1.5, dir: +d.wind_from_direction || 0 };
    });
  }
  function haveWeather() { return !!now && Date.now() - now.t < OLD; }

  // Height and direction of the sun and the moon, in radians (azimuth from the south, west positive)
  function astro(ms) {
    var r = Math.PI / 180, d = ms / 864e5 - 10957.5, e = r * 23.4397;
    function place(l, b) {
      var ra = Math.atan2(Math.sin(l) * Math.cos(e) - Math.tan(b) * Math.sin(e), Math.cos(l));
      var de = Math.asin(Math.sin(b) * Math.cos(e) + Math.cos(b) * Math.sin(e) * Math.sin(l));
      var h = r * (280.16 + 360.9856235 * d) + r * LON - ra, f = r * LAT;
      return { alt: Math.asin(Math.sin(f) * Math.sin(de) + Math.cos(f) * Math.cos(de) * Math.cos(h)),
        az: Math.atan2(Math.sin(h), Math.cos(h) * Math.sin(f) - Math.tan(de) * Math.cos(f)) };
    }
    var M = r * (357.5291 + .98560028 * d);
    var ls = M + r * (1.9148 * Math.sin(M) + .02 * Math.sin(2 * M)) + r * 102.9372 + Math.PI;
    var mm = r * (134.963 + 13.064993 * d);
    var lm = r * (218.316 + 13.176396 * d) + r * 6.289 * Math.sin(mm), bm = r * 5.128 * Math.sin(r * (93.272 + 13.22935 * d));
    var phase = ((lm - ls) / (2 * Math.PI) % 1 + 1) % 1;       // 0 new, .5 full
    return { sun: place(ls, 0), moon: place(lm, bm), phase: phase };
  }

  function rgb(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function mix(a, b, k) { return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k]; }
  function css(c, a) { return 'rgba(' + (c[0] | 0) + ',' + (c[1] | 0) + ',' + (c[2] | 0) + ',' + (a === undefined ? 1 : a) + ')'; }
  // Sky by height of the sun (degrees): top, middle, horizon, light received by the trees
  var SKY = [
    [-18, '#060c1f', '#0d1a38', '#1a2b4f', '#3a4c6e'], [-10, '#0f1d42', '#2b3a66', '#5d5878', '#435070'],
    [-4, '#24407a', '#7d7397', '#e39a72', '#5b586c'], [0, '#3f70ab', '#c3a79d', '#f8b46c', '#a08070'],
    [6, '#4688c6', '#a3c6dc', '#f8dcae', '#dfc099'], [18, '#3c86cc', '#83b9e2', '#d8eaf0', '#f8efdc'],
    [60, '#2b7ac8', '#6fb0e4', '#cbe5f3', '#ffffff']
  ].map(function (r) { return [r[0]].concat(r.slice(1).map(rgb)); });
  function skyAt(alt) {
    for (var i = 1; i < SKY.length - 1 && alt > SKY[i][0]; i++);
    var a = SKY[i - 1], b = SKY[i], k = clamp((alt - a[0]) / (b[0] - a[0]), 0, 1);
    return [1, 2, 3, 4].map(function (j) { return mix(a[j], b[j], k); });
  }

  function Sky(canvas) {
    var g = canvas.getContext('2d');
    if (!g) return null;
    var seed, trees, W, H, sc, bg, clouds, drops, stars, flash;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function off(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; }

    // ---------- The trees, in units of the height of the frame ----------
    function olive(x, y, s) {
      function twig(len, ang, d) {
        var b = { l: len, a: ang, d: d, p: rnd() * 6.3, k: [], f: [] }, i;
        if (d < 6) {
          var n = d === 0 ? 3 : rnd() < .25 ? 3 : 2;
          for (i = 0; i < n; i++) b.k.push(twig(len * (.66 + rnd() * .24), (i - (n - 1) / 2) * (d < 2 ? .86 : .80) + (rnd() - .5) * .62, d + 1));
        }
        if (d > 1) for (i = 0; i < (d === 6 ? 16 : d === 2 ? 5 : 8); i++) b.f.push([rnd(), (rnd() - .5) * 4.4, .018 + rnd() * .019, rnd(), rnd() * 6.3]);
        return b;
      }
      return { kind: 'olive', x: x, y: y, s: s, root: twig(.17, .05, 0) };
    }
    function cypress(x, y, h, w) {
      var f = [], i;
      for (i = 0; i < 1300; i++) {
        var v = Math.pow(rnd(), .85), r = w * 1.35 * Math.pow(1 - v, .72) * Math.min(1, .45 + v * 3.2), u = (rnd() * 2 - 1);
        f.push([u * r, v, .016 + rnd() * .024, u * .30 + (rnd() - .5) * .5, rnd(), rnd() * 6.3]);
      }
      return { kind: 'cypress', x: x, y: y, h: h, w: w, f: f };
    }
    function palm(x, y, h) {
      var f = [], i;
      for (i = 0; i < 27; i++) f.push([-Math.PI * .5 + (i / 26 - .5) * 4.2 + (rnd() - .5) * .16, .25 + rnd() * .07, rnd() * 6.3, rnd()]);
      f.sort(function (a, b) { return a[3] - b[3]; });
      return { kind: 'palm', x: x, y: y, h: h, f: f };
    }

    // ---------- What does not change during one passage ----------
    function prepare() {
      size(canvas);
      W = canvas.width; H = canvas.height;
      var A = W / H, a = astro(Date.now()), alt = a.sun.alt * 180 / Math.PI, i, c;
      seed = 4217;
      trees = [cypress(A * .47, .985, .52, .050), cypress(A * .535, .99, .40, .042), olive(A * .225, .985, A > 1.7 ? .90 : .70), palm(A * .79, 1.0, .60)];
      var code = now.code, wet = 0, snow = 0;
      if (code >= 51 && code <= 57) wet = .12 + .1 * (code - 51) / 4;
      if (code >= 61 && code <= 67) wet = code >= 65 && code !== 66 ? 1 : code >= 63 && code !== 66 ? .65 : .35;
      if (code >= 80 && code <= 82) wet = [.4, .7, 1][code - 80];
      if (code >= 95) wet = .9;
      if (code >= 71 && code <= 77 || code === 85 || code === 86) snow = code === 75 || code === 86 ? 1 : .55;
      if (!snow && now.rain > .1) wet = Math.max(wet, clamp(.25 + now.rain / 5, 0, 1));
      var cover = clamp(now.cloud / 100, 0, 1);
      if (wet || snow) cover = Math.max(cover, .8);
      var fog = code === 45 || code === 48 ? 1 : 0, grey = clamp((cover - .55) / .45, 0, 1) * (wet > .5 ? 1 : .82);
      if (fog) grey = Math.max(grey, .8);
      // Seen facing south: the east is on the left. A wind from the west pushes to the left.
      var push = Math.sin(now.dir * Math.PI / 180);
      push = (push < 0 ? -1 : 1) * Math.max(.45, Math.abs(push));
      // Shown with a square root: a light breeze must be visible, a storm must not break the trees
      sc = { alt: alt, wet: wet, snow: snow, cover: cover, fog: fog, grey: grey, storm: code >= 95, side: push,
        wind: Math.sqrt(clamp(now.wind / 75, 0, 1)), gust: Math.sqrt(clamp(Math.max(now.gust, now.wind) / 95, 0, 1)) };
      var s = skyAt(alt), day = clamp((alt + 8) / 16, 0, 1);
      var dull = mix([36, 45, 62], wet > .5 ? [128, 140, 150] : [176, 186, 194], day);
      s = s.map(function (x, j) { return mix(x, mix(dull, [255, 255, 255], (j === 2 ? .20 : j === 1 ? .08 : 0) * day), grey * (j === 3 ? .55 : .88)); });
      sc.sky = s; sc.day = day; sc.light = s[3];

      // Sky, stars, sun or moon: painted once
      bg = off(W, H); c = bg.getContext('2d');
      var gr = c.createLinearGradient(0, 0, 0, H);
      gr.addColorStop(0, css(s[0])); gr.addColorStop(.55, css(s[1])); gr.addColorStop(1, css(s[2]));
      c.fillStyle = gr; c.fillRect(0, 0, W, H);
      function spot(o) {
        // Azimuth on the width; what is behind us (north) is brought to the nearest edge
        return [clamp(.5 + o.az / 3.6, .06, .94) * W, (.86 - clamp(o.alt / 1.25, -.1, 1) * .74) * H];
      }
      function glow(p, r, col, al) {
        var q = c.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
        q.addColorStop(0, css(col, al)); q.addColorStop(.35, css(col, al * .35)); q.addColorStop(1, css(col, 0));
        c.fillStyle = q; c.fillRect(0, 0, W, H);
      }
      var clear = 1 - clamp(grey * 1.05, 0, 1), p;
      if (alt > -7) {
        p = spot(a.sun); sc.sunX = p[0] / W;
        var warm = mix([255, 176, 96], [255, 248, 224], clamp(alt / 16, 0, 1));
        glow(p, H * 1.25, warm, .55 * (.22 + .78 * clear) * clamp((alt + 7) / 7, 0, 1));
        if (alt > -1 && clear > .05) {
          glow(p, H * .26, [255, 250, 232], .9 * clear);
          c.fillStyle = css([255, 253, 244], clear); c.beginPath(); c.arc(p[0], p[1], H * .042, 0, 7); c.fill();
        }
      } else sc.sunX = .5;
      stars = [];
      if (alt < -5) for (i = 0; i < 130; i++) stars.push([rnd() * W, Math.pow(rnd(), 1.3) * H * .8, (.4 + rnd() * rnd() * 1.3) * H / 420, rnd() * 6.3, clamp((-alt - 5) / 9, 0, 1) * (1 - cover * .92)]);
      if (alt < 2 && a.moon.alt > .03 && a.phase > .03 && a.phase < .97) {
        p = spot(a.moon); sc.sunX = alt < -7 ? p[0] / W : sc.sunX;
        var lit = (1 - Math.cos(a.phase * 2 * Math.PI)) / 2, R = H * .05, k = clear * .85 + .15 * (1 - fog);
        glow(p, H * (.35 + .35 * lit), [200, 215, 245], (.12 + .33 * lit) * k);
        c.save(); c.translate(p[0], p[1]); c.rotate(a.phase < .5 ? .5 : -.5);
        if (a.phase > .5) c.scale(-1, 1);
        c.fillStyle = css([246, 243, 228], k); c.beginPath(); c.arc(0, 0, R, -Math.PI / 2, Math.PI / 2);
        c.ellipse(0, 0, R * Math.abs(1 - 2 * lit), R, 0, Math.PI / 2, -Math.PI / 2, lit < .5); c.fill(); c.restore();
        sc.light = mix(sc.light, [120, 138, 175], .35 * lit * clear);
      }

      // Clouds: soft puffs, lit from above, drifting with the wind
      clouds = [];
      var n = cover < .06 ? 0 : Math.round(2 + cover * 11);
      for (i = 0; i < n; i++) {
        var cw = H * (.5 + rnd() * .55) * (.8 + cover * .5), ch = cw * .42, k2 = off(cw, ch), cc = k2.getContext('2d'), j;
        var hi = mix(mix(s[1], [255, 255, 255], .82 * day + .05), sc.light, alt < 8 && alt > -6 ? .45 : .1), lo = mix(s[1], [90, 100, 116], .30 + .25 * grey);
        if (day < .3) { hi = mix(s[1], [120, 134, 165], .35); lo = mix(s[0], s[1], .6); }
        for (j = 0; j < 46; j++) {
          var u = rnd() * 2 - 1, r2 = ch * (.13 + .22 * rnd()) * (1 - .45 * Math.abs(u)), cx = cw * (.5 + u * .36);
          var cy = ch * (.68 - rnd() * .40 * (1 - u * u)), t = clamp(1 - cy / ch * 1.05, 0, 1), col = mix(lo, hi, clamp(t * 1.7, 0, 1));
          var q = cc.createRadialGradient(cx, cy, 0, cx, cy, r2);
          q.addColorStop(0, css(col, .55)); q.addColorStop(.6, css(col, .28)); q.addColorStop(1, css(col, 0));
          cc.fillStyle = q; cc.fillRect(cx - r2, cy - r2, r2 * 2, r2 * 2);
        }
        clouds.push([k2, rnd() * (W + cw * 2) - cw, H * (-.10 + rnd() * (.34 + .16 * cover)), .5 + rnd() * .7, cw]);
      }
      drops = [];
      n = wet ? 60 + wet * 260 : snow ? 90 + snow * 130 : 0;
      for (i = 0; i < n; i++) drops.push([rnd(), rnd(), .45 + rnd() * .55, rnd() * 6.3]);
      flash = sc.storm ? [1.9 + rnd(), 5.6 + rnd()] : [];
    }

    // The colours of a foliage, from shade to light, under the light of the moment
    function shades(dark, bright, far) {
      var out = [], i, l = sc.light;
      for (i = 0; i < 5; i++) {
        var c = mix(rgb(dark), rgb(bright), i / 4);
        c = [c[0] * l[0] / 255, c[1] * l[1] / 255, c[2] * l[2] / 255];
        c = mix(c, sc.sky[2], (far || 0) + sc.fog * .45 + sc.wet * .08);
        out.push(css(c));
      }
      return out;
    }

    function draw(t) {
      var T = t + 20, i, j, b;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.drawImage(bg, 0, 0);
      stars.forEach(function (s) {
        g.globalAlpha = s[4] * (.55 + .45 * Math.sin(T * 1.6 + s[3]));
        g.fillStyle = '#f3f5ff'; g.beginPath(); g.arc(s[0], s[1], s[2], 0, 7); g.fill();
      });
      g.globalAlpha = 1;
      clouds.forEach(function (c) {
        var span = W + c[4] * 2, x = c[1] + sc.side * T * H * (.006 + .055 * sc.wind) * c[3];
        g.drawImage(c[0], ((x + c[4]) % span + span) % span - c[4], c[2]);
      });

      // Wind: a constant lean, plus gusts that cross the picture
      function wind(x, p) {
        var q = T * (1.1 + 1.5 * sc.wind) - x * 1.4 * sc.side;
        var gust = .5 + .5 * Math.sin(q) * Math.sin(q * .43 + 1.7);
        // Even in still air the trees breathe; the real wind adds to it
        return sc.side * (.03 + .08 * sc.wind + (.10 + .48 * sc.gust) * gust * gust + .15 * sc.wind * sc.wind) +
          (.045 + .075 * sc.gust) * Math.sin(T * (1.7 + 2.6 * sc.gust) + p) + .03 * Math.sin(T * 1.1 + x * 5);
      }

      // Far line of trees, then the ground
      function ridge(base, amp, col, k) {
        g.fillStyle = col; g.beginPath(); g.moveTo(0, H);
        for (var x = 0; x <= W + 6; x += Math.max(3, W / 160)) {
          var v = x / H;
          g.lineTo(x, H * (base - amp * (.5 + .28 * Math.sin(v * 3.1 * k + k) + .16 * Math.sin(v * 11 * k) + .09 * Math.sin(v * 29 * k + 2) + .05 * Math.sin(v * 61 * k))));
        }
        g.lineTo(W, H); g.fill();
      }
      ridge(.93, .10, shades('#4c6a57', '#5c7a63', .55)[2], 1);
      ridge(.965, .07, shades('#35563f', '#48694c', .30)[2], 1.7);

      g.save(); g.scale(H, H); g.lineCap = 'round'; g.lineJoin = 'round';
      trees.forEach(function (tr) {
        if (tr.kind === 'cypress') {
          var sh = shades('#12301f', '#4f7d4c', .10); b = [[], [], [], [], []];
          tr.f.forEach(function (f) {
            var h = f[1] * tr.h, w = wind(tr.x, f[5] * .3 + f[1] * 2), bend = w * tr.h * .60 * f[1] * f[1];
            var x = tr.x + f[0] + bend, y = tr.y - h, an = f[3] + w * 1.1 * f[1];
            var side = f[0] / tr.w * (sc.sunX * 2 - 1 > 0 ? 1 : -1);
            b[clamp(Math.floor(1.6 + side * 1.6 + f[4] * 1.8), 0, 4)].push(x, y, x + Math.sin(an) * f[2], y - Math.cos(an) * f[2]);
          });
          g.lineWidth = .0052;
          b.forEach(function (l, n) {
            g.strokeStyle = sh[n]; g.beginPath();
            for (i = 0; i < l.length; i += 4) { g.moveTo(l[i], l[i + 1]); g.lineTo(l[i + 2], l[i + 3]); }
            g.stroke();
          });
        } else if (tr.kind === 'olive') {
          var leaf = shades('#1f3a26', '#a3b98a', 0), bark = shades('#30281f', '#8b7a64', 0); b = [[], [], [], [], []];
          var wood = [[], [], [], [], [], [], []];
          (function walk(q, x, y, ang) {
            var w = wind(x, q.p), an = ang + q.a + w * (.10 + .15 * q.d);
            var nx = x + Math.sin(an) * q.l * tr.s, ny = y - Math.cos(an) * q.l * tr.s * (q.d ? .92 : .9);
            wood[q.d].push(x, y, nx, ny);
            q.f.forEach(function (f) {
              var fx = x + (nx - x) * f[0], fy = y + (ny - y) * f[0], fa = an + f[1] + w * 1.3 + .13 * Math.sin(T * (3 + 5 * sc.gust) + f[4]) * (.9 + sc.gust * 2);
              var lit = (tr.y - .30 - fy) * 3.2 + (fx - tr.x) * (sc.sunX * 2 - 1) * .9 + f[3] * 2.0;
              b[clamp(Math.floor(1.0 + lit * 1.15), 0, 4)].push(fx, fy, fx + Math.sin(fa) * f[2], fy - Math.cos(fa) * f[2]);
            });
            q.k.forEach(function (k) { walk(k, nx, ny, an * .94); });
          })(tr.root, tr.x, tr.y, 0);
          g.fillStyle = bark[2]; i = wood[0];                 // trunk, wider at the foot
          g.beginPath(); g.moveTo(i[0] - .055 * tr.s, i[1] + .02); g.quadraticCurveTo(i[0] - .018 * tr.s, i[1] - .04, i[2] - .021 * tr.s, i[3]);
          g.lineTo(i[2] + .021 * tr.s, i[3]); g.quadraticCurveTo(i[0] + .030 * tr.s, i[1] - .05, i[0] + .060 * tr.s, i[1] + .02); g.fill();
          wood.forEach(function (l, d) {
            if (!d) return;
            g.strokeStyle = bark[d < 3 ? 2 : 1]; g.lineWidth = [.050, .031, .019, .011, .006, .0036, .0022][d] * tr.s; g.beginPath();
            for (i = 0; i < l.length; i += 4) { g.moveTo(l[i], l[i + 1]); g.lineTo(l[i + 2], l[i + 3]); }
            g.stroke();
          });
          b.forEach(function (l, n) {
            g.fillStyle = leaf[n]; g.beginPath();
            for (i = 0; i < l.length; i += 4) {
              var dx = (l[i + 2] - l[i]) * .19, dy = (l[i + 3] - l[i + 1]) * .19, mx = (l[i] + l[i + 2]) / 2, my = (l[i + 1] + l[i + 3]) / 2;
              g.moveTo(l[i], l[i + 1]); g.quadraticCurveTo(mx - dy, my + dx, l[i + 2], l[i + 3]); g.quadraticCurveTo(mx + dy, my - dx, l[i], l[i + 1]);
            }
            g.fill();
          });
        } else {
          var fr = shades('#17351f', '#7fa65a', 0), tk = shades('#33281d', '#8d745a', 0), w0 = wind(tr.x, 1), px = tr.x, py = tr.y, N = 26;
          for (i = 1; i <= N; i++) {                              // trunk, ring by ring
            var v = i / N, x2 = tr.x - .05 * Math.sin(v * 2.2) + w0 * .34 * v * v, y2 = tr.y - tr.h * v;
            g.strokeStyle = tk[i % 2 ? 1 : 2]; g.lineWidth = .034 - .012 * v; g.lineCap = 'butt';
            g.beginPath(); g.moveTo(px, py + .002); g.lineTo(x2, y2); g.stroke();
            px = x2; py = y2;
          }
          g.lineCap = 'round';
          tr.f.forEach(function (f) {
            var w = wind(tr.x, f[2]), len = f[1], a0 = f[0], x = px, y = py, S = 15, an = a0, pts = [];
            var up = Math.abs(Math.cos(a0)), dir = up < .3 ? (f[3] > .5 ? 1 : -1) : Math.cos(a0) >= 0 ? 1 : -1, blow = sc.side * dir;      // fronds facing the wind fold back
            for (j = 1; j <= S; j++) {
              an += dir * (.035 + .065 * up + .035 * j / S);
              var pull = clamp(Math.abs(w) * 1.5, 0, .85) * j / S;
              var ux = Math.cos(an) * (1 - pull) + sc.side * pull, uy = Math.sin(an) * (1 - pull) + (blow > 0 ? -.05 : .1) * pull + .05 * Math.sin(T * 3.4 + f[2] + j * .45) * (.8 + sc.gust * 1.8);
              var m = Math.sqrt(ux * ux + uy * uy) || 1;
              x += ux / m * len / S; y += uy / m * len / S;
              pts.push([x, y, ux / m, uy / m]);
            }
            g.strokeStyle = fr[clamp(Math.floor(f[3] * 3.2 + (Math.sin(a0) < -.4 ? 1.2 : 0)), 0, 4)];
            g.lineWidth = .0052; g.beginPath(); g.moveTo(px, py); pts.forEach(function (q) { g.lineTo(q[0], q[1]); }); g.stroke();
            g.lineWidth = .0036; g.beginPath();
            pts.forEach(function (q, n) {
              var o = pts[n - 1] || [px, py];
              for (var h = 0; h < 2; h++) {
                var bx = o[0] + (q[0] - o[0]) * h / 2, by = o[1] + (q[1] - o[1]) * h / 2, l = .068 * Math.sin(Math.PI * clamp((n + h / 2 + 1.6) / (S + 1.5), 0, 1));
                for (var e = -1; e <= 1; e += 2) {
                  g.moveTo(bx, by);
                  g.lineTo(bx + (q[2] * .72 - q[3] * e * .62) * l + w * .03, by + (q[3] * .72 + q[2] * e * .62) * l + .012);
                }
              }
            });
            g.stroke();
          });
        }
      });
      g.restore();
      ridge(1.005, .045, shades('#1d3a26', '#345a38', 0)[2], .8);

      // Fog, rain, snow, lightning
      if (sc.fog || sc.wet > .5) {
        var fgc = mix(sc.sky[2], [255, 255, 255], .25 * sc.day), al = sc.fog ? .72 : .22, q = g.createLinearGradient(0, H * .1, 0, H);
        q.addColorStop(0, css(fgc, al * .25)); q.addColorStop(.7, css(fgc, al)); q.addColorStop(1, css(fgc, al * .8));
        g.fillStyle = q; g.fillRect(0, 0, W, H);
      }
      if (drops.length) {
        var lean = sc.side * (.05 + .75 * sc.wind * sc.wind + .12 * sc.wind);
        if (sc.wet) {
          g.strokeStyle = css(mix([170, 185, 205], [240, 246, 250], sc.day), .28 + .22 * sc.wet); g.lineWidth = Math.max(1, H / 380); g.beginPath();
          drops.forEach(function (d) {
            var y = (d[1] + T * (1.5 + d[2]) ) % 1.15 - .1, x = (((d[0] * 1.3 + lean * y * H / W + 5) % 1.3) - .15) * W, l = H * (.035 + .045 * sc.wet) * d[2];
            g.moveTo(x, y * H); g.lineTo(x + lean * l, y * H + l);
          });
          g.stroke();
        } else {
          g.fillStyle = css(mix([190, 200, 220], [255, 255, 255], sc.day), .9); g.beginPath();
          drops.forEach(function (d) {
            var y = (d[1] + T * .13 * (.6 + d[2])) % 1.1 - .05, x = ((d[0] + lean * y + .02 * Math.sin(T * 1.3 + d[3]) + 5) % 1) * W, r = H * .0075 * d[2];
            g.moveTo(x + r, y * H); g.arc(x, y * H, r, 0, 7);
          });
          g.fill();
        }
      }
      flash.forEach(function (f) {
        var d = t - f, a = d < 0 || d > .5 ? 0 : (d < .08 ? 1 : d < .14 ? .2 : d < .2 ? .7 : (.5 - d) / .3 * .5);
        if (a) { g.fillStyle = css([232, 236, 255], a * .38); g.fillRect(0, 0, W, H); }
      });
    }
    return { prepare: prepare, draw: function (t) { if (size(canvas)) prepare(); draw(t); } };
  }

  // ==================== The loop ====================
  var cOil = layer(), cSky = layer(), oil = null, sky = null;
  fig.style.position = 'relative';
  fig.appendChild(cOil); fig.appendChild(cSky);
  try { oil = Oil(cOil); } catch (e) { oil = null; }
  try { sky = Sky(cSky); } catch (e) { sky = null; }
  var EL = { print: print, oil: cOil, sky: cSky };
  var ORDER = ['print', 'oil', 'sky'];
  var cur = 'print', nxt = null, tCur = 0, tNxt = 0, last = 0, raf = 0, seen = true;

  function ready(k) { return k === 'print' || (k === 'oil' ? !!oil && oil.ok() : !!sky && haveWeather()); }
  function after(k) {
    for (var i = 1; i < 3; i++) { var n = ORDER[(ORDER.indexOf(k) + i) % 3]; if (ready(n)) return n; }
    return null;
  }
  function place(k, y) { EL[k].style.transform = y ? 'translate3d(0,' + (y * 100).toFixed(3) + '%,0)' : ''; EL[k].style.visibility = 'visible'; }
  function paint(k, t) { if (k === 'oil') oil.draw(t); else if (k === 'sky') sky.draw(t); }

  function frame(ms) {
    raf = requestAnimationFrame(frame);
    var dt = last ? Math.min((ms - last) / 1000, .1) : 0;
    last = ms; tCur += dt;
    if (!nxt && tCur >= HOLD[cur] + (cur === 'print' ? 0 : SLIDE)) {
      nxt = after(cur);
      if (!nxt) { tCur = 0; return; }
      tNxt = 0;
      if (nxt === 'sky') sky.prepare();
    } else if (nxt) tNxt += dt;
    if (nxt) {
      var k = clamp(tNxt / SLIDE, 0, 1), e = k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      place(cur, -e); place(nxt, 1 - e); paint(nxt, tNxt);
      if (k >= 1) {
        EL[cur].style.visibility = 'hidden'; EL[cur].style.transform = '';
        cur = nxt; nxt = null; tCur = cur === 'print' ? 0 : tNxt;
        if (cur === 'print') askWeather();
        return;
      }
    }
    paint(cur, tCur);
  }
  function wake() {
    var go = seen && !document.hidden;
    if (go && !raf) { last = 0; askWeather(); raf = requestAnimationFrame(frame); }
    if (!go && raf) { cancelAnimationFrame(raf); raf = 0; }
  }
  // Nothing runs while the frame is off the screen
  if (window.IntersectionObserver) {
    seen = false;
    new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; wake(); }).observe(fig);
  }
  document.addEventListener('visibilitychange', wake);
  wake();
})();
