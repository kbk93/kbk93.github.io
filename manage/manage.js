/* /manage/manage.js — the « Modifier / Supprimer » part of /manage/.
 *
 * Change, replace, move, reorder or delete images (caricature themes and Arts
 * collections), articles (Articles and و الحمد لله) and videos, from the phone.
 * Each action is one commit through the GitHub API, with the key of /admin/.
 *
 * The data files (build/data/*.json) are changed, then the pages that show them
 * are rewritten here with the SAME markup as build/build.py (grid, list_item,
 * video_card, cards, counts), so running build.py afterwards changes nothing.
 * Keep the two in step. The first part (pure functions) is also loaded by node
 * for the tests.
 */
(function () {
  'use strict';
  var isNode = typeof module !== 'undefined' && module.exports;

  // =====================================================================
  // 1. Same markup as build/build.py
  // =====================================================================
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var AUTHOR = 'Karim Ben Khalifa';
  // The lists below are the defaults; setCats() replaces them with
  // build/data/categories.json (read on every commit), where /admin/ adds new ones.
  // Names are kept escaped for HTML, like in build.py.
  // THEMES of build.py: slug, name
  var THEMES = [['architecture', 'Architecture'], ['politics', 'Politics'], ['funny', 'Funny'], ['misc', 'Misc'],
    ['social', 'Social'], ['it', 'IT'], ['work', 'Work'], ['huh', 'Huh!'], ['junk', 'Junk']];
  // ARTS_COLLECTIONS of build.py: slug, name (as HTML), class of the empty cover
  var COLLS = [['palestine', 'Palestine 🇵🇸', 'flag-ps'], ['orient', 'Orient &amp; miniatures', ''],
    ['patterns', 'Patterns &amp; tiles', ''], ['mediterranean', 'Mediterranean', ''], ['cubism', 'Cubism', ''],
    ['dada', 'Dada &amp; pop', ''], ['posters', 'Retro posters', ''], ['classics', 'Classics revisited', ''],
    ['abstract', 'Abstract', ''], ['sketches', 'Sketches', ''], ['miscarts', 'Miscellaneous', '']];
  // INSPIRATIONS of build.py (images found online, not Karim's): gallery key, page slug, name
  var INSP = [['insp-misc', 'misc', 'Misc'], ['insp-social', 'social', 'Social'], ['insp-artsy', 'artsy', 'Artsy'], ['insp-it', 'it', 'IT']];
  // BLOG_CATS of build.py: slug, name
  var BCATS = [['social', 'Social'], ['history', 'History'], ['it', 'IT'], ['politics', 'Politics'],
    ['architecture', 'Architecture'], ['financial', 'Financial'], ['islam', 'Islam'], ['misc', 'Misc']];
  // VIDEO_CATS of build.py: slug, name, caption
  var VCATS = [['misc', 'Misc', '']];
  var PAGES = [];   // free pages: { slug, hub, title, summary }
  var HUBS = { arts: ['Arts', 'Arts', 'فنون'], read: ['Read', 'Lire', 'اقرأ'], learn: ['Learn', 'Apprendre', 'تعلّم'], fun: ['Fun', 'Détente', 'ترفيه'], services: ['Services', 'Services', 'خدمات'] };
  var SECTIONS = { blog: { path: 'articles', img: '' }, deen: { path: 'alhamdulillah', img: '/uploads/deen/frame.jpg' } };
  var DEEN_NAME = 'و الحمد لله';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
  }
  function unesc(s) {
    return String(s).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&amp;/g, '&');
  }
  // html.escape(t, quote=False) of build.py: for intros and captions
  function escText(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
  function isUp(src) { return String(src || '').indexOf('/uploads/') === 0; }
  function thumb(src) { return isUp(src) ? src.replace(/\.[^./]+$/, '') + '-thumb.jpg' : src + '?w=480&h=480&crop=1'; }
  function big(src) { return isUp(src) ? src : src + '?w=1600'; }
  function coverSrc(src) { return isUp(src) ? thumb(src) : src + '?w=800'; }
  function fdate(iso) { var p = String(iso).split('-'); return MONTHS[+p[1] - 1] + ' ' + (+p[2]) + ', ' + p[0]; }
  function find(list, slug) { for (var i = 0; i < list.length; i++) if (list[i][0] === slug) return list[i]; return null; }
  function uniq(a) { var s = {}; return a.filter(function (x) { if (s[x]) return false; s[x] = 1; return true; }); }
  function reEsc(s) { return s.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&'); }

  // Replace the first match of re by text (never read as a "$" pattern); fails loudly
  function rep(html, re, text, what) {
    if (!re.test(html)) throw new Error('Page non reconnue (' + (what || re.source.slice(0, 40)) + ')');
    return html.replace(re, function () { return text; });
  }
  // Same, but leaves the page alone when the text was rewritten by hand in /manage/ (counts, eyebrows)
  function soft(html, re, text) { return re.test(html) ? html.replace(re, function () { return text; }) : html; }
  // Replace what is inside <div class="…"> … </div> (nested divs counted)
  function setBlock(html, open, inner) {
    var i = html.indexOf(open);
    if (i < 0) throw new Error('Page non reconnue (' + open + ')');
    var j = i + open.length, depth = 1, re = /<div\b|<\/div>/g, m;
    re.lastIndex = j;
    while ((m = re.exec(html))) {
      if (m[0] === '</div>') { if (--depth === 0) return html.slice(0, j) + inner + html.slice(m.index); }
      else depth++;
    }
    throw new Error('Page non reconnue (fin de ' + open + ')');
  }
  function cardRe(href) { return new RegExp('<a class="theme" href="' + reEsc(href) + '"[^>]*>[\\s\\S]*?</a>'); }

  function cell(it) {
    var cap = it.caption || '', alt = it.alt || it.title || 'AI-generated image, idea by ' + AUTHOR;
    return '<a href="' + esc(big(it.src)) + '" data-caption="' + esc(cap) + '"' + (it.note ? ' data-note="' + esc(it.note) + '"' : '') + '>' +
      '<img src="' + esc(thumb(it.src)) + '" alt="' + esc(alt) + '" loading="lazy" width="240" height="240"></a>';
  }
  function videoCard(v) {
    var id = esc(v.id), title = esc(v.title);
    var url = v.short ? 'https://www.youtube.com/shorts/' + id : 'https://www.youtube.com/watch?v=' + id;
    return '<div class="video' + (v.short ? ' short' : '') + '">' +
      '<button type="button" class="vplay" data-id="' + id + '" aria-label="Play: ' + title + '">' +
      '<img src="https://i.ytimg.com/vi/' + id + '/hqdefault.jpg" alt="" loading="lazy"><span class="play" aria-hidden="true"></span></button>' +
      '<h3 dir="auto"><a class="card-title" href="' + url + '" target="_blank" rel="noopener">' + title + '</a></h3>' +
      '<small>' + (v.short ? 'Short' : 'Video') + ' · ' + fdate(v.date) + '</small></div>';
  }
  function postThumb(p) {
    var src = p.image || SECTIONS[p.section || 'blog'].img;
    if (!src) return '';
    return isUp(src) ? thumb(src) : src + '?w=400&h=400&crop=1';
  }
  function postUrl(p) { return '/' + SECTIONS[p.section || 'blog'].path + '/' + p.slug + '/'; }
  function listItem(p) {
    var url = postUrl(p), t = postThumb(p);
    var imgtag = t ? '<a href="' + url + '"><img src="' + esc(t) + '" alt="" loading="lazy"></a>' : '';
    var exc = p.excerpt ? '<p dir="auto">' + esc(p.excerpt) + '</p>' : '';
    return '<div class="post-item' + (t ? '' : ' noimg') + '">' + imgtag + '<div>' +
      '<h2 dir="auto"><a href="' + url + '">' + esc(p.title) + '</a></h2>' +
      '<span class="date">' + fdate(p.date) + '</span>' + exc + '</div></div>';
  }
  // tr() of build.py, Arabic by default
  function trAr(t, dir) {
    return ' translate="no" data-t-en="' + esc(t[0]) + '" data-t-fr="' + esc(t[1]) + '" data-t-ar="' + esc(t[2]) + '"' +
      (dir ? ' data-t-dir="1"' : '') + ' lang="ar">' + esc(t[2]);
  }
  function deenSmall(k) {
    if (k === 0) return ['Coming soon, inshallah', 'Bientôt, inshallah', 'قريبًا إن شاء الله'];
    var ar = k === 1 ? 'مقال واحد' : k === 2 ? 'مقالان' : k <= 10 ? k + ' مقالات' : k + ' مقالًا';
    return [k + ' article' + (k > 1 ? 's' : ''), k + ' article' + (k > 1 ? 's' : ''), ar];
  }
  var DEEN_EMPTY = '<p class="noposts"' + trAr(['No articles yet.', 'Pas encore d’articles.', 'لا توجد مقالات بعد.'], true) + '</p>';
  var BLOG_EMPTY = '<p class="noposts">No articles here yet.</p>';

  // ---------- order of the categories on their parent page ----------
  // The category with the latest post comes first, empty ones last; ties keep the order of
  // categories.json. Same rule as by_latest() in build.py.
  function imgDate(src) {
    var m = /-(\d{8})-(\d{6})/.exec(src || '');
    if (m) return m[1] + m[2];
    m = /\/(20\d\d)\/(\d\d)\//.exec(src || '');
    return m ? m[1] + m[2] + '00000000' : '';
  }
  function lastImg(g, s) {
    return itemsOf(g, s).reduce(function (a, it) { var t = imgDate(it.src); return t > a ? t : a; }, '');
  }
  function lastPost(posts, s) {   // same day: the one higher in posts.json is the newer
    return posts.reduce(function (a, p, i) {
      if ((p.section || 'blog') !== 'blog' || (p.category || 'misc') !== s) return a;
      var t = p.date + '-' + String(99999 - i).padStart(5, '0');
      return t > a ? t : a;
    }, '');
  }
  function sortHub(html, rows) {   // rows: [[href, date], …] in the order of categories.json
    var open = '<div class="themes">', block = getBlock(html, open), left = block;
    var cards = rows.map(function (r, i) {
      var m = block.match(cardRe(r[0]));
      if (m) left = left.replace(m[0], function () { return ''; });
      return { i: i, t: r[1], c: m ? m[0] : '' };
    });
    if (left.trim()) return html;   // something else in there: leave the page alone
    cards.sort(function (a, b) { return a.t === b.t ? a.i - b.i : a.t < b.t ? 1 : -1; });
    return setBlock(html, open, cards.map(function (x) { return x.c; }).join(''));
  }
  function sortHubs(pages, g, posts, videos) {
    function go(p, rows) { if (pages[p]) pages[p] = sortHub(pages[p], rows); }
    if (g) {
      go('caricatures/index.html', THEMES.map(function (x) { return ['/caricatures/' + x[0] + '/', lastImg(g, x[0])]; }));
      go('arts/artworks/index.html', COLLS.map(function (x) { return ['/arts/' + x[0] + '/', lastImg(g, x[0])]; }));
      go('arts/inspirations/index.html', INSP.map(function (x) { return ['/arts/inspirations/' + x[1] + '/', lastImg(g, x[0])]; }));
    }
    if (posts) go('articles/index.html', BCATS.map(function (x) { return ['/articles/' + x[0] + '/', lastPost(posts, x[0])]; }));
    if (videos) go('videos/index.html', VCATS.map(function (x) { return ['/videos/' + x[0] + '/', maxOf(videosIn(videos, x[0]), postDate)]; }));
  }
  // When an article or a video was posted (post_date in build.py)
  function postDate(p) {
    var day = p.date.split('-').join(''), m = /-(\d{8})-(\d{6}|\d{4})(?!\d)/.exec(p.image || '');
    if (String(p.at || '').indexOf(day) === 0) return p.at;
    if (m && m[1] === day) return day + (m[2] + '00').slice(0, 6);
    return day + '000000';
  }
  function nowStamp() {
    var n = new Date(), z = function (x) { return String(x).padStart(2, '0'); };
    return '' + n.getFullYear() + z(n.getMonth() + 1) + z(n.getDate()) + z(n.getHours()) + z(n.getMinutes()) + z(n.getSeconds());
  }
  function maxOf(list, fn) { return list.reduce(function (a, x) { var t = fn(x) || ''; return t > a ? t : a; }, ''); }
  // Address of every section → date of its latest post, or the day it was added (added.json).
  // Same rule as in build.py.
  function allDates(d, added) {
    var o = {}, img = function (x) { return lastImg(d.galleries, x[0]); };
    Object.keys(added).forEach(function (k) { o[k] = added[k]; });
    o['/arts/artworks/'] = maxOf(COLLS, img); o['/caricatures/'] = maxOf(THEMES, img); o['/arts/inspirations/'] = maxOf(INSP, img);
    o['/videos/'] = maxOf(d.videos, postDate);
    o['/articles/'] = maxOf(d.posts.filter(function (p) { return (p.section || 'blog') === 'blog'; }), postDate);
    o['/alhamdulillah/maqalat/'] = maxOf(d.posts.filter(function (p) { return p.section === 'deen'; }), postDate);
    PAGES.forEach(function (x) { o['/' + x.hub + '/' + x.slug + '/'] = x.added || ''; });
    return o;
  }
  function byDate(a, b) { return a.t === b.t ? a.i - b.i : a.t < b.t ? 1 : -1; }
  // Sorts the cards of a page, or leaves the page alone when something else is in there
  function sortCards(html, open, re, date, edge) {
    if (!html || html.indexOf(open) < 0) return html;
    var block = getBlock(html, open), cards = [];
    if (block.replace(re, '').trim()) return html;
    block.replace(re, function (c, href) { cards.push({ i: cards.length, t: date(href) || '', c: c }); return c; });
    return setBlock(html, open, edge + cards.sort(byDate).map(function (x) { return x.c; }).join('') + edge);
  }
  var DEEN_SUBS = [['مقالات', '/alhamdulillah/maqalat/'], ['تفسير القرآن', '/alhamdulillah/tafsir/'], ['القرآن حكاية', '/alhamdulillah/quran-story/'], ['دعاء', '/alhamdulillah/duas/']];
  var ORDER_FILES = ['build/data/structure.json', 'build/data/added.json'];
  // Files to read, on top of the pages of the change, to put everything back in order
  function orderPaths() { return ['index.html'].concat(ORDER_FILES); }
  // Home, theme pages, و الحمد لله: latest first. d: { galleries, posts, videos }
  function sortSections(d, pages) {
    if (!pages[ORDER_FILES[0]] || !pages[ORDER_FILES[1]]) return;
    var st = JSON.parse(pages[ORDER_FILES[0]]), dates = allDates(d, JSON.parse(pages[ORDER_FILES[1]]));
    ORDER_FILES.forEach(function (p) { delete pages[p]; });   // read only, never written here
    var secs = {}, at = function (href) { return dates[href]; };
    st.hubs.forEach(function (x) {
      secs[x.slug] = x.secs.filter(function (k) { return k.indexOf('page:') !== 0; }).map(function (k) { return [esc(st.titles[k]), st.hrefs[k]]; });
    });
    PAGES.forEach(function (x) { (secs[x.hub] = secs[x.hub] || []).push([esc(x.title), '/' + x.hub + '/' + x.slug + '/']); });
    secs.alhamdulillah = DEEN_SUBS;
    Object.keys(secs).forEach(function (s) {
      var p = s + '/index.html';
      if (!pages[p]) return;
      if (s === 'alhamdulillah') pages[p] = sortCards(pages[p], '<div class="themes">', /<a class="theme" href="([^"]*)"[^>]*>[\s\S]*?<\/a>/g, at, '');
      else pages[p] = sortCards(pages[p], '<div class="cards">', /<div class="card"><h3><a class="card-title" href="([^"]*)">[\s\S]*?<\/div><\/div>/g, at, '');
    });
    if (!pages['index.html']) return;
    var home = sortCards(pages['index.html'], '<div class="cards hubs">',
      /<div class="card hub-card"><h3[^>]*><a class="card-title" href="([^"]*)">[\s\S]*?<\/div><\/div>/g,
      function (href) { return maxOf(secs[href.replace(/\//g, '')] || [], function (x) { return dates[x[1]]; }); }, '\n');
    // the list of sections written on each card, in the same order
    Object.keys(secs).forEach(function (s) {
      var re = new RegExp('(<a class="card-title" href="/' + s + '/">(?:(?!<p class="inside">)[\\s\\S])*<p class="inside">(?:<span lang="ar">)?)([^<]*)');
      home = home.replace(re, function (x, a, b) {
        var t = b.split(' · '), names = secs[s].map(function (y) { return y[0]; });
        if (t.length !== names.length || t.some(function (y) { return names.indexOf(y) < 0; })) return x;   // rewritten by hand
        return a + secs[s].map(function (y, i) { return { i: i, t: dates[y[1]] || '', c: y[0] }; }).sort(byDate).map(function (y) { return y.c; }).join(' · ');
      });
    });
    pages['index.html'] = home;
  }
  // Pictures moved to another category take their place by date (the others don't move)
  function insertByDate(items, moved) {
    var out = items.slice();
    moved.forEach(function (it) {
      var t = imgDate(it.src), i = 0;
      while (i < out.length && imgDate(out[i].src) >= t) i++;
      out.splice(i, 0, it);
    });
    return out;
  }

  // ---------- galleries ----------
  function galPaths(slugs) {
    var p = ['arts/index.html'];
    slugs.forEach(function (s) {
      if (find(THEMES, s)) p.push('caricatures/' + s + '/index.html', 'caricatures/index.html');
      if (find(COLLS, s)) p.push('arts/' + s + '/index.html', 'arts/artworks/index.html');
      var ins = find(INSP, s);
      if (ins) p.push('arts/inspirations/' + ins[1] + '/index.html', 'arts/inspirations/index.html');
    });
    // the « More … » buttons of the sister pages follow the same order
    if (slugs.some(function (s) { return find(THEMES, s); })) THEMES.forEach(function (x) { p.push('caricatures/' + x[0] + '/index.html'); });
    if (slugs.some(function (s) { return find(INSP, s); })) INSP.forEach(function (x) { p.push('arts/inspirations/' + x[1] + '/index.html'); });
    return uniq(p);
  }
  function sortMore(g, pages) {
    [['car', THEMES, 0, 'caricatures/'], ['insp', INSP, 1, 'arts/inspirations/']].forEach(function (k) {
      k[1].forEach(function (x) {
        var p = k[3] + x[k[2]] + '/index.html';
        if (pages[p] && pages[p].indexOf(MORE_OPEN[k[0]]) >= 0) pages[p] = setBlock(pages[p], MORE_OPEN[k[0]], moreBtns(k[0], x[k[2]], g));
      });
    });
  }
  function itemsOf(g, s) { return (g[s] && g[s].items) || []; }
  function regenGal(g, slugs, pages) {
    uniq(slugs).forEach(function (s) {
      var items = itemsOf(g, s), k = items.length, th = find(THEMES, s), co = find(COLLS, s), ins = find(INSP, s), p, card, cov;
      if (th) {
        p = 'caricatures/' + s + '/index.html';
        pages[p] = soft(setBlock(pages[p], '<div class="grid">', items.map(cell).join('')),
          /<p class="eyebrow">Caricatures · [^<]*<\/p>/,
          '<p class="eyebrow">Caricatures · ' + th[1] + (k > 1 ? ' · ' + k + ' caricatures' : '') + '</p>');
        // private theme (password): a padlock instead of its latest picture, like build.py
        cov = th[2] ? '<span class="cover-empty cover-lock">🔒 ' + th[1] + '</span>'
          : k && !th[3] ? '<img src="' + esc(coverSrc(items[0].src)) + '" alt="' + th[1] + ' caricatures" loading="lazy">'
          : '<span class="cover-empty">' + th[1] + '</span>';
        card = '<a class="theme" href="/caricatures/' + s + '/">' + cov + '<h3>' + th[1] + '</h3><small>' +
          (th[2] ? 'Private' : k ? k + ' caricature' + (k > 1 ? 's' : '') : 'Coming soon') + '</small></a>';
        pages['caricatures/index.html'] = rep(pages['caricatures/index.html'], cardRe('/caricatures/' + s + '/'), card, 'carte ' + th[1]);
      }
      if (co) {
        p = 'arts/' + s + '/index.html';
        pages[p] = soft(setBlock(pages[p], '<div class="grid">', items.map(cell).join('')),
          /<p class="eyebrow"><a href="\/arts\/artworks\/">Artworks<\/a> · [^<]*<\/p>/,
          '<p class="eyebrow"><a href="/arts/artworks/">Artworks</a> · ' + co[1] + (k > 1 ? ' · ' + k + ' pieces' : '') + '</p>');
        cov = k ? '<img src="' + esc(coverSrc(items[0].src)) + '" alt="' + co[1] + '" loading="lazy">'
          : '<span class="cover-empty ' + co[2] + '">' + co[1] + '</span>';
        card = '<a class="theme" href="/arts/' + s + '/">' + cov + '<h3>' + co[1] + '</h3><small>' +
          (k ? k + ' piece' + (k > 1 ? 's' : '') : 'Coming soon') + '</small></a>';
        pages['arts/artworks/index.html'] = rep(pages['arts/artworks/index.html'], cardRe('/arts/' + s + '/'), card, 'carte ' + co[1]);
      }
      if (ins) {
        p = 'arts/inspirations/' + ins[1] + '/index.html';
        pages[p] = soft(setBlock(pages[p], '<div class="grid">', items.map(cell).join('')),
          /<p class="eyebrow"><a href="\/arts\/inspirations\/">Inspirations<\/a> · [^<]*<\/p>/,
          '<p class="eyebrow"><a href="/arts/inspirations/">Inspirations</a> · ' + ins[2] + (k > 1 ? ' · ' + k + ' images' : '') + '</p>');
        cov = k ? '<img src="' + esc(coverSrc(items[0].src)) + '" alt="' + ins[2] + ' inspirations" loading="lazy">'
          : '<span class="cover-empty">' + ins[2] + '</span>';
        card = '<a class="theme" href="/arts/inspirations/' + ins[1] + '/">' + cov + '<h3>' + ins[2] + '</h3><small>' +
          (k ? k + ' image' + (k > 1 ? 's' : '') : 'Coming soon') + '</small></a>';
        pages['arts/inspirations/index.html'] = rep(pages['arts/inspirations/index.html'], cardRe('/arts/inspirations/' + ins[1] + '/'), card, 'carte ' + ins[2]);
      }
    });
    sortHubs(pages, g, null);
    sortMore(g, pages);
    var np = 0, nc = 0, ni = 0;
    COLLS.forEach(function (c) { np += itemsOf(g, c[0]).length; });
    THEMES.forEach(function (t) { nc += itemsOf(g, t[0]).length; });
    INSP.forEach(function (x) { ni += itemsOf(g, x[0]).length; });
    pages['arts/index.html'] = soft(soft(soft(pages['arts/index.html'], /\d+ pieces so far/, np + ' pieces so far'),
      /\d+ caricatures so far/, nc + ' caricatures so far'), /\d+ images so far/, ni + ' images so far');
  }

  // ---------- videos ----------
  // theme of a video: the last one of the list (Misc) when it has none, like video_cat() in build.py
  function vidCat(v) { return find(VCATS, v.category) ? v.category : VCATS[VCATS.length - 1][0]; }
  function videosIn(videos, s) { return videos.filter(function (v) { return vidCat(v) === s; }); }
  function videoPaths() {
    return ['videos/index.html', 'arts/index.html'].concat(VCATS.map(function (c) { return 'videos/' + c[0] + '/index.html'; }));
  }
  function regenVideos(videos, pages) {
    var n = videos.length;
    VCATS.forEach(function (c) {
      var s = c[0], nm = c[1], list = videosIn(videos, s), k = list.length, p = 'videos/' + s + '/index.html';
      pages[p] = soft(setBlock(pages[p], '<div class="videos">', list.map(videoCard).join('')),
        /<p class="eyebrow"><a href="\/videos\/">My videos<\/a> · [^<]*<\/p>/,
        '<p class="eyebrow"><a href="/videos/">My videos</a> · ' + nm + (k > 1 ? ' · ' + k + ' videos' : '') + '</p>');
      var cov = k ? '<span class="vcover' + (list[0].short ? ' short' : '') + '"><img src="https://i.ytimg.com/vi/' + esc(list[0].id) + '/hqdefault.jpg" alt="' + nm + ' videos" loading="lazy"></span>'
        : '<span class="cover-empty">' + nm + '</span>';
      pages['videos/index.html'] = rep(pages['videos/index.html'], cardRe('/videos/' + s + '/'),
        '<a class="theme" href="/videos/' + s + '/">' + cov + '<h3>' + nm + '</h3><p class="caption">' + c[2] + '</p><small>' +
        (k ? k + ' video' + (k > 1 ? 's' : '') : 'Coming soon') + '</small></a>', 'carte ' + nm);
    });
    sortHubs(pages, null, null, videos);
    pages['videos/index.html'] = soft(pages['videos/index.html'],
      /<p class="eyebrow">(?:My v|V)ideos[^<]*<\/p>/, '<p class="eyebrow">My videos' + (n > 1 ? ' · ' + n + ' videos' : '') + '</p>');
    pages['arts/index.html'] = soft(pages['arts/index.html'], /\d+ videos so far/, n + ' videos so far');
  }

  // ---------- articles ----------
  function postPaths() {
    return ['articles/index.html', 'read/index.html', 'alhamdulillah/index.html', 'alhamdulillah/maqalat/index.html']
      .concat(BCATS.map(function (c) { return 'articles/' + c[0] + '/index.html'; }));
  }
  // who signs an article (same rule as byline() in build/build.py)
  var BYS = { ai: 'AI · Ideator: Karim Ben Khalifa', me: 'Karim Ben Khalifa' };
  function fillShell(shell, p, body) {
    if (BYS[p.by]) shell = shell.replace(/(<span class="date">@@DATE@@ · )[^<]*/, function (m, a) { return a + BYS[p.by]; });
    var blog = p.section === 'blog', cat = p.category || 'misc', c = find(BCATS, cat);
    return shell.split('@@TITLE@@').join(esc(p.title)).split('@@DESC@@').join(esc(p.excerpt || p.title))
      .split('@@CATNAME@@').join(blog ? (c ? c[1] : cat) : '').split('@@CAT@@').join(blog ? cat : '')
      .split('@@DATE@@').join(fdate(p.date)).split('@@BODY@@').join(body);
  }
  // bodies: { slug: html } of the articles whose own page must be rewritten
  function regenPosts(posts, pages, shells, bodies) {
    posts.forEach(function (p) { p.section = p.section || 'blog'; });
    var hub = pages['articles/index.html'], nBlog = 0;
    BCATS.forEach(function (c) {
      var s = c[0], n = c[1], path = 'articles/' + s + '/index.html';
      var list = posts.filter(function (p) { return p.section === 'blog' && (p.category || 'misc') === s; }), k = list.length;
      nBlog += k;
      var h = pages[path].split(BLOG_EMPTY + '<div class="post-list">').join('<div class="post-list">');
      h = setBlock(h, '<div class="post-list">', list.map(listItem).join(''));
      if (!k) h = h.replace('<div class="post-list">', BLOG_EMPTY + '<div class="post-list">');
      pages[path] = soft(h, new RegExp('<p class="eyebrow"><a href="/articles/">Articles</a> · ' + reEsc(n) + '[^<]*</p>'),
        '<p class="eyebrow"><a href="/articles/">Articles</a> · ' + n + (k > 1 ? ' · ' + k + ' articles' : '') + '</p>');
      var imgs = list.map(postThumb).filter(Boolean);
      var cov = imgs.length ? '<img src="' + esc(imgs[0]) + '" alt="' + n + ' articles" loading="lazy">' : '<span class="cover-empty">' + n + '</span>';
      var m = hub.match(cardRe('/articles/' + s + '/'));
      if (!m) throw new Error('Page Articles non reconnue (carte ' + n + ')');
      var card = m[0].replace(/^(<a [^>]*>)(?:<span class="cover-empty">[^<]*<\/span>|<img [^>]*>)/, function (x, a) { return a + cov; })
        .replace(/<small>[^<]*<\/small>/, function () { return '<small>' + (k ? k + ' article' + (k > 1 ? 's' : '') : 'Coming soon') + '</small>'; });
      hub = hub.replace(m[0], function () { return card; });
    });
    pages['articles/index.html'] = hub;
    sortHubs(pages, null, posts);
    pages['read/index.html'] = soft(pages['read/index.html'], /\d+ articles so far/, nBlog + ' articles so far');

    var deen = posts.filter(function (p) { return p.section === 'deen'; }), kd = deen.length, mq = 'alhamdulillah/maqalat/index.html';
    var h2 = pages[mq].split(DEEN_EMPTY + '<div class="post-list">').join('<div class="post-list">');
    h2 = setBlock(h2, '<div class="post-list">', deen.map(listItem).join(''));
    if (!kd) h2 = h2.replace('<div class="post-list">', DEEN_EMPTY + '<div class="post-list">');
    pages[mq] = h2;
    var dh = pages['alhamdulillah/index.html'], dm = dh.match(cardRe('/alhamdulillah/maqalat/'));
    if (!dm) throw new Error('Page و الحمد لله non reconnue');
    pages['alhamdulillah/index.html'] = dh.replace(dm[0], function () {
      return dm[0].replace(/<small[^>]*>[^<]*<\/small>/, function () { return '<small' + trAr(deenSmall(kd), false) + '</small>'; });
    });

    Object.keys(bodies || {}).forEach(function (slug) {
      var p = posts.filter(function (x) { return x.slug === slug; })[0];
      if (p) pages[SECTIONS[p.section].path + '/' + slug + '/index.html'] = fillShell(shells[p.section], p, bodies[slug] + '\n');  // + '\n': build.py reads it from the .html file, which ends with one
    });
  }

  // =====================================================================
  // New (or deleted) categories and free pages
  // =====================================================================
  // build/data/categories.json → the lists above (in place: other parts keep references)
  function setCats(c) {
    function fill(arr, rows) { arr.length = 0; rows.forEach(function (r) { arr.push(r); }); }
    fill(THEMES, (c.caricatures || []).map(function (x) { return [x.slug, esc(x.name), !!(x.lock && typeof x.lock === 'object' && !x.lock.open), !!(x.lock && x.lock.open)]; }));
    fill(COLLS, (c.arts || []).map(function (x) { return [x.slug, esc(x.name), x.cls || '']; }));
    fill(INSP, (c.inspirations || []).map(function (x) { return ['insp-' + x.slug, x.slug, esc(x.name)]; }));
    fill(BCATS, (c.articles || []).map(function (x) { return [x.slug, esc(x.name)]; }));
    fill(VCATS, (c.videos || []).map(function (x) { return [x.slug, esc(x.name), escText(x.caption || '')]; }));
    fill(PAGES, c.pages || []);
  }
  var KINDS = {
    car: { list: 'caricatures', label: 'Caricatures' },
    art: { list: 'arts', label: 'Arts' },
    insp: { list: 'inspirations', label: 'Inspirations' },
    blog: { list: 'articles', label: 'Articles' },
    vid: { list: 'videos', label: 'My videos' },
    page: { list: 'pages', label: 'Page' }
  };
  var CAR_HOWTO = 'Tap any caricature to open it full screen, then swipe or use the arrows.';
  // Address of a category or page, as a file of the repo
  function pathOf(kind, slug, hub) {
    return { car: 'caricatures/' + slug, art: 'arts/' + slug, insp: 'arts/inspirations/' + slug,
      blog: 'articles/' + slug, vid: 'videos/' + slug, page: hub + '/' + slug }[kind] + '/index.html';
  }
  function urlOf(kind, slug, hub) { return '/' + pathOf(kind, slug, hub).replace(/index\.html$/, ''); }
  // Slugs that would clash with something already on the site, for this kind
  function takenSlugs(kind, cats, d, hub) {
    var t = {}, add = function (x) { t[x] = 1; };
    if (kind === 'car' || kind === 'art') {   // they share galleries.json, and /arts/ holds the Arts pages too
      Object.keys(d.galleries).forEach(add);
      cats.caricatures.forEach(function (x) { add(x.slug); });
      cats.arts.forEach(function (x) { add(x.slug); });
      ['arts', 'artworks', 'museum', 'inspirations'].forEach(add);
      cats.pages.forEach(function (x) { if (x.hub === 'arts') add(x.slug); });
    }
    if (kind === 'insp') cats.inspirations.forEach(function (x) { add(x.slug); });
    if (kind === 'vid') cats.videos.forEach(function (x) { add(x.slug); });
    if (kind === 'blog') {
      cats.articles.forEach(function (x) { add(x.slug); });
      d.posts.forEach(function (p) { if ((p.section || 'blog') === 'blog') add(p.slug); });
    }
    if (kind === 'page') {
      cats.pages.forEach(function (x) { if (x.hub === hub) add(x.slug); });
      if (hub === 'arts') { cats.arts.forEach(function (x) { add(x.slug); }); Object.keys(d.galleries).forEach(add); ['artworks', 'museum', 'inspirations'].forEach(add); }
    }
    return t;
  }
  function freeSlug(base, taken) {
    base = base || 'nouveau';
    var slug = base, n = 2;
    while (taken[slug]) slug = base + '-' + n++;
    return slug;
  }
  // Same order as the site: a new category goes just before Misc / Miscellaneous when that one is last
  function insertAt(list, row) {
    var last = list[list.length - 1];
    if (last && /^(misc|miscarts)$/.test(last.slug)) list.splice(list.length - 1, 0, row);
    else list.push(row);
  }
  function blockEnd(html, open) {
    var i = html.indexOf(open);
    if (i < 0) throw new Error('Page non reconnue (' + open + ')');
    var depth = 1, re = /<div\b|<\/div>/g, m;
    re.lastIndex = i + open.length;
    while ((m = re.exec(html))) {
      if (m[0] === '</div>') { if (--depth === 0) return { start: i + open.length, end: m.index }; }
      else depth++;
    }
    throw new Error('Page non reconnue (fin de ' + open + ')');
  }
  function getBlock(html, open) { var b = blockEnd(html, open); return html.slice(b.start, b.end); }
  function fill(tpl, map) {
    Object.keys(map).forEach(function (k) { tpl = tpl.split('@@' + k + '@@').join(map[k]); });
    if (/@@[A-Z]+@@/.test(tpl)) throw new Error('Modèle de page incomplet');
    return tpl;
  }
  function noPics(kind) { return kind === 'blog' || kind === 'vid'; }   // not in galleries.json
  // Cards on the parent pages, same markup as build.py
  function emptyCard(kind, s, n, caption, cls) {
    var href = urlOf(kind, s);
    return '<a class="theme" href="' + href + '"><span class="cover-empty' + (kind === 'art' ? ' ' + (cls || '') : '') + '">' + n + '</span>' +
      '<h3>' + n + '</h3>' + (noPics(kind) ? '<p class="caption">' + caption + '</p>' : '') + '<small>Coming soon</small></a>';
  }
  function secCard(href, t, txt) {
    return '<div class="card"><h3><a class="card-title" href="' + href + '">' + t + '</a></h3><p>' + txt + '</p>\n' +
      '<div class="btns"><a class="btn" href="' + href + '">Open</a></div></div>';
  }
  function moreBtns(kind, skip, g) {
    function latest(rows) { return rows.map(function (x, i) { return { i: i, t: lastImg(g, x[0]), x: x }; }).sort(byDate).map(function (y) { return y.x; }); }
    return kind === 'car'
      ? latest(THEMES).filter(function (t) { return t[0] !== skip; }).map(function (t) { return '<a class="btn outline" href="/caricatures/' + t[0] + '/">' + t[1] + '</a>'; }).join('')
      : latest(INSP).filter(function (x) { return x[1] !== skip; }).map(function (x) { return '<a class="btn outline" href="/arts/inspirations/' + x[1] + '/">' + x[2] + '</a>'; }).join('');
  }
  var PARENT = { car: 'caricatures/index.html', art: 'arts/artworks/index.html', insp: 'arts/inspirations/index.html', blog: 'articles/index.html', vid: 'videos/index.html' };
  var MORE_OPEN = { car: '<div class="more"><p class="eyebrow">More caricatures</p><div class="btns">',
    insp: '<div class="more"><p class="eyebrow">More inspirations</p><div class="btns">' };
  function siblings(kind, cats) {
    if (kind === 'car') return cats.caricatures.map(function (x) { return pathOf('car', x.slug); });
    if (kind === 'insp') return cats.inspirations.map(function (x) { return pathOf('insp', x.slug); });
    return [];
  }
  // Files to read before a change: op = { act: 'add' | 'del' | 'edit', kind, slug, hub }
  function structPaths(op, cats) {
    if (op.kind === 'page') return [op.hub + '/index.html', 'index.html'].concat(ORDER_FILES, op.act === 'add' ? [] : [pathOf('page', op.slug, op.hub)]);
    var p = [PARENT[op.kind]].concat(siblings(op.kind, cats));
    if (!noPics(op.kind)) p.push('arts/index.html');
    return uniq(p);
  }
  // Recount on the parent pages (eyebrow) and on the Arts theme page
  function recount(kind, pages) {
    var n;
    if (kind === 'car') {
      n = THEMES.length;
      pages['caricatures/index.html'] = soft(pages['caricatures/index.html'], /<p class="eyebrow">Caricatures · \d+ themes<\/p>/, '<p class="eyebrow">Caricatures · ' + n + ' themes</p>');
      pages['arts/index.html'] = soft(pages['arts/index.html'], /\d+ themes, from politics/, n + ' themes, from politics');
    } else if (kind === 'art') {
      n = COLLS.length;
      pages['arts/artworks/index.html'] = soft(pages['arts/artworks/index.html'], /<p class="eyebrow">Artworks · \d+ collections<\/p>/, '<p class="eyebrow">Artworks · ' + n + ' collections</p>');
      pages['arts/index.html'] = soft(pages['arts/index.html'], /\d+ collections of AI-generated/, n + ' collections of AI-generated');
    } else if (kind === 'insp') {
      n = INSP.length;
      pages['arts/inspirations/index.html'] = soft(pages['arts/inspirations/index.html'], /<p class="eyebrow">Inspirations · \d+ categories<\/p>/, '<p class="eyebrow">Inspirations · ' + n + ' categories</p>');
      pages['arts/index.html'] = soft(pages['arts/index.html'], /in \d+ categories\. /, 'in ' + n + ' categories. ');
    } else if (kind === 'blog') {
      n = BCATS.length;
      pages['articles/index.html'] = soft(pages['articles/index.html'], /<p class="eyebrow">Articles · \d+ categories<\/p>/, '<p class="eyebrow">Articles · ' + n + ' categories</p>');
    }
  }
  function hubLine(home, hub, fn) {
    var re = new RegExp('(<a class="card-title" href="/' + hub + '/">[\\s\\S]*?<p class="inside">)([^<]*)(</p>)');
    var m = home.match(re);
    if (!m) throw new Error('Accueil non reconnu (thème ' + hub + ')');
    return home.replace(re, function (x, a, b, c) { return a + fn(b) + c; });
  }
  function hubCount(html) {
    var k = (getBlock(html, '<div class="cards">').match(/<div class="card">/g) || []).length;
    return soft(html, /<p class="eyebrow">\d+ sections<\/p>/, '<p class="eyebrow">' + k + ' sections</p>');
  }
  /* Apply a change to categories.json (cats), galleries.json (d.galleries) and the pages.
     op.add: { kind, name, intro } or { kind: 'page', hub, title, summary, body }
     Returns { del: [paths to remove], url } and fills pages[path] with the new files. */
  function structApply(op, cats, d, pages, shells) {
    var kind = op.kind, out = { del: [] };
    if (kind === 'page') {
      var hubPath = op.hub + '/index.html', path, row;
      if (op.act === 'del') {
        row = cats.pages.filter(function (x) { return x.slug === op.slug && x.hub === op.hub; })[0];
        if (!row) throw new Error('Cette page n’existe plus.');
        cats.pages.splice(cats.pages.indexOf(row), 1);
        var href = urlOf('page', op.slug, op.hub), hh = pages[hubPath];
        var cre = new RegExp('<div class="card"><h3><a class="card-title" href="' + reEsc(href) + '">[\\s\\S]*?</div></div>');
        pages[hubPath] = hubCount(rep(hh, cre, '', 'carte de la page'));
        pages['index.html'] = hubLine(pages['index.html'], op.hub, function (b) { return b.split(' · ').filter(function (t) { return t !== esc(row.title); }).join(' · '); });
        out.del.push(pathOf('page', op.slug, op.hub), 'build/data/pages/' + op.slug + '.html', 'build/data/pages/' + op.slug + '.md');
        setCats(cats);
        return out;
      }
      if (op.act === 'add') {
        row = { slug: freeSlug(op.slug, takenSlugs('page', cats, d, op.hub)), hub: op.hub, title: op.title, summary: op.summary || '', added: nowStamp() };
        cats.pages.push(row);
        var b = blockEnd(pages[hubPath], '<div class="cards">');
        pages[hubPath] = hubCount(pages[hubPath].slice(0, b.end) + secCard(urlOf('page', row.slug, op.hub), esc(row.title), escText(row.summary)) + pages[hubPath].slice(b.end));
        pages['index.html'] = hubLine(pages['index.html'], op.hub, function (x) { return x + ' · ' + esc(row.title); });
      } else {   // edit: title, summary, text
        row = cats.pages.filter(function (x) { return x.slug === op.slug && x.hub === op.hub; })[0];
        if (!row) throw new Error('Cette page n’existe plus.');
        var oldT = row.title, href2 = urlOf('page', row.slug, row.hub);
        row.title = op.title; row.summary = op.summary || '';
        var cre2 = new RegExp('<div class="card"><h3><a class="card-title" href="' + reEsc(href2) + '">[\\s\\S]*?</div></div>');
        pages[hubPath] = rep(pages[hubPath], cre2, secCard(href2, esc(row.title), escText(row.summary)), 'carte de la page');
        pages['index.html'] = hubLine(pages['index.html'], op.hub, function (x) { return x.split(' · ').map(function (t) { return t === esc(oldT) ? esc(row.title) : t; }).join(' · '); });
      }
      path = pathOf('page', row.slug, row.hub);
      // the picture at the top of the page is not in the text: keep it when the text changes
      var fig = op.act === 'edit' && !/<figure class="post-img">/.test(op.body) && (pages[path] || '').match(/<figure class="post-img">[\s\S]*?<\/figure>/);
      if (fig) op.body = fig[0] + (op.body ? '\n' + op.body : '');
      pages[path] = fill(shells['page:' + row.hub], { TITLE: esc(row.title), DESC: esc(row.summary || row.title), BODY: op.body + '\n' + (window.KBKLinks && window.KBKLinks.isPage(row.hub, row.slug) ? d.links + '\n' : '') });
      out.slug = row.slug; out.url = urlOf('page', row.slug, row.hub); out.row = row;
      setCats(cats);
      return out;
    }

    var list = cats[KINDS[kind].list], parent = PARENT[kind], gkey;
    if (op.act === 'add') {
      var slug = freeSlug(op.slug, takenSlugs(kind, cats, d)), r = { slug: slug, name: op.name };
      var intro = (op.intro || '').trim();
      if (kind === 'car') r.intro = (intro ? intro + ' ' : '') + CAR_HOWTO;
      else if (noPics(kind)) r.caption = intro || (kind === 'vid' ? 'Videos about ' : 'Articles about ') + op.name + '.';
      else r.intro = intro || (kind === 'insp' ? 'Images found online about ' + op.name + '.' : op.name + '.');
      insertAt(list, r);
      setCats(cats);
      gkey = kind === 'insp' ? 'insp-' + slug : slug;
      if (!noPics(kind)) d.galleries[gkey] = d.galleries[gkey] || { intro: [], items: [] };
      var n = esc(r.name), card = emptyCard(kind, slug, n, escText(r.caption || ''), '');
      // card: before the next one in the list, or at the end
      var idx = list.indexOf(r), next = list[idx + 1], h0 = pages[parent];
      if (next) {
        var m = h0.match(cardRe(urlOf(kind, next.slug)));
        if (!m) throw new Error('Page non reconnue (carte ' + next.name + ')');
        h0 = h0.replace(m[0], function () { return card + m[0]; });
      } else {
        var bb = blockEnd(h0, '<div class="themes">');
        h0 = h0.slice(0, bb.end) + card + h0.slice(bb.end);
      }
      pages[parent] = h0;
      var tpl = shells['cat:' + kind];
      var map = { NAME: n, INTRO: escText(r.intro || r.caption) };
      if (kind === 'car' || kind === 'insp') map.MORE = moreBtns(kind, slug, d.galleries);
      pages[pathOf(kind, slug)] = fill(tpl, map);
      out.slug = slug; out.url = urlOf(kind, slug); out.gal = noPics(kind) ? null : gkey; out.row = r;
    } else {   // del: only an empty category
      var row2 = list.filter(function (x) { return x.slug === op.slug; })[0];
      if (!row2) throw new Error('Cette catégorie n’existe plus.');
      gkey = kind === 'insp' ? 'insp-' + op.slug : op.slug;
      var k = kind === 'blog' ? d.posts.filter(function (p) { return (p.section || 'blog') === 'blog' && (p.category || 'misc') === op.slug; }).length
        : kind === 'vid' ? videosIn(d.videos, op.slug).length
        : itemsOf(d.galleries, gkey).length;
      if (k) throw new Error('Cette catégorie n’est pas vide : déplace ou supprime d’abord ce qu’elle contient.');
      if (list.length < 2) throw new Error('Il faut garder au moins une catégorie ici.');
      list.splice(list.indexOf(row2), 1);
      setCats(cats);
      if (!noPics(kind)) delete d.galleries[gkey];
      pages[parent] = rep(pages[parent], cardRe(urlOf(kind, op.slug)), '', 'carte ' + row2.name);
      out.del.push(pathOf(kind, op.slug));
      delete pages[pathOf(kind, op.slug)];
    }
    // the other pages of the same kind list their siblings
    if (kind === 'car' || kind === 'insp') {
      siblings(kind, cats).forEach(function (p) {
        if (!pages[p] || p === pathOf(kind, out.slug)) return;
        var sl = p.split('/').slice(-2)[0];
        pages[p] = setBlock(pages[p], MORE_OPEN[kind], moreBtns(kind, sl, d.galleries));
      });
    }
    sortHubs(pages, d.galleries, d.posts, d.videos);
    recount(kind, pages);
    return out;
  }

  // Is this picture still shown somewhere (another gallery, an article)?
  function used(d, src) {
    var yes = d.posts.some(function (p) { return p.image === src; }) || src === SECTIONS.deen.img;
    Object.keys(d.galleries).forEach(function (k) {
      if (!yes) yes = itemsOf(d.galleries, k).some(function (it) { return it.src === src; });
    });
    return yes;
  }
  function altFor(it, art) {
    var who = 'AI-generated ' + (art ? 'artwork' : 'caricature') + ', idea by ' + AUTHOR;
    return it.title ? who + ': ' + it.title : who;
  }
  function autoAlt(alt) { return !alt || /^AI-generated (artwork|caricature|image), idea by /.test(alt); }

  var pure = {
    esc: esc, thumb: thumb, fdate: fdate, setBlock: setBlock, THEMES: THEMES, COLLS: COLLS, INSP: INSP, BCATS: BCATS, VCATS: VCATS, vidCat: vidCat, SECTIONS: SECTIONS,
    insertByDate: insertByDate, sortSections: sortSections, orderPaths: orderPaths, nowStamp: nowStamp, galPaths: galPaths, regenGal: regenGal, videoPaths: videoPaths, regenVideos: regenVideos,
    postPaths: postPaths, regenPosts: regenPosts, fillShell: fillShell, used: used, cell: cell, listItem: listItem,
    setCats: setCats, structPaths: structPaths, structApply: structApply, takenSlugs: takenSlugs, pathOf: pathOf, urlOf: urlOf,
    PAGES: PAGES, HUBS: HUBS, KINDS: KINDS, unesc: unesc, escText: escText
  };
  if (typeof window !== 'undefined') window.KBKPure = pure;
  if (isNode) { module.exports = pure; return; }

  // =====================================================================
  // 2. The screen « Modifier / Supprimer »
  // =====================================================================
  var K = window.KBK, BRANCH = 'main';
  var RAW = 'https://raw.githubusercontent.com/kbk93/kbk93.github.io/main';
  var D = null;            // { galleries, posts, videos } as on GitHub
  var S = { tab: 'images', gal: null, item: null, multi: false, picked: {}, list: 'blog:social', post: null, vid: null, vlist: '', busy: false };
  var root;

  function $(id) { return document.getElementById(id); }
  function h(s) { return esc(s == null ? '' : s); }
  function say(kind, text) {
    K.msg('manMsg', kind, text);
  }
  function galName(s) {
    var t = find(THEMES, s); if (t) return unesc(t[1]);
    var c = find(COLLS, s); if (c) return unesc(c[1]);
    var x = find(INSP, s); return x ? 'Inspirations · ' + unesc(x[2]) : s;
  }
  function isArt(s) { return !!find(COLLS, s); }
  function img(src) { return '<img src="' + h(thumb(src)) + '" alt="" loading="lazy" onerror="if(!this.dataset.r&&this.src.indexOf(\'/uploads/\')>0){this.dataset.r=1;this.src=\'' + RAW + '\'+this.src.replace(/^https?:\\/\\/[^\\/]+/,\'\')}">'; }
  function stamp() {
    var d = new Date(), p = K.pad;
    return { folder: 'uploads/' + d.getFullYear() + '/' + p(d.getMonth() + 1) + '/',
      s: '' + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + '-' + p(d.getHours()) + p(d.getMinutes()) + p(d.getSeconds()) };
  }
  function file(path, content) { return { path: path, mode: '100644', type: 'blob', content: content }; }
  function exists(path, head) {
    return K.gh('/contents/' + encodeURI(path) + '?ref=' + head, null, 2).then(function () { return true; }, function () { return false; });
  }

  // ---------- one action = one commit ----------
  // job.run(d) changes d and says what moved: { gal: [slugs], posts, videos, bodies, md, drop: [srcs], del: [paths] }
  function commit(job) {
    var status = function (t) { say('info', t); }, blobEntries = [];
    S.busy = true; K.holdOn(); render();
    function attempt(tries) {
      var head, baseTree, d;
      status('Envoi vers le site…');
      return K.gh('/git/ref/heads/' + BRANCH).then(function (ref) {
        head = ref.object.sha;
        return K.gh('/git/commits/' + head);
      }).then(function (c) {
        baseTree = c.tree.sha;
        return Promise.all(['galleries', 'posts', 'videos', 'categories'].map(function (n) { return K.readText('build/data/' + n + '.json', head); }));
      }).then(function (t) {
        d = { galleries: JSON.parse(t[0]), posts: JSON.parse(t[1]), videos: JSON.parse(t[2]) };
        d.cats = JSON.parse(t[3]); setCats(d.cats);
        var ch = job.run(d) || {}, paths = [];
        if (ch.gal) paths = paths.concat(galPaths(ch.gal));
        if (ch.posts) paths = paths.concat(postPaths(), ['build/data/shell.json']);
        if (ch.videos) paths = paths.concat(videoPaths());
        paths = uniq(paths.concat(orderPaths()));
        return Promise.all(paths.map(function (p) { return K.readText(p, head); })).then(function (texts) {
          var pages = {}, orig = {};
          paths.forEach(function (p, i) { pages[p] = orig[p] = texts[i]; });
          var shells = null;
          if (ch.posts) { shells = JSON.parse(pages['build/data/shell.json']); delete pages['build/data/shell.json']; }
          if (ch.gal) regenGal(d.galleries, ch.gal, pages);
          if (ch.posts) regenPosts(d.posts, pages, shells, ch.bodies || {});
          if (ch.videos) regenVideos(d.videos, pages);
          sortSections(d, pages);
          var entries = blobEntries.slice();
          Object.keys(pages).forEach(function (p) { if (pages[p] !== orig[p]) entries.push(file(p, pages[p])); });
          if (ch.gal) entries.push(file('build/data/galleries.json', JSON.stringify(d.galleries, null, 1)));
          if (ch.posts) entries.push(file('build/data/posts.json', JSON.stringify(d.posts, null, 1) + '\n'));
          if (ch.videos) entries.push(file('build/data/videos.json', JSON.stringify(d.videos, null, 1) + '\n'));
          var dels = (ch.del || []).slice();
          Object.keys(ch.bodies || {}).forEach(function (s) { entries.push(file('build/data/posts/' + s + '.html', ch.bodies[s] + '\n')); });
          Object.keys(ch.md || {}).forEach(function (s) {
            if (ch.md[s] != null) entries.push(file('build/data/posts/' + s + '.md', ch.md[s] + '\n'));
            else dels.push('build/data/posts/' + s + '.md');
          });
          // pictures shown nowhere any more are removed from the site (GitHub keeps them in its history)
          (ch.drop || []).forEach(function (src) { if (isUp(src) && !used(d, src)) dels.push(src.slice(1), thumb(src).slice(1)); });
          var written = {};
          entries.forEach(function (e) { written[e.path] = 1; });
          return Promise.all(uniq(dels).filter(function (p) { return !written[p]; }).map(function (p) {
            return exists(p, head).then(function (ok) { return ok ? { path: p, mode: '100644', type: 'blob', sha: null } : null; });
          })).then(function (x) { return entries.concat(x.filter(Boolean)); });
        });
      }).then(function (entries) {
        return K.gh('/git/trees', { method: 'POST', body: { base_tree: baseTree, tree: entries } });
      }).then(function (t) {
        return K.gh('/git/commits', { method: 'POST', body: { message: 'Admin: ' + job.message, tree: t.sha, parents: [head] } });
      }).then(function (c) {
        return K.moveRef(c.sha);
      }).then(function () { return d; }).catch(function (e) {
        if (e.status === 422 && tries > 0) return attempt(tries - 1);
        throw e;
      });
    }
    return (job.blobs && job.blobs.length ? K.uploadBlobs(job.blobs, status) : Promise.resolve([]))
      .then(function (b) { blobEntries = b; return attempt(2); })
      .then(function (d) {
        D = d; S.busy = false; K.letGo();
        if (job.after) job.after();
        render();
        say('ok', job.done + ' Visible sur le site d’ici 1 à 2 minutes.');
      }, function (e) {
        S.busy = false; K.letGo(); render();
        say('err', e.gone ? e.message : K.failText(e));
      });
  }
  // ---------- new / deleted categories and pages: one commit ----------
  // op: see structApply. md: the page text as typed (kept to edit it later).
  // Not « Admin: » in the message, so the news ticker announces the new page.
  function structCommit(op, status, blobs) {
    var blobEntries = [];
    function attempt(tries) {
      var head, baseTree, d, cats, res;
      status('Envoi vers le site…');
      return K.gh('/git/ref/heads/' + BRANCH).then(function (ref) {
        head = ref.object.sha;
        return K.gh('/git/commits/' + head);
      }).then(function (c) {
        baseTree = c.tree.sha;
        return Promise.all(['galleries', 'posts', 'videos', 'categories', 'shell'].map(function (n) { return K.readText('build/data/' + n + '.json', head); }));
      }).then(function (t) {
        d = { galleries: JSON.parse(t[0]), posts: JSON.parse(t[1]), videos: JSON.parse(t[2]) };
        cats = JSON.parse(t[3]);
        ['caricatures', 'arts', 'inspirations', 'articles', 'videos', 'pages'].forEach(function (k) { cats[k] = cats[k] || []; });
        setCats(cats);
        var shells = JSON.parse(t[4]), paths = structPaths(op, cats), LK = window.KBKLinks;
        // the page Links keeps its cards (manage/links.js) when its text changes
        return (op.kind === 'page' && op.act !== 'del' && LK && LK.isPage(op.hub, op.slug)
          ? LK.readAll(head).then(function (v) { return LK.block(v.links, v.cats); }) : Promise.resolve('')).then(function (l) { d.links = l; return Promise.all(paths.map(function (p) { return K.readText(p, head); })); }).then(function (texts) {
          var pages = {}, orig = {};
          paths.forEach(function (p, i) { pages[p] = orig[p] = texts[i]; });
          var galBefore = JSON.stringify(d.galleries);
          res = structApply(op, cats, d, pages, shells);
          sortSections(d, pages);
          var entries = blobEntries.slice();
          Object.keys(pages).forEach(function (p) { if (pages[p] !== orig[p]) entries.push(file(p, pages[p])); });
          entries.push(file('build/data/categories.json', JSON.stringify(cats, null, 1)));
          if (JSON.stringify(d.galleries) !== galBefore) entries.push(file('build/data/galleries.json', JSON.stringify(d.galleries, null, 1)));
          if (op.kind === 'page' && op.act !== 'del') {
            entries.push(file('build/data/pages/' + res.slug + '.html', op.body + '\n'));
            entries.push(file('build/data/pages/' + res.slug + '.md', (op.md || '') + '\n'));
          }
          var written = {};
          entries.forEach(function (e) { written[e.path] = 1; });
          return Promise.all(uniq(res.del).filter(function (p) { return !written[p]; }).map(function (p) {
            return exists(p, head).then(function (ok) { return ok ? { path: p, mode: '100644', type: 'blob', sha: null } : null; });
          })).then(function (x) { return entries.concat(x.filter(Boolean)); });
        });
      }).then(function (entries) {
        return K.gh('/git/trees', { method: 'POST', body: { base_tree: baseTree, tree: entries } });
      }).then(function (t) {
        var what = op.kind === 'page' ? 'page « ' + (op.title || op.slug) + ' » (' + HUBS[op.hub][0] + ')'
          : KINDS[op.kind].label + ' · ' + (op.name || op.slug);
        var verb = op.act === 'add' ? 'Ajout : ' : op.act === 'del' ? 'Suppression : ' : 'Modification : ';
        return K.gh('/git/commits', { method: 'POST', body: { message: verb + what, tree: t.sha, parents: [head] } });
      }).then(function (c) {
        return K.moveRef(c.sha);
      }).then(function () { res.cats = cats; res.d = d; return res; }).catch(function (e) {
        if (e.status === 422 && tries > 0) return attempt(tries - 1);
        throw e;
      });
    }
    return (blobs && blobs.length ? K.uploadBlobs(blobs, status) : Promise.resolve([]))
      .then(function (b) { blobEntries = b; return attempt(2); });
  }
  function readCats() {
    return K.readText('build/data/categories.json', BRANCH).then(function (t) { var c = JSON.parse(t); setCats(c); return c; });
  }

  function gone(what) { var e = new Error(what + ' n’existe plus sur le site (déjà supprimé ?). Recharge la liste.'); e.gone = true; return e; }

  // ---------- loading ----------
  function fetchData() {
    return Promise.all(['galleries', 'posts', 'videos', 'categories'].map(function (n) { return K.readText('build/data/' + n + '.json', BRANCH); }))
      .then(function (t) {
        D = { galleries: JSON.parse(t[0]), posts: JSON.parse(t[1]), videos: JSON.parse(t[2]), cats: JSON.parse(t[3]) };
        setCats(D.cats);
        D.posts.forEach(function (p) { p.section = p.section || 'blog'; });
        return D;
      });
  }
  function load() {
    say('info', 'Chargement de ce qui est en ligne…');
    root.innerHTML = '';
    return fetchData().then(function () { say(); render(); }, function (e) { say('err', K.failText(e)); root.innerHTML = '<button class="btn" type="button" data-a="reload">Réessayer</button>'; });
  }

  // ---------- drawing ----------
  function render() {
    if (!D) return;
    ['images', 'articles', 'videos', 'struct'].forEach(function (t) { $('mt-' + t).classList.toggle('on', S.tab === t); });
    var out = S.tab === 'struct' ? (S.pg ? pageEdit() : structList()) : S.tab === 'images' ? (S.item ? imageEdit() : S.gal ? imageGrid() : imageCats())
      : S.tab === 'articles' ? (S.post ? postEdit() : postList())
      : (S.vid ? videoEdit() : videoList());
    root.innerHTML = out;
    root.classList.toggle('busy', S.busy);
    Array.prototype.forEach.call(root.querySelectorAll('button, input, select, textarea, [contenteditable]'), function (x) {
      if (S.busy) { if (x.isContentEditable) x.contentEditable = 'false'; else x.disabled = true; }
    });
    if (S.tab === 'images' && S.item) { var cur = itemsOf(D.galleries, S.gal).filter(function (x) { return x.src === S.item; })[0]; if (cur) loadNote(cur); }
    if (S.tab === 'articles' && S.post && S.post.body != null) fillPostEditor();
    if (S.tab === 'struct' && S.pg && S.pg.md != null && $('pBody') && !$('pBody').value) $('pBody').value = S.pg.md;
  }
  function crumb(parts) {
    return '<nav class="crumbs">' + parts.map(function (p, i) {
      return i < parts.length - 1 ? '<button type="button" class="link" data-a="' + p[1] + '">' + h(p[0]) + '</button> › ' : '<b>' + h(p[0]) + '</b>';
    }).join('') + '</nav>';
  }
  function chip(label, count, act, val, on) {
    return '<button type="button" class="chip' + (on ? ' on' : '') + '" data-a="' + act + '" data-v="' + h(val) + '">' + label +
      (count != null ? ' <small>' + count + '</small>' : '') + '</button>';
  }

  // ----- images -----
  function imageCats() {
    var g = D.galleries;
    return crumb([['Images', '']]) +
      '<p class="sub">Choisis où se trouve l’image à modifier ou supprimer.</p>' +
      '<div class="box"><p class="group">Caricatures</p><div class="chips">' +
      THEMES.map(function (t) { return chip(t[1], itemsOf(g, t[0]).length, 'gal', t[0]); }).join('') +
      '</div><p class="group">Arts · collections</p><div class="chips">' +
      COLLS.map(function (c) { return chip(c[1], itemsOf(g, c[0]).length, 'gal', c[0]); }).join('') +
      '</div><p class="group">Arts · inspirations (trouvées en ligne)</p><div class="chips">' +
      INSP.map(function (x) { return chip(x[2], itemsOf(g, x[0]).length, 'gal', x[0]); }).join('') + '</div></div>';
  }
  function imageGrid() {
    var items = itemsOf(D.galleries, S.gal), n = Object.keys(S.picked).length;
    var top = crumb([['Images', 'home'], [galName(S.gal), '']]) +
      '<div class="bar"><span class="small">' + items.length + ' image' + (items.length > 1 ? 's' : '') + ', la plus récente en premier</span>' +
      (items.length ? '<button type="button" class="link" data-a="multi">' + (S.multi ? 'Terminer la sélection' : 'Sélectionner plusieurs') + '</button>' : '') + '</div>' +
      '<p class="sub">' + (S.multi ? 'Touche les images à déplacer ou supprimer.' : 'Touche une image pour la modifier, la remplacer, la déplacer ou la supprimer.') + '</p>';
    if (!items.length) return top + '<div class="box"><p class="small">Aucune image ici pour l’instant.</p></div>';
    var gridH = '<div class="mgrid">' + items.map(function (it, i) {
      var on = S.picked[it.src];
      return '<button type="button" class="tile' + (on ? ' on' : '') + '" data-a="item" data-v="' + h(it.src) + '">' + img(it.src) +
        '<span class="num">' + (i + 1) + '</span>' + (S.multi ? '<span class="tick">' + (on ? '✓' : '') + '</span>' : '') + '</button>';
    }).join('') + '</div>';
    var sel = '';
    if (S.multi) {
      sel = '<div class="selbar"><b>' + n + ' sélectionnée' + (n > 1 ? 's' : '') + '</b>' +
        (n ? '<div class="row">' + moveSelect('mvMany') + '<button type="button" class="btn2" data-a="moveMany">Déplacer</button></div>' +
          confirmBtn('delMany', 'Supprimer les ' + n, 'Oui, supprimer ' + (n > 1 ? 'ces ' + n + ' images' : 'cette image')) : '<span class="small">Touche des images</span>') + '</div>';
    }
    return top + gridH + sel;
  }
  function moveSelect(id) {
    var opt = function (s, n) { return s === S.gal ? '' : '<option value="' + s + '">' + n + '</option>'; };
    return '<select id="' + id + '"><option value="">Déplacer vers…</option><optgroup label="Caricatures">' +
      THEMES.map(function (t) { return opt(t[0], t[1]); }).join('') + '</optgroup><optgroup label="Arts">' +
      COLLS.map(function (c) { return opt(c[0], c[1]); }).join('') + '</optgroup><optgroup label="Inspirations">' +
      INSP.map(function (x) { return opt(x[0], x[2]); }).join('') + '</optgroup></select>';
  }
  var confirming = null;
  function confirmBtn(act, label, sure) {
    if (confirming === act) {
      return '<div class="sure"><p>Tu es sûr ? Ce sera retiré du site.</p><button type="button" class="btn danger" data-a="' + act + '">' + sure +
        '</button><button type="button" class="link" data-a="nosure">Annuler</button></div>';
    }
    return '<button type="button" class="btn danger outline" data-a="ask" data-v="' + act + '">' + label + '</button>';
  }
  // Notes under the pictures: written by a free AI on GitHub (branch caricature-notes);
  // a note typed here is kept in galleries.json ("note") and wins. "-" = no note.
  var NOTES = null, NOTES_URL = 'https://raw.githubusercontent.com/kbk93/kbk93.github.io/caricature-notes/notes.json';
  function loadNote(it) {
    var el = $('mNote');
    if (!el) return;
    el.addEventListener('input', function () { $('mNoteN').textContent = el.value.length + ' / 500'; });
    if (it.note) return;
    (NOTES ? Promise.resolve(NOTES) : fetch(NOTES_URL, { cache: 'no-cache' }).then(function (r) { return r.json(); })).then(function (n) {
      NOTES = n;
      if (S.item !== it.src || !el.isConnected || el.value || !n[it.src]) return;
      el.value = el.dataset.auto = n[it.src];
      $('mNoteN').textContent = el.value.length + ' / 500';
    }).catch(function () {});
  }
  var repl = null; // { file, preview }
  function imageEdit() {
    var items = itemsOf(D.galleries, S.gal), i = -1;
    items.forEach(function (x, k) { if (x.src === S.item) i = k; });
    if (i < 0) { S.item = null; return imageGrid(); }
    var it = items[i];
    return crumb([['Images', 'home'], [galName(S.gal), 'back'], ['Image ' + (i + 1), '']]) +
      '<div class="box"><div class="hero">' + '<img src="' + h(isUp(it.src) ? it.src : it.src + '?w=800') + '" alt="">' + '</div>' +
      '<p class="group">Texte</p>' +
      '<label for="mTitle">Titre</label><input type="text" id="mTitle" dir="auto" value="' + h(it.title || '') + '">' +
      '<label for="mCap">Légende</label><textarea id="mCap" dir="auto">' + h(it.caption || '') + '</textarea>' +
      (find(THEMES, S.gal) || find(COLLS, S.gal) || find(INSP, S.gal) ? '<label for="mNote">Note sous l’image <span id="mNoteN">' + (it.note || '').length + ' / 500</span></label>' +
        '<textarea id="mNote" dir="auto" maxlength="500" rows="6">' + h(it.note || '') + '</textarea>' +
        '<p class="small">Écrite toute seule quelques minutes après la publication. Corrige-la ici si tu veux ; vide = automatique, « - » = pas de note.</p>' : '') +
      (find(COLLS, S.gal) ? '<label for="mStyle">Style (cartel du Museum)</label><input type="text" id="mStyle" dir="auto" maxlength="40" value="' + h(it.style || '') + '">' +
        '<label for="mTheme">Thème (cartel du Museum)</label><input type="text" id="mTheme" dir="auto" maxlength="40" value="' + h(it.theme || '') + '">' +
        '<p class="small">Vide = rempli tout seul.</p>' : '') +
      '<button type="button" class="btn" data-a="saveItem">Enregistrer le texte</button></div>' +

      '<div class="box"><p class="group">Remplacer l’image</p>' +
      (repl ? '<div class="cover"><img src="' + repl.preview + '" alt=""><div><button type="button" class="btn2" data-a="doRepl">Remplacer par celle-ci</button><br>' +
        '<button type="button" class="link" data-a="noRepl">Annuler</button></div></div>'
        : '<label class="pick">Choisir la nouvelle image<input type="file" id="mRepl" accept="image/*"></label>') +
      '<p class="small">Le titre et la légende restent les mêmes.</p></div>' +

      '<div class="box"><p class="group">Place</p>' +
      '<label>Position : ' + (i + 1) + ' sur ' + items.length + '</label><div class="row">' +
      '<button type="button" class="btn2" data-a="pos" data-v="first"' + (i === 0 ? ' disabled' : '') + '>⇈ En premier</button>' +
      '<button type="button" class="btn2" data-a="pos" data-v="up"' + (i === 0 ? ' disabled' : '') + '>↑ Avant</button>' +
      '<button type="button" class="btn2" data-a="pos" data-v="down"' + (i === items.length - 1 ? ' disabled' : '') + '>↓ Après</button></div>' +
      '<p class="small">La première image sert aussi d’image à la carte de ' + h(galName(S.gal)) + '.</p>' +
      '<label style="margin-top:12px">Changer de catégorie</label><div class="row">' + moveSelect('mvOne') +
      '<button type="button" class="btn2" data-a="moveOne">Déplacer</button></div></div>' +

      '<div class="box zone"><p class="group">Supprimer</p>' + confirmBtn('delItem', 'Supprimer cette image', 'Oui, supprimer cette image') + '</div>';
  }

  // ----- categories and pages -----
  function structList() {
    var g = D.galleries, c = D.cats;
    function rows(kind, list, count) {
      return '<div class="mlist">' + list.map(function (x) {
        var k = count(x), id = 'delCat|' + kind + '|' + x.slug;
        return '<div class="row-item srow"><span><b>' + h(x.name) + '</b><small>' + (k ? k + ' élément' + (k > 1 ? 's' : '') : 'vide') + ' · ' +
          '<a href="' + urlOf(kind, x.slug) + '" target="_blank" rel="noopener">voir</a></small></span>' +
          (k ? '<span class="small">Vide-la pour la supprimer</span>' : confirmBtn(id, 'Supprimer', 'Oui, supprimer « ' + h(x.name) + ' »')) + '</div>';
      }).join('') + '</div>';
    }
    var nPosts = function (x) { return D.posts.filter(function (p) { return p.section === 'blog' && (p.category || 'misc') === x.slug; }).length; };
    return crumb([['Catégories & pages', '']]) +
      '<p class="sub">Une catégorie se supprime seulement quand elle est vide. Pour en créer une : le bouton + › Catégorie ou page.</p>' +
      '<div class="box"><p class="group">Pages</p>' + (c.pages.length ? '<div class="mlist">' + c.pages.map(function (x) {
        return '<button type="button" class="row-item srow" data-a="pg" data-v="' + h(x.hub + '/' + x.slug) + '"><span><b dir="auto">' + h(x.title) + '</b><small>' +
          HUBS[x.hub][0] + ' · /' + h(x.hub + '/' + x.slug) + '/</small></span><span class="small">Modifier ›</span></button>';
      }).join('') + '</div>' : '<p class="small">Aucune page créée dans l’appli pour l’instant.</p>') + '</div>' +
      '<div class="box"><p class="group">Caricatures · thèmes</p>' + rows('car', c.caricatures, function (x) { return itemsOf(g, x.slug).length; }) +
      '<p class="group">Arts · collections</p>' + rows('art', c.arts, function (x) { return itemsOf(g, x.slug).length; }) +
      '<p class="group">Arts · inspirations</p>' + rows('insp', c.inspirations, function (x) { return itemsOf(g, 'insp-' + x.slug).length; }) +
      '<p class="group">Articles · catégories</p>' + rows('blog', c.articles, nPosts) +
      '<p class="group">My videos · thèmes</p>' + rows('vid', c.videos || [], function (x) { return videosIn(D.videos, x.slug).length; }) + '</div>';
  }
  function curPage() { return S.pg ? D.cats.pages.filter(function (x) { return x.slug === S.pg.slug && x.hub === S.pg.hub; })[0] : null; }
  function pageEdit() {
    var x = curPage();
    if (!x) { S.pg = null; return structList(); }
    var head = crumb([['Catégories & pages', 'home'], [x.title, '']]) +
      '<p class="sub"><a href="' + urlOf('page', x.slug, x.hub) + '" target="_blank" rel="noopener">benkhalifa.tn' + urlOf('page', x.slug, x.hub) + '</a></p>';
    if (S.pg.md == null) return head + '<div class="box"><p class="small">Chargement du texte…</p></div>';
    return head + (window.KBKLinks && window.KBKLinks.isPage(x.hub, x.slug) ? '<div class="box"><p class="small" style="margin-top:0">Les cartes de cette page se gèrent à part.</p><button type="button" class="btn2" data-a="links">Gérer les liens</button></div>' : '') +
      '<div class="box"><label for="pTitle">Titre</label><input type="text" id="pTitle" dir="auto" value="' + h(S.pg.title) + '">' +
      '<label for="pSum">Phrase de la carte</label><textarea id="pSum" dir="auto">' + h(S.pg.summary) + '</textarea>' +
      '<label for="pBody">Texte</label><div class="help">Ligne vide = nouveau paragraphe.<br><code>## </code> titre de partie · <code>&gt; </code> citation · <code>- </code> liste<br>' +
      '<code>**gras**</code> · <code>*italique*</code> · <code>[texte](https://lien)</code></div>' +
      '<textarea id="pBody" dir="auto" style="min-height:300px"></textarea>' +
      '<button type="button" class="aibtn" data-ai="pgedit">✦ M’aider à écrire</button>' +
      '<button type="button" class="btn" data-a="savePg">Enregistrer la page</button></div>' +
      '<div class="box zone"><p class="group">Supprimer</p>' + confirmBtn('delPg', 'Supprimer cette page', 'Oui, supprimer cette page') + '</div>';
  }
  function keepPgInputs() {
    if (S.tab === 'struct' && S.pg && $('pTitle')) { S.pg.title = $('pTitle').value; S.pg.summary = $('pSum').value; S.pg.md = $('pBody').value; }
  }
  function struct(op, done, after) {
    S.busy = true; K.holdOn(); render();
    return structCommit(op, function (t) { say('info', t); }).then(function (res) {
      D.cats = res.cats; D.galleries = res.d.galleries; setCats(D.cats);
      S.busy = false; K.letGo(); confirming = null;
      if (after) after(res);
      render();
      say('ok', done + ' Visible sur le site d’ici 1 à 2 minutes.');
    }, function (e) {
      S.busy = false; K.letGo(); render();
      say('err', /vide|existe plus|au moins une|non reconnue/.test(e.message) ? e.message : K.failText(e));
    });
  }

  // ----- articles -----
  function listKey(p) { return p.section === 'deen' ? 'deen' : 'blog:' + (p.category || 'misc'); }
  function postList() {
    var count = function (k) { return D.posts.filter(function (p) { return listKey(p) === k; }).length; };
    var list = D.posts.filter(function (p) { return listKey(p) === S.list; });
    return crumb([['Articles', '']]) +
      '<div class="box"><p class="group">Articles</p><div class="chips">' +
      BCATS.map(function (c) { return chip(c[1], count('blog:' + c[0]), 'list', 'blog:' + c[0], S.list === 'blog:' + c[0]); }).join('') +
      '</div><p class="group">Page</p><div class="chips">' + chip('<span lang="ar">' + DEEN_NAME + '</span>', count('deen'), 'list', 'deen', S.list === 'deen') + '</div></div>' +
      (list.length ? '<div class="mlist">' + list.map(function (p) {
        var t = postThumb(p);
        return '<button type="button" class="row-item" data-a="post" data-v="' + h(p.slug) + '">' + (t ? '<img src="' + h(t) + '" alt="" loading="lazy">' : '<span class="noimg"></span>') +
          '<span><b dir="auto">' + h(p.title) + '</b><small>' + fdate(p.date) + '</small></span></button>';
      }).join('') + '</div>' : '<div class="box"><p class="small">Aucun article ici.</p></div>');
  }
  function curPost() { return S.post ? D.posts.filter(function (p) { return p.slug === S.post.slug; })[0] : null; }
  function postEdit() {
    var p = curPost(), E = S.post;
    if (!p) { S.post = null; return postList(); }
    var where = E.sec === 'deen' ? DEEN_NAME : 'Articles · ' + find(BCATS, E.cat)[1];
    var head = crumb([['Articles', 'home'], [p.section === 'deen' ? DEEN_NAME : find(BCATS, p.category || 'misc')[1], 'back'], ['Modifier', '']]) +
      '<p class="sub" dir="auto"><a href="' + postUrl(p) + '" target="_blank" rel="noopener">' + h(p.title) + '</a></p>';
    if (E.body == null) return head + '<div class="box"><p class="small">Chargement du texte…</p></div>';
    var coverNow = E.cover === 'new' ? E.newCover.preview : E.cover === 'none' ? '' : (p.image ? (isUp(p.image) ? thumb(p.image) : p.image + '?w=400') : '');
    return head +
      '<div class="box"><p class="group">Où ?</p><div class="chips">' +
      chip('Articles', null, 'esec', 'blog', E.sec === 'blog') + chip('<span lang="ar">' + DEEN_NAME + '</span>', null, 'esec', 'deen', E.sec === 'deen') + '</div>' +
      (E.sec === 'blog' ? '<label style="margin-top:10px">Catégorie</label><div class="chips">' +
        BCATS.map(function (c) { return chip(c[1], null, 'ecat', c[0], E.cat === c[0]); }).join('') + '</div>' : '') +
      '<p class="small">Il sera rangé dans : <b>' + where + '</b></p>' +
      '<label style="margin-top:10px">Signature</label><div class="chips">' + chip(E.sec === 'blog' ? 'Claude · idée de Karim' : 'Karim', null, 'eby', '-', !E.by || (E.by === 'me' && E.sec === 'deen')) +
      chip('IA · idée de Karim', null, 'eby', 'ai', E.by === 'ai') + (E.sec === 'blog' ? chip('Karim', null, 'eby', 'me', E.by === 'me') : '') + '</div></div>' +

      '<div class="box"><p class="group">Titre et résumé</p>' +
      '<label for="eTitle">Titre</label><input type="text" id="eTitle" dir="auto" value="' + h(E.title) + '">' +
      '<label for="eExc">Résumé <span class="small">(facultatif)</span></label><textarea id="eExc" dir="auto">' + h(E.excerpt) + '</textarea></div>' +

      '<div class="box"><p class="group">Image de couverture</p><div class="cover">' +
      (coverNow ? '<img src="' + h(coverNow) + '" alt="">' : '<span class="noimg big"></span>') + '<div>' +
      '<label class="link" style="display:inline;font-weight:400">' + (coverNow ? 'Changer l’image' : 'Ajouter une image') + '<input type="file" id="eCover" accept="image/*" class="hidden"></label><br>' +
      (coverNow ? '<button type="button" class="link" data-a="ecoverNone">Retirer l’image</button>' : '') +
      (E.cover !== 'keep' ? '<br><button type="button" class="link" data-a="ecoverKeep">Annuler ce changement</button>' : '') +
      '</div></div></div>' +

      '<div class="box"><p class="group">Texte</p>' +
      (E.md != null
        ? '<div class="help">Ligne vide = nouveau paragraphe.<br><code>## </code> titre de partie · <code>&gt; </code> citation, verset · <code>- </code> liste<br>' +
          '<code>**gras**</code> · <code>*italique*</code> · <code>[texte](https://lien)</code></div>' +
          '<textarea id="eBody" dir="auto"></textarea><button type="button" class="aibtn" data-ai="edit">✦ M’aider à écrire</button> <button type="button" class="link" data-a="eprev">Voir l’aperçu</button><div id="ePrev" class="preview hidden"></div>'
        : '<p class="help">Touche le texte ci-dessous et corrige-le directement, comme dans un document.</p><div id="eRich" class="rich" contenteditable="true"></div>') +
      '</div>' +
      '<button type="button" class="btn" data-a="savePost">Enregistrer les modifications</button>' +
      '<div class="box zone" style="margin-top:16px"><p class="group">Supprimer</p>' + confirmBtn('delPost', 'Supprimer cet article', 'Oui, supprimer cet article') + '</div>';
  }
  var FIG = /^\s*<figure class="post-img">[\s\S]*?<\/figure>\s*/;
  function fillPostEditor() {
    var E = S.post;
    if (E.md != null) { var t = $('eBody'); if (t) t.value = E.mdNow; }
    else { var r = $('eRich'); if (r) { r.innerHTML = E.richNow; E.richNow = r.innerHTML; } }
  }
  function keepPostInputs() {
    var E = S.post; if (!E || E.body == null) return;
    if ($('eTitle')) E.title = $('eTitle').value;
    if ($('eExc')) E.excerpt = $('eExc').value;
    if ($('eBody')) E.mdNow = $('eBody').value;
    if ($('eRich')) E.richNow = $('eRich').innerHTML;
  }
  function openPost(slug) {
    var p = D.posts.filter(function (x) { return x.slug === slug; })[0];
    if (!p) return;
    S.post = { slug: slug, sec: p.section, cat: p.category || 'misc', title: p.title, excerpt: p.excerpt || '', by: p.by || '', cover: 'keep', body: null, md: null, dirty: false };
    confirming = null; render();
    var E = S.post;
    Promise.all([K.readText('build/data/posts/' + slug + '.html', BRANCH),
      K.readText('build/data/posts/' + slug + '.md', BRANCH).catch(function () { return null; })])
      .then(function (t) {
        if (S.post !== E) return;
        E.body = t[0].replace(/\s+$/, '');
        var fm = FIG.exec(E.body);
        E.fig = fm ? fm[0].trim() : '';
        E.inner = fm ? E.body.slice(fm[0].length) : E.body;
        E.md = t[1] == null ? null : t[1].replace(/\s+$/, '');
        E.mdNow = E.md; E.richNow = E.inner;
        render();
      }, function (e) { say('err', K.failText(e)); });
  }
  // what the visual editor gives back, without the clutter browsers add
  function cleanRich(html) {
    var box = document.createElement('div'); box.innerHTML = html;
    Array.prototype.forEach.call(box.querySelectorAll('[style]'), function (x) { x.removeAttribute('style'); });
    Array.prototype.forEach.call(box.querySelectorAll('font, span:not([class]):not([lang]):not([dir]):not([translate])'), function (x) {
      while (x.firstChild) x.parentNode.insertBefore(x.firstChild, x); x.parentNode.removeChild(x);
    });
    Array.prototype.forEach.call(box.children, function (x) {
      if (x.tagName === 'DIV' && !x.className) { var p = document.createElement('p'); p.setAttribute('dir', 'auto'); p.innerHTML = x.innerHTML; box.replaceChild(p, x); }
    });
    Array.prototype.forEach.call(box.querySelectorAll('p, h2, h3, li'), function (x) {
      if (!x.textContent.trim() && !x.querySelector('img')) x.parentNode.removeChild(x);
    });
    return box.innerHTML.trim();
  }

  // ----- videos -----
  function videoList() {
    if (S.vlist && !find(VCATS, S.vlist)) S.vlist = '';
    var v = S.vlist ? videosIn(D.videos, S.vlist) : D.videos;
    return crumb([['Vidéos', '']]) + '<p class="sub">Touche une vidéo pour changer son titre, son thème, sa place, ou la supprimer.</p>' +
      '<div class="box"><p class="group">Thèmes</p><div class="chips">' + chip('Toutes', D.videos.length, 'vlist', '', !S.vlist) +
      VCATS.map(function (c) { return chip(c[1], videosIn(D.videos, c[0]).length, 'vlist', c[0], S.vlist === c[0]); }).join('') + '</div></div>' +
      (v.length ? '<div class="mlist">' + v.map(function (x) {
        return '<button type="button" class="row-item" data-a="vid" data-v="' + h(x.id) + '"><img src="https://i.ytimg.com/vi/' + h(x.id) + '/mqdefault.jpg" alt="" loading="lazy">' +
          '<span><b dir="auto">' + h(x.title) + '</b><small>' + find(VCATS, vidCat(x))[1] + ' · ' + fdate(x.date) + '</small></span></button>';
      }).join('') + '</div>' : '<div class="box"><p class="small">Aucune vidéo ici.</p></div>');
  }
  function videoEdit() {
    var x = D.videos.filter(function (y) { return y.id === S.vid; })[0];
    if (!x) { S.vid = null; return videoList(); }
    var cat = vidCat(x), v = videosIn(D.videos, cat), i = v.indexOf(x);   // its place inside its theme
    return crumb([['Vidéos', 'home'], ['Modifier', '']]) +
      '<div class="box"><div class="hero"><img src="https://i.ytimg.com/vi/' + h(x.id) + '/hqdefault.jpg" alt=""></div>' +
      '<p class="group">Texte</p><label for="vEdT">Titre</label><input type="text" id="vEdT" dir="auto" value="' + h(x.title) + '">' +
      '<label><input type="checkbox" id="vEdS"' + (x.short ? ' checked' : '') + '> Vidéo verticale (Short)</label>' +
      '<label for="vEdC">Thème</label><select id="vEdC">' + VCATS.map(function (c) { return '<option value="' + h(c[0]) + '"' + (c[0] === cat ? ' selected' : '') + '>' + c[1] + '</option>'; }).join('') + '</select>' +
      '<button type="button" class="btn" data-a="saveVid" style="margin-top:12px">Enregistrer</button></div>' +
      '<div class="box"><p class="group">Place</p><label>Position dans ' + find(VCATS, cat)[1] + ' : ' + (i + 1) + ' sur ' + v.length + '</label><div class="row">' +
      '<button type="button" class="btn2" data-a="vpos" data-v="first"' + (i === 0 ? ' disabled' : '') + '>⇈ En premier</button>' +
      '<button type="button" class="btn2" data-a="vpos" data-v="up"' + (i === 0 ? ' disabled' : '') + '>↑ Avant</button>' +
      '<button type="button" class="btn2" data-a="vpos" data-v="down"' + (i === v.length - 1 ? ' disabled' : '') + '>↓ Après</button></div></div>' +
      '<div class="box zone"><p class="group">Supprimer</p>' + confirmBtn('delVid', 'Retirer cette vidéo du site', 'Oui, retirer cette vidéo') +
      '<p class="small">Elle reste sur YouTube.</p></div>';
  }

  // ---------- actions ----------
  function galItem(d, slug, src) {
    var items = itemsOf(d.galleries, slug);
    for (var i = 0; i < items.length; i++) if (items[i].src === src) return { items: items, i: i, it: items[i] };
    throw gone('Cette image');
  }
  function moveTo(slugFrom, srcs, to) {
    var n = srcs.length;
    commit({
      message: 'move ' + n + ' image' + (n > 1 ? 's' : '') + ' ' + slugFrom + ' → ' + to,
      run: function (d) {
        if (!d.galleries[to]) d.galleries[to] = { intro: [], items: [] };
        var moved = srcs.map(function (src) { var r = galItem(d, slugFrom, src); return r.it; });
        d.galleries[slugFrom].items = itemsOf(d.galleries, slugFrom).filter(function (it) { return srcs.indexOf(it.src) < 0; });
        moved.forEach(function (it) { if (autoAlt(it.alt)) it.alt = altFor(it, isArt(to)); });
        d.galleries[to].items = insertByDate(d.galleries[to].items, moved);
        return { gal: [slugFrom, to] };
      },
      after: function () { S.item = null; S.picked = {}; S.multi = false; S.gal = to; },
      done: (n > 1 ? n + ' images déplacées' : 'Image déplacée') + ' dans ' + galName(to) + '.'
    });
  }
  function act(a, v, el) {
    if (S.busy) return;
    var E = S.post;
    keepPostInputs();
    if (a !== 'ask' && a !== 'nosure') confirming = null;
    keepPgInputs();
    if (a.indexOf('delCat|') === 0) {
      var dc = a.split('|'), list0 = D.cats[KINDS[dc[1]].list], r0 = list0.filter(function (x) { return x.slug === dc[2]; })[0];
      return struct({ act: 'del', kind: dc[1], slug: dc[2], name: r0 ? r0.name : dc[2] }, 'Catégorie supprimée.');
    }
    switch (a) {
      case 'reload': return load();
      case 'links': K.setTop('pub'); K.setMode('links'); window.scrollTo(0, 0); return;
      case 'tab': S.pg = null; S.tab = v; S.item = null; S.post = null; S.vid = null; S.multi = false; S.picked = {}; repl = null; say(); return render();
      case 'home': S.pg = null; S.gal = null; S.item = null; S.post = null; S.vid = null; S.multi = false; S.picked = {}; repl = null; say(); return render();
      case 'back': S.item = null; S.post = null; repl = null; say(); return render();
      case 'ask': confirming = v; return render();
      case 'nosure': confirming = null; return render();
      // categories and pages
      case 'pg': {
        var hp = v.split('/'), row = D.cats.pages.filter(function (x) { return x.hub === hp[0] && x.slug === hp[1]; })[0];
        if (!row) return render();
        S.pg = { hub: row.hub, slug: row.slug, title: row.title, summary: row.summary || '', md: null };
        say(); window.scrollTo(0, 0); render();
        var pg = S.pg;
        return K.readText('build/data/pages/' + row.slug + '.md', BRANCH).then(function (t) { pg.md = t.replace(/\n$/, ''); }, function () { pg.md = ''; })
          .then(function () { if (S.pg === pg) render(); });
      }
      case 'savePg': {
        keepPgInputs();
        var P2 = S.pg, t2 = P2.title.trim(), md2 = P2.md.trim();
        if (!t2) return say('err', 'Il manque le titre.');
        if (!md2 && !(window.KBKLinks && window.KBKLinks.isPage(P2.hub, P2.slug))) return say('err', 'Il manque le texte.');
        return struct({ act: 'edit', kind: 'page', hub: P2.hub, slug: P2.slug, title: t2, summary: P2.summary.trim().replace(/\s+/g, ' '), body: K.toHtml(md2), md: md2 },
          'Page enregistrée.');
      }
      case 'delPg': {
        var P3 = S.pg;
        return struct({ act: 'del', kind: 'page', hub: P3.hub, slug: P3.slug, title: P3.title }, 'Page supprimée.', function () { S.pg = null; });
      }
      // images
      case 'gal': S.gal = v; S.item = null; S.multi = false; S.picked = {}; say(); window.scrollTo(0, 0); return render();
      case 'multi': S.multi = !S.multi; S.picked = {}; return render();
      case 'item':
        if (S.multi) { if (S.picked[v]) delete S.picked[v]; else S.picked[v] = 1; return render(); }
        S.item = v; repl = null; say(); window.scrollTo(0, 0); return render();
      case 'saveItem': {
        var src = S.item, gal = S.gal, title = $('mTitle').value.trim(), cap = $('mCap').value.trim();
        var nEl = $('mNote'), note = nEl ? nEl.value.trim() : null;
        if (nEl && note === (nEl.dataset.auto || '')) note = '';   // left as the AI wrote it
        var sEl = $('mStyle'), sty = sEl ? sEl.value.trim() : '', thm = sEl ? $('mTheme').value.trim() : '';
        return commit({
          message: galName(gal) + ' – edit “' + (title || 'image') + '”',
          run: function (d) {
            var it = galItem(d, gal, src).it;
            if (title !== (it.title || '') && autoAlt(it.alt)) { it.title = title; it.alt = altFor(it, isArt(gal)); }
            it.title = title; it.caption = cap;
            if (note) it.note = note; else if (note === '') delete it.note;
            if (sEl) [['style', sty], ['theme', thm]].forEach(function (x) { if (x[1]) it[x[0]] = x[1]; else delete it[x[0]]; });
            return { gal: [gal] };
          },
          done: 'Texte de l’image enregistré.'
        });
      }
      case 'noRepl': if (repl) URL.revokeObjectURL(repl.preview); repl = null; return render();
      case 'doRepl': {
        var src2 = S.item, gal2 = S.gal, f = repl.file, st = stamp(), blobs = [], newSrc;
        say('info', 'Préparation de l’image…');
        S.busy = true; render();
        return K.prepare(f).then(function (b) {
          S.busy = false;
          var it0 = galItem(D, gal2, src2).it;
          var base = st.folder + gal2 + '-' + st.s + (K.slugify(it0.title) ? '-' + K.slugify(it0.title) : '');
          blobs.push({ path: base + '.jpg', b64: b[0] }, { path: base + '-thumb.jpg', b64: b[1] });
          newSrc = '/' + base + '.jpg';
          commit({
            message: galName(gal2) + ' – replace “' + (it0.title || 'image') + '”', blobs: blobs,
            run: function (d) { galItem(d, gal2, src2).it.src = newSrc; return { gal: [gal2], drop: [src2] }; },
            after: function () { S.item = newSrc; if (repl) URL.revokeObjectURL(repl.preview); repl = null; },
            done: 'Image remplacée.'
          });
        }, function () { S.busy = false; render(); say('err', 'Cette image ne peut pas être lue. Essaie une autre.'); });
      }
      case 'pos': {
        var src3 = S.item, gal3 = S.gal;
        return commit({
          message: galName(gal3) + ' – reorder',
          run: function (d) {
            var r = galItem(d, gal3, src3), to = v === 'first' ? 0 : v === 'up' ? r.i - 1 : r.i + 1;
            to = Math.max(0, Math.min(r.items.length - 1, to));
            r.items.splice(r.i, 1); r.items.splice(to, 0, r.it);
            return { gal: [gal3] };
          },
          done: 'Place changée.'
        });
      }
      case 'moveOne': {
        var to1 = $('mvOne').value;
        if (!to1) return say('err', 'Choisis d’abord la catégorie de destination.');
        return moveTo(S.gal, [S.item], to1);
      }
      case 'moveMany': {
        var to2 = $('mvMany').value;
        if (!to2) return say('err', 'Choisis d’abord la catégorie de destination.');
        return moveTo(S.gal, Object.keys(S.picked), to2);
      }
      case 'delItem': case 'delMany': {
        var srcs = a === 'delItem' ? [S.item] : Object.keys(S.picked), gal4 = S.gal, n4 = srcs.length;
        return commit({
          message: galName(gal4) + ' – delete ' + n4 + ' image' + (n4 > 1 ? 's' : ''),
          run: function (d) {
            srcs.forEach(function (s) { galItem(d, gal4, s); });
            d.galleries[gal4].items = itemsOf(d.galleries, gal4).filter(function (it) { return srcs.indexOf(it.src) < 0; });
            return { gal: [gal4], drop: srcs };
          },
          after: function () { S.item = null; S.picked = {}; S.multi = false; },
          done: (n4 > 1 ? n4 + ' images supprimées' : 'Image supprimée') + ' de ' + galName(gal4) + '.'
        });
      }
      // articles
      case 'list': S.list = v; return render();
      case 'post': window.scrollTo(0, 0); say(); return openPost(v);
      case 'esec': E.sec = v; return render();
      case 'ecat': E.cat = v; return render();
      case 'eby': E.by = v === '-' ? '' : v; return render();
      case 'ecoverNone': if (E.newCover) URL.revokeObjectURL(E.newCover.preview); E.newCover = null; E.cover = 'none'; return render();
      case 'ecoverKeep': if (E.newCover) URL.revokeObjectURL(E.newCover.preview); E.newCover = null; E.cover = 'keep'; return render();
      case 'eprev': {
        var box = $('ePrev'), open = box.classList.toggle('hidden') === false;
        el.textContent = open ? 'Masquer l’aperçu' : 'Voir l’aperçu';
        if (open) box.innerHTML = '<h1 dir="auto">' + h($('eTitle').value) + '</h1>' + K.toHtml($('eBody').value);
        return;
      }
      case 'savePost': return savePost();
      case 'delPost': {
        var slug = E.slug, p0 = curPost();
        return commit({
          message: 'delete article – ' + p0.title,
          run: function (d) {
            var p = d.posts.filter(function (x) { return x.slug === slug; })[0];
            if (!p) throw gone('Cet article');
            d.posts = d.posts.filter(function (x) { return x !== p; });
            return { posts: true, drop: p.image ? [p.image] : [],
              del: [SECTIONS[p.section || 'blog'].path + '/' + slug + '/index.html', 'build/data/posts/' + slug + '.html', 'build/data/posts/' + slug + '.md'] };
          },
          after: function () { S.post = null; },
          done: 'Article supprimé.'
        });
      }
      // videos
      case 'vlist': S.vlist = v; return render();
      case 'vid': S.vid = v; say(); window.scrollTo(0, 0); return render();
      case 'saveVid': {
        var id = S.vid, t = $('vEdT').value.trim().replace(/\s+/g, ' '), sh = $('vEdS').checked, vc = $('vEdC').value;
        if (!t) return say('err', 'Il manque le titre.');
        return commit({
          message: 'video – edit ' + t,
          run: function (d) {
            var x = d.videos.filter(function (y) { return y.id === id; })[0];
            if (!x) throw gone('Cette vidéo');
            x.title = t; x.short = sh; x.category = vc; return { videos: true };
          },
          done: 'Vidéo enregistrée.'
        });
      }
      case 'vpos': {
        var id2 = S.vid;
        return commit({
          message: 'video – reorder',
          run: function (d) {
            var x = d.videos.filter(function (y) { return y.id === id2; })[0];
            if (!x) throw gone('Cette vidéo');
            // moved among the videos of its theme
            var same = videosIn(d.videos, vidCat(x)), i = same.indexOf(x), ref = same[v === 'first' ? 0 : v === 'up' ? i - 1 : i + 1];
            if (!ref || ref === x) return { videos: true };
            d.videos.splice(d.videos.indexOf(x), 1);
            d.videos.splice(d.videos.indexOf(ref) + (v === 'down' ? 1 : 0), 0, x);
            return { videos: true };
          },
          done: 'Place changée.'
        });
      }
      case 'delVid': {
        var id3 = S.vid;
        return commit({
          message: 'video – delete',
          run: function (d) {
            if (!d.videos.some(function (y) { return y.id === id3; })) throw gone('Cette vidéo');
            d.videos = d.videos.filter(function (y) { return y.id !== id3; }); return { videos: true };
          },
          after: function () { S.vid = null; },
          done: 'Vidéo retirée du site.'
        });
      }
    }
  }

  function savePost() {
    var E = S.post, p0 = curPost();
    var title = E.title.trim().replace(/\s+/g, ' '), excerpt = E.excerpt.trim().replace(/\s+/g, ' ');
    if (!title) return say('err', 'Il manque le titre.');
    var inner;
    if (E.md != null) {
      if (!E.mdNow.trim()) return say('err', 'Il manque le texte.');
      inner = K.toHtml(E.mdNow.trim());
    } else {
      inner = E.dirty ? cleanRich(E.richNow) : E.inner;
      if (!inner.replace(/<[^>]+>/g, '').trim()) return say('err', 'Il manque le texte.');
    }
    var blobs = [], newImg = null, prep = Promise.resolve(), fig = E.fig;
    if (E.cover === 'none') fig = '';
    if (E.cover === 'new') {
      S.busy = true; render(); say('info', 'Préparation de l’image…');
      prep = K.prepareCover(E.newCover.file).then(function (c) {
        var st = stamp(), f = st.folder + 'article-' + st.s + '-' + (K.slugify(title) || 'image').slice(0, 30);
        blobs.push({ path: f + '.jpg', b64: c.big }, { path: f + '-thumb.jpg', b64: c.thumb });
        newImg = '/' + f + '.jpg';
        fig = '<figure class="post-img"><img src="' + newImg + '" alt="' + esc(title) + '" width="' + c.w + '" height="' + c.h + '"></figure>';
        S.busy = false;
      });
    }
    var slug = E.slug, sec = E.sec, cat = E.cat, by = E.by, md = E.md != null ? E.mdNow.trim() : null, cover = E.cover;
    prep.then(function () {
      var body = fig ? fig + '\n' + inner : inner;
      commit({
        message: 'edit article – ' + title, blobs: blobs,
        run: function (d) {
          var p = d.posts.filter(function (x) { return x.slug === slug; })[0];
          if (!p) throw gone('Cet article');
          var oldSec = p.section || 'blog', oldImg = p.image || '', ch = { posts: true, bodies: {}, md: {}, drop: [], del: [] };
          p.title = title; p.excerpt = excerpt; p.section = sec;
          if (sec === 'blog') p.category = cat; else delete p.category;
          if (by && !(by === 'me' && sec === 'deen')) p.by = by; else delete p.by;
          if (cover === 'new') p.image = newImg;
          if (cover === 'none') p.image = '';
          if (cover !== 'keep' && oldImg) ch.drop.push(oldImg);
          if (oldSec !== sec) ch.del.push(SECTIONS[oldSec].path + '/' + slug + '/index.html');
          ch.bodies[slug] = body;
          if (md != null) ch.md[slug] = md;
          return ch;
        },
        after: function () {
          var p = curPost();
          if (E.newCover) URL.revokeObjectURL(E.newCover.preview);
          S.list = p ? listKey(p) : S.list;
          S.post = null; openPost(slug);
        },
        done: 'Article enregistré.'
      });
    }, function () { S.busy = false; render(); say('err', 'Cette image ne peut pas être lue. Essaie une autre.'); });
    return p0;
  }

  // ---------- wiring ----------
  function init() {
    root = $('manRoot');
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]');
      if (!b || !root.contains(b) || b.disabled) return;
      act(b.getAttribute('data-a'), b.getAttribute('data-v'), b);
    });
    root.addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === 'mRepl' && t.files[0]) { if (repl) URL.revokeObjectURL(repl.preview); repl = { file: t.files[0], preview: URL.createObjectURL(t.files[0]) }; render(); }
      if (t.id === 'eCover' && t.files[0]) {
        keepPostInputs();
        var E = S.post; if (E.newCover) URL.revokeObjectURL(E.newCover.preview);
        E.newCover = { file: t.files[0], preview: URL.createObjectURL(t.files[0]) }; E.cover = 'new'; render();
      }
    });
    root.addEventListener('input', function (e) { if (e.target.id === 'eRich') S.post.dirty = true; });
    ['images', 'articles', 'videos', 'struct'].forEach(function (t) {
      $('mt-' + t).addEventListener('click', function () { act('tab', t); });
    });
  }
  window.KBKManage = {
    open: function () { if (!root) init(); if (!D && !S.busy) load(); else render(); },
    reload: function () { if (!S.busy) { D = null; load(); } },
    structCommit: structCommit, readCats: readCats,
    // manage/app.js: what is on the site (home, search), and a direct way to one item
    data: function () { return D ? Promise.resolve(D) : fetchData(); },
    galName: galName, busy: function () { return S.busy; },
    root: function () { if (root && D && !S.busy) act('home'); },
    show: function (kind, id, gal) {
      if (!root) init();
      if (S.busy || !D) return;
      act('home');
      if (kind === 'image') { S.tab = 'images'; S.gal = gal; S.item = id; }
      if (kind === 'gal') { S.tab = 'images'; S.gal = id; }
      if (kind === 'video') { S.tab = 'videos'; S.vid = id; }
      if (kind === 'post') { S.tab = 'articles'; var p = D.posts.filter(function (x) { return x.slug === id; })[0]; if (p) S.list = listKey(p); openPost(id); return; }
      if (kind === 'page') { S.tab = 'struct'; act('pg', id); return; }
      render();
    },
    // after Publier › Nouveau: the lists here must be read again
    stale: function () { D = null; }
  };
})();
