/* /manage/vault-admin.js — the vault (assets/vault.js) inside /manage/.
 *
 * Creates the vault of a private theme (Daft), encrypts what goes in, opens what is
 * already there for « Modifier / Supprimer ». The secret phrase and the opened
 * pictures stay in this tab's memory: never saved, never sent.
 */
(function () {
  'use strict';
  var V = window.KBKVault, K = window.KBK, P, BRANCH = 'main';
  var priv = {}, metas = {}, urls = {};   // pub → private key; src → caption…; src → blob: address

  window.addEventListener('load', function () { P = window.KBKPure; });   // manage.js comes after this file
  function err(t) { var e = new Error(t); e.gone = true; e.build = true; return e; }
  function sha(path) { return K.gh('/contents/' + encodeURI(path) + '?ref=' + BRANCH).then(function (f) { return f.sha; }); }
  function repoBytes(path) {
    return sha(path).then(function (s) { return K.gh('/git/blobs/' + s); }).then(function (b) { return K.unb64(b.content.replace(/\n/g, '')); });
  }
  function webBytes(u) {
    return fetch(u).then(function (r) { if (!r.ok) throw 0; return r.arrayBuffer(); }).then(function (b) { return new Uint8Array(b); })
      .catch(function () { throw err('Cette ancienne image est restée sur WordPress et ne peut pas être copiée d’ici. Télécharge-la, puis publie-la dans Daft.'); });
  }
  function isBin(src) { return /\.bin$/.test(src || ''); }
  function b64files(files) { return files.map(function (f) { return { path: f.path, b64: V.b64(f.bytes) }; }); }

  // { big, small, meta, d } of any picture of the site, in clear
  function plain(it, lock) {
    if (isBin(it.src)) {
      var k = lock && priv[lock.pub];
      if (!k) return Promise.reject(err('Le coffre est fermé : ouvre-le d’abord avec ta phrase secrète.'));
      return Promise.all([repoBytes(it.src.slice(1)).then(function (b) { return V.unseal(k, b, it.src); }),
        repoBytes(V.thumbOf(it.src).slice(1)).then(function (b) { return V.unseal(k, b, V.thumbOf(it.src)); }), V.openMeta(k, it)])
        .then(function (x) { return { big: new Uint8Array(x[0]), small: new Uint8Array(x[1]), meta: x[2], d: it.d || '' }; });
    }
    var up = it.src.indexOf('/uploads/') === 0;
    return Promise.all([up ? repoBytes(it.src.slice(1)) : webBytes(it.src + '?w=1600'), up ? repoBytes(P.thumb(it.src).slice(1)) : webBytes(P.thumb(it.src))])
      .then(function (x) { return { big: x[0], small: x[1], meta: { alt: it.alt || '', title: it.title || '', caption: it.caption || '' }, d: P.imgDate(it.src) }; });
  }
  // → { item, files: [{ path, bytes }] }
  function put(lock, big, small, meta, d) {
    return V.pack(lock, big, small, meta).then(function (r) { r.item.d = d; metas[r.item.src] = meta; return r; });
  }
  function serial(list, fn) {
    var out = [];
    return list.reduce(function (c, x, i) { return c.then(function () { return fn(x, i); }).then(function (r) { out.push(r); }); }, Promise.resolve()).then(function () { return out; });
  }

  function open(lock, phrase, items) {
    return V.open(lock, phrase).then(function (k) { priv[lock.pub] = k; return readMetas(lock, items); });
  }
  function readMetas(lock, items) {
    var k = priv[lock.pub];
    return Promise.all(items.filter(function (it) { return it.m && !metas[it.src]; }).map(function (it) {
      return V.openMeta(k, it).then(function (m) { metas[it.src] = m; }, function () { metas[it.src] = { alt: '', title: '', caption: '' }; });
    }));
  }
  // Fills <img data-vs="…"> with the opened pictures
  function hydrate(root, lock) {
    var k = lock && priv[lock.pub]; if (!k) return;
    Array.prototype.forEach.call(root.querySelectorAll('img[data-vs]'), function (im) {
      var s = im.getAttribute('data-vs');
      urls[s] = urls[s] || repoBytes(s.slice(1)).then(function (b) { return V.unseal(k, b, s); })
        .then(function (b) { return URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })); });
      urls[s].then(function (u) { im.src = u; }, function () { delete urls[s]; im.alt = '⚠'; });
    });
  }

  // Theme `slug` becomes a vault: its pictures are encrypted, the clear files leave the
  // site, and everything is rebuilt, all in one commit.
  function create(slug, phrase, status) {
    var cats, gals, lock, over = {};
    status('Création du coffre…');
    return Promise.all([K.readText('build/data/categories.json', BRANCH), K.readText('build/data/galleries.json', BRANCH)]).then(function (t) {
      cats = JSON.parse(t[0]); gals = JSON.parse(t[1]);
      var row = cats.caricatures.filter(function (x) { return x.slug === slug; })[0];
      if (!row) throw err('Thème introuvable : ' + slug);
      if (V.is(row.lock)) throw err('Le coffre existe déjà. Recharge la page.');
      return V.create(phrase).then(function (l) {
        lock = row.lock = l;
        return V.open(l, phrase);   // checked before anything is replaced
      });
    }).then(function (k) {
      priv[lock.pub] = k;
      var g = gals[slug] = gals[slug] || { intro: [], items: [] }, old = g.items;
      return serial(old, function (it, i) {
        status('Chiffrement de l’image ' + (i + 1) + ' / ' + old.length + '…');
        return plain(it).then(function (p) { return put(lock, p.big, p.small, p.meta, p.d); })
          .then(function (r) {   // read back: the clear picture only leaves if the encrypted one opens
            return V.unseal(k, r.files[0].bytes, r.item.src).then(function () { return r; });
          });
      }).then(function (rs) {
        g.items = rs.map(function (r) { r.files.forEach(function (f) { over[f.path] = f.bytes; }); return r.item; });
        old.forEach(function (it) {
          if (it.src.indexOf('/uploads/') === 0 && !P.used({ galleries: gals, posts: [] }, it.src)) { over[it.src.slice(1)] = null; over[P.thumb(it.src).slice(1)] = null; }
        });
      });
    }).then(function () {
      over['build/data/categories.json'] = JSON.stringify(cats, null, 1);
      over['build/data/galleries.json'] = JSON.stringify(gals, null, 1);
      return window.KBKStudio.rebuild(over, 'Manage : coffre chiffré', status);
    }).then(function () { return { cats: cats, galleries: gals }; });
  }
  function rephrase(slug, old, phrase, status) {
    var cats;
    return K.readText('build/data/categories.json', BRANCH).then(function (t) {
      cats = JSON.parse(t);
      var row = cats.caricatures.filter(function (x) { return x.slug === slug; })[0];
      if (!row || !V.is(row.lock)) throw err('Coffre introuvable.');
      return V.rephrase(row.lock, old, phrase).then(function (l) { row.lock = l; }, function () { throw err('L’ancienne phrase n’est pas la bonne.'); });
    }).then(function () {
      return window.KBKStudio.commit('Manage : nouvelle phrase du coffre', function () { return [{ path: 'build/data/categories.json', text: JSON.stringify(cats, null, 1) }]; }, status);
    }).then(function () { return { cats: cats }; });
  }

  window.KBKVaultAdmin = { isBin: isBin, plain: plain, put: put, serial: serial, open: open, readMetas: readMetas, hydrate: hydrate, create: create, rephrase: rephrase,
    b64files: b64files, meta: function (src) { return metas[src] || { alt: '', title: '', caption: '' }; }, setMeta: function (src, m) { metas[src] = m; },
    isOpen: function (lock) { return !!(lock && priv[lock.pub]); },
    close: function () { priv = {}; metas = {}; Object.keys(urls).forEach(function (k) { urls[k].then(URL.revokeObjectURL, function () {}); }); urls = {}; } };
})();
