// Karim's Google account is the only key of the site: no password anywhere.
// Used by /manage/, the private pages (assets/gate.js) and the app /kbk-affaires/.
//
// - Sign-in: Google Identity Services, in a Google window. This page never sees a password.
//   CLIENT is the public id of the "AB" app in Karim's Google Cloud (not a secret).
// - Only EMAIL gets in: the address is asked to Google itself with the fresh token.
// - The safe: what must stay secret (the GitHub key of Manage) stays in this browser only,
//   encrypted with a key the browser itself refuses to show. Nothing on Google Drive, nothing
//   secret in the repo. If the browser data is erased, the GitHub key has to be pasted again.
(function () {
  var CLIENT = '';
  var EMAIL = 'karimbenkhalifa@gmail.com';
  var FLAG = 'kbk-google-ok';
  var loading = null, tok = null;

  function fail(code) { var e = new Error(code); e.g = code; return e; }

  // The library is loaded ahead of the tap: a window opened late would be blocked.
  function ready() {
    if (window.google && google.accounts && google.accounts.oauth2) return Promise.resolve();
    if (loading) return loading;
    loading = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = function () { res(); };
      s.onerror = function () { loading = null; s.remove(); rej(fail('net')); };
      document.head.appendChild(s);
    });
    return loading;
  }

  function call(url, opts) {
    opts = opts || {};
    opts.headers = Object.assign({ Authorization: 'Bearer ' + tok }, opts.headers || {});
    opts.cache = 'no-store';
    return fetch(url, opts).then(function (r) {
      if (!r.ok) throw fail('refused');
      return r.json();
    }, function () { throw fail('net'); });
  }

  // To be called straight from a tap.
  function signIn() {
    if (!CLIENT) return Promise.reject(fail('setup'));
    if (!(window.google && google.accounts && google.accounts.oauth2)) {
      return ready().then(function () { throw fail('again'); });
    }
    return new Promise(function (res, rej) {
      google.accounts.oauth2.initTokenClient({
        client_id: CLIENT, login_hint: EMAIL, prompt: '',
        scope: 'openid email',
        callback: function (r) {
          if (!r || r.error || !r.access_token) return rej(fail('refused'));
          res(r.access_token);
        },
        error_callback: function (e) { rej(fail(e && e.type === 'popup_failed_to_open' ? 'popup' : 'closed')); }
      }).requestAccessToken();
    }).then(function (t) {
      tok = t;
      return call('https://www.googleapis.com/oauth2/v3/userinfo');
    }).then(function (u) {
      var v = u.email_verified === true || u.email_verified === 'true';
      if (!v || String(u.email || '').toLowerCase() !== EMAIL) { tok = null; forget(); throw fail('who'); }
      try { localStorage.setItem(FLAG, '1'); } catch (e) {}
      return true;
    });
  }

  // ---- the safe (IndexedDB of this browser) ----
  function db(mode, run) {
    return new Promise(function (res, rej) {
      var o = indexedDB.open('kbk-coffre', 1);
      o.onupgradeneeded = function () { o.result.createObjectStore('kv'); };
      o.onerror = function () { rej(fail('store')); };
      o.onsuccess = function () {
        var d = o.result, t = d.transaction('kv', mode), q = run(t.objectStore('kv'));
        t.oncomplete = function () { d.close(); res(q && q.result); };
        t.onerror = t.onabort = function () { d.close(); rej(fail('store')); };
      };
    });
  }
  function readSafe() {
    return db('readonly', function (s) { return s.get('safe'); }).then(function (b) {
      if (!b) return {};
      return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.iv }, b.key, b.ct)
        .then(function (p) { return JSON.parse(new TextDecoder().decode(p)); });
    });
  }
  function writeSafe(patch) {
    var iv = crypto.getRandomValues(new Uint8Array(12)), key, now;
    // asks the browser not to clean this site by itself when the phone runs out of space
    try { navigator.storage.persist().catch(function () {}); } catch (e) {}
    return readSafe().then(function (old) {
      now = Object.assign({}, old, patch);
      return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    }).then(function (k) {
      key = k;
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(JSON.stringify(now)));
    }).then(function (ct) { return db('readwrite', function (s) { return s.put({ key: key, iv: iv, ct: ct }, 'safe'); }); })
      .then(readSafe);
  }

  function owner() { try { return localStorage.getItem(FLAG) === '1'; } catch (e) { return false; } }
  function forget() { try { localStorage.removeItem(FLAG); } catch (e) {} }

  var SAY = {
    fr: { setup: 'La connexion Google n’est pas encore branchée.', net: 'Pas de réseau, ou Google ne répond pas. Réessaie.',
      again: 'Google est prêt, touche encore une fois.', refused: 'Google n’a pas donné l’accès. Réessaie.',
      popup: 'Le téléphone a bloqué la fenêtre Google. Autorise les pop-ups pour ce site.',
      closed: 'Fenêtre Google fermée. Réessaie.', who: 'Ce compte Google n’a pas accès.',
      store: 'Ce navigateur refuse d’enregistrer (navigation privée ?). Ouvre la page dans une fenêtre normale.' },
    en: { net: 'No connection, or Google is not answering. Try again.', again: 'Ready: tap once more.', popup: 'The Google window was blocked. Allow pop-ups for this site.',
      closed: 'Google window closed. Try again.', who: 'This Google account has no access.', other: 'Sign-in failed. Try again.' },
    ar: { net: 'لا يوجد اتصال، حاول مرة أخرى.', again: 'جاهز، اضغط مرة أخرى.', popup: 'تم حظر نافذة Google. اسمح بالنوافذ المنبثقة.',
      closed: 'أُغلقت نافذة Google. حاول مرة أخرى.', who: 'هذا الحساب ليس لديه إذن بالدخول.', other: 'فشل الدخول. حاول مرة أخرى.' }
  };
  function text(e, lang) {
    var L = SAY[lang] || SAY.fr;
    return (e && e.g && L[e.g]) || L.other || 'Connexion impossible' + (e && e.message ? ' (' + e.message + ')' : '') + '.';
  }

  window.KBKGoogle = { EMAIL: EMAIL, ready: ready, signIn: signIn, readSafe: readSafe, writeSafe: writeSafe, owner: owner, forget: forget, text: text,
    ICON: '<svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.2C12.4 13.7 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M47 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.9c-.6 3-2.2 5.5-4.8 7.2l7.7 6C44.4 38 47 31.8 47 24.6z"/><path fill="#FBBC05" d="M10.5 28.6a14.5 14.5 0 0 1 0-9.2l-7.9-6.2a24 24 0 0 0 0 21.6l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6.2C6.5 42.6 14.6 48 24 48z"/></svg>' };
})();
