// Google account of the site, shared by every page that needs one (Your psychology first; Play! can use it too).
// No server and nothing on GitHub: what a visitor saves goes into a hidden file of his own Google
// Drive (« appDataFolder »), which only this site can read, and which he can delete in his account.
// To switch it on: put the OAuth client ID of Karim's Google Cloud project between the quotes below.
// (type « Web application », authorised JavaScript origin https://benkhalifa.tn, scopes: openid, email,
// drive.appdata). A client ID is public by nature, it is not a secret. Empty = every Google button stays hidden.
//   KBKGoogle.on              true when a client ID is set
//   KBKGoogle.connected()     true while Google's permission is valid (one hour; then one tap again)
//   KBKGoogle.connect()       → Promise of the e-mail. Must be called from a tap (Google opens a window)
//   KBKGoogle.load(name)      → Promise of the saved object, or null
//   KBKGoogle.save(name, obj) → Promise
(function () {
  var CLIENT_ID = '';
  var SCOPE = 'openid email https://www.googleapis.com/auth/drive.appdata', DRIVE = 'https://www.googleapis.com/auth/drive.appdata';
  var token = '', until = 0, ids = {}, lib = null;

  function script() {
    if (!lib) lib = new Promise(function (ok, no) {
      var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
      s.onload = ok; s.onerror = function () { lib = null; no(new Error('network')); }; document.head.appendChild(s);
    });
    return lib;
  }
  function call(url, opt) {
    opt = opt || {}; opt.headers = opt.headers || {}; opt.headers.Authorization = 'Bearer ' + token;
    return fetch(url, opt).then(function (r) { if (r.status === 401) until = 0; if (!r.ok) throw new Error('google ' + r.status); return r; });
  }
  function find(name) {
    if (ids[name]) return Promise.resolve(ids[name]);
    return call('https://www.googleapis.com/drive/v3/files?spaces=appDataFolder&orderBy=modifiedTime%20desc&fields=files(id,name)&q=' + encodeURIComponent("name='" + name + "'"))
      .then(function (r) { return r.json(); }).then(function (j) { return (ids[name] = j.files && j.files[0] ? j.files[0].id : ''); });
  }
  window.KBKGoogle = {
    on: !!CLIENT_ID,
    ready: function () { if (CLIENT_ID) script().catch(function () {}); }, // loaded ahead: the window must open right on the tap
    connected: function () { return !!token && Date.now() < until; },
    connect: function () {
      return script().then(function () {
        return new Promise(function (ok, no) {
          google.accounts.oauth2.initTokenClient({
            client_id: CLIENT_ID, scope: SCOPE,
            callback: function (r) {
              if (r.error || !google.accounts.oauth2.hasGrantedAllScopes(r, DRIVE)) return no(new Error('refused'));
              token = r.access_token; until = Date.now() + (r.expires_in - 60) * 1000; ids = {}; ok();
            },
            error_callback: function () { no(new Error('closed')); }
          }).requestAccessToken({ prompt: '' });
        });
      }).then(function () { return call('https://www.googleapis.com/oauth2/v3/userinfo'); })
        .then(function (r) { return r.json(); }).then(function (u) { return u.email || 'Google'; });
    },
    load: function (name) {
      return find(name).then(function (id) { return id ? call('https://www.googleapis.com/drive/v3/files/' + id + '?alt=media').then(function (r) { return r.json(); }) : null; });
    },
    save: function (name, obj) {
      return find(name).then(function (id) {
        if (id) return id;
        return call('https://www.googleapis.com/drive/v3/files?fields=id', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name, parents: ['appDataFolder'] }) })
          .then(function (r) { return r.json(); }).then(function (j) { return (ids[name] = j.id); });
      }).then(function (id) {
        return call('https://www.googleapis.com/upload/drive/v3/files/' + id + '?uploadType=media', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(obj) });
      });
    },
    leave: function () { var t = token; token = ''; until = 0; ids = {}; if (t && window.google) google.accounts.oauth2.revoke(t); }
  };
})();
