/* /admin/manage.js — the « Modifier / Supprimer » part of /admin/.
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
  var SECTIONS = { blog: { path: 'articles', img: '' }, deen: { path: 'alhamdulillah', img: '/uploads/deen/frame.jpg' } };
  var DEEN_NAME = 'و الحمد لله';

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#x27;');
  }
  function unesc(s) { return String(s).replace(/&amp;/g, '&'); }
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
    return '<a href="' + esc(big(it.src)) + '" data-caption="' + esc(cap) + '">' +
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

  // ---------- galleries ----------
  function galPaths(slugs) {
    var p = ['arts/index.html'];
    slugs.forEach(function (s) {
      if (find(THEMES, s)) p.push('caricatures/' + s + '/index.html', 'caricatures/index.html');
      if (find(COLLS, s)) p.push('arts/' + s + '/index.html', 'arts/artworks/index.html');
      var ins = find(INSP, s);
      if (ins) p.push('arts/inspirations/' + ins[1] + '/index.html', 'arts/inspirations/index.html');
    });
    return uniq(p);
  }
  function itemsOf(g, s) { return (g[s] && g[s].items) || []; }
  function regenGal(g, slugs, pages) {
    uniq(slugs).forEach(function (s) {
      var items = itemsOf(g, s), k = items.length, th = find(THEMES, s), co = find(COLLS, s), ins = find(INSP, s), p, card, cov;
      if (th) {
        p = 'caricatures/' + s + '/index.html';
        pages[p] = rep(setBlock(pages[p], '<div class="grid">', items.map(cell).join('')),
          /<p class="eyebrow">Caricatures · [^<]*<\/p>/,
          '<p class="eyebrow">Caricatures · ' + th[1] + (k > 1 ? ' · ' + k + ' caricatures' : '') + '</p>');
        cov = k ? '<img src="' + esc(coverSrc(items[0].src)) + '" alt="' + esc(th[1]) + ' caricatures" loading="lazy">'
          : '<span class="cover-empty">' + esc(th[1]) + '</span>';
        card = '<a class="theme" href="/caricatures/' + s + '/">' + cov + '<h3>' + th[1] + '</h3><small>' +
          (k ? k + ' caricature' + (k > 1 ? 's' : '') : 'Coming soon') + '</small></a>';
        pages['caricatures/index.html'] = rep(pages['caricatures/index.html'], cardRe('/caricatures/' + s + '/'), card, 'carte ' + th[1]);
      }
      if (co) {
        p = 'arts/' + s + '/index.html';
        pages[p] = rep(setBlock(pages[p], '<div class="grid">', items.map(cell).join('')),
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
        pages[p] = rep(setBlock(pages[p], '<div class="grid">', items.map(cell).join('')),
          /<p class="eyebrow"><a href="\/arts\/inspirations\/">Inspirations<\/a> · [^<]*<\/p>/,
          '<p class="eyebrow"><a href="/arts/inspirations/">Inspirations</a> · ' + ins[2] + (k > 1 ? ' · ' + k + ' images' : '') + '</p>');
        cov = k ? '<img src="' + esc(coverSrc(items[0].src)) + '" alt="' + esc(ins[2]) + ' inspirations" loading="lazy">'
          : '<span class="cover-empty">' + esc(ins[2]) + '</span>';
        card = '<a class="theme" href="/arts/inspirations/' + ins[1] + '/">' + cov + '<h3>' + ins[2] + '</h3><small>' +
          (k ? k + ' image' + (k > 1 ? 's' : '') : 'Coming soon') + '</small></a>';
        pages['arts/inspirations/index.html'] = rep(pages['arts/inspirations/index.html'], cardRe('/arts/inspirations/' + ins[1] + '/'), card, 'carte ' + ins[2]);
      }
    });
    var np = 0, nc = 0, ni = 0;
    COLLS.forEach(function (c) { np += itemsOf(g, c[0]).length; });
    THEMES.forEach(function (t) { nc += itemsOf(g, t[0]).length; });
    INSP.forEach(function (x) { ni += itemsOf(g, x[0]).length; });
    pages['arts/index.html'] = rep(rep(rep(pages['arts/index.html'], /\d+ pieces so far/, np + ' pieces so far'),
      /\d+ caricatures so far/, nc + ' caricatures so far'), /\d+ images so far/, ni + ' images so far');
  }

  // ---------- videos ----------
  function videoPaths() { return ['videos/index.html', 'arts/index.html']; }
  function regenVideos(videos, pages) {
    var n = videos.length;
    pages['videos/index.html'] = rep(setBlock(pages['videos/index.html'], '<div class="videos">', videos.map(videoCard).join('')),
      /<p class="eyebrow">Videos[^<]*<\/p>/, '<p class="eyebrow">Videos' + (n > 1 ? ' · ' + n + ' videos' : '') + '</p>');
    pages['arts/index.html'] = rep(pages['arts/index.html'], /\d+ videos so far/, n + ' videos so far');
  }

  // ---------- articles ----------
  function postPaths() {
    return ['articles/index.html', 'read/index.html', 'alhamdulillah/index.html', 'alhamdulillah/maqalat/index.html']
      .concat(BCATS.map(function (c) { return 'articles/' + c[0] + '/index.html'; }));
  }
  function fillShell(shell, p, body) {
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
      pages[path] = rep(h, new RegExp('<p class="eyebrow"><a href="/articles/">Articles</a> · ' + reEsc(n) + '[^<]*</p>'),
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
    pages['read/index.html'] = rep(pages['read/index.html'], /\d+ articles so far/, nBlog + ' articles so far');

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
    esc: esc, thumb: thumb, fdate: fdate, setBlock: setBlock, THEMES: THEMES, COLLS: COLLS, INSP: INSP, BCATS: BCATS, SECTIONS: SECTIONS,
    galPaths: galPaths, regenGal: regenGal, videoPaths: videoPaths, regenVideos: regenVideos,
    postPaths: postPaths, regenPosts: regenPosts, fillShell: fillShell, used: used, cell: cell, listItem: listItem
  };
  if (typeof window !== 'undefined') window.KBKPure = pure;
  if (isNode) { module.exports = pure; return; }

  // =====================================================================
  // 2. The screen « Modifier / Supprimer »
  // =====================================================================
  var K = window.KBK, BRANCH = 'main';
  var RAW = 'https://raw.githubusercontent.com/kbk93/kbk93.github.io/main';
  var D = null;            // { galleries, posts, videos } as on GitHub
  var S = { tab: 'images', gal: null, item: null, multi: false, picked: {}, list: 'blog:social', post: null, vid: null, busy: false };
  var root;

  function $(id) { return document.getElementById(id); }
  function h(s) { return esc(s == null ? '' : s); }
  function say(kind, text) {
    K.msg('manMsg', kind, text);
    if (text && kind !== 'info') { var b = $('manMsg'); if (b.scrollIntoView) b.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
  }
  function galName(s) {
    var t = find(THEMES, s); if (t) return t[1];
    var c = find(COLLS, s); if (c) return unesc(c[1]);
    var x = find(INSP, s); return x ? 'Inspirations · ' + x[2] : s;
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
        return Promise.all(['galleries', 'posts', 'videos'].map(function (n) { return K.readText('build/data/' + n + '.json', head); }));
      }).then(function (t) {
        d = { galleries: JSON.parse(t[0]), posts: JSON.parse(t[1]), videos: JSON.parse(t[2]) };
        var ch = job.run(d) || {}, paths = [];
        if (ch.gal) paths = paths.concat(galPaths(ch.gal));
        if (ch.posts) paths = paths.concat(postPaths(), ['build/data/shell.json']);
        if (ch.videos) paths = paths.concat(videoPaths());
        paths = uniq(paths);
        return Promise.all(paths.map(function (p) { return K.readText(p, head); })).then(function (texts) {
          var pages = {}, orig = {};
          paths.forEach(function (p, i) { pages[p] = orig[p] = texts[i]; });
          var shells = null;
          if (ch.posts) { shells = JSON.parse(pages['build/data/shell.json']); delete pages['build/data/shell.json']; }
          if (ch.gal) regenGal(d.galleries, ch.gal, pages);
          if (ch.posts) regenPosts(d.posts, pages, shells, ch.bodies || {});
          if (ch.videos) regenVideos(d.videos, pages);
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
  function gone(what) { var e = new Error(what + ' n’existe plus sur le site (déjà supprimé ?). Recharge la liste.'); e.gone = true; return e; }

  // ---------- loading ----------
  function load() {
    say('info', 'Chargement de ce qui est en ligne…');
    root.innerHTML = '';
    return Promise.all(['galleries', 'posts', 'videos'].map(function (n) { return K.readText('build/data/' + n + '.json', BRANCH); }))
      .then(function (t) {
        D = { galleries: JSON.parse(t[0]), posts: JSON.parse(t[1]), videos: JSON.parse(t[2]) };
        D.posts.forEach(function (p) { p.section = p.section || 'blog'; });
        say(); render();
      }, function (e) { say('err', K.failText(e)); root.innerHTML = '<button class="btn" type="button" data-a="reload">Réessayer</button>'; });
  }

  // ---------- drawing ----------
  function render() {
    if (!D) return;
    ['images', 'articles', 'videos'].forEach(function (t) { $('mt-' + t).classList.toggle('on', S.tab === t); });
    var out = S.tab === 'images' ? (S.item ? imageEdit() : S.gal ? imageGrid() : imageCats())
      : S.tab === 'articles' ? (S.post ? postEdit() : postList())
      : (S.vid ? videoEdit() : videoList());
    root.innerHTML = out;
    root.classList.toggle('busy', S.busy);
    Array.prototype.forEach.call(root.querySelectorAll('button, input, select, textarea, [contenteditable]'), function (x) {
      if (S.busy) { if (x.isContentEditable) x.contentEditable = 'false'; else x.disabled = true; }
    });
    if (S.tab === 'articles' && S.post && S.post.body != null) fillPostEditor();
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
      THEMES.map(function (t) { return chip(h(t[1]), itemsOf(g, t[0]).length, 'gal', t[0]); }).join('') +
      '</div><p class="group">Arts · collections</p><div class="chips">' +
      COLLS.map(function (c) { return chip(c[1], itemsOf(g, c[0]).length, 'gal', c[0]); }).join('') +
      '</div><p class="group">Arts · inspirations (trouvées en ligne)</p><div class="chips">' +
      INSP.map(function (x) { return chip(h(x[2]), itemsOf(g, x[0]).length, 'gal', x[0]); }).join('') + '</div></div>';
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
      THEMES.map(function (t) { return opt(t[0], h(t[1])); }).join('') + '</optgroup><optgroup label="Arts">' +
      COLLS.map(function (c) { return opt(c[0], c[1]); }).join('') + '</optgroup><optgroup label="Inspirations">' +
      INSP.map(function (x) { return opt(x[0], h(x[2])); }).join('') + '</optgroup></select>';
  }
  var confirming = null;
  function confirmBtn(act, label, sure) {
    if (confirming === act) {
      return '<div class="sure"><p>Tu es sûr ? Ce sera retiré du site.</p><button type="button" class="btn danger" data-a="' + act + '">' + sure +
        '</button><button type="button" class="link" data-a="nosure">Annuler</button></div>';
    }
    return '<button type="button" class="btn danger outline" data-a="ask" data-v="' + act + '">' + label + '</button>';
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

  // ----- articles -----
  function listKey(p) { return p.section === 'deen' ? 'deen' : 'blog:' + (p.category || 'misc'); }
  function postList() {
    var count = function (k) { return D.posts.filter(function (p) { return listKey(p) === k; }).length; };
    var list = D.posts.filter(function (p) { return listKey(p) === S.list; });
    return crumb([['Articles', '']]) +
      '<div class="box"><p class="group">Articles</p><div class="chips">' +
      BCATS.map(function (c) { return chip(h(c[1]), count('blog:' + c[0]), 'list', 'blog:' + c[0], S.list === 'blog:' + c[0]); }).join('') +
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
        BCATS.map(function (c) { return chip(h(c[1]), null, 'ecat', c[0], E.cat === c[0]); }).join('') + '</div>' : '') +
      '<p class="small">Il sera rangé dans : <b>' + where + '</b></p></div>' +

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
          '<textarea id="eBody" dir="auto"></textarea><button type="button" class="link" data-a="eprev">Voir l’aperçu</button><div id="ePrev" class="preview hidden"></div>'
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
    S.post = { slug: slug, sec: p.section, cat: p.category || 'misc', title: p.title, excerpt: p.excerpt || '', cover: 'keep', body: null, md: null, dirty: false };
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
    var v = D.videos;
    return crumb([['Vidéos', '']]) + '<p class="sub">Touche une vidéo pour changer son titre, sa place, ou la supprimer.</p>' +
      (v.length ? '<div class="mlist">' + v.map(function (x) {
        return '<button type="button" class="row-item" data-a="vid" data-v="' + h(x.id) + '"><img src="https://i.ytimg.com/vi/' + h(x.id) + '/mqdefault.jpg" alt="" loading="lazy">' +
          '<span><b dir="auto">' + h(x.title) + '</b><small>' + (x.short ? 'Short' : 'Vidéo') + ' · ' + fdate(x.date) + '</small></span></button>';
      }).join('') + '</div>' : '<div class="box"><p class="small">Aucune vidéo.</p></div>');
  }
  function videoEdit() {
    var v = D.videos, i = -1;
    v.forEach(function (x, k) { if (x.id === S.vid) i = k; });
    if (i < 0) { S.vid = null; return videoList(); }
    var x = v[i];
    return crumb([['Vidéos', 'home'], ['Modifier', '']]) +
      '<div class="box"><div class="hero"><img src="https://i.ytimg.com/vi/' + h(x.id) + '/hqdefault.jpg" alt=""></div>' +
      '<p class="group">Texte</p><label for="vEdT">Titre</label><input type="text" id="vEdT" dir="auto" value="' + h(x.title) + '">' +
      '<label><input type="checkbox" id="vEdS"' + (x.short ? ' checked' : '') + '> Vidéo verticale (Short)</label>' +
      '<button type="button" class="btn" data-a="saveVid" style="margin-top:12px">Enregistrer</button></div>' +
      '<div class="box"><p class="group">Place</p><label>Position : ' + (i + 1) + ' sur ' + v.length + '</label><div class="row">' +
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
        d.galleries[to].items = moved.concat(d.galleries[to].items);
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
    switch (a) {
      case 'reload': return load();
      case 'tab': S.tab = v; S.item = null; S.post = null; S.vid = null; S.multi = false; S.picked = {}; repl = null; say(); return render();
      case 'home': S.gal = null; S.item = null; S.post = null; S.vid = null; S.multi = false; S.picked = {}; repl = null; say(); return render();
      case 'back': S.item = null; S.post = null; repl = null; say(); return render();
      case 'ask': confirming = v; return render();
      case 'nosure': confirming = null; return render();
      // images
      case 'gal': S.gal = v; S.item = null; S.multi = false; S.picked = {}; say(); window.scrollTo(0, 0); return render();
      case 'multi': S.multi = !S.multi; S.picked = {}; return render();
      case 'item':
        if (S.multi) { if (S.picked[v]) delete S.picked[v]; else S.picked[v] = 1; return render(); }
        S.item = v; repl = null; say(); window.scrollTo(0, 0); return render();
      case 'saveItem': {
        var src = S.item, gal = S.gal, title = $('mTitle').value.trim(), cap = $('mCap').value.trim();
        return commit({
          message: galName(gal) + ' – edit “' + (title || 'image') + '”',
          run: function (d) {
            var it = galItem(d, gal, src).it;
            if (title !== (it.title || '') && autoAlt(it.alt)) { it.title = title; it.alt = altFor(it, isArt(gal)); }
            it.title = title; it.caption = cap;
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
      case 'vid': S.vid = v; say(); window.scrollTo(0, 0); return render();
      case 'saveVid': {
        var id = S.vid, t = $('vEdT').value.trim().replace(/\s+/g, ' '), sh = $('vEdS').checked;
        if (!t) return say('err', 'Il manque le titre.');
        return commit({
          message: 'video – edit ' + t,
          run: function (d) {
            var x = d.videos.filter(function (y) { return y.id === id; })[0];
            if (!x) throw gone('Cette vidéo');
            x.title = t; x.short = sh; return { videos: true };
          },
          done: 'Vidéo enregistrée.'
        });
      }
      case 'vpos': {
        var id2 = S.vid;
        return commit({
          message: 'video – reorder',
          run: function (d) {
            var i = -1; d.videos.forEach(function (y, k) { if (y.id === id2) i = k; });
            if (i < 0) throw gone('Cette vidéo');
            var to = v === 'first' ? 0 : v === 'up' ? i - 1 : i + 1, x = d.videos.splice(i, 1)[0];
            d.videos.splice(Math.max(0, Math.min(d.videos.length, to)), 0, x);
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
    var slug = E.slug, sec = E.sec, cat = E.cat, md = E.md != null ? E.mdNow.trim() : null, cover = E.cover;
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
    ['images', 'articles', 'videos'].forEach(function (t) {
      $('mt-' + t).addEventListener('click', function () { act('tab', t); });
    });
  }
  window.KBKManage = {
    open: function () { if (!root) init(); if (!D && !S.busy) load(); else render(); },
    reload: function () { if (!S.busy) { D = null; load(); } }
  };
})();
