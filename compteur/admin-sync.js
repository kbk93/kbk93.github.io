/* Sauvegarde automatique du Compteur, lancée par la page /manage/ à chaque connexion.
   - lit les compteurs gardés sur ce téléphone (même site : benkhalifa.tn)
   - les fusionne avec la sauvegarde (le plus récent gagne, élément par élément)
   - range la sauvegarde CHIFFRÉE dans la branche « compteur-data » du dépôt :
     hors de main, elle ne touche ni au site ni à ses mises à jour.
   Aucune action de Karim, aucun service extérieur. */
(function () {
  var LS = 'compteur.v1', LSD = 'compteur.dirty', STAMP = 'compteur.backup';
  var REF = 'compteur-data', FILE = 'compteur.json';
  var enc = new TextEncoder(), dec = new TextDecoder();

  function b64(bytes) { var s = '', i, c = 0x8000; for (i = 0; i < bytes.length; i += c) s += String.fromCharCode.apply(null, bytes.subarray(i, i + c)); return btoa(s); }
  function unb64(s) { var bin = atob(s.replace(/\s/g, '')), out = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i); return out; }
  async function keyFrom(token) {
    var raw = await crypto.subtle.digest('SHA-256', enc.encode('compteur|' + token));
    return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']);
  }
  async function seal(obj, token) {
    var iv = crypto.getRandomValues(new Uint8Array(12)), k = await keyFrom(token);
    var ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, enc.encode(JSON.stringify(obj))));
    return JSON.stringify({ app: 'compteur', v: 1, iv: b64(iv), data: b64(ct) });
  }
  async function open(text, token) {
    var w = JSON.parse(text), k = await keyFrom(token);
    var pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(w.iv) }, k, unb64(w.data));
    return JSON.parse(dec.decode(pt));
  }
  function merge(local, remote) {
    var out = { events: Object.assign({}, local.events), cats: Object.assign({}, local.cats) }, pulled = 0, push = false, kind, id;
    ['events', 'cats'].forEach(function (kind) {
      var R = (remote && remote[kind]) || {};
      for (id in R) { var l = out[kind][id]; if (!l || (R[id].updated || 0) > (l.updated || 0)) { out[kind][id] = R[id]; pulled++; } }
      for (id in out[kind]) { var r = R[id]; if (!r || (r.updated || 0) < (out[kind][id].updated || 0)) push = true; }
    });
    return { data: out, pulled: pulled, push: push };
  }

  // secret : clé de sauvegarde rangée dans le Google Drive de Karim, qui ne change pas quand la
  // clé GitHub change. Les anciennes sauvegardes étaient chiffrées avec la clé GitHub.
  window.compteurBackup = async function (gh, token, secret) {
    var old = null;
    if (!window.crypto || !crypto.subtle || !token || !secret) return;
    var local = null;
    try { local = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) {}
    local = local || { events: {}, cats: {}, settings: {} };
    local.events = local.events || {}; local.cats = local.cats || {};

    // 1. la sauvegarde existante (branche et fichier peuvent ne pas exister encore)
    var branch = true, sha = null, remote = null;
    try { await gh('/git/ref/heads/' + REF); } catch (e) { if (e.status === 404) branch = false; else throw e; }
    if (branch) {
      try {
        var f = await gh('/contents/' + FILE + '?ref=' + REF);
        sha = f.sha;
        var text = f.content ? dec.decode(unb64(f.content)) : dec.decode(unb64((await gh('/git/blobs/' + f.sha)).content));
        try { remote = await open(text, secret); }
        catch (e) {
          old = f.content || b64(enc.encode(text));   // pas encore avec la nouvelle clé
          try { remote = await open(text, token); } catch (e2) { remote = null; }
        }
      } catch (e) { if (e.status !== 404) throw e; }
    }

    // 2. fusion, puis on rend au Compteur la version complète
    var m = merge(local, remote);
    if (!Object.keys(m.data.events).length && !Object.keys(m.data.cats).length) return;
    if (m.pulled) {
      var fresh = null; try { fresh = JSON.parse(localStorage.getItem(LS) || 'null'); } catch (e) {}
      var settings = (fresh && fresh.settings) || local.settings || {};
      localStorage.setItem(LS, JSON.stringify({ events: m.data.events, cats: m.data.cats, settings: settings }));
    }

    // 3. envoi si la sauvegarde n'est pas à jour
    if (m.push || !remote || old) {
      // ancienne sauvegarde illisible : on la garde à côté, on ne l'écrase jamais
      if (old && !remote) await gh('/contents/compteur-ancien-' + Date.now() + '.json', { method: 'PUT', body: { message: 'Compteur : ancienne sauvegarde gardée', content: old.replace(/\s/g, ''), branch: REF } });
      var content = b64(enc.encode(await seal(m.data, secret))), msg = 'Compteur : sauvegarde automatique';
      if (!branch) {
        var blob = await gh('/git/blobs', { method: 'POST', body: { content: content, encoding: 'base64' } });
        var tree = await gh('/git/trees', { method: 'POST', body: { tree: [{ path: FILE, mode: '100644', type: 'blob', sha: blob.sha }] } });
        var commit = await gh('/git/commits', { method: 'POST', body: { message: msg, tree: tree.sha, parents: [] } });
        await gh('/git/refs', { method: 'POST', body: { ref: 'refs/heads/' + REF, sha: commit.sha } });
      } else {
        var body = { message: msg, content: content, branch: REF }; if (sha) body.sha = sha;
        await gh('/contents/' + FILE, { method: 'PUT', body: body });
      }
    }
    try { localStorage.setItem(STAMP, String(Date.now())); localStorage.setItem(LSD, '[]'); } catch (e) {}
    return { pulled: m.pulled, pushed: m.push || !remote };
  };
})();
