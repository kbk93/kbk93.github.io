// Text written inside the images (caricatures, article pictures), translated in
// the visitor's browser into the language picked with EN / FR / عربي.
//
// How it works, with nothing stored on GitHub and nothing to do by hand:
// 1. Tesseract.js (free, loaded from the jsDelivr CDN) reads the text of the image
//    and where each line sits;
// 2. each speech bubble / caption is translated by Google Translate's free endpoint;
// 3. the original words are covered with the bubble's own colour and the translation
//    is written in their place, on a copy of the image drawn in the browser.
// Results are kept in this browser only (localStorage), so an image already seen is
// shown translated at once next time. "Original" in the viewer shows the real image.
(function () {
  if (!window.fetch || !window.Promise || !document.createElement('canvas').getContext) return;

  var LANGS = ['en', 'fr', 'ar'];
  var path = location.pathname;
  if (/^\/(admin|manage|compteur)\//.test(path)) return;

  // The page's own language (set by site.js before the translator runs: the
  // translator changes <html lang> to the language picked, which must not count)
  var pageLang = document.documentElement.getAttribute('data-page-lang') ||
    (document.documentElement.lang === 'ar' && !/(^|;\s*)googtrans=\/[a-z]+\/ar/.test(document.cookie) ? 'ar' : 'en');
  var OCR_LANGS = pageLang === 'ar' ? 'ara' : 'eng+fra';
  var VERSION = 'v2'; // v2: results read with the wrong language before are dropped

  var TXT = {
    en: { busy: 'Translating the image…', orig: 'Original', tr: 'Translated', fail: 'Translation failed', retry: 'Try again', none: 'No text to translate' },
    fr: { busy: 'Traduction de l’image…', orig: 'Original', tr: 'Traduite', fail: 'La traduction a échoué', retry: 'Réessayer', none: 'Pas de texte à traduire' },
    ar: { busy: 'جارٍ ترجمة الصورة…', orig: 'الأصل', tr: 'مترجمة', fail: 'تعذّرت الترجمة', retry: 'إعادة المحاولة', none: 'لا نصّ للترجمة' }
  };

  function target() {
    try { var v = localStorage.getItem('kbk-lang'); if (LANGS.indexOf(v) > -1) return v; } catch (e) {}
    return null;
  }
  function wanted() {
    var t = target();
    return t && t !== pageLang ? t : null;
  }
  function pathOf(src) {
    try { var u = new URL(src, location.href); return u.origin === location.origin ? u.pathname : null; } catch (e) { return null; }
  }
  function fullPath(p) { return p.replace(/-thumb(\.[a-z]+)$/i, '$1'); }

  // ---------- cache in this browser ----------
  function lsGet(k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } }
  function lsSet(k, v) {
    var s = JSON.stringify(v);
    try { localStorage.setItem(k, s); } catch (e) {
      try {
        Object.keys(localStorage).forEach(function (x) { if (x.indexOf('kbk-img-') === 0) localStorage.removeItem(x); });
        localStorage.setItem(k, s);
      } catch (e2) {}
    }
  }

  // Old results (v1) are dropped once, to free the space
  try { Object.keys(localStorage).forEach(function (x) { if (/^kbk-img-(ocr|tr)-v1:/.test(x)) localStorage.removeItem(x); }); } catch (e) {}

  // ---------- loading ----------
  function loadScript(src) {
    return new Promise(function (ok, ko) {
      var s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = ok; s.onerror = ko;
      document.head.appendChild(s);
    });
  }
  function loadImg(src) {
    return new Promise(function (ok, ko) {
      var im = new Image();
      im.onload = function () { ok(im); };
      im.onerror = ko;
      im.src = src;
    });
  }
  var fontsP = null;
  function fonts() {
    if (fontsP) return fontsP;
    var l = document.createElement('link');
    l.rel = 'stylesheet';
    l.href = 'https://fonts.googleapis.com/css2?family=Comic+Neue:wght@700&family=Cairo:wght@700&display=swap';
    document.head.appendChild(l);
    var wait = new Promise(function (ok) { setTimeout(ok, 2500); });
    fontsP = Promise.race([
      wait,
      new Promise(function (ok) { l.onload = ok; l.onerror = ok; }).then(function () {
        if (!document.fonts || !document.fonts.load) return;
        return Promise.all([
          document.fonts.load('700 20px "Comic Neue"'),
          document.fonts.load('700 20px "Cairo"', 'عربي')
        ]);
      })
    ]).catch(function () {});
    return fontsP;
  }

  // Two free CDNs: if one is blocked (some browsers' shields), the other is used
  var CDNS = [
    // jsDelivr: language data from its default place (one folder per language)
    { js: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/', core: 'https://cdn.jsdelivr.net/npm/tesseract.js-core@5.1.1/', lang: null },
    // unpkg + the project's own language server (all languages in one folder)
    { js: 'https://unpkg.com/tesseract.js@5.1.1/dist/', core: 'https://unpkg.com/tesseract.js-core@5.1.1/', lang: 'https://tessdata.projectnaptha.com/4.0.0_best' }
  ];
  function makeWorker(c) {
    var langs = OCR_LANGS.split('+');
    var lib = window.Tesseract ? Promise.resolve() : loadScript(c.js + 'tesseract.min.js');
    return withTimeout(lib.then(function () {
      // one worker per language set; each language's data comes from its own folder
      var o = { workerPath: c.js + 'worker.min.js', corePath: c.core, workerBlobURL: true };
      if (c.lang) o.langPath = c.lang;
      return Tesseract.createWorker(langs, 1, o);
    }), 90000);
  }
  var workerP = null;
  function worker() {
    if (workerP) return workerP;
    workerP = makeWorker(CDNS[0]).catch(function () { return makeWorker(CDNS[1]); }).then(function (w) {
      // 11 = sparse text: words scattered over a drawing, as in speech bubbles
      return w.setParameters({ tessedit_pageseg_mode: '11' }).then(function () { return w; });
    });
    workerP.catch(function () { workerP = null; });
    return workerP;
  }
  function withTimeout(p, ms) {
    return new Promise(function (ok, ko) {
      var t = setTimeout(function () { ko(new Error('timeout')); }, ms);
      p.then(function (v) { clearTimeout(t); ok(v); }, function (e) { clearTimeout(t); ko(e); });
    });
  }

  // One image read at a time (phones)
  var queue = Promise.resolve();
  function serial(fn) {
    var p = queue.then(fn, fn);
    queue = p.catch(function () {});
    return p;
  }

  // ---------- 1. reading the text ----------
  var LETTER = /[A-Za-zÀ-ɏ؀-ۿ]/g;
  function letters(t) { return (t.match(LETTER) || []).length; }

  function wordsOf(data, scale) {
    var out = [];
    (data.blocks || []).forEach(function (b) {
      b.paragraphs.forEach(function (p) {
        p.lines.forEach(function (l) {
          l.words.forEach(function (w) {
            var t = (w.text || '').trim();
            var n = letters(t);
            var c = w.confidence;
            var num = /^[($€]?\d[\d.,:/%'’]*(st|nd|rd|th|e|er|ème|™)?[)!?.,%]*$/i.test(t);
            var ok = (c >= 80 && (n >= 2 || /^[AIaYyÀà]$/.test(t))) ||
                     (c >= 85 && num) ||
                     (c >= 55 && n >= 4 && n / t.length >= 0.7);
            if (!ok) return;
            out.push({
              t: t, c: c,
              x0: w.bbox.x0 / scale, y0: w.bbox.y0 / scale,
              x1: w.bbox.x1 / scale, y1: w.bbox.y1 / scale
            });
          });
        });
      });
    });
    return out;
  }

  function iou(a, b) {
    var x = Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0));
    var y = Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
    var i = x * y;
    var u = (a.x1 - a.x0) * (a.y1 - a.y0) + (b.x1 - b.x0) * (b.y1 - b.y0) - i;
    return u > 0 ? i / u : 0;
  }
  function merge(lists) {
    var all = [].concat.apply([], lists).sort(function (a, b) { return b.c - a.c; });
    var kept = [];
    function centreIn(a, b) {
      var x = (a.x0 + a.x1) / 2, y = (a.y0 + a.y1) / 2;
      return x > b.x0 && x < b.x1 && y > b.y0 && y < b.y1;
    }
    all.forEach(function (w) {
      var k = kept.filter(function (k) { return iou(k, w) > 0.25 || centreIn(k, w) || centreIn(w, k); })[0];
      if (!k) { kept.push(w); return; }
      // same word read twice: keep the best reading, in the tighter box
      if ((w.y1 - w.y0) < (k.y1 - k.y0) * 0.85) { k.x0 = w.x0; k.y0 = w.y0; k.x1 = w.x1; k.y1 = w.y1; }
    });
    return kept;
  }

  function box(items) {
    return {
      x0: Math.min.apply(null, items.map(function (i) { return i.x0; })),
      y0: Math.min.apply(null, items.map(function (i) { return i.y0; })),
      x1: Math.max.apply(null, items.map(function (i) { return i.x1; })),
      y1: Math.max.apply(null, items.map(function (i) { return i.y1; }))
    };
  }

  function group(words, rtl, minH) {
    // words -> lines
    var lines = [];
    words.slice().sort(function (a, b) { return (a.y0 + a.y1) - (b.y0 + b.y1); }).forEach(function (w) {
      var h = w.y1 - w.y0, best = null;
      lines.forEach(function (l) {
        var lh = l.y1 - l.y0;
        var ov = Math.min(l.y1, w.y1) - Math.max(l.y0, w.y0);
        if (ov < 0.5 * Math.min(h, lh)) return;
        var gap = w.x0 > l.x1 ? w.x0 - l.x1 : (l.x0 > w.x1 ? l.x0 - w.x1 : 0);
        if (gap > 1.6 * Math.max(h, lh)) return;
        if (!best || gap < best.gap) best = { l: l, gap: gap };
      });
      if (best) {
        var l = best.l;
        l.w.push(w);
        l.x0 = Math.min(l.x0, w.x0); l.y0 = Math.min(l.y0, w.y0);
        l.x1 = Math.max(l.x1, w.x1); l.y1 = Math.max(l.y1, w.y1);
      } else {
        lines.push({ w: [w], x0: w.x0, y0: w.y0, x1: w.x1, y1: w.y1 });
      }
    });
    lines.forEach(function (l) {
      // top and bottom of the line: the middle values, so that a word whose box
      // caught a stroke of the drawing (bubble tail, frame) does not stretch it
      if (l.w.length > 2) {
        var mid = function (a) { a.sort(function (p, q) { return p - q; }); return a[a.length >> 1]; };
        l.y0 = mid(l.w.map(function (w) { return w.y0; }));
        l.y1 = mid(l.w.map(function (w) { return w.y1; }));
      } else if (l.w.length === 2) {
        var sh = (l.w[0].y1 - l.w[0].y0) <= (l.w[1].y1 - l.w[1].y0) ? l.w[0] : l.w[1];
        l.y0 = sh.y0; l.y1 = sh.y1;
      }
      l.w.sort(function (a, b) { return rtl ? b.x0 - a.x0 : a.x0 - b.x0; });
      l.t = l.w.map(function (w) { return w.t; }).join(' ');
      l.strong = l.w.filter(function (w) { return w.c >= 85 && letters(w.t) >= 3; }).length;
    });
    // A line needs at least one word read with confidence
    lines = lines.filter(function (l) { return l.strong > 0 || l.w.some(function (w) { return w.c >= 90; }); });

    // lines -> blocks (one speech bubble, one caption, one title)
    var blocks = [];
    lines.sort(function (a, b) { return a.y0 - b.y0; }).forEach(function (l) {
      var h = l.y1 - l.y0, best = null;
      blocks.forEach(function (b) {
        var last = b.lines[b.lines.length - 1];
        var lh = last.y1 - last.y0;
        var gap = l.y0 - last.y1;
        if (gap > 0.95 * Math.max(h, lh) || gap < -0.6 * Math.min(h, lh)) return;
        if (Math.max(h, lh) / Math.min(h, lh) > 1.8) return;
        var ov = Math.min(b.x1, l.x1) - Math.max(b.x0, l.x0);
        var dc = Math.abs((b.x0 + b.x1) - (l.x0 + l.x1)) / 2;
        if (ov <= 0 && dc > 0.6 * Math.max(b.x1 - b.x0, l.x1 - l.x0)) return;
        if (!best || gap < best.gap) best = { b: b, gap: gap };
      });
      if (best) {
        var b = best.b;
        b.lines.push(l);
        b.x0 = Math.min(b.x0, l.x0); b.y0 = Math.min(b.y0, l.y0);
        b.x1 = Math.max(b.x1, l.x1); b.y1 = Math.max(b.y1, l.y1);
      } else {
        blocks.push({ lines: [l], x0: l.x0, y0: l.y0, x1: l.x1, y1: l.y1 });
      }
    });

    // Pieces of one same line or bubble found apart: put them back together
    var joined = true;
    while (joined) {
      joined = false;
      for (var i = 0; i < blocks.length && !joined; i++) for (var j = i + 1; j < blocks.length && !joined; j++) {
        var a = blocks[i], c = blocks[j];
        var h = Math.min(a.lines[0].y1 - a.lines[0].y0, c.lines[0].y1 - c.lines[0].y0);
        var oy = Math.min(a.y1, c.y1) - Math.max(a.y0, c.y0);
        var gx = Math.max(a.x0, c.x0) - Math.min(a.x1, c.x1);
        if (oy > 0.4 * h && gx < 1.8 * h) {
          var ls = a.lines.concat(c.lines).sort(function (p, q) { return p.y0 - q.y0; });
          // same text row: one line
          var rows = [];
          ls.forEach(function (l) {
            var r = rows.filter(function (r) { return Math.min(r.y1, l.y1) - Math.max(r.y0, l.y0) > 0.5 * Math.min(r.y1 - r.y0, l.y1 - l.y0); })[0];
            if (!r) { rows.push({ w: l.w.slice(), x0: l.x0, y0: l.y0, x1: l.x1, y1: l.y1 }); return; }
            r.w = r.w.concat(l.w); r.x0 = Math.min(r.x0, l.x0); r.y0 = Math.min(r.y0, l.y0); r.x1 = Math.max(r.x1, l.x1); r.y1 = Math.max(r.y1, l.y1);
          });
          rows.forEach(function (r) {
            r.w.sort(function (p, q) { return rtl ? q.x0 - p.x0 : p.x0 - q.x0; });
            r.t = r.w.map(function (w) { return w.t; }).join(' ');
          });
          blocks.splice(j, 1);
          blocks[i] = { lines: rows, x0: Math.min(a.x0, c.x0), y0: Math.min(a.y0, c.y0), x1: Math.max(a.x1, c.x1), y1: Math.max(a.y1, c.y1) };
          joined = true;
        }
      }
    }

    return blocks.filter(function (b) {
      // tiny writing (screens, labels in the drawing) is left as it is
      var lh = b.lines.reduce(function (s, l) { return s + (l.y1 - l.y0); }, 0) / b.lines.length;
      if (lh < minH) return false;
      var ws = [].concat.apply([], b.lines.map(function (l) { return l.w; }));
      var strong = ws.filter(function (w) { return w.c >= 85 && letters(w.t) >= 2; });
      var n = ws.reduce(function (s, w) { return s + letters(w.t); }, 0);
      return (strong.length >= 2 && n >= 5) || ws.some(function (w) { return w.c >= 90 && letters(w.t) >= 5; });
    }).map(function (b) {
      var text = '';
      b.lines.forEach(function (l) {
        if (/[-‐]$/.test(text) && /^[A-Za-zÀ-ÿ]/.test(l.t)) text = text.replace(/[-‐]$/, '') + l.t.replace(/^[-‐]/, '');
        else text += (text ? ' ' : '') + l.t;
      });
      var up = text.replace(/[^A-Za-zÀ-ÿ]/g, '');
      return {
        x0: Math.round(b.x0), y0: Math.round(b.y0), x1: Math.round(b.x1), y1: Math.round(b.y1),
        lh: Math.round(b.lines.reduce(function (s, l) { return s + (l.y1 - l.y0); }, 0) / b.lines.length),
        lines: b.lines.map(function (l) { return [Math.round(l.x0), Math.round(l.y0), Math.round(l.x1), Math.round(l.y1)]; }),
        caps: up.length > 3 && up === up.toUpperCase(),
        t: text
      };
    });
  }

  function scaled(im, s) {
    var c = document.createElement('canvas');
    c.width = Math.round(im.naturalWidth * s);
    c.height = Math.round(im.naturalHeight * s);
    var x = c.getContext('2d');
    x.imageSmoothingQuality = 'high';
    x.drawImage(im, 0, 0, c.width, c.height);
    return c;
  }

  function read(p, im) {
    var k = 'kbk-img-ocr-' + VERSION + ':' + p;
    var hit = lsGet(k);
    if (hit) return Promise.resolve(hit);
    return serial(function () {
      return worker().then(function (w) {
        var big = Math.max(im.naturalWidth, im.naturalHeight);
        // Two readings: actual size, and enlarged (hand lettering is read better bigger)
        var scales = [1, Math.min(2, 2048 / big)].filter(function (s, i, a) { return i === 0 || s > 1.2; });
        var lists = [];
        return scales.reduce(function (pr, s) {
          return pr.then(function () {
            return w.recognize(s === 1 ? im : scaled(im, s), {}, { blocks: true }).then(function (r) {
              lists.push(wordsOf(r.data, s));
            });
          });
        }, Promise.resolve()).then(function () {
          var res = { w: im.naturalWidth, h: im.naturalHeight, b: group(merge(lists), OCR_LANGS === 'ara', 0.014 * im.naturalHeight) };
          lsSet(k, res);
          return res;
        });
      });
    });
  }

  // ---------- 2. translating ----------
  function sentenceCase(t) {
    return t.toLowerCase().replace(/(^|[.!?…]\s+)([a-zà-ÿ])/g, function (m, a, b) { return a + b.toUpperCase(); })
      .replace(/\bi\b/g, 'I').replace(/\bi'/g, "I'");
  }
  function getJSON(url) {
    return withTimeout(fetch(url, { credentials: 'omit' }), 12000).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.json();
    });
  }
  // Google (two free addresses), then MyMemory: the first one that answers is used
  var lastGood = 0;
  var SERVICES = [
    function (text, tl) {
      return getJSON('https://translate.googleapis.com/translate_a/single?client=gtx&sl=auto&tl=' + tl + '&dt=t&q=' + encodeURIComponent(text)).then(function (j) {
        return { t: (j[0] || []).map(function (x) { return x[0]; }).join(''), src: j[2] };
      });
    },
    function (text, tl) {
      return getJSON('https://clients5.google.com/translate_a/t?client=dict-chrome-ex&sl=auto&tl=' + tl + '&q=' + encodeURIComponent(text)).then(function (j) {
        var a = Array.isArray(j) ? j[0] : (j.sentences ? j.sentences.map(function (x) { return x.trans || ''; }).join('') : '');
        if (Array.isArray(a)) return { t: a[0], src: a[1] };
        return { t: a, src: j.src || '' };
      });
    },
    function (text, tl) {
      var from = /[\u0600-\u06FF]/.test(text) ? 'ar' : (pageLang === 'ar' ? 'ar' : 'en');
      if (from === tl) return Promise.resolve({ t: text, src: tl });
      return getJSON('https://api.mymemory.translated.net/get?q=' + encodeURIComponent(text) + '&langpair=' + from + '|' + tl).then(function (j) {
        if (!j || !j.responseData || j.responseStatus != 200) throw new Error('mymemory');
        var t = j.responseData.translatedText || '';
        var tmp = document.createElement('textarea'); tmp.innerHTML = t; t = tmp.value;
        return { t: t, src: from };
      });
    }
  ];
  function gtrans(text, tl) {
    var order = [lastGood].concat([0, 1, 2].filter(function (i) { return i !== lastGood; }));
    var i = 0;
    function next() {
      if (i >= order.length) return Promise.reject(new Error('translate'));
      var n = order[i++];
      return SERVICES[n](text, tl).then(function (r) {
        if (!r || !r.t) throw new Error('empty');
        lastGood = n;
        return r;
      }).catch(next);
    }
    return next();
  }
  function translate(p, ocr, tl) {
    var k = 'kbk-img-tr-' + VERSION + ':' + tl + ':' + p;
    var hit = lsGet(k);
    if (hit) return Promise.resolve(hit);
    return Promise.all(ocr.b.map(function (b) {
      return gtrans(b.caps ? sentenceCase(b.t) : b.t, tl).then(function (r) {
        var src = (r.src || '').slice(0, 2);
        if (src === tl) return null;                       // already in that language
        var a = r.t.replace(/\s+/g, ' ').trim();
        if (!a || a.toLowerCase() === b.t.toLowerCase()) return null; // names, numbers…
        if (b.caps && tl !== 'ar') a = a.toLocaleUpperCase(tl);
        return a;
      });
    })).then(function (list) {
      lsSet(k, list);
      return list;
    });
  }

  // ---------- 3. drawing ----------
  function median(arr) { arr.sort(function (a, b) { return a - b; }); return arr.length ? arr[arr.length >> 1] : 255; }
  function colours(ctx, r, W, H) {
    var pad = 4;
    var x0 = Math.max(0, r[0] - pad), y0 = Math.max(0, r[1] - pad);
    var x1 = Math.min(W, r[2] + pad), y1 = Math.min(H, r[3] + pad);
    var w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
    var d = ctx.getImageData(x0, y0, w, h).data;
    var R = [], G = [], B = [];
    // background = the ring around the line
    for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) {
      if (x > 2 && x < w - 3 && y > 2 && y < h - 3) continue;
      var i = (y * w + x) * 4;
      R.push(d[i]); G.push(d[i + 1]); B.push(d[i + 2]);
    }
    var bg = [median(R), median(G), median(B)];
    // ink = pixels far from the background
    var s = [0, 0, 0], n = 0;
    for (var j = 0; j < d.length; j += 4) {
      if (Math.abs(d[j] - bg[0]) + Math.abs(d[j + 1] - bg[1]) + Math.abs(d[j + 2] - bg[2]) > 180) {
        s[0] += d[j]; s[1] += d[j + 1]; s[2] += d[j + 2]; n++;
      }
    }
    var lum = 0.299 * bg[0] + 0.587 * bg[1] + 0.114 * bg[2];
    var ink = n > 10 ? [s[0] / n, s[1] / n, s[2] / n].map(Math.round) : (lum > 128 ? [20, 20, 20] : [245, 245, 245]);
    return { bg: bg, ink: ink };
  }
  function rgb(c) { return 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; }

  function wrap(ctx, text, W) {
    var words = text.split(' '), lines = [], cur = '';
    words.forEach(function (w) {
      var t = cur ? cur + ' ' + w : w;
      if (ctx.measureText(t).width <= W || !cur) cur = t;
      else { lines.push(cur); cur = w; }
    });
    if (cur) lines.push(cur);
    return lines;
  }

  function draw(im, ocr, list, tl) {
    var W = im.naturalWidth, H = im.naturalHeight;
    var k = W / ocr.w;                       // thumbnails: same drawing, smaller
    var c = document.createElement('canvas');
    c.width = W; c.height = H;
    var ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(im, 0, 0);
    var fam = tl === 'ar' ? '"Cairo", "Noto Naskh Arabic", Tahoma, sans-serif'
                          : '"Comic Neue", "Comic Sans MS", "Segoe Print", sans-serif';
    var jobs = [];
    ocr.b.forEach(function (b, i) {
      if (!list[i]) return;
      var lines = b.lines.map(function (r) { return r.map(function (v) { return v * k; }); });
      var col = lines.map(function (r) { return colours(ctx, r, W, H); });
      jobs.push({ b: b, lines: lines, col: col, text: list[i] });
    });
    // Cover all the original words first, then write
    jobs.forEach(function (j) {
      var lh = j.b.lh * k, pad = Math.max(2, lh * 0.22);
      j.lines.forEach(function (r, n) {
        ctx.fillStyle = rgb(j.col[n].bg);
        ctx.fillRect(r[0] - pad, r[1] - pad, r[2] - r[0] + 2 * pad, r[3] - r[1] + 2 * pad);
      });
      // gaps between the lines of a same bubble
      for (var n = 1; n < j.lines.length; n++) {
        var a = j.lines[n - 1], b = j.lines[n];
        ctx.fillStyle = rgb(j.col[n].bg);
        ctx.fillRect(Math.max(a[0], b[0]) - pad, a[3], Math.min(a[2], b[2]) - Math.max(a[0], b[0]) + 2 * pad, Math.max(0, b[1] - a[3]));
      }
    });
    jobs.forEach(function (j) {
      var b = j.b, lh = b.lh * k;
      var bx0 = b.x0 * k, by0 = b.y0 * k, bx1 = b.x1 * k, by1 = b.y1 * k;
      var boxW = (bx1 - bx0) + lh * 0.5, boxH = (by1 - by0) + lh * 0.35;
      var cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2;
      var start = lh * (tl === 'ar' ? 1.15 : 1.3), min = Math.max(8, start * 0.42);
      var size = start, rows;
      for (; size >= min; size -= Math.max(0.5, start / 30)) {
        ctx.font = '700 ' + size + 'px ' + fam;
        rows = wrap(ctx, j.text, boxW);
        if (rows.length * size * 1.12 <= boxH && rows.every(function (r) { return ctx.measureText(r).width <= boxW; })) break;
      }
      if (size < min) { size = min; ctx.font = '700 ' + size + 'px ' + fam; rows = wrap(ctx, j.text, boxW); }
      var total = rows.length * size * 1.12;
      // Longer translation than the bubble: widen the covered area a little
      if (total > boxH) {
        var mainBg = j.col[0].bg;
        ctx.fillStyle = rgb(mainBg);
        ctx.fillRect(cx - boxW / 2, cy - total / 2 - lh * 0.1, boxW, total + lh * 0.2);
      }
      ctx.fillStyle = rgb(j.col[0].ink);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      if (tl === 'ar') ctx.direction = 'rtl'; else ctx.direction = 'ltr';
      rows.forEach(function (r, n) {
        ctx.fillText(r, cx, cy - total / 2 + size * 1.12 * (n + 0.5), boxW + lh);
      });
    });
    return new Promise(function (ok) {
      if (c.toBlob) c.toBlob(function (bl) { ok(bl ? URL.createObjectURL(bl) : c.toDataURL('image/jpeg', 0.92)); }, 'image/jpeg', 0.92);
      else ok(c.toDataURL('image/jpeg', 0.92));
    });
  }

  // ---------- the whole thing for one <img> ----------
  // opts.readIfNeeded: false = only use what this browser already read (thumbnails)
  function process(img, opts) {
    var tl = wanted();
    var orig = img.getAttribute('data-orig-src') || img.getAttribute('src');
    var p = orig && pathOf(orig);
    if (!p || !/\.(jpe?g|png|webp)$/i.test(p)) return Promise.resolve(false);
    var full = fullPath(p);
    if (!tl) { restore(img); return Promise.resolve(false); }
    var stamp = {};
    img._kbkJob = stamp;
    var hasOcr = lsGet('kbk-img-ocr-' + VERSION + ':' + full);
    if (!hasOcr && !opts.readIfNeeded) return Promise.resolve(false);
    if (opts.onBusy && !lsGet('kbk-img-tr-' + VERSION + ':' + tl + ':' + full)) opts.onBusy(true);
    var srcIm, stage = 'load';
    function step(p, s) { stage = s; if (opts.onStage && img._kbkJob === stamp) opts.onStage(p); }
    function told(what) { if (opts.onResult && img._kbkJob === stamp) opts.onResult(what, stage); }
    return Promise.all([loadImg(orig), hasOcr ? null : loadImg(full)]).then(function (ims) {
      srcIm = ims[0];
      step(8, 'read');
      return hasOcr || read(full, ims[1]);
    }).then(function (ocr) {
      if (!ocr.b.length) { told('none'); return null; }
      step(75, 'translate');
      // thumbnail with another shape than the big image: leave it
      if (Math.abs(srcIm.naturalWidth / srcIm.naturalHeight - ocr.w / ocr.h) > 0.03) return null;
      return translate(full, ocr, tl).then(function (list) {
        if (!list.some(Boolean)) { told('none'); return null; }
        step(92, 'draw');
        return fonts().then(function () { return draw(srcIm, ocr, list, tl); });
      });
    }).then(function (url) {
      if (opts.onBusy) opts.onBusy(false);
      if (img._kbkJob !== stamp || wanted() !== tl) return false;
      if (!url) { restore(img); return false; }
      if (!img.getAttribute('data-orig-src')) img.setAttribute('data-orig-src', orig);
      if (img._kbkUrl) URL.revokeObjectURL(img._kbkUrl);
      img._kbkUrl = url.indexOf('blob:') === 0 ? url : null;
      img._kbkTr = url;
      img.src = url;
      img.setAttribute('data-tr', tl);
      told('ok');
      return true;
    }).catch(function (err) {
      if (opts.onBusy) opts.onBusy(false);
      if (window.console) console.warn('img-translate failed at', stage, err);
      told('fail');
      return false;
    });
  }
  function restore(img) {
    var o = img.getAttribute('data-orig-src');
    if (o) { img.src = o; img.removeAttribute('data-orig-src'); }
    img.removeAttribute('data-tr');
    img._kbkTr = null;
  }

  // ---------- where it applies ----------
  // a) the image viewer (galleries): read and translated when opened
  var lb = document.querySelector('.lb');
  if (lb) {
    var lbImg = lb.querySelector('img');
    var badge = document.createElement('span');
    badge.className = 'lb-tr-busy notranslate';
    badge.setAttribute('translate', 'no');
    badge.hidden = true;
    var toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'lb-tr-toggle notranslate';
    toggle.setAttribute('translate', 'no');
    toggle.hidden = true;
    var note = document.createElement('div');
    note.className = 'lb-tr-note notranslate';
    note.setAttribute('translate', 'no');
    note.hidden = true;
    note.addEventListener('click', function (e) { e.stopPropagation(); });
    lb.appendChild(badge);
    lb.appendChild(toggle);
    lb.appendChild(note);
    var noteTimer = null, bar = null;
    function showNote(what, stage) {
      var t = TXT[target()] || TXT.en;
      clearTimeout(noteTimer);
      note.innerHTML = '';
      if (what === 'none') {
        note.textContent = t.none;
        noteTimer = setTimeout(function () { note.hidden = true; }, 2500);
      } else {
        var sp = document.createElement('span');
        var STG = { en: { load: 'loading', read: 'reading', translate: 'translating', draw: 'drawing' },
                    fr: { load: 'chargement', read: 'lecture', translate: 'traduction', draw: 'dessin' },
                    ar: { load: 'التحميل', read: 'القراءة', translate: 'الترجمة', draw: 'الرسم' } }[target()] || {};
        sp.textContent = t.fail + ' (' + (STG[stage] || stage) + ')';
        var b = document.createElement('button');
        b.type = 'button';
        b.textContent = t.retry;
        b.addEventListener('click', function (e) {
          e.stopPropagation();
          note.hidden = true;
          lastSrc = null;
          onOpen();
        });
        note.appendChild(sp);
        note.appendChild(b);
      }
      note.hidden = false;
    }
    var showing = 'tr';
    function labels() {
      var t = TXT[target()] || TXT.en;
      toggle.textContent = showing === 'tr' ? '🌐 ' + t.orig : '🌐 ' + t.tr;
    }
    toggle.addEventListener('click', function (e) {
      e.stopPropagation();
      if (!lbImg._kbkTr) return;
      showing = showing === 'tr' ? 'orig' : 'tr';
      lbImg.src = showing === 'tr' ? lbImg._kbkTr : lbImg.getAttribute('data-orig-src');
      labels();
    });
    var lastSrc = null;
    function onOpen() {
      var s = lbImg.getAttribute('src') || '';
      if (!s || s === lastSrc || s.indexOf('blob:') === 0 || s.indexOf('data:') === 0) return;
      if (s === lbImg.getAttribute('data-orig-src')) return; // "Original" shown on purpose
      lastSrc = s;
      lbImg.removeAttribute('data-orig-src');
      lbImg._kbkTr = null;
      toggle.hidden = true;
      note.hidden = true;
      showing = 'tr';
      labels();
      process(lbImg, {
        readIfNeeded: true,
        onBusy: function (on) {
          if (bar) { if (!on) bar.learn(); bar.stop(); bar = null; }
          badge.hidden = !on;
          if (on) bar = KBKProgress.on(badge, 'image', 12000, { title: ['en', 'fr', 'ar'].map(function (l) { return TXT[l].busy; }) });
        },
        onStage: function (p) { if (bar) bar.set(p); },
        onResult: function (what, stage) { if (what !== 'ok') showNote(what, stage); }
      }).then(function (done) {
        if (done && lbImg.getAttribute('data-tr')) { toggle.hidden = false; labels(); }
      });
    }
    new MutationObserver(onOpen).observe(lbImg, { attributes: true, attributeFilter: ['src'] });
    // closing the viewer empties the image
    new MutationObserver(function () {
      if (lb.classList.contains('open')) return;
      lastSrc = null; if (bar) { bar.stop(); bar = null; } badge.hidden = true; toggle.hidden = true; note.hidden = true;
      // the thumbnails of images just read in the viewer can now be shown translated
      thumbs.forEach(function (im) {
        if (wanted() && im.getAttribute('data-tr') !== wanted()) process(im, { readIfNeeded: false });
      });
    }).observe(lb, { attributes: true, attributeFilter: ['class'] });
  }

  // b) single pictures in articles and pages: read when they come on screen
  var inline = Array.prototype.filter.call(document.querySelectorAll('main img'), function (im) {
    return !im.closest('a[href], .grid, .lb, .card, .vplay, header, nav') && !/-thumb\./.test(im.getAttribute('src') || '');
  });
  // c) gallery thumbnails: shown translated when this browser has already read the image
  var thumbs = Array.prototype.slice.call(document.querySelectorAll('.grid a img'));

  var seen = typeof IntersectionObserver === 'function' ? new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      if (!e.isIntersecting) return;
      seen.unobserve(e.target);
      var im = e.target;
      var go = function () {
        if (im.naturalWidth >= 360) process(im, { readIfNeeded: true });
      };
      if (im.complete) go(); else im.addEventListener('load', go, { once: true });
    });
  }, { rootMargin: '200px' }) : null;

  function runAll() {
    var tl = wanted();
    if (seen) inline.forEach(function (im) {
      if (!tl) { restore(im); return; }
      if (im.getAttribute('data-tr') === tl) return;
      seen.observe(im);
    });
    thumbs.forEach(function (im) {
      if (!tl) { restore(im); return; }
      if (im.getAttribute('data-tr') !== tl) process(im, { readIfNeeded: false });
    });
    if (lb && lb.classList.contains('open')) {
      var li = lb.querySelector('img');
      var o = li.getAttribute('data-orig-src');
      if (!tl) { restore(li); toggle.hidden = true; }
      else if (o) { li.removeAttribute('data-orig-src'); lastSrc = null; li.src = o; }
      else { lastSrc = null; onOpen(); }
    }
  }
  runAll();
  // After a tap on EN / FR / عربي
  document.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('[data-gt-lang]')) setTimeout(runAll, 80);
  });
})();
