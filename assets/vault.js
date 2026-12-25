// The vault: real encryption for a private caricature theme (Daft).
//
// The repo and the site are public, so everything in them must be readable by
// anyone without giving anything away. Each picture is encrypted on Karim's phone,
// in /manage/, before it is sent:
//   - the picture (AES-256-GCM, a new key each time), that key being locked with the
//     vault's public key (RSA-OAEP 3072): publishing needs no secret phrase;
//   - the vault's private key is itself encrypted with the secret phrase
//     (PBKDF2-SHA-256, 600 000 rounds, then AES-256-GCM): opening needs it.
// In categories.json: "lock": { v: 2, salt, iter, iv, key, pub }. In galleries.json:
// { src: "/uploads/vault/<random>.bin", m: <title, caption, date… encrypted> }.
// The phrase is never saved nor sent anywhere. Lost phrase = lost pictures.
// Loaded by /manage/ and by the private page (assets/vault-page.js).
(function () {
  'use strict';
  var C = window.crypto && window.crypto.subtle, ITER = 600000, MIN = 16;
  var enc = new TextEncoder(), dec = new TextDecoder();
  var RSA = { name: 'RSA-OAEP', hash: 'SHA-256' };
  function b64(buf) { var s = '', b = new Uint8Array(buf); for (var i = 0; i < b.length; i += 8192) s += String.fromCharCode.apply(null, b.subarray(i, i + 8192)); return btoa(s); }
  function unb64(s) { var t = atob(s), b = new Uint8Array(t.length); for (var i = 0; i < t.length; i++) b[i] = t.charCodeAt(i); return b; }
  function rnd(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  function norm(p) { return String(p).normalize('NFKC').trim(); }

  function phraseKey(phrase, salt, iter) {
    return C.importKey('raw', enc.encode(norm(phrase)), 'PBKDF2', false, ['deriveKey']).then(function (k) {
      return C.deriveKey({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, k, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function wrap(pkcs8, pub, phrase) {
    var salt = rnd(16), iv = rnd(12);
    return phraseKey(phrase, salt, ITER).then(function (k) { return C.encrypt({ name: 'AES-GCM', iv: iv }, k, pkcs8); })
      .then(function (ct) { return { v: 2, salt: b64(salt), iter: ITER, iv: b64(iv), key: b64(ct), pub: pub }; });
  }
  function unwrap(lock, phrase) {   // fails when the phrase is wrong
    return phraseKey(phrase, unb64(lock.salt), lock.iter).then(function (k) { return C.decrypt({ name: 'AES-GCM', iv: unb64(lock.iv) }, k, unb64(lock.key)); });
  }
  function create(phrase) {
    return C.generateKey({ name: 'RSA-OAEP', modulusLength: 3072, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt'])
      .then(function (kp) { return Promise.all([C.exportKey('pkcs8', kp.privateKey), C.exportKey('spki', kp.publicKey)]); })
      .then(function (x) { return wrap(x[0], b64(x[1]), phrase); });
  }
  function open(lock, phrase) {
    return unwrap(lock, phrase).then(function (raw) { return C.importKey('pkcs8', raw, RSA, false, ['decrypt']); });
  }
  function rephrase(lock, old, phrase) { return unwrap(lock, old).then(function (raw) { return wrap(raw, lock.pub, phrase); }); }

  // sealed bytes = locked key (384) + iv (12) + encrypted data; "tag" ties them to their place
  function seal(lock, bytes, tag) {
    var raw = rnd(32), iv = rnd(12);
    return Promise.all([
      C.importKey('spki', unb64(lock.pub), RSA, false, ['encrypt']).then(function (p) { return C.encrypt({ name: 'RSA-OAEP' }, p, raw); }),
      C.importKey('raw', raw, 'AES-GCM', false, ['encrypt']).then(function (k) { return C.encrypt({ name: 'AES-GCM', iv: iv, additionalData: enc.encode(tag) }, k, bytes); })
    ]).then(function (x) {
      var a = new Uint8Array(x[0]), c = new Uint8Array(x[1]), out = new Uint8Array(a.length + 12 + c.length);
      out.set(a, 0); out.set(iv, a.length); out.set(c, a.length + 12);
      return out;
    });
  }
  function unseal(priv, sealed, tag) {
    var b = new Uint8Array(sealed);
    return C.decrypt({ name: 'RSA-OAEP' }, priv, b.slice(0, 384))
      .then(function (raw) { return C.importKey('raw', raw, 'AES-GCM', false, ['decrypt']); })
      .then(function (k) { return C.decrypt({ name: 'AES-GCM', iv: b.slice(384, 396), additionalData: enc.encode(tag) }, k, b.slice(396)); });
  }
  function sealMeta(lock, src, meta) {   // padded, so its size says nothing about the caption
    var t = JSON.stringify(meta), n = enc.encode(t).length;
    return seal(lock, enc.encode(t + ' '.repeat((512 - n % 512) % 512)), src + '#m').then(b64);
  }
  function openMeta(priv, it) {
    return unseal(priv, unb64(it.m), it.src + '#m').then(function (b) { return JSON.parse(dec.decode(b)); });
  }
  function thumbOf(src) { return src.replace(/\.bin$/, '-thumb.bin'); }
  // A picture ready to send: { item, files: [{ path, bytes }] }. big, small: bytes of the JPEGs
  function pack(lock, big, small, meta) {
    var id = Array.prototype.map.call(rnd(16), function (x) { return ('0' + x.toString(16)).slice(-2); }).join('');
    var src = '/uploads/vault/' + id + '.bin';
    return Promise.all([seal(lock, big, src), seal(lock, small, thumbOf(src)), sealMeta(lock, src, meta)]).then(function (x) {
      return { item: { src: src, m: x[2] }, files: [{ path: src.slice(1), bytes: x[0] }, { path: thumbOf(src).slice(1), bytes: x[1] }] };
    });
  }
  function suggest() {   // 20 random signs (about 99 bits), without look-alikes
    var A = 'abcdefghjkmnpqrstuvwxyz23456789', s = '';
    while (s.replace(/-/g, '').length < 20) {
      var x = rnd(1)[0];
      if (x < 248) { if (s && s.replace(/-/g, '').length % 4 === 0) s += '-'; s += A[x % 31]; }
    }
    return s;
  }
  window.KBKVault = { MIN: MIN, norm: norm, create: create, open: open, rephrase: rephrase, unseal: unseal, sealMeta: sealMeta, openMeta: openMeta,
    pack: pack, thumbOf: thumbOf, suggest: suggest, b64: b64, unb64: unb64,
    is: function (lock) { return !!(lock && lock.v === 2 && lock.pub); } };
})();
