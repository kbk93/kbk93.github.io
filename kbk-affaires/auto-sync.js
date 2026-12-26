/* Sauvegarde automatique de l'appli Affaires, lancée par AB (/manage/) à chaque ouverture.
   - lit les projets gardés dans ce téléphone (même adresse : benkhalifa.tn)
   - les compresse et les CHIFFRE ici ; seule la clé privée de Karim (jamais dans ce dépôt) peut les ouvrir
   - les range dans la branche « affaires-data », hors du site : une version par jour, 14 gardées, un seul commit */
(function () {
  var REF = 'affaires-data', JOURS = 14, STAMP = 'kbk-aff-auto';
  var CLE = 'MIIBojANBgkqhkiG9w0BAQEFAAOCAY8AMIIBigKCAYEArBLV2SvHfqO0idTnPqWTp3hK29+R8MQwZ0CAQ0YlfiE6bVA4DAdmrW2QHJZAlAqf8gqxWLtKTHLp8hQ4d+vwx3qPzCGx7drGRdvQ7+aYdINjyZhZ5Fus9kuqQ7f9e3HA3S7bXX45YIUci5k7shaJZdSPW7DwBXihrKxfbDH3YB/4dBFEmQN0yuJGwh5ZUgRESreUlzYEbGe3M8rdT/FqNfMuMo/+ej0su3hTcNVVX1V5B/yb4BsLpGCsuVRxSpX+7MzpslrQOmegjaAh6ESYSCrJ9PqaPo4+QL9QnlyockEqKAq5E+rtiw0Fpw4EliJPVM7Yn9VvdbhaVLVwDPhycsCzVlLxiv1kPXVmPI99lTjPg5JwkX3hhrIk9cNTEJMDDPGrC3ZZNaadMuSQIoJS6JHgYS0IHa+QtfiIUzWexriGlfmrwBm8N6OUuwjM3yiNLuF34rkGrXUSKmKi2YbxWWPX9MGUscjfv7hSMMTic1XUeemHl67kpgFbrDeYkZr1AgMBAAE=';
  function b64(u) { var s = '', i; for (i = 0; i < u.length; i += 8192) s += String.fromCharCode.apply(null, u.subarray(i, i + 8192)); return btoa(s); }
  function base() { return new Promise(function (ok, ko) { var r = indexedDB.open('kbk-affaires', 1); r.onupgradeneeded = function () { r.result.createObjectStore('kv'); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { ko(r.error); }; }); }
  function lit(d, k) { return new Promise(function (ok, ko) { var q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ko(q.error); }; }); }

  window.affairesBackup = async function (gh) {
    if (!window.crypto || !crypto.subtle || !window.CompressionStream) return;
    var d = await base(), blob, key;
    try { blob = await lit(d, 'data'); key = await lit(d, 'devkey'); } finally { d.close(); }
    if (!blob || !key) return;
    var S = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: blob.iv }, key, blob.ct)));
    if (!S.projects || !S.projects.length) return; // jamais de sauvegarde vide
    S.settings = Object.assign({}, S.settings, { tab: 'projets', flt: {} });
    var txt = new TextEncoder().encode(JSON.stringify(S)), last = {};
    var h = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', txt)));
    try { last = JSON.parse(localStorage.getItem(STAMP)) || {}; } catch (e) {}
    if (last.h === h) return; // rien de nouveau

    var zip = new Uint8Array(await new Response(new Blob([txt]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
    var pub = await crypto.subtle.importKey('spki', Uint8Array.from(atob(CLE), function (c) { return c.charCodeAt(0); }), { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['encrypt']);
    var raw = crypto.getRandomValues(new Uint8Array(32)), iv = crypto.getRandomValues(new Uint8Array(12));
    var k = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt']);
    var c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, zip));
    var kk = new Uint8Array(await crypto.subtle.encrypt({ name: 'RSA-OAEP' }, pub, raw));
    var now = Date.now(), nom = 'affaires-' + new Date(now).toISOString().slice(0, 10) + '.json';

    // les versions déjà gardées
    var sha = null, garde = [];
    try { sha = (await gh('/git/ref/heads/' + REF)).object.sha; } catch (e) { if (e.status !== 404) throw e; }
    if (sha) garde = (await gh('/git/trees/' + sha)).tree.filter(function (f) { return /^affaires-\d{4}-\d\d-\d\d\.json$/.test(f.path) && f.path !== nom; })
      .sort(function (a, b) { return a.path < b.path ? 1 : -1; }).slice(0, JOURS - 1).map(function (f) { return { path: f.path, mode: '100644', type: 'blob', sha: f.sha }; });
    var bl = await gh('/git/blobs', { method: 'POST', body: { content: JSON.stringify({ v: 1, t: now, k: b64(kk), iv: b64(iv), c: b64(c) }), encoding: 'utf-8' } });
    var tree = await gh('/git/trees', { method: 'POST', body: { tree: garde.concat([{ path: nom, mode: '100644', type: 'blob', sha: bl.sha }]) } });
    var com = await gh('/git/commits', { method: 'POST', body: { message: 'Affaires : sauvegarde automatique', tree: tree.sha, parents: [] } });
    if (sha) await gh('/git/refs/heads/' + REF, { method: 'PATCH', body: { sha: com.sha, force: true } });
    else await gh('/git/refs', { method: 'POST', body: { ref: 'refs/heads/' + REF, sha: com.sha } });
    try { localStorage.setItem(STAMP, JSON.stringify({ h: h, t: now })); } catch (e) {}
    return { projets: S.projects.length };
  };
})();
