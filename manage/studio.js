/* /manage/studio.js — the studio of /manage/: everything that is not
 * « Publier » or « Modifier » (those are in manage/index.html and manage/manage.js).
 *
 *  Site        texts of any page (tap and rewrite, in EN / FR / AR when the text has
 *              its three versions), images of any page, structure of the menu
 *              (order of the themes, sections moved or taken off the site),
 *              names, texts and order of the categories, full rebuild.
 *  Design      colours, fonts, text size, corners, title frames, extra CSS
 *              (assets/custom.css), with a live preview.
 *  Fichiers    every file of the site: read, edit, upload, replace, rename, delete.
 *  Historique  the last changes: undo one, or put the whole site back as it was.
 *  Réglages    password of this phone, GitHub key, password of Inspirations.
 *
 * Everything is a commit through the GitHub API with the key of /manage/.
 * « Rebuild » runs build/build.py itself in the browser (Pyodide, Python compiled
 * for the web, loaded from jsdelivr the first time) and sends only the files that
 * changed, so the site stays exactly what the script would make.
 * Changes are kept as data that build.py reads, so they survive every rebuild:
 * build/data/texts.json, site.json, categories.json and assets/custom.css.
 */
(function () {
  'use strict';
  var K = window.KBK, P = window.KBKPure, BRANCH = 'main';
  var PYO = 'https://cdn.jsdelivr.net/pyodide/v0.27.7/full/';
  var SITE_URL = 'https://benkhalifa.tn';
  var root, area = null;
  var enc = new TextEncoder(), dec = new TextDecoder();

  function $(id) { return document.getElementById(id); }
  function h(s) { return P.esc(s == null ? '' : s); }
  function say(kind, text, link) { K.msg('stMsg', kind, text, link); }
  function sleep(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function escFull(s) { return P.esc(s); }        // html.escape(s) of build.py
  function escText(s) { return P.escText(s); }    // html.escape(s, quote=False)
  function count(hay, needle) { var n = 0, i = 0; if (!needle) return 0; while ((i = hay.indexOf(needle, i)) >= 0) { n++; i += needle.length; } return n; }
  function plural(n, w) { return n + ' ' + w + (n > 1 ? 's' : ''); }
  function isText(p) { return /\.(html?|css|js|mjs|json|md|py|txt|xml|svg|csv|yml|yaml|webmanifest)$/i.test(p) || /(^|\/)(CNAME|\.nojekyll|README)$/.test(p); }
  function isImg(p) { return /\.(jpe?g|png|webp|gif|svg|avif)$/i.test(p); }
  function size(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' Mo' : n > 1024 ? Math.round(n / 1024) + ' Ko' : n + ' o'; }
  function fdate(iso) { var d = new Date(iso); return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' }) + ' · ' + d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }); }
  var BUSY = false;
  function setBusy(v) { BUSY = !!v; if (v) K.holdOn(); else K.letGo(); K.setBusy(v); if (root) root.classList.toggle('busy', BUSY); }

  // =====================================================================
  // GitHub: tree, blobs, commits
  // =====================================================================
  var BLOBS = {};   // sha → Uint8Array (same content = same sha, so it never goes stale)
  function headTree() {
    return K.gh('/git/ref/heads/' + BRANCH).then(function (ref) {
      var head = ref.object.sha;
      return K.gh('/git/commits/' + head).then(function (c) {
        return K.gh('/git/trees/' + c.tree.sha + '?recursive=1').then(function (t) {
          var files = {};
          t.tree.forEach(function (x) { if (x.type === 'blob') files[x.path] = { sha: x.sha, size: x.size }; });
          return { head: head, tree: c.tree.sha, files: files, truncated: t.truncated };
        });
      });
    });
  }
  function blob(sha) {
    if (BLOBS[sha]) return Promise.resolve(BLOBS[sha]);
    return K.gh('/git/blobs/' + sha).then(function (b) { return (BLOBS[sha] = K.unb64(b.content.replace(/\n/g, ''))); });
  }
  function blobText(sha) { return blob(sha).then(function (b) { return dec.decode(b); }); }
  function fileText(T, path, fallback) {
    if (!T.files[path]) return Promise.resolve(fallback);
    return blobText(T.files[path].sha);
  }
  function pool(list, n, fn) {
    var i = 0, out = new Array(list.length);
    function next() { if (i >= list.length) return Promise.resolve(); var k = i++; return fn(list[k], k).then(function (r) { out[k] = r; return next(); }); }
    var w = []; for (var j = 0; j < Math.min(n, list.length); j++) w.push(next());
    return Promise.all(w).then(function () { return out; });
  }
  function gitSha(bytes) {
    var headb = enc.encode('blob ' + bytes.length + '\0'), all = new Uint8Array(headb.length + bytes.length);
    all.set(headb); all.set(bytes, headb.length);
    return crypto.subtle.digest('SHA-1', all).then(function (d) {
      return Array.prototype.map.call(new Uint8Array(d), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    });
  }
  function bytesB64(u8) {
    var s = '', CH = 0x8000;
    for (var i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
    return btoa(s);
  }
  /* One commit. changes(T) returns (or resolves to) a list of
     { path, text } | { path, bytes } | { path, sha } | { path, del: true }.
     It runs again on a fresh tree if someone else changed the site meanwhile. */
  function commit(message, changes, status) {
    status = status || function (t) { say('info', t); };
    function attempt(tries) {
      var T;
      status('Lecture du site…');
      return headTree().then(function (t) { T = t; return changes(T); }).then(function (list) {
        if (!list || !list.length) return { none: true };
        var bins = list.filter(function (c) { return c.bytes; });
        status(bins.length ? 'Envoi des fichiers…' : 'Envoi vers le site…');
        return pool(bins, 3, function (c) {
          return K.gh('/git/blobs', { method: 'POST', body: { content: bytesB64(c.bytes), encoding: 'base64' } }).then(function (b) { c.sha = b.sha; });
        }).then(function () {
          var entries = [];
          list.forEach(function (c) {
            if (c.del) { if (T.files[c.path]) entries.push({ path: c.path, mode: '100644', type: 'blob', sha: null }); }
            else if (c.text != null) entries.push({ path: c.path, mode: '100644', type: 'blob', content: c.text });
            else entries.push({ path: c.path, mode: '100644', type: 'blob', sha: c.sha });
          });
          if (!entries.length) return { none: true };
          status('Envoi vers le site… (' + plural(entries.length, 'fichier') + ')');
          return K.gh('/git/trees', { method: 'POST', body: { base_tree: T.tree, tree: entries } }).then(function (t) {
            return K.gh('/git/commits', { method: 'POST', body: { message: message, tree: t.sha, parents: [T.head] } });
          }).then(function (c) { return K.moveRef(c.sha).then(function () { return { sha: c.sha, n: entries.length }; }); });
        });
      }).catch(function (e) {
        if (e.status === 422 && tries > 0) return attempt(tries - 1);
        throw e;
      });
    }
    return attempt(2);
  }

  // =====================================================================
  // Rebuild: build/build.py run in the browser (Pyodide)
  // =====================================================================
  var pyReady = null;
  function loadPy(status) {
    if (pyReady) return pyReady;
    status('Chargement du moteur de construction (environ 10 Mo, seulement la première fois)…');
    pyReady = new Promise(function (res, rej) {
      if (window.loadPyodide) return res();
      var s = document.createElement('script');
      s.src = PYO + 'pyodide.js'; s.onload = res; s.onerror = function () { rej(new Error('Le moteur de construction ne s’est pas chargé (réseau ?).')); };
      document.head.appendChild(s);
    }).then(function () { return window.loadPyodide({ indexURL: PYO }); });
    pyReady.catch(function () { pyReady = null; });
    return pyReady;
  }
  function fsWalk(py, dir, out, base) {
    py.FS.readdir(dir).forEach(function (n) {
      if (n === '.' || n === '..') return;
      var p = dir + '/' + n, st = py.FS.stat(p), rel = base ? base + '/' + n : n;
      if (py.FS.isDir(st.mode)) fsWalk(py, p, out, rel); else out.push(rel);
    });
    return out;
  }
  /* overlay: { path: text | Uint8Array | null (delete) } changed together with the rebuild.
     Returns the commit, with the list of files sent. */
  function rebuild(overlay, message, status) {
    overlay = overlay || {};
    status = status || function (t) { say('info', t); };
    var py;
    return loadPy(status).then(function (p) {
      py = p;
      return commit(message, function (T) {
        var inputs = Object.keys(T.files).filter(function (f) { return /^(build|assets)\//.test(f); });
        status('Lecture des fichiers du site (' + inputs.length + ')…');
        return pool(inputs, 6, function (f) { return blob(T.files[f].sha); }).then(function (bytes) {
          status('Construction du site…');
          py.runPython('import shutil; shutil.rmtree("/site", ignore_errors=True)');
          inputs.forEach(function (f, i) {
            if (f in overlay) return;
            py.FS.mkdirTree('/site/' + f.replace(/\/[^/]*$/, '')); py.FS.writeFile('/site/' + f, bytes[i]);
          });
          Object.keys(overlay).forEach(function (f) {
            var v = overlay[f];
            if (v == null || !/^(build|assets)\//.test(f)) return;
            py.FS.mkdirTree('/site/' + f.replace(/\/[^/]*$/, ''));
            py.FS.writeFile('/site/' + f, typeof v === 'string' ? enc.encode(v) : v);
          });
          var gone;
          try {
            gone = JSON.parse(py.runPython([
              'import runpy, sys, json, os',
              'sys.argv = ["build.py"]',
              'os.chdir("/site")',
              'G = runpy.run_path("/site/build/build.py", run_name="__main__")',
              'json.dumps([G.get("GONE_PREFIX", []), G.get("GONE_EXACT", [])])'].join('\n')));
          } catch (e) {
            var m = String(e && e.message || e).split('\n').filter(Boolean).slice(-3).join(' · ');
            var err = new Error('Le script du site s’est arrêté : ' + m); err.build = true; throw err;
          }
          status('Comparaison avec le site en ligne…');
          var outs = fsWalk(py, '/site', [], '');
          var list = [];
          return pool(outs, 8, function (f) {
            var b = py.FS.readFile('/site/' + f);
            var known = T.files[f];
            return gitSha(b).then(function (sha) {
              if (known && known.sha === sha) return;
              list.push(isText(f) ? { path: f, text: dec.decode(b) } : { path: f, bytes: b });
            });
          }).then(function () {
            Object.keys(overlay).forEach(function (f) {
              var v = overlay[f];
              if (v == null) list.push({ path: f, del: true });
              else if (!/^(build|assets)\//.test(f)) list.push(typeof v === 'string' ? { path: f, text: v } : { path: f, bytes: v });
            });
            // pages taken off the site
            Object.keys(T.files).forEach(function (f) {
              if (/^(build|assets|uploads|admin|manage)\//.test(f)) return;
              var dir = f.replace(/\/?index\.html$/, '');
              var off = gone[0].some(function (g) { return f.indexOf(g + '/') === 0; }) || (gone[1].indexOf(dir) >= 0 && /index\.html$/.test(f));
              if (off) list.push({ path: f, del: true });
            });
            return list;
          });
        });
      }, status);
    });
  }

  // a change that only touches data read by build.py: rebuild, then say so
  function save(overlay, message, done, after) {
    setBusy(true); render();
    return rebuild(overlay, message).then(function (r) {
      setBusy(false);
      if (after) after(r);
      render();
      say('ok', r.none ? 'Rien n’a changé sur le site.' : done + ' (' + plural(r.n, 'fichier') + ' mis à jour) En ligne d’ici 1 à 2 minutes.');
    }, function (e) {
      setBusy(false); render();
      say('err', e.build || /moteur/.test(e.message) ? e.message : K.failText(e));
    });
  }
  function simple(message, changes, done, after) {
    setBusy(true); render();
    return commit(message, changes).then(function (r) {
      setBusy(false);
      if (after) after(r);
      render();
      say('ok', r.none ? 'Rien n’a changé.' : done + ' En ligne d’ici 1 à 2 minutes.');
    }, function (e) { setBusy(false); render(); say('err', e.gone ? e.message : K.failText(e)); });
  }

  // =====================================================================
  // Drawing
  // =====================================================================
  var S = {
    site: { view: 'home' },
    design: null,
    files: { dir: '', file: null },
    hist: { list: null, open: null },
    T: null
  };
  function load(fn) {
    say('info', 'Chargement…');
    return headTree().then(function (T) { S.T = T; say(); return fn ? fn(T) : null; }).then(render, function (e) { say('err', K.failText(e)); });
  }
  function crumbs(parts) {
    return '<nav class="crumbs">' + parts.map(function (p, i) {
      return i < parts.length - 1 ? '<button type="button" class="link" data-a="' + p[1] + '"' + (p[2] != null ? ' data-v="' + h(p[2]) + '"' : '') + '>' + h(p[0]) + '</button> › ' : '<b>' + h(p[0]) + '</b>';
    }).join('') + '</nav>';
  }
  function tile(act, icon, title, text, v) {
    return '<button type="button" class="stile" data-a="' + act + '"' + (v ? ' data-v="' + h(v) + '"' : '') + '><span class="si">' + icon + '</span><span><b>' + title + '</b><small>' + text + '</small></span><span class="arr">›</span></button>';
  }
  function render() {
    if (!root || !area) return;
    var html = area === 'site' ? siteView() : area === 'design' ? designView() : area === 'files' ? filesView() : area === 'hist' ? histView() : setView();
    root.innerHTML = html;
    root.classList.toggle('busy', BUSY);
    after();
  }
  function after() {
    if (area === 'site' && S.site.view === 'edit') mountEditor();
    if (area === 'design' && S.design) mountDesign();
    var ff = S.files.file;
    if (area === 'files' && ff && (ff.text != null || ff.isNew) && $('fText')) $('fText').value = ff.draft != null ? ff.draft : (ff.text || '');
  }

  // =====================================================================
  // SITE
  // =====================================================================
  function siteView() {
    var v = S.site.view;
    if (v === 'pages') return pagesView();
    if (v === 'edit') return editView();
    if (v === 'struct') return structView();
    if (v === 'cats') return catsView();
    return crumbs([['Site', '']]) +
      '<p class="sub">Ici tu aménages le site lui-même. Tout ce que tu changes reste, même quand le site est reconstruit.</p>' +
      '<div class="stiles">' +
      tile('pages', '✎', 'Textes et images des pages', 'Ouvre une page, touche un texte ou une image et change-le.') +
      tile('struct', '☰', 'Menu et structure', 'Ordre des thèmes, sections déplacées, retirées ou remises.') +
      tile('cats', '▦', 'Catégories', 'Noms, petites phrases et ordre des thèmes, collections et catégories.') +
      tile('rebuild', '⟳', 'Reconstruire tout le site', 'Refait toutes les pages à partir des données. Utile après une modification dans Fichiers.') +
      '</div>' +
      '<p class="small">Pour publier : <b>Publier</b>. Pour créer une catégorie ou une page : Publier › Nouveau. Pour supprimer : <b>Modifier</b>.</p>';
  }

  // ---------- list of the pages ----------
  function sitePages(T) {
    return Object.keys(T.files).filter(function (f) {
      return (/(^|\/)index\.html$/.test(f) || f === '404.html') && !/^(admin|manage|build|assets|uploads|compteur)\//.test(f);
    }).sort(function (a, b) { return a === 'index.html' ? -1 : b === 'index.html' ? 1 : a.localeCompare(b); });
  }
  function pageUrl(f) { return f === '404.html' ? '/404.html' : '/' + f.replace(/index\.html$/, ''); }
  function pagesView() {
    if (!S.T) { load(); return crumbs([['Site', 'home'], ['Pages', '']]) + '<div class="box"><p class="small">Chargement…</p></div>'; }
    var q = (S.site.q || '').toLowerCase(), list = sitePages(S.T).filter(function (f) { return !q || f.toLowerCase().indexOf(q) >= 0; });
    var groups = {};
    list.forEach(function (f) { var g = f.indexOf('/') > 0 ? f.split('/')[0] : '(accueil)'; (groups[g] = groups[g] || []).push(f); });
    return crumbs([['Site', 'home'], ['Textes et images des pages', '']]) +
      '<input type="search" id="pgQ" placeholder="Chercher une page (ex. random, palestine)…" value="' + h(S.site.q || '') + '">' +
      '<p class="small">' + plural(list.length, 'page') + '. Touche une page pour l’ouvrir en mode modification.</p>' +
      Object.keys(groups).map(function (g) {
        var fs = groups[g];
        return '<details class="box pgroup"' + (q || fs.length < 4 ? ' open' : '') + '><summary><b>' + h(g === '(accueil)' ? 'Accueil et pages simples' : '/' + g + '/') + '</b><small>' + fs.length + '</small></summary>' +
          '<div class="mlist">' + fs.map(function (f) {
            return '<button type="button" class="row-item srow" data-a="openPage" data-v="' + h(f) + '"><span><b>' + h(pageUrl(f)) + '</b></span><span class="small">Ouvrir ›</span></button>';
          }).join('') + '</div></details>';
      }).join('');
  }

  // ---------- visual editor of one page ----------
  // E = { path, src (source as on GitHub), edits: [{ old, nu, scope, label }], sel }
  function editView() {
    var E = S.site.edit;
    var head = crumbs([['Site', 'home'], ['Pages', 'pages'], [pageUrl(E.path), '']]) +
      '<div class="bar"><a class="small" href="' + h(pageUrl(E.path)) + '" target="_blank" rel="noopener">Voir la vraie page ↗</a>' +
      '<button type="button" class="link" data-a="code" data-v="' + h(E.path) + '">Code HTML</button></div>';
    if (E.src == null) return head + '<div class="box"><p class="small">Chargement de la page…</p></div>';
    var n = E.edits.length;
    return head +
      '<p class="sub">Touche un texte ou une image. Les liens ne s’ouvrent pas ici. Les parties qui bougent (actualités, jeux, bandeaux) sont faites par des scripts : elles n’apparaissent pas ici.</p>' +
      '<div class="pframe"><iframe id="pf" title="Page à modifier"></iframe></div>' +
      '<div id="panel"></div>' +
      '<div class="actionbar"><button class="btn" data-a="saveTexts"' + (n ? '' : ' disabled') + '>' +
      (n ? 'Enregistrer ' + plural(n, 'changement') : 'Aucun changement') + '</button>' +
      (n ? '<p class="hint"><button type="button" class="link" data-a="undoEdit">Annuler le dernier changement</button></p>' : '') + '</div>';
  }
  var EDIT_CSS = 'html{scroll-behavior:smooth}[data-st-hit]{outline:2px dashed #2e7d4f!important;outline-offset:2px;cursor:pointer}' +
    '.st-done{background:#fff3c4!important;box-shadow:0 0 0 3px #fff3c4}a,button{cursor:pointer}' +
    'body *{animation:none!important;transition:none!important}' +
    // the menu stays open here, so its words can be changed on a phone too
    '.site-header{position:static!important}.menu-toggle{display:none!important}.site-header .nav{display:block!important;position:static!important;max-height:none!important;padding:6px 0!important;box-shadow:none!important;border:0!important;width:100%}' +
    '.site-header .header-inner{flex-wrap:wrap;height:auto!important;padding:8px 0}.site-header .nav>ul{flex-direction:row!important;flex-wrap:wrap}.site-header .nav a{padding:6px 10px!important;font-size:.95rem!important}';
  function frameDoc(src) {
    return src.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<meta http-equiv="refresh"[^>]*>/gi, '')
      .replace('</head>', '<style>' + EDIT_CSS + '</style></head>');
  }
  function mountEditor() {
    var E = S.site.edit, f = $('pf');
    if (!f || E.src == null) return;
    f.srcdoc = frameDoc(E.preview || E.src);
    f.onload = function () {
      var d = f.contentDocument;
      if (!d) return;
      E.edits.forEach(function (x) { markInFrame(d, x); });
      d.addEventListener('click', function (ev) { ev.preventDefault(); ev.stopPropagation(); pick(d, ev); }, true);
      d.addEventListener('submit', function (ev) { ev.preventDefault(); }, true);
      if (E.scroll) f.contentWindow.scrollTo(0, E.scroll);
      f.contentWindow.addEventListener('scroll', function () { E.scroll = f.contentWindow.scrollY; });
    };
    drawPanel();
  }
  function markInFrame(d, x) { /* the preview is rebuilt from E.preview, nothing to mark */ }
  function textTarget(d, ev) {
    var r = d.caretRangeFromPoint ? d.caretRangeFromPoint(ev.clientX, ev.clientY) : null;
    var n = r && r.startContainer;
    if (n && n.nodeType === 3 && n.nodeValue.trim()) return n;
    // else: first text inside the element touched
    var w = d.createTreeWalker(ev.target, NodeFilter.SHOW_TEXT, { acceptNode: function (t) { return t.nodeValue.trim() ? 1 : 3; } });
    return w.nextNode();
  }
  function inChrome(el) { return !!(el.closest && el.closest('header.site-header, footer.site-footer, nav')); }
  function pick(d, ev) {
    var E = S.site.edit, t = ev.target;
    Array.prototype.forEach.call(d.querySelectorAll('[data-st-hit]'), function (x) { x.removeAttribute('data-st-hit'); });
    var img = t.closest && t.closest('img');
    if (img) { img.setAttribute('data-st-hit', ''); E.sel = { kind: 'img', src: img.getAttribute('src') || '', alt: img.getAttribute('alt') || '' }; return drawPanel(); }
    var tr = t.closest && t.closest('[data-t-en]');
    if (tr) {
      tr.setAttribute('data-st-hit', '');
      E.sel = { kind: 'tr', en: tr.getAttribute('data-t-en'), fr: tr.getAttribute('data-t-fr'), ar: tr.getAttribute('data-t-ar'),
        lang: tr.getAttribute('lang') || 'en', dir: tr.hasAttribute('data-t-dir'), all: inChrome(tr) };
      // the same words in the menu or the footer: change them everywhere by default
      Array.prototype.forEach.call(d.querySelectorAll('header [data-t-en], footer [data-t-en]'), function (x) {
        if (x.getAttribute('data-t-en') === E.sel.en && x.getAttribute('data-t-fr') === E.sel.fr) E.sel.all = true;
      });
      return drawPanel();
    }
    var n = textTarget(d, ev);
    if (!n) { E.sel = null; return drawPanel(); }
    var el = n.parentNode;
    el.setAttribute('data-st-hit', '');
    E.sel = { kind: 'text', value: n.nodeValue, only: el.childNodes.length === 1, all: inChrome(el), tag: el.tagName.toLowerCase(),
      card: !!(el.closest && el.closest('a.theme, .theme')) };
    drawPanel();
  }
  function drawPanel() {
    var E = S.site.edit, s = E && E.sel, box = $('panel');
    if (!box) return;
    if (!s) { box.innerHTML = ''; return; }
    var scope = '<label class="toggle" style="margin:4px 0 12px!important"><input type="checkbox" id="edAll"' + (s.all ? ' checked' : '') + '><i></i>Changer ce texte sur toutes les pages</label>';
    var html = '<div class="box panel"><button type="button" class="link close" data-a="closePanel">Fermer</button>';
    if (s.kind === 'img') {
      var local = /^\/(?!\/)/.test(s.src), path = local ? s.src.split('?')[0].slice(1) : '';
      var orig = /-thumb\.jpg$/.test(path) ? path.replace(/-thumb\.jpg$/, '.jpg') : path;
      var known = local && S.T && (S.T.files[orig] || S.T.files[path]);
      html += '<p class="group">Image</p><div class="cover"><img src="' + h(s.src) + '" alt=""><div><small class="small">' + h(local ? '/' + orig : s.src) + '</small></div></div>' +
        (known ? '<label class="pick">Remplacer cette image partout où elle sert<input type="file" id="edImg" accept="image/*"></label>' +
          '<p class="small">Même adresse, nouvelle image. Pour une image de galerie, Modifier › Images fait la même chose avec le titre et la légende.</p>'
          : '<p class="small">Cette image est hébergée ailleurs : on ne peut pas la remplacer ici. Mets une nouvelle image dans Fichiers puis change l’adresse dans le code.</p>');
    } else if (s.kind === 'tr') {
      html += '<p class="group">Texte en trois langues</p>' +
        '<label for="edEn">English</label><input type="text" id="edEn" value="' + h(s.en) + '">' +
        '<label for="edFr">Français</label><input type="text" id="edFr" value="' + h(s.fr) + '">' +
        '<label for="edAr">العربية</label><input type="text" id="edAr" dir="rtl" lang="ar" value="' + h(s.ar) + '">' +
        scope + '<button type="button" class="btn" data-a="applyTr">Appliquer</button>';
    } else {
      var v = s.value.replace(/^\s+|\s+$/g, '');
      html += '<p class="group">Texte</p>' +
        (s.card ? '<p class="msg info">C’est le nom d’une carte de catégorie : pour qu’il change aussi partout ailleurs, passe plutôt par Site › Catégories.</p>' : '') +
        '<textarea id="edText" dir="auto" style="min-height:' + (v.length > 120 ? 160 : 70) + 'px">' + h(v) + '</textarea>' + scope +
        '<p class="small">De préférence en anglais : les boutons EN / FR / عربي du site traduisent.</p>' +
        '<button type="button" class="btn" data-a="applyText">Appliquer</button>';
    }
    box.innerHTML = html + '</div>';
    if (box.scrollIntoView) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }
  function trForm(en, fr, ar, lang, dir) {
    var txt = { en: en, fr: fr, ar: ar }[lang] || en;
    return 'data-t-en="' + escFull(en) + '" data-t-fr="' + escFull(fr) + '" data-t-ar="' + escFull(ar) + '"' + (dir ? ' data-t-dir="1"' : '') + ' lang="' + lang + '">' + escFull(txt);
  }
  // Find how a text is written in the page source, and write the new one the same way
  function sourceForm(src, value, only) {
    var flavours = [[escFull, escFull], [escText, escText], [function (x) { return x; }, escText]];
    var best = null;
    flavours.forEach(function (fl) {
      if (best) return;
      var o = fl[0](value);
      if (only && count(src, '>' + o + '<')) best = { pre: '>', post: '<', enc: fl[1], o: o };
      else if (count(src, o)) best = { pre: '', post: '', enc: fl[1], o: o };
    });
    return best;
  }
  function addEdit(old, nu, scope, label) {
    var E = S.site.edit;
    if (old === nu) return;
    var n = count(E.preview || E.src, old);
    if (!n) return say('err', 'Ce texte n’a pas été retrouvé dans la page. Il est sans doute écrit par un script : utilise Fichiers.');
    E.edits.push({ old: old, nu: nu, scope: scope, label: label });
    E.preview = (E.preview || E.src).split(old).join(nu);
    E.sel = null;
    say('info', label + (n > 1 ? ' (à ' + n + ' endroits de la page)' : '') + '. Pas encore enregistré : touche « Enregistrer » en bas.');
    render();
  }

  // ---------- structure ----------
  function structView() {
    var X = S.site.struct;
    if (!X) {
      S.site.struct = { loading: true };
      load(function (T) {
        return Promise.all([fileText(T, 'build/data/structure.json', 'null'), fileText(T, 'build/data/categories.json', '{}')]).then(function (t) {
          var st = JSON.parse(t[0]), cats = JSON.parse(t[1]);
          if (!st) throw new Error('structure.json manque : reconstruis le site une fois.');
          var titles = st.titles, hubs = st.hubs.map(function (x) { return { slug: x.slug, name: x.name, secs: x.secs.slice() }; });
          (cats.pages || []).forEach(function (pg) {
            var k = 'page:' + pg.slug;
            titles[k] = pg.title;
            if (st.removed.indexOf(k) < 0 && !hubs.some(function (x) { return x.secs.indexOf(k) >= 0; })) {
              var hb = hubs.filter(function (x) { return x.slug === pg.hub; })[0]; if (hb) hb.secs.push(k);
            }
          });
          // themes left empty are not in the snapshot: bring them back, empty
          ['arts', 'read', 'fun', 'services'].forEach(function (s) {
            if (!hubs.some(function (x) { return x.slug === s; })) hubs.push({ slug: s, name: [s.charAt(0).toUpperCase() + s.slice(1)], secs: [] });
          });
          S.site.struct = { hubs: hubs, removed: st.removed.slice(), titles: titles, dirty: false };
        });
      });
      return crumbs([['Site', 'home'], ['Menu et structure', '']]) + '<div class="box"><p class="small">Chargement…</p></div>';
    }
    if (X.loading) return crumbs([['Site', 'home'], ['Menu et structure', '']]) + '<div class="box"><p class="small">Chargement…</p></div>';
    var hubOpts = function (cur) {
      return '<option value="">Déplacer vers…</option>' + X.hubs.filter(function (x) { return x.slug !== cur; }).map(function (x) { return '<option value="' + x.slug + '">' + h(x.name[0]) + '</option>'; }).join('');
    };
    return crumbs([['Site', 'home'], ['Menu et structure', '']]) +
      '<p class="sub">Le menu montre les thèmes, dans cet ordre. Chaque thème a une carte par section : sur le site, la plus récente passe en premier (dernier post, ou date d’ajout pour les pages sans posts). Pareil pour les thèmes à l’accueil ; le menu, lui, suit l’ordre d’ici. Les noms et les textes des thèmes se changent dans Textes et images des pages.</p>' +
      X.hubs.map(function (hb, i) {
        return '<div class="box"><div class="bar"><b class="hubname">' + h(hb.name[0]) + '</b><span>' +
          '<button type="button" class="btn2 sm" data-a="hubUp" data-v="' + i + '"' + (i ? '' : ' disabled') + '>↑</button> ' +
          '<button type="button" class="btn2 sm" data-a="hubDown" data-v="' + i + '"' + (i < X.hubs.length - 1 ? '' : ' disabled') + '>↓</button></span></div>' +
          (hb.secs.length ? '' : '<p class="small">Vide : ce thème disparaît du menu et de l’accueil.</p>') +
          '<div class="mlist">' + hb.secs.map(function (k, j) {
            var page = k.indexOf('page:') === 0;
            return '<div class="row-item srow sec"><span><b>' + h(X.titles[k] || k) + '</b><small>' + (page ? 'page créée depuis Manage' : 'section') + '</small></span><span class="ops">' +
              '<button type="button" class="btn2 sm" data-a="secUp" data-v="' + i + ':' + j + '"' + (j ? '' : ' disabled') + '>↑</button>' +
              '<button type="button" class="btn2 sm" data-a="secDown" data-v="' + i + ':' + j + '"' + (j < hb.secs.length - 1 ? '' : ' disabled') + '>↓</button>' +
              (page ? '' : '<select class="mv" data-v="' + i + ':' + j + '">' + hubOpts(hb.slug) + '</select>' +
                '<button type="button" class="btn2 sm red" data-a="secOff" data-v="' + i + ':' + j + '">Retirer</button>') +
              '</span></div>';
          }).join('') + '</div></div>';
      }).join('') +
      '<div class="box"><p class="group">Retirées du site</p>' + (X.removed.length ? '<div class="mlist">' + X.removed.map(function (k, j) {
        return '<div class="row-item srow sec"><span><b>' + h(X.titles[k] || k) + '</b><small>ses pages ne sont plus sur le site</small></span><span class="ops">' +
          '<select class="back" data-v="' + j + '"><option value="">Remettre dans…</option>' + X.hubs.map(function (x) { return '<option value="' + x.slug + '">' + h(x.name[0]) + '</option>'; }).join('') + '</select></span></div>';
      }).join('') + '</div>' : '<p class="small">Aucune. « Retirer » enlève une section et ses pages du site ; ses données (images, articles) restent, et on peut la remettre ici.</p>') + '</div>' +
      '<p class="small">Une page créée depuis Manage se supprime dans Modifier › Catégories.</p>' +
      '<div class="actionbar"><button class="btn" data-a="saveStruct"' + (X.dirty ? '' : ' disabled') + '>' + (X.dirty ? 'Enregistrer et reconstruire le site' : 'Rien à enregistrer') + '</button></div>';
  }

  // ---------- categories: names, intros, order ----------
  var CAT_GROUPS = [['caricatures', 'Caricatures · thèmes', 'intro'], ['arts', 'Arts · collections', 'intro'],
    ['inspirations', 'Arts · inspirations', 'intro'], ['articles', 'Articles · catégories', 'caption']];
  function catsView() {
    var C = S.site.cats;
    if (!C) {
      S.site.cats = { loading: true };
      load(function (T) { return fileText(T, 'build/data/categories.json', '{}').then(function (t) { S.site.cats = { data: JSON.parse(t), dirty: false }; }); });
    }
    var top = crumbs([['Site', 'home'], ['Catégories', '']]);
    if (!C || C.loading) return top + '<div class="box"><p class="small">Chargement…</p></div>';
    return top + '<p class="sub">Change les noms, les petites phrases et l’ordre. Sur le site, la catégorie qui a le post le plus récent passe toujours en premier ; l’ordre d’ici sert aux boutons « More … » et aux égalités. Pour créer : Publier › Nouveau. Pour supprimer une catégorie vide : Modifier › Catégories.</p>' +
      CAT_GROUPS.map(function (g) {
        var list = C.data[g[0]] || [];
        return '<details class="box"' + (C.open === g[0] ? ' open' : '') + ' data-g="' + g[0] + '"><summary><b>' + g[1] + '</b> <small class="small">' + list.length + '</small></summary>' +
          list.map(function (x, i) {
            return '<div class="catrow"><div class="bar"><small class="small">/' + h(x.slug) + '/</small><span>' +
              '<button type="button" class="btn2 sm" data-a="catUp" data-v="' + g[0] + ':' + i + '"' + (i ? '' : ' disabled') + '>↑</button> ' +
              '<button type="button" class="btn2 sm" data-a="catDown" data-v="' + g[0] + ':' + i + '"' + (i < list.length - 1 ? '' : ' disabled') + '>↓</button></span></div>' +
              '<input type="text" class="cn" data-v="' + g[0] + ':' + i + '" value="' + h(x.name) + '">' +
              '<textarea class="ci" data-v="' + g[0] + ':' + i + ':' + g[2] + '" dir="auto">' + h(x[g[2]] || '') + '</textarea></div>';
          }).join('') + '</details>';
      }).join('') +
      '<div class="actionbar"><button class="btn" data-a="saveCats"' + (C.dirty ? '' : ' disabled') + '>' + (C.dirty ? 'Enregistrer et reconstruire le site' : 'Rien à enregistrer') + '</button></div>';
  }

  // =====================================================================
  // DESIGN
  // =====================================================================
  var VARS = [['--green', 'Couleur principale (liens, boutons)', '#2e7d4f'], ['--green-dark', 'Principale foncée (survol)', '#1f5c39'],
    ['--mustard', 'Couleur d’accent', '#e3b23c'], ['--ink', 'Texte et cadres des titres', '#1d1d1b'], ['--muted', 'Texte discret', '#5d5d58'],
    ['--line', 'Traits et bordures', '#e6e3dc'], ['--bg', 'Fond des pages', '#fbfaf7'], ['--card', 'Fond des cartes', '#ffffff']];
  var SERIFS = ['Labrada', 'Playfair Display', 'Lora', 'Merriweather', 'Cormorant Garamond', 'DM Serif Display', 'Libre Baskerville', 'Amiri', 'Inter', 'Montserrat', 'Poppins', 'Oswald'];
  var SANS = ['Inter', 'Roboto', 'Open Sans', 'Lato', 'Poppins', 'Montserrat', 'Nunito', 'Work Sans', 'IBM Plex Sans', 'Source Sans 3', 'Lora', 'Merriweather'];
  var DEF = { vars: {}, title: 'Labrada', text: 'Inter', size: 17, radius: 14, frames: true, extra: '' };
  function parseDesign(css) {
    var d = JSON.parse(JSON.stringify(DEF));
    var m = /\/\* kbk-design (\{[\s\S]*?\}) \*\//.exec(css || '');
    if (m) { try { var j = JSON.parse(m[1]); Object.keys(j).forEach(function (k) { d[k] = j[k]; }); } catch (e) {} }
    var x = (css || '').split('/* kbk-extra */');
    d.extra = x.length > 1 ? x[1].replace(/^\n/, '') : (m ? '' : (css || ''));
    return d;
  }
  function fontUrl(names) {
    var fam = names.filter(function (n, i) { return names.indexOf(n) === i && ['Labrada', 'Inter', 'Amiri'].indexOf(n) < 0; });
    return fam.length ? 'https://fonts.googleapis.com/css2?' + fam.map(function (n) { return 'family=' + n.replace(/ /g, '+') + ':wght@400;600'; }).join('&') + '&display=swap' : '';
  }
  function designCss(d) {
    var meta = { vars: d.vars, title: d.title, text: d.text, size: d.size, radius: d.radius, frames: d.frames };
    var out = '/* Design chosen in /manage/ › Design. Loaded after style.css on every page. */\n';
    var fu = fontUrl([d.title, d.text]);
    if (fu) out += "@import url('" + fu + "');\n";
    out += '/* kbk-design ' + JSON.stringify(meta) + ' */\n';
    var vars = Object.keys(d.vars).filter(function (k) { return d.vars[k]; }).map(function (k) { return '  ' + k + ': ' + d.vars[k] + ';'; });
    if (d.title !== DEF.title) vars.push('  --serif: "' + d.title + '", Georgia, serif;');
    if (d.text !== DEF.text) vars.push('  --sans: "' + d.text + '", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;');
    if (+d.radius !== DEF.radius) vars.push('  --radius: ' + d.radius + 'px;');
    if (vars.length) out += ':root {\n' + vars.join('\n') + '\n}\n';
    if (+d.size !== DEF.size) out += 'body { font-size: ' + d.size + 'px; }\n';
    if (+d.radius !== DEF.radius) out += '.card, .theme, .btn, .post-item, .video, .latest-frame { border-radius: ' + d.radius + 'px; }\n';
    if (!d.frames) out += 'h1, h2, h3 { border-color: transparent !important; padding-left: 0; padding-right: 0; }\n';
    out += '/* kbk-extra */\n' + (d.extra || '');
    return out;
  }
  function designView() {
    var D = S.design;
    if (!D) {
      S.design = { loading: true };
      load(function (T) {
        return Promise.all([fileText(T, 'assets/custom.css', ''), fileText(T, 'index.html', '')]).then(function (t) {
          S.design = { d: parseDesign(t[0]), orig: t[0], src: { 'index.html': t[1] }, page: 'index.html', dirty: false };
        });
      });
    }
    if (!D || D.loading) return crumbs([['Design', '']]) + '<div class="box"><p class="small">Chargement…</p></div>';
    var d = D.d;
    return crumbs([['Design', '']]) +
      '<p class="sub">Change l’allure de tout le site. L’aperçu suit tes réglages en direct ; rien n’est en ligne avant « Enregistrer ».</p>' +
      '<div class="pframe small"><iframe id="df" title="Aperçu"></iframe></div>' +
      '<div class="row" style="margin-top:8px"><select id="dPage">' + [['index.html', 'Accueil'], ['arts/index.html', 'Arts'], ['caricatures/index.html', 'Caricatures'], ['articles/index.html', 'Articles'], ['read/index.html', 'Read'], ['about/index.html', 'About']].map(function (o) {
        return '<option value="' + o[0] + '"' + (D.page === o[0] ? ' selected' : '') + '>Aperçu : ' + o[1] + '</option>';
      }).join('') + '</select></div>' +
      '<div class="box"><p class="group">Couleurs</p><div class="colors">' + VARS.map(function (v) {
        var val = d.vars[v[0]] || v[2];
        return '<label class="color"><input type="color" data-var="' + v[0] + '" value="' + h(val) + '"><span>' + v[1] + (d.vars[v[0]] ? ' <button type="button" class="link" data-a="varReset" data-v="' + v[0] + '">défaut</button>' : '') + '</span></label>';
      }).join('') + '</div></div>' +
      '<div class="box"><p class="group">Polices</p>' +
      '<label for="dTitle">Titres</label><select id="dTitle">' + SERIFS.map(function (f) { return '<option' + (d.title === f ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select>' +
      '<label for="dText">Texte</label><select id="dText">' + SANS.map(function (f) { return '<option' + (d.text === f ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select>' +
      '<label for="dSize">Taille du texte : <b id="dSizeV">' + d.size + ' px</b></label><input type="range" id="dSize" min="14" max="21" step="1" value="' + d.size + '">' +
      '</div>' +
      '<div class="box"><p class="group">Formes</p>' +
      '<label for="dRad">Arrondi des cartes et boutons : <b id="dRadV">' + d.radius + ' px</b></label><input type="range" id="dRad" min="0" max="28" step="1" value="' + d.radius + '">' +
      '<label class="toggle"><input type="checkbox" id="dFrames"' + (d.frames ? ' checked' : '') + '><i></i>Titres dans un cadre</label></div>' +
      '<div class="box"><p class="group">CSS en plus <span class="small">(avancé)</span></p>' +
      '<textarea id="dExtra" class="code" spellcheck="false" placeholder=".site-header { background: #fff; }">' + h(d.extra) + '</textarea></div>' +
      '<div class="box"><button type="button" class="link" data-a="designReset">Revenir au design d’origine</button></div>' +
      '<div class="actionbar"><button class="btn" data-a="saveDesign"' + (D.dirty ? '' : ' disabled') + '>' + (D.dirty ? 'Enregistrer le design' : 'Rien à enregistrer') + '</button></div>';
  }
  function previewDoc(src, css) {
    var fu = fontUrl([S.design.d.title, S.design.d.text]);
    return src.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '').replace(/<link rel="stylesheet" href="\/assets\/custom\.css[^>]*>/, '')
      .replace('</head>', (fu ? '<link rel="stylesheet" href="' + fu + '">' : '') + '<style id="dprev"></style><style>a{pointer-events:none}</style></head>');
  }
  function mountDesign() {
    var D = S.design, f = $('df');
    if (!f || !D.d) return;
    var src = D.src[D.page];
    if (src == null) {
      fileText(S.T, D.page, '').then(function (t) { D.src[D.page] = t; if (area === 'design') mountDesign(); });
      return;
    }
    f.srcdoc = previewDoc(src);
    f.onload = function () { livePreview(); };
  }
  function livePreview() {
    var f = $('df'); if (!f || !f.contentDocument) return;
    var st = f.contentDocument.getElementById('dprev');
    if (st) st.textContent = designCss(S.design.d).replace(/@import[^;]*;/g, '');
  }

  // =====================================================================
  // FILES
  // =====================================================================
  function filesView() {
    var F = S.files;
    if (!S.T) { load(); return crumbs([['Fichiers', '']]) + '<div class="box"><p class="small">Chargement…</p></div>'; }
    if (F.file) return fileView();
    var dir = F.dir, pre = dir ? dir + '/' : '', dirs = {}, files = [];
    Object.keys(S.T.files).forEach(function (p) {
      if (pre && p.indexOf(pre) !== 0) return;
      var rest = p.slice(pre.length), i = rest.indexOf('/');
      if (i >= 0) { var dn = rest.slice(0, i); dirs[dn] = (dirs[dn] || 0) + 1; } else files.push(rest);
    });
    (F.newDirs || []).forEach(function (nd) { if (nd.indexOf(pre) === 0 && nd.slice(pre.length).indexOf('/') < 0 && !dirs[nd.slice(pre.length)]) dirs[nd.slice(pre.length)] = 0; });
    var parts = [['Fichiers', 'fdir', '']];
    if (dir) dir.split('/').forEach(function (x, i, a) { parts.push([x, 'fdir', a.slice(0, i + 1).join('/')]); });
    parts[parts.length - 1] = [parts[parts.length - 1][0], ''];
    var q = (F.q || '').toLowerCase();
    var found = q ? Object.keys(S.T.files).filter(function (p) { return p.toLowerCase().indexOf(q) >= 0; }).slice(0, 80) : null;
    return crumbs(parts) +
      '<input type="search" id="fQ" placeholder="Chercher un fichier dans tout le site…" value="' + h(F.q || '') + '">' +
      (found ? '<div class="mlist">' + found.map(function (p) {
        return '<button type="button" class="row-item srow" data-a="fopen" data-v="' + h(p) + '"><span><b>' + h(p) + '</b><small>' + size(S.T.files[p].size) + '</small></span></button>';
      }).join('') + (found.length ? '' : '<p class="small">Rien trouvé.</p>') + '</div>' :
      (!dir ? '<p class="msg info">Ici, c’est le cœur du site : chaque fichier tel qu’il est. Les pages sont refaites par le site lui-même (build/build.py) : pour leurs textes, passe plutôt par Site. GitHub garde tout l’historique.</p>' : '') +
      '<div class="row"><label class="btn2">⇪ Envoyer des fichiers ici<input type="file" id="fUp" multiple class="hidden"></label>' +
      '<button type="button" class="btn2" data-a="fnew">＋ Nouveau fichier</button><button type="button" class="btn2" data-a="fnewdir">＋ Dossier</button></div>' +
      '<div class="mlist">' +
      Object.keys(dirs).sort().map(function (d) {
        return '<button type="button" class="row-item srow" data-a="fdir" data-v="' + h(pre + d) + '"><span><b>📁 ' + h(d) + '</b><small>' + (dirs[d] ? plural(dirs[d], 'fichier') : 'vide (ajoute un fichier)') + '</small></span><span class="small">›</span></button>';
      }).join('') +
      files.sort().map(function (f) {
        return '<button type="button" class="row-item srow" data-a="fopen" data-v="' + h(pre + f) + '"><span><b>' + (isImg(f) ? '🖼 ' : isText(f) ? '📄 ' : '◻ ') + h(f) + '</b><small>' + size(S.T.files[pre + f].size) + '</small></span></button>';
      }).join('') + '</div>' +
      (dir ? '<div class="box zone"><p class="group">Ce dossier</p>' +
        '<div class="row"><input type="text" id="dMove" value="' + h(dir) + '"><button type="button" class="btn2" data-a="dmove">Renommer / déplacer</button></div>' +
        confirmBtn('ddel', 'Supprimer le dossier et tout ce qu’il contient', 'Oui, supprimer ' + h(dir) + '/') + '</div>' : ''));
  }
  var confirming = null;
  function confirmBtn(act, label, sure) {
    if (confirming === act) return '<div class="sure"><p>Tu es sûr ? (GitHub garde l’historique : Historique › Annuler.)</p><button type="button" class="btn danger" data-a="' + act + '">' + sure + '</button><button type="button" class="link" data-a="nosure">Annuler</button></div>';
    return '<button type="button" class="btn danger outline" data-a="ask" data-v="' + act + '">' + label + '</button>';
  }
  function fileView() {
    var F = S.files, f = F.file, p = f.path, dir = p.indexOf('/') > 0 ? p.replace(/\/[^/]*$/, '') : '';
    var parts = [['Fichiers', 'fdir', '']];
    if (dir) dir.split('/').forEach(function (x, i, a) { parts.push([x, 'fdir', a.slice(0, i + 1).join('/')]); });
    parts.push([p.split('/').pop(), '']);
    var gen = /(^|\/)index\.html$|^404\.html$/.test(p) && !/^(admin|manage|compteur)\//.test(p);
    var body;
    if (f.isNew || f.text != null) {
      body = (gen ? '<p class="msg info">Cette page est refaite par le site à chaque reconstruction : un changement fait ici serait perdu. Pour ses textes, utilise Site › Textes et images des pages.</p>' : '') +
        '<textarea id="fText" class="code" spellcheck="false" wrap="off"></textarea>' +
        '<div class="row"><label class="toggle"><input type="checkbox" id="fWrap"><i></i>Retour à la ligne</label></div>' +
        (/^(build|assets)\//.test(p) ? '<label class="toggle"><input type="checkbox" id="fRebuild" checked><i></i>Reconstruire le site avec ce changement</label>' : '') +
        '<button type="button" class="btn" data-a="fsave">Enregistrer</button>';
    } else if (f.loading) body = '<p class="small">Chargement…</p>';
    else body = (f.url ? '<div class="hero"><img src="' + f.url + '" alt=""></div>' : '<p class="small">Fichier non texte (' + size(f.size || 0) + ').</p>') +
      '<label class="pick">Remplacer par un autre fichier<input type="file" id="fRepl"></label>';
    return crumbs(parts) +
      '<div class="bar"><span class="small">' + (f.isNew ? 'Nouveau fichier' : size(f.size || 0)) + '</span>' +
      (f.isNew ? '' : '<span><button type="button" class="link" data-a="fdl">Télécharger</button>' +
        (/^(?!build\/|manage\/)/.test(p) ? ' · <a class="small" href="/' + h(p.replace(/index\.html$/, '')) + '" target="_blank" rel="noopener">Ouvrir sur le site ↗</a>' : '') + '</span>') + '</div>' +
      '<div class="box">' + body + '</div>' +
      (f.isNew ? '' : '<div class="box"><p class="group">Renommer / déplacer</p><div class="row"><input type="text" id="fMove" value="' + h(p) + '"><button type="button" class="btn2" data-a="fmove">OK</button></div></div>' +
        '<div class="box zone"><p class="group">Supprimer</p>' + confirmBtn('fdel', 'Supprimer ce fichier', 'Oui, supprimer') + '</div>');
  }

  // =====================================================================
  // HISTORY
  // =====================================================================
  function histView() {
    var Hs = S.hist;
    if (!Hs.list) {
      if (!Hs.loading) {
        Hs.loading = true;
        K.gh('/commits?sha=' + BRANCH + '&per_page=40').then(function (l) { Hs.list = l; Hs.loading = false; render(); }, function (e) { Hs.loading = false; say('err', K.failText(e)); });
      }
      return crumbs([['Historique', '']]) + '<div class="box"><p class="small">Chargement…</p></div>';
    }
    if (Hs.open) return commitView();
    return crumbs([['Historique', '']]) +
      '<p class="sub">Les 40 derniers changements du site, le plus récent en haut. Touche un changement pour l’annuler ou remettre le site comme il était à ce moment-là.</p>' +
      '<div class="mlist">' + Hs.list.map(function (c, i) {
        return '<button type="button" class="row-item srow" data-a="hopen" data-v="' + i + '"><span><b dir="auto">' + h(c.commit.message.split('\n')[0]) + '</b><small>' +
          fdate(c.commit.author.date) + ' · ' + h(c.commit.author.name) + '</small></span><span class="small">›</span></button>';
      }).join('') + '</div><button type="button" class="link" data-a="hreload">Recharger</button>';
  }
  function commitView() {
    var c = S.hist.open, first = S.hist.list[0] && S.hist.list[0].sha === c.sha;
    var files = c.files || [];
    return crumbs([['Historique', 'hhome'], [fdate(c.commit.author.date), '']]) +
      '<div class="box"><p dir="auto"><b>' + h(c.commit.message) + '</b></p><p class="small">' + h(c.commit.author.name) + ' · ' + fdate(c.commit.author.date) + '</p>' +
      (c.files ? '<p class="group">' + plural(files.length, 'fichier') + (files.length >= 300 ? ' (au moins)' : '') + '</p><div class="flist">' + files.slice(0, 60).map(function (f) {
        return '<div><span class="st st-' + f.status + '">' + ({ added: 'ajouté', removed: 'supprimé', modified: 'modifié', renamed: 'renommé' }[f.status] || f.status) + '</span> ' + h(f.filename) + '</div>';
      }).join('') + (files.length > 60 ? '<div class="small">… et ' + (files.length - 60) + ' autres</div>' : '') + '</div>' : '<p class="small">Chargement des fichiers…</p>') + '</div>' +
      '<div class="box"><p class="group">Annuler ce changement</p><p class="small">Remet les fichiers de ce changement comme ils étaient juste avant. ' +
      (first ? '' : 'Attention : si des changements plus récents ont touché les mêmes fichiers, ils seront écrasés eux aussi.') + '</p>' +
      (c.files && files.length < 300 ? confirmBtn('hrevert', 'Annuler ce changement', 'Oui, annuler ce changement') : '<p class="small">Trop de fichiers : utilise plutôt « Remettre tout le site » sur le changement d’avant.</p>') + '</div>' +
      '<div class="box zone"><p class="group">Remettre tout le site à cet état</p><p class="small">Le site redevient exactement comme juste après ce changement. Tout ce qui a été fait depuis disparaît (mais reste dans l’historique : tu peux revenir en arrière).</p>' +
      confirmBtn('hrestore', 'Remettre le site à cet état', 'Oui, remettre le site comme le ' + fdate(c.commit.author.date)) + '</div>';
  }

  // =====================================================================
  // SETTINGS
  // =====================================================================
  function setView() {
    return crumbs([['Réglages', '']]) +
      '<div class="box"><p class="group">Mot de passe de Manage sur ce téléphone</p>' +
      '<label for="sP1">Nouveau mot de passe</label><input type="password" id="sP1" autocomplete="new-password">' +
      '<label for="sP2">Répète-le</label><input type="password" id="sP2" autocomplete="new-password">' +
      '<button type="button" class="btn2" data-a="setPass">Changer le mot de passe</button></div>' +
      '<div class="box"><p class="group">Mot de passe de la page Inspirations</p>' +
      '<p class="small">Celui que les visiteurs doivent taper pour voir Inspirations. Ceux qui l’avaient déjà ouverte devront taper le nouveau.</p>' +
      '<label for="sI1">Nouveau mot de passe</label><input type="password" id="sI1" autocomplete="off">' +
      '<label for="sI2">Répète-le</label><input type="password" id="sI2" autocomplete="off">' +
      '<button type="button" class="btn2" data-a="setInsp">Changer et reconstruire le site</button></div>' +
      '<div class="box"><p class="group">Clé GitHub</p><p class="small">Si la clé a expiré ou pour en mettre une autre : tu devras la coller de nouveau et choisir un mot de passe.</p>' +
      confirmBtn('setKey', 'Changer de clé GitHub', 'Oui, oublier la clé de ce téléphone') + '</div>' +
      '<div class="box"><p class="group">Le site</p>' +
      '<button type="button" class="btn2" data-a="rebuild">⟳ Reconstruire tout le site</button>' +
      '<p class="small" style="margin-top:10px">Adresse de cette page : benkhalifa.tn/manage/ — invisible sur le site, non indexée, et inutile sans la clé et ton mot de passe. ' +
      '<a href="https://github.com/kbk93/kbk93.github.io" target="_blank" rel="noopener">Le dépôt sur GitHub ↗</a></p></div>';
  }

  // =====================================================================
  // Actions
  // =====================================================================
  function act(a, v, el) {
    if (BUSY) return;
    if (a !== 'ask' && a !== 'nosure') confirming = null;
    switch (a) {
      case 'ask': confirming = v; return render();
      case 'nosure': return render();
      // ----- site -----
      case 'home': S.site.view = 'home'; S.site.struct = null; S.site.cats = null; say(); return render();
      case 'pages': S.site.view = 'pages'; say(); return S.T ? render() : load();
      case 'struct': S.site.view = 'struct'; S.site.struct = null; say(); return render();
      case 'cats': S.site.view = 'cats'; S.site.cats = null; say(); return render();
      case 'rebuild':
        return save({}, 'Reconstruction du site (Manage)', 'Site reconstruit.');
      case 'openPage': {
        var E = S.site.edit = { path: v, src: null, edits: [], sel: null };
        S.site.view = 'edit'; say(); render(); window.scrollTo(0, 0);
        return headTree().then(function (T) { S.T = T; return fileText(T, v, null); }).then(function (t) {
          if (S.site.edit !== E) return;
          if (t == null) { say('err', 'Page introuvable.'); S.site.view = 'pages'; return render(); }
          E.src = t; render();
        }, function (e) { say('err', K.failText(e)); });
      }
      case 'code': S.site.view = 'home'; return openFileArea(v);
      case 'closePanel': S.site.edit.sel = null; return drawPanel();
      case 'undoEdit': {
        var E2 = S.site.edit, last = E2.edits.pop();
        E2.preview = E2.edits.reduce(function (s, x) { return s.split(x.old).join(x.nu); }, E2.src);
        say(); return render();
      }
      case 'applyText': {
        var s = S.site.edit.sel, nv = $('edText').value.replace(/^\s+|\s+$/g, '');
        if (!nv) return say('err', 'Le texte ne peut pas être vide.');
        var lead = s.value.match(/^\s*/)[0], trail = s.value.match(/\s*$/)[0];
        var src = S.site.edit.preview || S.site.edit.src;
        var f = sourceForm(src, s.value, s.only);
        if (!f) return say('err', 'Ce texte n’a pas été retrouvé dans la page. Il est sans doute écrit par un script : utilise Fichiers.');
        return addEdit(f.pre + f.o + f.post, f.pre + f.enc(lead + nv + trail) + f.post, $('edAll').checked ? '*' : 'page',
          '« ' + nv.slice(0, 40) + (nv.length > 40 ? '…' : '') + ' »');
      }
      case 'applyTr': {
        var t = S.site.edit.sel, en = $('edEn').value.trim(), fr = $('edFr').value.trim(), ar = $('edAr').value.trim();
        if (!en || !fr || !ar) return say('err', 'Remplis les trois langues.');
        return addEdit(trForm(t.en, t.fr, t.ar, t.lang, t.dir), trForm(en, fr, ar, t.lang, t.dir), $('edAll').checked ? '*' : 'page', '« ' + en + ' »');
      }
      case 'saveTexts': return saveTexts();
      // structure
      case 'hubUp': case 'hubDown': {
        var X = S.site.struct, i = +v, j = a === 'hubUp' ? i - 1 : i + 1, tmp = X.hubs[i];
        X.hubs[i] = X.hubs[j]; X.hubs[j] = tmp; X.dirty = true; return render();
      }
      case 'secUp': case 'secDown': {
        var X2 = S.site.struct, ij = v.split(':').map(Number), l = X2.hubs[ij[0]].secs, k = ij[1], k2 = a === 'secUp' ? k - 1 : k + 1, t2 = l[k];
        l[k] = l[k2]; l[k2] = t2; X2.dirty = true; return render();
      }
      case 'secOff': {
        var X3 = S.site.struct, ij3 = v.split(':').map(Number), key = X3.hubs[ij3[0]].secs.splice(ij3[1], 1)[0];
        X3.removed.push(key); X3.dirty = true;
        say('info', '« ' + (X3.titles[key] || key) + ' » sera retiré du site quand tu enregistreras.');
        return render();
      }
      case 'saveStruct': {
        var X4 = S.site.struct, hubs = {};
        X4.hubs.forEach(function (x) { hubs[x.slug] = x.secs.slice(); });
        var cfg = { order: X4.hubs.map(function (x) { return x.slug; }), hubs: hubs, removed: X4.removed.slice() };
        return save({ 'build/data/site.json': JSON.stringify(cfg, null, 1) + '\n' }, 'Manage : structure du site', 'Structure enregistrée.', function () { S.site.struct = null; });
      }
      // categories
      case 'catUp': case 'catDown': {
        var C = S.site.cats, gi = v.split(':'), list = C.data[gi[0]], n = +gi[1], n2 = a === 'catUp' ? n - 1 : n + 1, t3 = list[n];
        list[n] = list[n2]; list[n2] = t3; C.dirty = true; C.open = gi[0]; return render();
      }
      case 'saveCats': {
        var C2 = S.site.cats, bad = null;
        CAT_GROUPS.forEach(function (g) { (C2.data[g[0]] || []).forEach(function (x) { if (!String(x.name).trim()) bad = x.slug; }); });
        if (bad) return say('err', 'Un nom est vide (' + bad + ').');
        return save({ 'build/data/categories.json': JSON.stringify(C2.data, null, 1) }, 'Manage : noms et ordre des catégories', 'Catégories enregistrées.', function () {
          S.site.cats = null; if (window.KBKManage) window.KBKManage.stale();
        });
      }
      // ----- design -----
      case 'varReset': delete S.design.d.vars[v]; S.design.dirty = true; return render();
      case 'designReset': S.design.d = JSON.parse(JSON.stringify(DEF)); S.design.dirty = true; say('info', 'Design d’origine dans l’aperçu. Enregistre pour le remettre sur le site.'); return render();
      case 'saveDesign': {
        var css = designCss(S.design.d);
        var plain = JSON.stringify(S.design.d) === JSON.stringify(DEF);
        return save({ 'assets/custom.css': plain ? '' : css }, 'Manage : design', 'Design enregistré.', function () { S.design.orig = css; S.design.dirty = false; });
      }
      // ----- files -----
      case 'fdir': S.files.dir = v || ''; S.files.file = null; S.files.q = ''; say(); return render();
      case 'fopen': return openFile(v);
      case 'fnew': {
        var name = prompt('Nom du nouveau fichier (ex. notes.txt, assets/extra.js) :', '');
        if (!name) return;
        name = name.trim().replace(/^\/+/, '');
        var path = name.indexOf('/') >= 0 ? name : (S.files.dir ? S.files.dir + '/' : '') + name;
        if (S.T.files[path]) return openFile(path);
        S.files.file = { path: path, text: '', isNew: true }; return render();
      }
      case 'fnewdir': {
        var dn = prompt('Nom du nouveau dossier :', '');
        if (!dn) return;
        var full = (S.files.dir ? S.files.dir + '/' : '') + dn.trim().replace(/^\/+|\/+$/g, '');
        S.files.newDirs = (S.files.newDirs || []).concat([full]); S.files.dir = full; return render();
      }
      case 'fsave': return saveFile();
      case 'fdl': return download();
      case 'fmove': {
        var from = S.files.file.path, to = $('fMove').value.trim().replace(/^\/+/, '');
        if (!to || to === from) return;
        return simple('Manage : ' + from + ' → ' + to, function (T) {
          if (!T.files[from]) throw gone(from);
          if (T.files[to]) { var e = new Error('« ' + to + ' » existe déjà.'); e.gone = true; throw e; }
          return [{ path: to, sha: T.files[from].sha }, { path: from, del: true }];
        }, 'Fichier déplacé.', function () { S.files.file = null; S.files.dir = to.indexOf('/') > 0 ? to.replace(/\/[^/]*$/, '') : ''; S.T = null; load(); });
      }
      case 'fdel': {
        var p = S.files.file.path;
        return simple('Manage : suppression de ' + p, function (T) { return [{ path: p, del: true }]; }, 'Fichier supprimé.', function () { S.files.file = null; S.T = null; load(); });
      }
      case 'dmove': {
        var d0 = S.files.dir, d1 = $('dMove').value.trim().replace(/^\/+|\/+$/g, '');
        if (!d1 || d1 === d0) return;
        return simple('Manage : dossier ' + d0 + ' → ' + d1, function (T) {
          var l2 = [];
          Object.keys(T.files).forEach(function (f) { if (f.indexOf(d0 + '/') === 0) l2.push({ path: d1 + f.slice(d0.length), sha: T.files[f].sha }, { path: f, del: true }); });
          return l2;
        }, 'Dossier déplacé.', function () { S.files.dir = d1; S.T = null; load(); });
      }
      case 'ddel': {
        var d2 = S.files.dir;
        if (/^(manage|build|assets)$/.test(d2) && !confirm('C’est un dossier essentiel au site. Vraiment le supprimer ?')) return render();
        return simple('Manage : suppression du dossier ' + d2, function (T) {
          return Object.keys(T.files).filter(function (f) { return f.indexOf(d2 + '/') === 0; }).map(function (f) { return { path: f, del: true }; });
        }, 'Dossier supprimé.', function () { S.files.dir = d2.indexOf('/') > 0 ? d2.replace(/\/[^/]*$/, '') : ''; S.T = null; load(); });
      }
      // ----- history -----
      case 'hreload': S.hist = { list: null, open: null }; return render();
      case 'hhome': S.hist.open = null; return render();
      case 'hopen': {
        var c = S.hist.list[+v];
        S.hist.open = { sha: c.sha, commit: c.commit, parents: c.parents }; render(); window.scrollTo(0, 0);
        return K.gh('/commits/' + c.sha).then(function (d) { if (S.hist.open && S.hist.open.sha === c.sha) { S.hist.open.files = d.files || []; S.hist.open.parents = d.parents; render(); } });
      }
      case 'hrevert': {
        var o = S.hist.open;
        if (!o.parents || !o.parents.length) return say('err', 'C’est le tout premier changement : impossible de l’annuler.');
        return simple('Manage : annulation de « ' + o.commit.message.split('\n')[0] + ' »', function (T) {
          return K.gh('/git/commits/' + o.parents[0].sha).then(function (pc) { return K.gh('/git/trees/' + pc.tree.sha + '?recursive=1'); }).then(function (pt) {
            var old = {};
            pt.tree.forEach(function (x) { if (x.type === 'blob') old[x.path] = x.sha; });
            var l3 = [];
            o.files.forEach(function (f) {
              if (f.status === 'renamed' && f.previous_filename) { if (old[f.previous_filename]) l3.push({ path: f.previous_filename, sha: old[f.previous_filename] }); l3.push({ path: f.filename, del: true }); }
              else if (old[f.filename]) l3.push({ path: f.filename, sha: old[f.filename] });
              else l3.push({ path: f.filename, del: true });
            });
            return l3;
          });
        }, 'Changement annulé.', function () { S.hist = { list: null, open: null }; S.T = null; });
      }
      case 'hrestore': {
        var o2 = S.hist.open;
        setBusy(true); render();
        return K.gh('/git/ref/heads/' + BRANCH).then(function (ref) {
          return K.gh('/git/commits/' + o2.sha).then(function (c2) {
            return K.gh('/git/commits', { method: 'POST', body: { message: 'Manage : site remis à l’état du ' + fdate(o2.commit.author.date) + ' (« ' + o2.commit.message.split('\n')[0] + ' »)', tree: c2.tree.sha, parents: [ref.object.sha] } });
          });
        }).then(function (nc) { return K.moveRef(nc.sha); }).then(function () {
          setBusy(false); S.hist = { list: null, open: null }; S.T = null; render();
          say('ok', 'Le site est remis comme il était. En ligne d’ici 1 à 2 minutes.');
        }, function (e) { setBusy(false); render(); say('err', K.failText(e)); });
      }
      // ----- settings -----
      case 'setPass': {
        var p1 = $('sP1').value, p2 = $('sP2').value;
        if (p1.length < 6) return say('err', 'Au moins 6 caractères.');
        if (p1 !== p2) return say('err', 'Les deux mots de passe ne sont pas pareils.');
        return K.rekey(p1).then(function () { $('sP1').value = $('sP2').value = ''; say('ok', 'Mot de passe changé sur ce téléphone.'); }, function () { say('err', 'Impossible d’enregistrer (mode privé ?).'); });
      }
      case 'setInsp': return setInspPass();
      case 'setKey': return K.reset();
    }
  }
  function gone(p) { var e = new Error('« ' + p + ' » n’existe plus (déjà changé ?). Recharge.'); e.gone = true; return e; }

  function saveTexts() {
    var E = S.site.edit, path = E.path, edits = E.edits.slice(), glob = edits.some(function (x) { return x.scope === '*'; });
    setBusy(true); render();
    var job = function (T) {
      return fileText(T, 'build/data/texts.json', '{}').then(function (t) {
        var tx = JSON.parse(t);
        edits.forEach(function (x) {
          var key = x.scope === '*' ? '*' : path, list = tx[key] = tx[key] || [], hit = null;
          list.forEach(function (pr) { if (pr[1] === x.old) hit = pr; });   // changed again: keep one pair
          if (hit) hit[1] = x.nu; else list.push([x.old, x.nu]);
          tx[key] = list.filter(function (pr) { return pr[0] !== pr[1]; });
          if (!tx[key].length) delete tx[key];
        });
        return JSON.stringify(tx, null, 1) + '\n';
      });
    };
    var done = function (r) {
      setBusy(false);
      S.site.edit = { path: path, src: null, edits: [], sel: null };
      render();
      say('ok', (r.none ? 'Rien n’a changé.' : plural(edits.length, 'changement') + ' enregistré' + (edits.length > 1 ? 's' : '') + '.') + ' En ligne d’ici 1 à 2 minutes.');
      headTree().then(function (T) { S.T = T; return fileText(T, path, ''); }).then(function (t) { if (S.site.edit && S.site.edit.path === path) { S.site.edit.src = t; render(); } });
    };
    var fail = function (e) { setBusy(false); render(); say('err', e.build || /moteur/.test(e.message) ? e.message : K.failText(e)); };
    if (glob) {
      // texts shown on every page: build.py puts them everywhere
      return headTree().then(job).then(function (txt) { return rebuild({ 'build/data/texts.json': txt }, 'Manage : textes (' + pageUrl(path) + ')'); }).then(done, fail);
    }
    return commit('Manage : textes de ' + pageUrl(path), function (T) {
      return Promise.all([job(T), fileText(T, path, null)]).then(function (r) {
        if (r[1] == null) throw gone(path);
        var page = edits.reduce(function (s, x) { return s.split(x.old).join(x.nu); }, r[1]);
        return [{ path: 'build/data/texts.json', text: r[0] }, { path: path, text: page }];
      });
    }).then(done, fail);
  }

  // ----- image of a page, replaced at the same address -----
  function replaceImage(file) {
    var s = S.site.edit.sel, path = s.src.split('?')[0].slice(1), orig = /-thumb\.jpg$/.test(path) ? path.replace(/-thumb\.jpg$/, '.jpg') : path;
    var up = /^uploads\//.test(orig) && /\.jpe?g$/i.test(orig);
    setBusy(true); say('info', 'Préparation de l’image…');
    var prep = up ? K.prepare(file).then(function (b) {
      var l = [{ path: orig, bytes: K.unb64(b[0]) }];
      if (S.T.files[orig.replace(/\.jpe?g$/i, '-thumb.jpg')]) l.push({ path: orig.replace(/\.jpe?g$/i, '-thumb.jpg'), bytes: K.unb64(b[1]) });
      return l;
    }) : resizeAs(file, orig).then(function (bytes) { return [{ path: orig, bytes: bytes }]; });
    return prep.then(function (list) {
      return commit('Manage : image ' + orig + ' remplacée', function () { return list; });
    }).then(function () {
      setBusy(false); S.site.edit.sel = null; render();
      say('ok', 'Image remplacée. En ligne d’ici 1 à 2 minutes (le téléphone peut garder l’ancienne un moment en mémoire).');
    }, function (e) { setBusy(false); render(); say('err', K.failText(e)); });
  }
  function resizeAs(file, path) {
    var ext = (path.split('.').pop() || '').toLowerCase();
    if (ext === 'svg' || ext === 'gif') return file.arrayBuffer().then(function (b) { return new Uint8Array(b); });
    var type = ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
    return K.loadBitmap(file).then(function (bm) {
      var W = bm.width, H = bm.height, k = Math.min(1, 1800 / Math.max(W, H)), c = document.createElement('canvas');
      c.width = Math.round(W * k); c.height = Math.round(H * k);
      c.getContext('2d').drawImage(bm, 0, 0, c.width, c.height);
      return new Promise(function (res) { c.toBlob(res, type, .86); });
    }).then(function (b) { return b.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); });
  }

  // ----- files -----
  function openFileArea(path) {
    if (window.KBKStudio) setTopArea('files');
    return openFile(path);
  }
  function setTopArea(t) { var b = document.querySelector('#mnav button[data-top="' + t + '"]'); if (b) b.click(); }
  function openFile(p) {
    var F = S.files, meta = S.T && S.T.files[p];
    F.q = '';
    if (!meta) return load(function () { if (S.T.files[p]) return openFile(p); });
    F.file = { path: p, size: meta.size, sha: meta.sha, loading: true };
    render(); window.scrollTo(0, 0);
    return blob(meta.sha).then(function (b) {
      if (!F.file || F.file.path !== p) return;
      F.file.loading = false;
      if (isText(p) || (meta.size < 200000 && !isImg(p) && !/[\x00-\x08\x0E-\x1F]/.test(dec.decode(b.subarray(0, 2000))))) F.file.text = dec.decode(b);
      else if (isImg(p)) F.file.url = URL.createObjectURL(new Blob([b], { type: p.toLowerCase().indexOf('.svg') > 0 ? 'image/svg+xml' : 'image/' + (p.split('.').pop().toLowerCase().replace('jpg', 'jpeg')) }));
      F.file.bytes = b;
      render();
    }, function (e) { say('err', K.failText(e)); });
  }
  function saveFile() {
    var f = S.files.file, txt = $('fText').value, p = f.path;
    if (/\.json$/i.test(p)) { try { JSON.parse(txt); } catch (e) { return say('err', 'Ce JSON contient une erreur, rien n’est envoyé : ' + e.message); } }
    var rb = $('fRebuild') && $('fRebuild').checked;
    var after = function () { f.text = txt; f.draft = null; f.isNew = false; S.T = null; headTree().then(function (T) { S.T = T; }); };
    if (rb) {
      var ov = {}; ov[p] = txt;
      return save(ov, 'Manage : ' + p, 'Fichier enregistré et site reconstruit.', after);
    }
    return simple('Manage : ' + p, function () { return [{ path: p, text: txt }]; }, 'Fichier enregistré.', after);
  }
  function download() {
    var f = S.files.file;
    if (!f.bytes) return;
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([f.text != null && f.bytes == null ? f.text : f.bytes]));
    a.download = f.path.split('/').pop(); document.body.appendChild(a); a.click(); a.remove();
  }
  function upload(files) {
    var dir = S.files.dir, list = Array.prototype.slice.call(files);
    if (!list.length) return;
    return Promise.all(list.map(function (f) { return f.arrayBuffer().then(function (b) { return { path: (dir ? dir + '/' : '') + f.name, bytes: new Uint8Array(b) }; }); }))
      .then(function (l) {
        return simple('Manage : ' + (l.length > 1 ? l.length + ' fichiers envoyés dans /' + dir : l[0].path), function () { return l; },
          plural(l.length, 'fichier') + ' envoyé' + (l.length > 1 ? 's' : '') + '.', function () { S.T = null; load(); });
      });
  }
  function replaceFile(file) {
    var p = S.files.file.path;
    return file.arrayBuffer().then(function (b) {
      return simple('Manage : ' + p + ' remplacé', function () { return [{ path: p, bytes: new Uint8Array(b) }]; }, 'Fichier remplacé.', function () { S.T = null; headTree().then(function (T) { S.T = T; openFile(p); }); });
    });
  }

  // ----- Inspirations password: new salt and PBKDF2 hash in assets/lock.js -----
  function setInspPass() {
    var p1 = $('sI1').value, p2 = $('sI2').value;
    if (p1.length < 4) return say('err', 'Au moins 4 caractères.');
    if (p1 !== p2) return say('err', 'Les deux mots de passe ne sont pas pareils.');
    var salt = crypto.getRandomValues(new Uint8Array(16)), hex = function (u) { return Array.prototype.map.call(u, function (b) { return ('0' + b.toString(16)).slice(-2); }).join(''); };
    return crypto.subtle.importKey('raw', enc.encode(p1), 'PBKDF2', false, ['deriveBits']).then(function (k) {
      return crypto.subtle.deriveBits({ name: 'PBKDF2', salt: salt, iterations: 150000, hash: 'SHA-256' }, k, 256);
    }).then(function (bits) {
      return headTree().then(function (T) { return fileText(T, 'assets/lock.js', null); }).then(function (js) {
        if (!js || !/var SALT = '[0-9a-f]+';/.test(js)) throw new Error('assets/lock.js non reconnu');
        js = js.replace(/var SALT = '[0-9a-f]+';/, "var SALT = '" + hex(salt) + "';").replace(/var HASH = '[0-9a-f]+';/, "var HASH = '" + hex(new Uint8Array(bits)) + "';");
        $('sI1').value = $('sI2').value = '';
        return save({ 'assets/lock.js': js }, 'Manage : nouveau mot de passe pour Inspirations', 'Mot de passe d’Inspirations changé.');
      });
    }).catch(function (e) { say('err', e.message); });
  }

  // =====================================================================
  // Events
  // =====================================================================
  function init() {
    root = $('stRoot');
    root.addEventListener('click', function (e) {
      var b = e.target.closest('[data-a]');
      if (!b || !root.contains(b) || b.disabled) return;
      act(b.getAttribute('data-a'), b.getAttribute('data-v'), b);
    });
    root.addEventListener('input', function (e) {
      var t = e.target;
      if (t.id === 'pgQ') { S.site.q = t.value; var pos = t.selectionStart; render(); var q = $('pgQ'); q.focus(); q.setSelectionRange(pos, pos); return; }
      if (t.id === 'fText' && S.files.file) { S.files.file.draft = t.value; return; }
      if (t.id === 'fQ') { S.files.q = t.value; var p2 = t.selectionStart; render(); var q2 = $('fQ'); q2.focus(); q2.setSelectionRange(p2, p2); return; }
      if (area === 'site' && S.site.view === 'cats' && (t.classList.contains('cn') || t.classList.contains('ci'))) {
        var C = S.site.cats, v = t.getAttribute('data-v').split(':'), row = C.data[v[0]][+v[1]];
        if (t.classList.contains('cn')) row.name = t.value; else row[v[2]] = t.value;
        if (!C.dirty) { C.dirty = true; var sb = root.querySelector('[data-a=saveCats]'); if (sb) { sb.disabled = false; sb.textContent = 'Enregistrer et reconstruire le site'; } }
        return;
      }
      if (area === 'design' && S.design && S.design.d) {
        var d = S.design.d;
        if (t.getAttribute('data-var')) d.vars[t.getAttribute('data-var')] = t.value;
        else if (t.id === 'dSize') { d.size = +t.value; $('dSizeV').textContent = t.value + ' px'; }
        else if (t.id === 'dRad') { d.radius = +t.value; $('dRadV').textContent = t.value + ' px'; }
        else if (t.id === 'dExtra') d.extra = t.value;
        else return;
        markDesign(); livePreview();
      }
    });
    root.addEventListener('change', function (e) {
      var t = e.target;
      if (t.id === 'edImg' && t.files[0]) return replaceImage(t.files[0]);
      if (t.id === 'fUp' && t.files.length) return upload(t.files);
      if (t.id === 'fRepl' && t.files[0]) return replaceFile(t.files[0]);
      if (t.id === 'fWrap') { $('fText').setAttribute('wrap', t.checked ? 'soft' : 'off'); return; }
      if (t.classList.contains('mv') && t.value) {
        var X = S.site.struct, ij = t.getAttribute('data-v').split(':').map(Number), key = X.hubs[ij[0]].secs.splice(ij[1], 1)[0];
        X.hubs.filter(function (x) { return x.slug === t.value; })[0].secs.push(key); X.dirty = true; return render();
      }
      if (t.classList.contains('back') && t.value) {
        var X2 = S.site.struct, key2 = X2.removed.splice(+t.getAttribute('data-v'), 1)[0];
        X2.hubs.filter(function (x) { return x.slug === t.value; })[0].secs.push(key2); X2.dirty = true; return render();
      }
      if (area === 'design' && S.design && S.design.d) {
        var d = S.design.d;
        if (t.id === 'dTitle') d.title = t.value;
        else if (t.id === 'dText') d.text = t.value;
        else if (t.id === 'dFrames') d.frames = t.checked;
        else if (t.id === 'dPage') { S.design.page = t.value; return mountDesign(); }
        else return;
        markDesign(); mountDesign();
      }
    });
    root.addEventListener('toggle', function (e) {
      if (area === 'site' && S.site.cats && e.target.open && e.target.getAttribute('data-g')) S.site.cats.open = e.target.getAttribute('data-g');
    }, true);
  }
  function markDesign() {
    if (S.design.dirty) return;
    S.design.dirty = true;
    var b = root.querySelector('[data-a=saveDesign]'); if (b) { b.disabled = false; b.textContent = 'Enregistrer le design'; }
  }

  window.KBKStudio = {
    open: function (t) {
      if (!root) init();
      if (area !== t) { say(); confirming = null; }
      area = t;
      if (t === 'files' || t === 'site') { if (!S.T) return load(); }
      if (t === 'hist' && S.hist.list) S.hist = { list: null, open: null };
      render();
    },
    rebuild: rebuild, commit: commit, headTree: headTree,
    // for the tests
    _: { sourceForm: sourceForm, trForm: trForm, designCss: designCss, parseDesign: parseDesign, S: S }
  };
})();
