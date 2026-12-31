// Play! online: accounts, players online, friends, friend requests and challenges.
//
// No server and nothing stored on GitHub. Everything goes through the same free
// public MQTT brokers as the visitor counter (assets/online.js):
//   benkhalifa.tn/v1/arena/u/<name>            profile (retained, signed)
//   benkhalifa.tn/v1/arena/on/<name>           "on Play! now" (retained, erased on leave)
//   benkhalifa.tn/v1/arena/in/<to>/<from>/<k>  friend request / challenge / answer (retained, signed)
//   benkhalifa.tn/v1/arena/g/<room>            moves of one game (not retained)
// Ludo can also be played by 3 or 4: the host opens a "table", invites up to
// three players, and starts the game when they have accepted.
// An account is a name, an avatar and a key pair made in the browser. The private
// key never leaves the phone (except in the transfer code the player copies
// himself); every profile and request is signed with it, so nobody can speak
// in someone else's name. Players republish their profile on each visit.
(function () {
  'use strict';
  var box = document.getElementById('arena');
  if (!box || !window.crypto || !crypto.subtle || !window.TextEncoder) return;

  var R = 'benkhalifa.tn/v1/arena/';
  var STORE = 'kbk-arena-v1', KNOWN = 'kbk-arena-known';
  var AVATARS = ['♞', '♛', '🦁', '🐺', '🦅', '🐪', '🌵', '⚽', '🎱', '🃏', '🔥', '⭐', '🌙', '🍉', '🫒', '🦊'];
  var GAMES = { chess: ['♞', 'Chess'], tictactoe: ['✕○', 'Tic-tac-toe'], pool: ['🎱', 'Pool'], penalties: ['⚽', 'Penalties'], uno: ['🃏', 'UNO'], ludo: ['🎲', 'Ludo'] };
  var FRESH = 120000, BEAT = 40000, CHALLENGE_TTL = 120000;
  var enc = new TextEncoder();

  // ---------- small helpers ----------
  function el(tag, attrs, kids) {
    var n = document.createElement(tag);
    if (attrs) for (var k in attrs) {
      if (attrs[k] === null || attrs[k] === undefined || attrs[k] === false) continue;
      if (k === 'text') n.textContent = attrs[k];
      else if (k.slice(0, 2) === 'on') n.addEventListener(k.slice(2), attrs[k]);
      else n.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    (kids || []).forEach(function (c) { if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return n;
  }
  function rid(n) { var s = '', a = 'abcdefghijkmnpqrstuvwxyz23456789', r = crypto.getRandomValues(new Uint8Array(n)); for (var i = 0; i < n; i++) s += a[r[i] % a.length]; return s; }
  function load(k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v || d; } catch (e) { return d; } }
  function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function b64(buf) { var s = '', a = new Uint8Array(buf); for (var i = 0; i < a.length; i++) s += String.fromCharCode(a[i]); return btoa(s); }
  function unb64(s) { var b = atob(s), a = new Uint8Array(b.length); for (var i = 0; i < b.length; i++) a[i] = b.charCodeAt(i); return a; }
  function keyOf(name) { return String(name).toLowerCase(); }
  function validName(n) { return /^[A-Za-z0-9_]{3,16}$/.test(n); }
  function cleanAvatar(a) { return AVATARS.indexOf(a) >= 0 ? a : '♞'; }
  function ago(t) {
    var s = Math.round((Date.now() - t) / 1000);
    if (s < 90) return 'just now';
    if (s < 3600) return Math.round(s / 60) + ' min ago';
    if (s < 86400) return Math.round(s / 3600) + ' h ago';
    return Math.round(s / 86400) + ' d ago';
  }

  // ---------- crypto ----------
  var ALG = { name: 'ECDSA', namedCurve: 'P-256' }, SIG = { name: 'ECDSA', hash: 'SHA-256' };
  var pkCache = {};
  function importPub(pk) {
    var id = pk.x + pk.y;
    if (!pkCache[id]) pkCache[id] = crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: pk.x, y: pk.y, ext: true }, ALG, false, ['verify']);
    return pkCache[id];
  }
  function sign(obj) {
    var p = JSON.stringify(obj);
    return me.priv.then(function (k) { return crypto.subtle.sign(SIG, k, enc.encode(p)); })
      .then(function (s) { return JSON.stringify({ p: p, s: b64(s) }); });
  }
  function verify(text, pk) {
    var o; try { o = JSON.parse(text); } catch (e) { return Promise.resolve(null); }
    if (!o || typeof o.p !== 'string' || typeof o.s !== 'string') return Promise.resolve(null);
    var p; try { p = JSON.parse(o.p); } catch (e) { return Promise.resolve(null); }
    var key = pk || (p && p.pk);
    if (!key || typeof key.x !== 'string' || typeof key.y !== 'string') return Promise.resolve(null);
    return importPub(key).then(function (k) { return crypto.subtle.verify(SIG, k, unb64(o.s), enc.encode(o.p)); })
      .then(function (ok) { return ok ? p : null; }, function () { return null; });
  }

  // ---------- connection: both free brokers, messages deduplicated ----------
  var conns = [], subs = [], handlers = [], seenMsg = {}, retainedSeen = {};
  function mqtt() { return window.KBKMqtt; }
  function connect() {
    var M = mqtt(); if (!M) return;
    M.brokers.forEach(function (url, i) {
      (function open() {
        var c = new M.Client(url, {
          will: me.acc ? R + 'on/' + me.acc.k : null,
          onready: function () { subs.forEach(function (f) { c.subscribe(f); }); setOnline(); onConn(); },
          onmsg: function (topic, text, retained) { route(topic, text, retained); },
          onlost: function () { onConn(); setTimeout(open, 3000); },
          onfail: function () { onConn(); setTimeout(open, 12000); }
        });
        conns[i] = c;
      })();
    });
  }
  function alive() { return conns.filter(function (c) { return c && c.ok; }); }
  function publish(topic, text, retain) { alive().forEach(function (c) { c.publish(topic, text, retain); }); }
  function subscribe(filter) { if (subs.indexOf(filter) < 0) subs.push(filter); alive().forEach(function (c) { c.subscribe(filter); }); }
  function route(topic, text, retained) {
    // the same message comes once from each broker
    // (game moves carry their own id, see Room)
    if (topic.indexOf(R + 'g/') !== 0) {
      var sig = topic + '\n' + text, now = Date.now();
      if (retainedSeen[sig] && now - retainedSeen[sig] < 15000) return;
      retainedSeen[sig] = now;
    }
    handlers.forEach(function (h) { if (topic.indexOf(h[0]) === 0) h[1](topic.slice(h[0].length), text, retained); });
  }
  function on(prefix, fn) { handlers.push([prefix, fn]); }
  var connUp = false;
  function onConn() {
    var up = alive().length > 0;
    if (up !== connUp) { connUp = up; render(); }
  }

  // ---------- state ----------
  var me = { acc: load(STORE, null), priv: null };
  var known = load(KNOWN, {});          // key -> pk.x seen first (trust on first use)
  var people = {};                       // key -> verified profile
  var online = {};                       // key -> { t, s, g }
  var inbox = {};                        // "from/kind" -> message
  var outgoing = null;                   // challenge I sent { to, g, room, t }
  var inGame = null;                     // { g, opp }
  var BORN = Date.now();                 // the list is drawn again and again: its waiting bar goes on from here
  var table = null;                      // Ludo table I host { g, room, inv: { key: 'wait'|'ok'|'no' } }
  var joined = null;                     // table I joined, waiting for the host { from, room, g }
  var retry = {};
  var tab = 'online', query = '', notice = '', pickFor = null;

  function initKey() {
    if (!me.acc) return;
    me.priv = crypto.subtle.importKey('jwk', me.acc.priv, ALG, false, ['sign']);
  }

  function profileObj() {
    var a = me.acc;
    return { k: a.k, n: a.n, a: a.a, pk: { x: a.pub.x, y: a.pub.y }, c: a.c, t: Date.now(), fr: a.fr || [], st: a.st || { w: 0, d: 0, l: 0 } };
  }
  function publishProfile() {
    if (!me.acc || !connUp) return;
    sign(profileObj()).then(function (t) { publish(R + 'u/' + me.acc.k, t, true); });
    people[me.acc.k] = profileObj();
  }
  function setOnline() {
    if (!me.acc) return;
    publish(R + 'on/' + me.acc.k, JSON.stringify({ t: Date.now(), s: inGame ? 'game' : 'idle', g: inGame ? inGame.g : '' }), true);
  }
  function saveMe() { save(STORE, me.acc); }

  on(R + 'u/', function (k, text) {
    if (!text) return;
    verify(text).then(function (p) {
      if (!p || p.k !== k || !validName(p.n) || keyOf(p.n) !== k) return;
      if (known[k] && known[k] !== p.pk.x) return;          // not the player we already know
      if (me.acc && k === me.acc.k && p.pk.x !== me.acc.pub.x) return;
      var old = people[k];
      if (old && old.pk.x !== p.pk.x && old.c <= p.c) return; // first account with this name wins
      if (old && old.pk.x === p.pk.x && old.t > p.t) return;
      if (!known[k]) { known[k] = p.pk.x; save(KNOWN, known); }
      p.a = cleanAvatar(p.a);
      p.fr = Array.isArray(p.fr) ? p.fr.filter(validKey).slice(0, 300) : [];
      p.st = p.st && typeof p.st === 'object' ? { w: +p.st.w || 0, d: +p.st.d || 0, l: +p.st.l || 0 } : { w: 0, d: 0, l: 0 };
      people[k] = p;
      // a friend accepted me on another device of mine: keep the friend lists in step
      if (me.acc && k === me.acc.k && p.t > (me.acc.t || 0)) {
        me.acc.fr = p.fr; me.acc.st = p.st; me.acc.t = p.t; me.acc.a = p.a; saveMe();
      }
      soon();
    });
  });
  function validKey(k) { return typeof k === 'string' && /^[a-z0-9_]{3,16}$/.test(k); }

  on(R + 'on/', function (k, text) {
    if (!validKey(k)) return;
    if (!text) { delete online[k]; soon(); return; }
    var o; try { o = JSON.parse(text); } catch (e) { return; }
    if (!o || typeof o.t !== 'number') return;
    if (Math.abs(Date.now() - o.t) > FRESH) { delete online[k]; return; }
    online[k] = { t: o.t, s: o.s === 'game' ? 'game' : 'idle', g: GAMES[o.g] ? o.g : '' };
    soon();
  });

  on(R + 'in/', function (rest, text) {
    if (!me.acc) return;
    var parts = rest.split('/');
    if (parts[0] !== me.acc.k || parts.length !== 3) return;
    var from = parts[1], kind = parts[2], slot = from + '/' + kind;
    if (!text) { delete inbox[slot]; soon(); return; }
    var pf = people[from];
    if (!pf) {
      // the sender's profile hasn't arrived yet: try again a little later
      var n = (retry[slot] = (retry[slot] || 0) + 1);
      if (n < 8) setTimeout(function () { delete retainedSeen[R + 'in/' + rest + '\n' + text]; route(R + 'in/' + rest, text, true); }, 1500);
      return;
    }
    verify(text, pf.pk).then(function (p) {
      if (!p || p.from !== from || p.to !== me.acc.k || p.k !== kind) return;
      handleIn(slot, p);
    });
  });

  function clearIn(from, kind) { publish(R + 'in/' + me.acc.k + '/' + from + '/' + kind, '', true); delete inbox[from + '/' + kind]; }
  function send(to, kind, extra) {
    var p = { from: me.acc.k, to: to, k: kind, t: Date.now() };
    for (var x in extra || {}) p[x] = extra[x];
    return sign(p).then(function (t) { publish(R + 'in/' + to + '/' + me.acc.k + '/' + kind, t, true); });
  }

  function isFriend(k) { return !!(me.acc && (me.acc.fr || []).indexOf(k) >= 0); }
  function addFriend(k) {
    if (isFriend(k)) return;
    me.acc.fr = (me.acc.fr || []).concat([k]); me.acc.t = Date.now(); saveMe(); publishProfile();
  }
  function dropFriend(k) {
    me.acc.fr = (me.acc.fr || []).filter(function (x) { return x !== k; }); me.acc.t = Date.now(); saveMe(); publishProfile();
  }

  function handleIn(slot, p) {
    var from = p.from;
    if (p.k === 'friend') {
      if (isFriend(from)) { clearIn(from, 'friend'); send(from, 'accept'); return; }
      inbox[slot] = p; ping('friend'); soon();
    } else if (p.k === 'accept') {
      addFriend(from); clearIn(from, 'accept');
      flash(name(from) + ' accepted your friend request.');
    } else if (p.k === 'unfriend') {
      dropFriend(from); clearIn(from, 'unfriend');
    } else if (p.k === 'challenge') {
      if (Date.now() - p.t > CHALLENGE_TTL || !GAMES[p.g] || typeof p.room !== 'string') { clearIn(from, 'challenge'); return; }
      if (inGame || table || joined) { send(from, 'answer', { ok: false, room: p.room, why: 'busy' }); clearIn(from, 'challenge'); return; }
      inbox[slot] = p; ping('challenge'); soon();
      setTimeout(soon, CHALLENGE_TTL - (Date.now() - p.t) + 100);
    } else if (p.k === 'cancel') {
      clearIn(from, 'cancel');
      var c = inbox[from + '/challenge'];
      if (c && c.room === p.room) { clearIn(from, 'challenge'); flash(name(from) + ' withdrew the challenge.'); }
      if (joined && joined.from === from && joined.room === p.room) { joined = null; flash(name(from) + ' closed the Ludo table.'); }
    } else if (p.k === 'answer') {
      clearIn(from, 'answer');
      if (table && table.room === p.room && table.inv[from]) {
        table.inv[from] = p.ok ? 'ok' : 'no';
        flash(name(from) + (p.ok ? ' joined your Ludo table.' : p.why === 'busy' ? ' is busy right now.' : ' won\'t play this time.'));
        if (okKeys().length === 3) startTable();
        return;
      }
      if (!outgoing || outgoing.to !== from || outgoing.room !== p.room) return;
      var o = outgoing; outgoing = null;
      if (p.ok) startGame(o.g, o.room, 0, from);
      else { flash(name(from) + (p.why === 'busy' ? ' is already playing.' : ' declined the challenge.')); }
    } else if (p.k === 'start') {
      clearIn(from, 'start');
      if (joined && joined.from === from && joined.room === p.room && Array.isArray(p.pl) && p.pl.length <= 4 && p.pl.indexOf(me.acc.k) > 0 && p.pl.every(validKey)) {
        var j = joined; joined = null; beginTable(j.g, p.room, p.pl);
      }
    }
  }

  // ---------- account actions ----------
  function createAccount(n, a) {
    var k = keyOf(n);
    notice = 'Checking the name…'; render();
    subscribe(R + 'u/' + k);
    setTimeout(function () {
      if (people[k]) { notice = 'That name is taken. Pick another one.'; render(); return; }
      crypto.subtle.generateKey(ALG, true, ['sign', 'verify']).then(function (pair) {
        return Promise.all([crypto.subtle.exportKey('jwk', pair.privateKey), crypto.subtle.exportKey('jwk', pair.publicKey)]);
      }).then(function (j) {
        me.acc = { k: k, n: n, a: a, c: Date.now(), t: Date.now(), priv: j[0], pub: { x: j[1].x, y: j[1].y }, fr: [], st: { w: 0, d: 0, l: 0 } };
        known[k] = me.acc.pub.x; save(KNOWN, known);
        saveMe(); initKey(); notice = '';
        afterLogin();
        flash('Welcome, ' + n + '! Your account is ready.');
      }, function () { notice = 'Your browser could not make the account. Try another browser.'; render(); });
    }, 2500);
  }
  function transferCode() {
    var a = me.acc;
    return 'KBK1.' + btoa(unescape(encodeURIComponent(JSON.stringify({ k: a.k, n: a.n, a: a.a, c: a.c, priv: a.priv, pub: a.pub, fr: a.fr, st: a.st }))));
  }
  function useCode(code) {
    try {
      var o = JSON.parse(decodeURIComponent(escape(atob(code.trim().replace(/^KBK1\./, '')))));
      if (!validName(o.n) || keyOf(o.n) !== o.k || !o.priv || !o.priv.d || !o.pub || o.priv.x !== o.pub.x) throw 0;
      me.acc = { k: o.k, n: o.n, a: cleanAvatar(o.a), c: o.c || Date.now(), t: 0, priv: o.priv, pub: { x: o.pub.x, y: o.pub.y }, fr: (o.fr || []).filter(validKey), st: o.st || { w: 0, d: 0, l: 0 } };
      known[o.k] = o.pub.x; save(KNOWN, known);
      saveMe(); initKey(); notice = ''; afterLogin(); flash('Welcome back, ' + o.n + '!');
    } catch (e) { notice = 'This code doesn\'t work. Copy it again, in full.'; render(); }
  }
  function signOut() {
    if (!confirm('Sign out on this phone? Without your transfer code, you won\'t be able to get this account back.')) return;
    publish(R + 'on/' + me.acc.k, '', true);
    me.acc = null; me.priv = null;
    try { localStorage.removeItem(STORE); } catch (e) {}
    location.reload();
  }
  var beat = null;
  function afterLogin() {
    // the will message (erase "on Play! now" if the phone drops) is set at connection time
    conns.forEach(function (c) { if (c) c.end(); });
    conns = [];
    subscribe(R + 'in/' + me.acc.k + '/#');
    connect();
    clearInterval(beat);
    beat = setInterval(function () { setOnline(); }, BEAT);
    var tries = 0, wait = setInterval(function () {
      if (connUp) { clearInterval(wait); publishProfile(); setOnline(); }
      else if (++tries > 40) clearInterval(wait);
    }, 300);
    render();
  }
  function report(res) {
    if (!me.acc || 'wdl'.indexOf(res) < 0) return;
    var st = me.acc.st = me.acc.st || { w: 0, d: 0, l: 0 };
    st[res] = (st[res] || 0) + 1; me.acc.t = Date.now(); saveMe(); publishProfile();
  }

  // ---------- challenges ----------
  function challenge(to, g) {
    if (outgoing) return;
    var room = rid(12);
    outgoing = { to: to, g: g, room: room, t: Date.now() };
    send(to, 'challenge', { g: g, room: room });
    pickFor = null; render();
    setTimeout(function () {
      if (outgoing && outgoing.room === room) { cancelChallenge(); flash(name(to) + ' didn\'t answer.'); }
    }, CHALLENGE_TTL);
  }
  function cancelChallenge() {
    if (!outgoing) return;
    send(outgoing.to, 'cancel', { room: outgoing.room });
    publish(R + 'in/' + outgoing.to + '/' + me.acc.k + '/challenge', '', true);
    outgoing = null; render();
  }
  function answer(p, ok) {
    clearIn(p.from, 'challenge');
    if (p.multi && ok) {
      send(p.from, 'answer', { ok: true, room: p.room });
      var room = p.room;
      joined = { from: p.from, room: room, g: p.g };
      setTimeout(function () { if (joined && joined.room === room) { joined = null; flash('The Ludo game didn\'t start.'); } }, 600000);
      render(); return;
    }
    send(p.from, 'answer', { ok: ok, room: p.room });
    if (ok) startGame(p.g, p.room, 1, p.from);
    else render();
  }

  // ---------- Ludo tables: 3 or 4 players ----------
  function okKeys() { return table ? Object.keys(table.inv).filter(function (k) { return table.inv[k] === 'ok'; }) : []; }
  function seatsLeft() { return table ? 3 - Object.keys(table.inv).filter(function (k) { return table.inv[k] !== 'no'; }).length : 0; }
  function openTable(k) {
    table = { g: 'ludo', room: rid(12), inv: {} };
    invite(k);
  }
  function invite(k) {
    if (!table || table.inv[k] === 'wait' || table.inv[k] === 'ok' || seatsLeft() <= 0) return;
    var room = table.room;
    table.inv[k] = 'wait';
    send(k, 'challenge', { g: table.g, room: room, multi: 1 });
    pickFor = null; render();
    setTimeout(function () {
      if (table && table.room === room && table.inv[k] === 'wait') {
        table.inv[k] = 'no'; publish(R + 'in/' + k + '/' + me.acc.k + '/challenge', '', true);
        flash(name(k) + ' didn\'t answer.');
      }
    }, CHALLENGE_TTL);
  }
  function uninvite(t, k) {
    send(k, 'cancel', { room: t.room });
    publish(R + 'in/' + k + '/' + me.acc.k + '/challenge', '', true);
  }
  function startTable() {
    var t = table, ok = okKeys();
    if (!t || !ok.length) return;
    table = null;
    Object.keys(t.inv).forEach(function (k) { if (t.inv[k] === 'wait') uninvite(t, k); });
    var pl = [me.acc.k].concat(ok);
    ok.forEach(function (k) { send(k, 'start', { room: t.room, pl: pl }); });
    beginTable(t.g, t.room, pl);
  }
  function closeTable() {
    var t = table; if (!t) return;
    table = null;
    Object.keys(t.inv).forEach(function (k) { if (t.inv[k] !== 'no') uninvite(t, k); });
    render();
  }
  function leaveTable() {
    if (!joined) return;
    send(joined.from, 'answer', { ok: false, room: joined.room });
    joined = null; render();
  }
  function beginTable(g, room, pl) {
    var role = pl.indexOf(me.acc.k);
    if (pl.length === 2) startGame(g, room, role, pl[1 - role]);
    else startGroup(g, room, role, pl);
  }

  // A game channel shared by 3 or 4 players (same messages as Room).
  function GroupRoom(room, role, n) {
    var topic = R + 'g/' + room, self = this, listeners = [], seq = 0, seen = {}, peers = {};
    var t0 = Date.now(), ready = false, closed = false, lastHi = 0, hiTimer, hbTimer, watch;
    self.role = role; self.gone = false;
    for (var r = 0; r < n; r++) if (r !== role) peers[r] = { seen: 0, hi: false, lost: false, left: false };
    function emit(k, d) { listeners.forEach(function (f) { f(k, d); }); }
    function raw(k, d) { publish(topic, JSON.stringify({ r: role, m: role + '.' + (++seq) + '.' + rid(3), k: k, d: d }), false); }
    function active() { return Object.keys(peers).filter(function (x) { return !peers[x].left; }); }
    function checkReady() {
      var a = active();
      if (!ready && a.length && a.every(function (x) { return peers[x].hi; })) { ready = true; clearInterval(hiTimer); emit('ready'); }
    }
    function drop(x) {
      var p = peers[x]; if (!p || p.left) return;
      p.left = true;
      if (!active().length) { self.gone = true; closed = true; clearInterval(hiTimer); clearInterval(hbTimer); clearInterval(watch); }
      emit('left', +x);
      if (!self.gone) checkReady();
    }
    self.on = function (f) { listeners.push(f); };
    self.send = function (k, d) { raw('x', { k: k, d: d }); };
    self.close = function () { if (closed) return; closed = true; raw('bye'); clearInterval(hiTimer); clearInterval(hbTimer); clearInterval(watch); };
    on(topic, function (rest, text) {
      if (closed || rest !== '') return;
      var o; try { o = JSON.parse(text); } catch (e) { return; }
      if (!o || typeof o.r !== 'number' || !peers[o.r] || typeof o.m !== 'string' || seen[o.m]) return;
      seen[o.m] = 1;
      var p = peers[o.r];
      if (p.left) return;
      p.seen = Date.now();
      if (p.lost) { p.lost = false; emit('back', o.r); }
      if (o.k === 'hi') {
        p.hi = true;
        if (Date.now() - lastHi > 800) { lastHi = Date.now(); raw('hi'); }
        checkReady();
      } else if (o.k === 'bye') drop(o.r);
      else if (o.k === 'x' && o.d && typeof o.d.k === 'string') emit(o.d.k, o.d.d);
    });
    subscribe(topic);
    raw('hi');
    hiTimer = setInterval(function () { if (!ready) raw('hi'); }, 1500);
    hbTimer = setInterval(function () { raw('hb'); }, 7000);
    watch = setInterval(function () {
      if (closed) return;
      var now = Date.now();
      if (!ready) {
        if (now - t0 > 45000) {
          active().forEach(function (x) { if (!peers[x].hi) drop(x); });
          if (self.gone) emit('noshow');
        }
        return;
      }
      active().forEach(function (x) {
        var q = now - peers[x].seen;
        if (!peers[x].lost && q > 20000) { peers[x].lost = true; emit('lost', +x); }
        if (peers[x].lost && q > 75000) drop(x);
      });
    }, 2000);
  }
  function startGroup(g, room, role, pl) {
    if (!window.KBKPlay) return;
    var net = new GroupRoom(room, role, pl.length);
    var others = pl.filter(function (k) { return k !== me.acc.k; });
    inGame = { g: g, opp: others };
    setOnline(); render();
    window.KBKPlay.open(g, {
      net: net, role: role, group: true,
      players: pl.map(function (k) { return k === me.acc.k ? { n: me.acc.n, a: me.acc.a } : { n: name(k), a: (people[k] || {}).a || '♞' }; }),
      me: { n: me.acc.n, a: me.acc.a }, opp: { n: others.map(name).join(', '), a: '🎲' },
      report: report,
      done: function () { net.close(); inGame = null; setOnline(); render(); }
    });
  }

  // ---------- the game channel for one match ----------
  function Room(room, role, oppKey) {
    var topic = R + 'g/' + room, self = this, listeners = [], seq = 0, seen = {};
    var peerSeen = 0, t0 = Date.now(), ready = false, lost = false, closed = false, hiTimer, hbTimer, watch;
    self.role = role;
    function emit(k, d) { listeners.forEach(function (f) { f(k, d); }); }
    function raw(k, d) { publish(topic, JSON.stringify({ r: role, m: role + '.' + (++seq) + '.' + rid(3), k: k, d: d }), false); }
    self.on = function (f) { listeners.push(f); };
    self.send = function (k, d) { raw('x', { k: k, d: d }); };
    self.close = function () { if (closed) return; closed = true; raw('bye'); clearInterval(hiTimer); clearInterval(hbTimer); clearInterval(watch); };
    on(topic, function (rest, text) {
      if (closed || rest !== '') return;
      var o; try { o = JSON.parse(text); } catch (e) { return; }
      if (!o || o.r !== 1 - role || typeof o.m !== 'string' || seen[o.m]) return;
      seen[o.m] = 1;
      peerSeen = Date.now();
      if (lost) { lost = false; emit('back'); }
      if (o.k === 'hi') {
        if (!ready) { ready = true; raw('hi'); clearInterval(hiTimer); emit('ready'); }
      } else if (o.k === 'bye') { closed = true; emit('left'); }
      else if (o.k === 'x' && o.d && typeof o.d.k === 'string') emit(o.d.k, o.d.d);
    });
    subscribe(topic);
    raw('hi');
    hiTimer = setInterval(function () { if (!ready) raw('hi'); }, 1500);
    hbTimer = setInterval(function () { raw('hb'); }, 7000);
    watch = setInterval(function () {
      if (closed) return;
      var quiet = Date.now() - peerSeen;
      if (!ready && Date.now() - t0 > 45000) { closed = true; emit('noshow'); return; }
      if (ready && !lost && quiet > 20000) { lost = true; emit('lost'); }
      if (ready && lost && quiet > 75000) { closed = true; emit('left'); }
    }, 2000);
  }

  function startGame(g, room, role, oppKey) {
    if (!window.KBKPlay) return;
    var opp = people[oppKey] || { n: oppKey, a: '♞' };
    var net = new Room(room, role, oppKey);
    inGame = { g: g, opp: oppKey };
    setOnline(); render();
    window.KBKPlay.open(g, {
      net: net, role: role,
      me: { n: me.acc.n, a: me.acc.a }, opp: { n: opp.n, a: opp.a },
      report: report,
      done: function () { net.close(); inGame = null; setOnline(); render(); }
    });
  }

  // ---------- notices ----------
  var flashMsg = '', flashTimer;
  function flash(t) { flashMsg = t; clearTimeout(flashTimer); flashTimer = setTimeout(function () { flashMsg = ''; render(); }, 6000); render(); }
  function ping(kind) {
    try { if (navigator.vibrate) navigator.vibrate(kind === 'challenge' ? [120, 80, 120] : 80); } catch (e) {}
    try {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      var ac = ping.ac || (ping.ac = new A()), o = ac.createOscillator(), g = ac.createGain();
      o.frequency.value = kind === 'challenge' ? 880 : 660; g.gain.value = 0.06;
      o.connect(g); g.connect(ac.destination); o.start(); o.stop(ac.currentTime + 0.18);
    } catch (e) {}
  }
  function name(k) { return people[k] ? people[k].n : k; }

  // ---------- drawing the lobby ----------
  var renderQueued = false;
  function soon() { if (!renderQueued) { renderQueued = true; setTimeout(function () { renderQueued = false; render(); }, 120); } }
  function isOnline(k) { return online[k] && Date.now() - online[k].t < FRESH; }
  function stats(p) { var s = p.st || {}; return (s.w || 0) + ' W · ' + (s.d || 0) + ' D · ' + (s.l || 0) + ' L'; }

  function playerRow(k) {
    var p = people[k] || { n: k, a: '♞', st: {} }, o = isOnline(k), busy = o && online[k].s === 'game';
    var dot = el('span', { class: 'ar-dot' + (o ? (busy ? ' busy' : ' on') : ''), title: o ? (busy ? 'Playing' : 'Online') : 'Offline' });
    var acts = el('span', { class: 'ar-acts' });
    if (me.acc && k !== me.acc.k) {
      if (table) {
        var st = table.inv[k];
        if (st === 'ok') acts.appendChild(el('span', { class: 'ar-tag', text: 'At your table ✓' }));
        else if (st === 'wait') acts.appendChild(el('span', { class: 'ar-tag', text: 'Invited…' }));
        else if (o && !busy && seatsLeft() > 0) acts.appendChild(el('button', { type: 'button', class: 'btn', text: '🎲 Invite to Ludo', onclick: function () { invite(k); } }));
      } else if (o && !busy && !outgoing && !inGame && !joined) acts.appendChild(el('button', { type: 'button', class: 'btn', text: 'Challenge', onclick: function () { pickFor = pickFor === k ? null : k; render(); } }));
      if (!isFriend(k)) {
        var sent = sentReq[k];
        acts.appendChild(el('button', { type: 'button', class: 'btn outline', text: sent ? 'Request sent' : 'Add friend', disabled: sent ? true : null,
          onclick: function () { sentReq[k] = 1; send(k, 'friend'); render(); } }));
      }
    }
    var row = el('li', { class: 'ar-row' }, [
      el('span', { class: 'ar-av', text: p.a, 'aria-hidden': 'true' }),
      el('span', { class: 'ar-who' }, [
        el('b', { text: p.n, translate: 'no' }), dot,
        el('small', { text: (busy ? 'Playing ' + (GAMES[online[k].g] ? GAMES[online[k].g][1] : '') + ' · ' : o ? 'Online · ' : (p.t ? 'Seen ' + ago(p.t) + ' · ' : '')) + stats(p) })
      ]),
      acts
    ]);
    if (pickFor === k) {
      var pick = el('div', { class: 'ar-pick' }, [el('span', { text: 'Which game?' })]);
      Object.keys(GAMES).forEach(function (g) {
        pick.appendChild(el('button', { type: 'button', class: 'ar-g', onclick: function () { if (g === 'ludo') openTable(k); else challenge(k, g); } }, [el('span', { text: GAMES[g][0], 'aria-hidden': 'true' }), GAMES[g][1] + (g === 'ludo' ? ' (2 to 4)' : '')]));
      });
      row.appendChild(pick);
    }
    return row;
  }
  var sentReq = {};

  function render() {
    box.innerHTML = '';
    var head = el('div', { class: 'ar-head' });
    box.appendChild(head);
    if (!mqtt()) { head.appendChild(el('p', { class: 'ar-note', text: 'Online play needs a recent browser.' })); return; }

    if (!me.acc) {
      head.appendChild(el('div', {}, [el('h2', { text: 'Play online' }),
        el('p', { class: 'ar-sub', text: 'Make a free account in five seconds: no e-mail, no password. Then add friends, see who\'s online and challenge them to any game.' })]));
      var nameIn = el('input', { type: 'text', maxlength: '16', placeholder: 'Your player name', autocomplete: 'nickname', 'aria-label': 'Player name', spellcheck: 'false' });
      var av = AVATARS[Math.floor(Math.random() * AVATARS.length)];
      var avBox = el('div', { class: 'ar-avs', role: 'group', 'aria-label': 'Avatar' });
      AVATARS.forEach(function (a) {
        var b = el('button', { type: 'button', text: a, 'aria-pressed': String(a === av) });
        b.addEventListener('click', function () { av = a; Array.prototype.forEach.call(avBox.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); }); });
        avBox.appendChild(b);
      });
      var go = el('button', { type: 'button', class: 'btn', text: 'Create my account' });
      go.addEventListener('click', function () {
        var n = nameIn.value.trim();
        if (!validName(n)) { notice = '3 to 16 letters, numbers or _ (no spaces).'; render(); return; }
        if (!connUp) { notice = 'Can\'t reach the online service right now. Check your connection and try again.'; render(); return; }
        createAccount(n, av);
      });
      var form = el('div', { class: 'ar-form' }, [nameIn, el('p', { class: 'ar-lab', text: 'Pick an avatar' }), avBox, go]);
      box.appendChild(form);
      var codeIn = el('textarea', { rows: '2', placeholder: 'Paste your transfer code here', 'aria-label': 'Transfer code' });
      box.appendChild(el('details', { class: 'ar-more' }, [
        el('summary', { text: 'I already have an account (other phone)' }),
        el('p', { class: 'ar-sub', text: 'On your other phone, open Play!, tap "My account", then "Copy my transfer code". Paste it here.' }),
        codeIn, el('button', { type: 'button', class: 'btn outline', text: 'Use this account', onclick: function () { useCode(codeIn.value); } })
      ]));
      if (notice) box.appendChild(el('p', { class: 'ar-note', text: notice }));
      return;
    }

    var a = me.acc, myP = people[a.k] || profileObj();
    head.appendChild(el('div', { class: 'ar-me' }, [
      el('span', { class: 'ar-av big', text: a.a, 'aria-hidden': 'true' }),
      el('span', {}, [el('b', { text: a.n, translate: 'no' }), el('small', { text: stats(myP) + (connUp ? '' : ' · connecting…') })])
    ]));
    var acct = el('details', { class: 'ar-acct' }, [el('summary', { text: 'My account' })]);
    var codeBtn = el('button', { type: 'button', class: 'btn outline', text: 'Copy my transfer code' });
    codeBtn.addEventListener('click', function () {
      var c = transferCode();
      (navigator.clipboard ? navigator.clipboard.writeText(c) : Promise.reject()).then(function () { codeBtn.textContent = 'Copied ✓'; }, function () { prompt('Your transfer code:', c); });
    });
    acct.appendChild(el('p', { class: 'ar-sub', text: 'Your account lives on this phone. Keep your transfer code somewhere safe (a note, a message to yourself): it lets you use this account on another phone, or get it back. Anyone who has it can play as you.' }));
    acct.appendChild(el('div', { class: 'btns' }, [codeBtn, el('button', { type: 'button', class: 'btn outline', text: 'Sign out', onclick: signOut })]));
    head.appendChild(acct);

    if (flashMsg) box.appendChild(el('p', { class: 'ar-flash', role: 'status', text: flashMsg }));

    // incoming challenges first, they don't wait
    Object.keys(inbox).forEach(function (s) {
      var p = inbox[s];
      if (p.k !== 'challenge') return;
      if (Date.now() - p.t > CHALLENGE_TTL) { delete inbox[s]; return; }
      box.appendChild(el('div', { class: 'ar-call', role: 'alert' }, [
        el('span', { class: 'ar-av', text: (people[p.from] || {}).a || '♞', 'aria-hidden': 'true' }),
        el('span', { class: 'ar-who' }, [el('b', { text: name(p.from), translate: 'no' }), el('small', { text: p.multi ? 'invites you to a Ludo table 🎲 (up to 4 players)' : 'challenges you to ' + GAMES[p.g][1] + ' ' + GAMES[p.g][0] })]),
        el('span', { class: 'ar-acts' }, [
          el('button', { type: 'button', class: 'btn', text: 'Accept', disabled: inGame || table || joined ? true : null, onclick: function () { answer(p, true); } }),
          el('button', { type: 'button', class: 'btn outline', text: 'Decline', onclick: function () { answer(p, false); } })
        ])
      ]));
    });
    if (outgoing) {
      box.appendChild(el('div', { class: 'ar-call out' }, [
        el('span', { class: 'ar-spin', 'aria-hidden': 'true' }),
        el('span', { class: 'ar-who' }, [el('b', { text: 'Waiting for ' + name(outgoing.to) + '…' }), el('small', { text: GAMES[outgoing.g][1] + ' · the game opens as soon as they accept' })]),
        el('span', { class: 'ar-acts' }, [el('button', { type: 'button', class: 'btn outline', text: 'Cancel', onclick: cancelChallenge })])
      ]));
    }

    if (table) {
      var ok = okKeys(), wait = Object.keys(table.inv).filter(function (k) { return table.inv[k] === 'wait'; });
      var seats = el('span', { class: 'ar-seats', translate: 'no' }, [el('i', { text: a.a + ' ' + a.n })]);
      ok.forEach(function (k) { seats.appendChild(el('i', { text: ((people[k] || {}).a || '♞') + ' ' + name(k) + ' ✓' })); });
      wait.forEach(function (k) { seats.appendChild(el('i', { class: 'wait', text: name(k) + '…' })); });
      box.appendChild(el('div', { class: 'ar-call out ar-table' }, [
        el('span', { class: 'ar-av', text: '🎲', 'aria-hidden': 'true' }),
        el('span', { class: 'ar-who' }, [el('b', { text: 'Your Ludo table · ' + (ok.length + 1) + ' of 4' }), seats,
          el('small', { text: seatsLeft() > 0 ? 'Tap "Invite to Ludo" next to someone online to add a player. Start when you like, or it starts by itself at 4.' : 'Table full: it starts as soon as everyone accepts.' })]),
        el('span', { class: 'ar-acts' }, [
          el('button', { type: 'button', class: 'btn', text: 'Start now', disabled: ok.length ? null : true, onclick: startTable }),
          el('button', { type: 'button', class: 'btn outline', text: 'Cancel', onclick: closeTable })
        ])
      ]));
    }
    if (joined) {
      box.appendChild(el('div', { class: 'ar-call out' }, [
        el('span', { class: 'ar-spin', 'aria-hidden': 'true' }),
        el('span', { class: 'ar-who' }, [el('b', { text: 'You\'re at ' + name(joined.from) + '\'s Ludo table' }), el('small', { text: 'The game opens as soon as ' + name(joined.from) + ' starts it.' })]),
        el('span', { class: 'ar-acts' }, [el('button', { type: 'button', class: 'btn outline', text: 'Leave', onclick: leaveTable })])
      ]));
    }

    var reqs = Object.keys(inbox).filter(function (s) { return inbox[s].k === 'friend'; });
    var onKeys = Object.keys(online).filter(function (k) { return k !== a.k && isOnline(k) && people[k]; });
    var fr = (a.fr || []).slice();
    var tabs = [['online', 'Online now', onKeys.length], ['friends', 'Friends', fr.length], ['requests', 'Requests', reqs.length], ['find', 'Find a player', 0]];
    var tb = el('div', { class: 'ar-tabs', role: 'tablist' });
    tabs.forEach(function (t) {
      tb.appendChild(el('button', { type: 'button', role: 'tab', 'aria-selected': String(tab === t[0]), class: t[0] === 'requests' && t[2] ? 'hot' : null,
        onclick: function () { tab = t[0]; pickFor = null; render(); } }, [t[1] + (t[2] ? ' ' : ''), t[2] ? el('i', { text: String(t[2]) }) : null]));
    });
    box.appendChild(tb);

    var list = el('ul', { class: 'ar-list' });
    if (tab === 'online') {
      onKeys.sort(function (x, y) { return (isFriend(y) - isFriend(x)) || name(x).localeCompare(name(y)); }).forEach(function (k) { list.appendChild(playerRow(k)); });
      if (!onKeys.length) list.appendChild(el('li', { class: 'ar-empty', text: connUp ? 'Nobody else is on Play! right now. Send the page to a friend: benkhalifa.tn/play' : 'Connecting…' }));
      if (!onKeys.length && !connUp) KBKProgress.on(list.lastChild, 'arena', 3000, { since: BORN });
    } else if (tab === 'friends') {
      fr.sort(function (x, y) { return (isOnline(y) - isOnline(x)) || name(x).localeCompare(name(y)); }).forEach(function (k) {
        var r = playerRow(k);
        r.querySelector('.ar-acts').appendChild(el('button', { type: 'button', class: 'ar-x', 'aria-label': 'Remove ' + name(k) + ' from friends', text: '×',
          onclick: function () { if (confirm('Remove ' + name(k) + ' from your friends?')) { dropFriend(k); send(k, 'unfriend'); render(); } } }));
        list.appendChild(r);
      });
      if (!fr.length) list.appendChild(el('li', { class: 'ar-empty', text: 'No friends yet. Find a player or pick someone online, then tap "Add friend".' }));
    } else if (tab === 'requests') {
      reqs.forEach(function (s) {
        var p = inbox[s], k = p.from;
        list.appendChild(el('li', { class: 'ar-row' }, [
          el('span', { class: 'ar-av', text: (people[k] || {}).a || '♞', 'aria-hidden': 'true' }),
          el('span', { class: 'ar-who' }, [el('b', { text: name(k), translate: 'no' }), el('small', { text: 'wants to be your friend · ' + ago(p.t) })]),
          el('span', { class: 'ar-acts' }, [
            el('button', { type: 'button', class: 'btn', text: 'Accept', onclick: function () { addFriend(k); clearIn(k, 'friend'); send(k, 'accept'); render(); } }),
            el('button', { type: 'button', class: 'btn outline', text: 'Ignore', onclick: function () { clearIn(k, 'friend'); render(); } })
          ])
        ]));
      });
      if (!reqs.length) list.appendChild(el('li', { class: 'ar-empty', text: 'No friend requests.' }));
    } else {
      var q = el('input', { type: 'search', placeholder: 'Player name', value: query, 'aria-label': 'Search a player', spellcheck: 'false' });
      q.addEventListener('input', function () { query = q.value; var pos = q.selectionStart; render(); var nq = box.querySelector('.ar-find input'); if (nq) { nq.focus(); try { nq.setSelectionRange(pos, pos); } catch (e) {} } });
      box.appendChild(el('div', { class: 'ar-find' }, [q]));
      var ql = keyOf(query.trim());
      var found = Object.keys(people).filter(function (k) { return k !== a.k && (!ql || k.indexOf(ql) >= 0); })
        .sort(function (x, y) { return (isOnline(y) - isOnline(x)) || (people[y].t - people[x].t); }).slice(0, 40);
      found.forEach(function (k) { list.appendChild(playerRow(k)); });
      if (!found.length) list.appendChild(el('li', { class: 'ar-empty', text: ql ? 'No player with that name.' : 'No players yet.' }));
    }
    box.appendChild(list);
    if (inGame) box.appendChild(el('p', { class: 'ar-sub', text: 'You\'re in a game with ' + [].concat(inGame.opp).map(name).join(', ') + ' (below).' }));
  }

  // ---------- start ----------
  function start() {
    if (!mqtt()) { render(); return; }
    initKey();
    subscribe(R + 'u/+');
    subscribe(R + 'on/+');
    if (me.acc) { afterLogin(); }
    else { connect(); render(); }
    setInterval(soon, 30000);
    window.addEventListener('pagehide', function () {
      if (outgoing) cancelChallenge();
      if (table) closeTable();
      if (joined) leaveTable();
      if (me.acc) publish(R + 'on/' + me.acc.k, '', true);
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) { setOnline(); soon(); } });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else setTimeout(start);
})();
